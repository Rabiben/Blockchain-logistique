"""Logique métier des livraisons : transitions de statut et mouvements de stock.

Règle : le stock n'est jamais modifié directement. Chaque variation passe par un
MouvementStock (journal), comme dans l'application stocks.
- envoyer_pour_transport : SORTIE de la quantité livrée (stock source).
- confirmer_arrivee      : simple changement de statut.
- confirm_reception      : ENTREE de la quantité acceptée (stock destination).
- annuler_livraison      : si la marchandise était partie, ENTREE de retour.
"""
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from stocks.models import MatierePremiere, MouvementStock

from .models import Livraison


def _mouvement(livraison, type_mouvement, quantite, commentaire):
    """Applique une variation de stock et la journalise (verrou anti-concurrence)."""
    quantite = Decimal(str(quantite))
    if quantite <= 0:
        return
    matiere = MatierePremiere.objects.select_for_update().get(pk=livraison.matiere_premiere_id)
    if type_mouvement == MouvementStock.SORTIE:
        if matiere.quantite < quantite:
            raise serializers.ValidationError(
                {"quantite_livree": f"Stock insuffisant. Disponible : {matiere.quantite} {matiere.unite}"}
            )
        matiere.quantite -= quantite
    else:
        matiere.quantite += quantite
    matiere.save(update_fields=["quantite", "date_modification"])
    MouvementStock.objects.create(
        matiere=matiere,
        type_mouvement=type_mouvement,
        quantite=quantite,
        lot=livraison.reference_livraison[:50],
        commentaire=commentaire[:255],
    )


def _verrouiller(livraison_id):
    return Livraison.objects.select_for_update().get(pk=livraison_id)


def _exiger_statut(livraison, autorises, action):
    if livraison.statut not in autorises:
        raise serializers.ValidationError(
            {"statut": f"Action « {action} » impossible depuis le statut « {livraison.get_statut_display()} »."}
        )


@transaction.atomic
def envoyer_pour_transport(livraison_id):
    livraison = _verrouiller(livraison_id)
    _exiger_statut(livraison, [Livraison.EN_PREPARATION], "envoyer")
    _mouvement(livraison, MouvementStock.SORTIE, livraison.quantite_livree,
               f"Livraison {livraison.reference_livraison} : départ de {livraison.entrepot_source}")
    livraison.statut = Livraison.EN_TRANSIT
    livraison.save(update_fields=["statut", "updated_at"])
    return livraison


@transaction.atomic
def confirmer_arrivee(livraison_id):
    livraison = _verrouiller(livraison_id)
    _exiger_statut(livraison, [Livraison.EN_TRANSIT], "confirmer l'arrivée")
    livraison.statut = Livraison.EN_ATTENTE
    livraison.save(update_fields=["statut", "updated_at"])
    return livraison


@transaction.atomic
def confirm_reception(livraison_id, quantite_acceptee, commentaires=""):
    livraison = _verrouiller(livraison_id)
    _exiger_statut(livraison, [Livraison.EN_ATTENTE], "confirmer la réception")
    quantite_acceptee = Decimal(str(quantite_acceptee))
    if quantite_acceptee < 0 or quantite_acceptee > livraison.quantite_livree:
        raise serializers.ValidationError(
            {"quantite_acceptee": "Doit être comprise entre 0 et la quantité livrée."}
        )
    _mouvement(livraison, MouvementStock.ENTREE, quantite_acceptee,
               f"Livraison {livraison.reference_livraison} : réception à {livraison.entrepot_destination}")
    ecart = livraison.quantite_livree - quantite_acceptee
    if ecart > 0:
        # Réclamation : la quantité refusée revient au stock d'origine.
        _mouvement(livraison, MouvementStock.ENTREE, ecart,
                   f"Livraison {livraison.reference_livraison} : retour de {ecart} refusé(s)")
    livraison.quantite_acceptee = quantite_acceptee
    livraison.date_reception = timezone.now()
    livraison.statut = Livraison.RECUE
    if commentaires:
        livraison.commentaires = (livraison.commentaires + "\n" + commentaires).strip()
    livraison.save()
    return livraison


@transaction.atomic
def valider_livraison(livraison_id):
    livraison = _verrouiller(livraison_id)
    _exiger_statut(livraison, [Livraison.RECUE], "valider")
    livraison.statut = Livraison.VALIDEE
    livraison.save(update_fields=["statut", "updated_at"])
    return livraison


@transaction.atomic
def annuler_livraison(livraison_id, raison=""):
    livraison = _verrouiller(livraison_id)
    _exiger_statut(livraison, [Livraison.EN_PREPARATION, Livraison.EN_TRANSIT, Livraison.EN_ATTENTE], "annuler")
    if livraison.statut in (Livraison.EN_TRANSIT, Livraison.EN_ATTENTE):
        _mouvement(livraison, MouvementStock.ENTREE, livraison.quantite_livree,
                   f"Livraison {livraison.reference_livraison} annulée : retour au stock")
    livraison.statut = Livraison.ANNULEE
    if raison:
        livraison.commentaires = (livraison.commentaires + "\nAnnulation : " + raison).strip()
    livraison.save()
    return livraison
