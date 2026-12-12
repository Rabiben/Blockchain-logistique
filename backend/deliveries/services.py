"""Logique métier des livraisons.

Règles de stock (une seule source de vérité : l'application ``stocks``) :
  * création / modification : aucun stock touché (on vérifie seulement la disponibilité) ;
  * envoyer_pour_transport  : SORTIE du stock de l'entrepôt source (+ MouvementStock) ;
  * confirm_reception       : ENTREE dans l'entrepôt destination, pour la quantité ACCEPTÉE ;
  * annuler_livraison       : si la marchandise était déjà partie, ENTREE de retour à la source.
Toutes les opérations sont atomiques (transaction + verrou de ligne) : en cas d'erreur,
ni le statut ni le stock ne changent.
"""
import logging
import re
from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import Avg, Count, F, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone

from stocks.models import MatierePremiere, MouvementStock
from tracking.models import Notification

from .models import Livraison, LivraisonHistorique

logger = logging.getLogger("deliveries")


def _notifier(matiere, message, niveau="info"):
    """Crée une notification traçabilité (n'échoue jamais : non bloquant)."""
    try:
        Notification.objects.create(matiere_premiere=matiere, message=message, niveau=niveau)
    except Exception:
        logger.exception("Échec de création de la notification : %s", message)


class LivraisonError(Exception):
    """Erreur métier (transition interdite, stock insuffisant...). Convertie en HTTP 400."""


# ---------------------------------------------------------------- outils internes
def generer_reference():
    """LIV-AAAA-NNNN, le numéro suivant de l'année en cours."""
    annee = timezone.now().year
    prefixe = f"LIV-{annee}-"
    dernier = (Livraison.objects.filter(reference_livraison__startswith=prefixe)
               .order_by("-reference_livraison").values_list("reference_livraison", flat=True).first())
    numero = int(dernier.rsplit("-", 1)[1]) + 1 if dernier and dernier.rsplit("-", 1)[1].isdigit() else 1
    return f"{prefixe}{numero:04d}"


def journaliser(livraison, action, acteur="", ancien="", nouveau="", details=""):
    """Ajoute une ligne à l'historique (timeline) et au journal applicatif."""
    logger.info("Livraison %s | %s | %s -> %s | %s | %s",
                livraison.reference_livraison, action, ancien, nouveau, acteur, details)
    return LivraisonHistorique.objects.create(
        livraison=livraison, action=action, ancien_statut=ancien, nouveau_statut=nouveau,
        acteur=acteur, details=details,
    )


def _verrouiller(livraison_id):
    try:
        return Livraison.objects.select_for_update().select_related("matiere_premiere").get(pk=livraison_id)
    except Livraison.DoesNotExist:
        raise LivraisonError("Livraison introuvable.")


def _changer_statut(livraison, nouveau):
    if nouveau not in Livraison.TRANSITIONS[livraison.statut]:
        raise LivraisonError(
            f"Transition interdite : {livraison.get_statut_display()} → "
            f"{dict(Livraison.STATUT_CHOICES)[nouveau]}."
        )
    ancien = livraison.statut
    livraison.statut = nouveau
    return ancien


def _mouvement(matiere, type_mouvement, quantite, livraison, commentaire):
    if quantite <= 0:
        return None
    return MouvementStock.objects.create(
        matiere=matiere, type_mouvement=type_mouvement, quantite=quantite,
        lot=livraison.reference_livraison[:50], commentaire=commentaire[:255],
    )


def _stock_destination(source, nom_entrepot):
    """Ligne de stock de la même matière dans l'entrepôt de destination (créée si absente)."""
    existant = (MatierePremiere.objects.select_for_update()
                .filter(nom__iexact=source.nom, entrepot__iexact=nom_entrepot).first())
    if existant:
        return existant
    suffixe = re.sub(r"[^A-Z0-9]+", "", nom_entrepot.upper())[:6] or "DEST"
    base = f"{source.reference[:40]}-{suffixe}"
    reference, i = base, 1
    while MatierePremiere.objects.filter(reference=reference).exists():
        i += 1
        reference = f"{base}-{i}"
    return MatierePremiere.objects.create(
        nom=source.nom, reference=reference, description=source.description, quantite=Decimal("0"),
        unite=source.unite, fournisseur=source.fournisseur, entrepot=nom_entrepot,
        seuil_alerte=source.seuil_alerte,
    )


def _alerte_stock(matiere):
    if matiere.quantite <= matiere.seuil_alerte:
        return [f"Stock faible : {matiere.nom} ({matiere.entrepot}) = {matiere.quantite} {matiere.unite} "
                f"(seuil {matiere.seuil_alerte})."]
    return []


# ---------------------------------------------------------------- validations
def verifier_stock_disponible(matiere, quantite):
    """Stock actuel de la matière (entrepôt source) suffisant pour la quantité demandée ?"""
    actuel = MatierePremiere.objects.get(pk=matiere.pk).quantite
    if actuel < quantite:
        raise LivraisonError(f"Stock insuffisant à l'entrepôt {matiere.entrepot} : "
                             f"disponible {actuel} {matiere.unite}, demandé {quantite}.")


# ---------------------------------------------------------------- opérations du workflow
@transaction.atomic
def envoyer_pour_transport(livraison_id, acteur=""):
    """EN_PREPARATION -> EN_TRANSIT : sortie du stock source."""
    livraison = _verrouiller(livraison_id)
    ancien = _changer_statut(livraison, Livraison.EN_TRANSIT)
    matiere = MatierePremiere.objects.select_for_update().get(pk=livraison.matiere_premiere_id)
    if matiere.quantite < livraison.quantite_livree:
        raise LivraisonError(f"Stock insuffisant à l'entrepôt {matiere.entrepot} : "
                             f"disponible {matiere.quantite} {matiere.unite}, à expédier {livraison.quantite_livree}.")
    matiere.quantite -= livraison.quantite_livree
    matiere.save(update_fields=["quantite", "date_modification"])
    _mouvement(matiere, MouvementStock.SORTIE, livraison.quantite_livree, livraison,
               f"Livraison {livraison.reference_livraison} vers {livraison.entrepot_destination}")
    livraison.save()
    journaliser(livraison, "EXPEDITION", acteur, ancien, livraison.statut,
                f"{livraison.quantite_livree} {livraison.unite} sortis de {matiere.entrepot}")
    _notifier(matiere, f"Livraison {livraison.reference_livraison} envoyée pour transport "
                       f"({livraison.quantite_livree} {livraison.unite} de {livraison.matiere_premiere.nom}).", "info")
    for alerte in _alerte_stock(matiere):
        _notifier(matiere, alerte, "warning")
    return livraison, _alerte_stock(matiere)


@transaction.atomic
def confirmer_arrivee(livraison_id, acteur=""):
    """EN_TRANSIT -> EN_ATTENTE : le camion est arrivé, en attente de contrôle/réception."""
    livraison = _verrouiller(livraison_id)
    ancien = _changer_statut(livraison, Livraison.EN_ATTENTE)
    livraison.save()
    journaliser(livraison, "ARRIVEE", acteur, ancien, livraison.statut,
                f"Arrivée à {livraison.entrepot_destination}")
    return livraison, []


@transaction.atomic
def confirm_reception(livraison_id, quantite_acceptee, commentaires="", acteur=""):
    """EN_ATTENTE -> REÇUE : entrée dans l'entrepôt destination pour la quantité acceptée."""
    livraison = _verrouiller(livraison_id)
    try:
        quantite_acceptee = Decimal(str(quantite_acceptee))
    except Exception:
        raise LivraisonError("La quantité acceptée doit être un nombre valide.")
    if quantite_acceptee < 0:
        raise LivraisonError("La quantité acceptée ne peut pas être négative.")
    if quantite_acceptee > livraison.quantite_livree:
        raise LivraisonError(f"La quantité acceptée ({quantite_acceptee}) dépasse la quantité "
                             f"livrée ({livraison.quantite_livree}).")
    ancien = _changer_statut(livraison, Livraison.RECUE)

    destination = _stock_destination(livraison.matiere_premiere, livraison.entrepot_destination)
    destination.quantite += quantite_acceptee
    destination.save(update_fields=["quantite", "date_modification"])
    _mouvement(destination, MouvementStock.ENTREE, quantite_acceptee, livraison,
               f"Réception livraison {livraison.reference_livraison} depuis {livraison.entrepot_source}")

    livraison.quantite_acceptee = quantite_acceptee
    livraison.date_reception = timezone.now()
    if commentaires:
        livraison.commentaires = (livraison.commentaires + "\n" + commentaires).strip()
    livraison.save()

    journaliser(livraison, "RECEPTION", acteur, ancien, livraison.statut,
                f"{quantite_acceptee} {livraison.unite} acceptés sur {livraison.quantite_livree}")
    ecart = livraison.quantite_livree - quantite_acceptee
    if ecart > 0:
        journaliser(livraison, "RECLAMATION", acteur, livraison.statut, livraison.statut,
                    f"Écart de {ecart} {livraison.unite} à traiter avec {livraison.transporteur}. {commentaires}".strip())
    return livraison, _alerte_stock(destination)


@transaction.atomic
def valider_livraison(livraison_id, acteur=""):
    """REÇUE -> VALIDEE : clôture définitive."""
    livraison = _verrouiller(livraison_id)
    ancien = _changer_statut(livraison, Livraison.VALIDEE)
    livraison.save()
    journaliser(livraison, "VALIDATION", acteur, ancien, livraison.statut)
    return livraison, []


@transaction.atomic
def annuler_livraison(livraison_id, raison, acteur=""):
    """Annulation (avant réception). Remet en stock source si la marchandise était déjà sortie."""
    if not (raison or "").strip():
        raise LivraisonError("La raison de l'annulation est obligatoire.")
    livraison = _verrouiller(livraison_id)
    sortie_faite = livraison.statut in Livraison.STOCK_SORTI
    ancien = _changer_statut(livraison, Livraison.ANNULEE)
    if sortie_faite:
        matiere = MatierePremiere.objects.select_for_update().get(pk=livraison.matiere_premiere_id)
        matiere.quantite += livraison.quantite_livree
        matiere.save(update_fields=["quantite", "date_modification"])
        _mouvement(matiere, MouvementStock.ENTREE, livraison.quantite_livree, livraison,
                   f"Annulation livraison {livraison.reference_livraison} (retour en stock)")
    livraison.commentaires = (livraison.commentaires + f"\nAnnulation : {raison}").strip()
    livraison.save()
    journaliser(livraison, "ANNULATION", acteur, ancien, livraison.statut, raison)
    return livraison, []


# ---------------------------------------------------------------- KPI / alertes
def calculer_kpis():
    maintenant = timezone.now()
    qs = Livraison.objects.all()
    par_statut = {s: 0 for s, _ in Livraison.STATUT_CHOICES}
    for ligne in qs.values("statut").annotate(n=Count("id")):
        par_statut[ligne["statut"]] = ligne["n"]

    terminees = par_statut[Livraison.RECUE] + par_statut[Livraison.VALIDEE]
    echecs = par_statut[Livraison.ANNULEE]
    taux_reussite = round(terminees / (terminees + echecs) * 100, 1) if (terminees + echecs) else None

    recues = qs.filter(statut__in=[Livraison.RECUE, Livraison.VALIDEE], date_reception__isnull=False)
    delai = recues.aggregate(m=Avg(F("date_reception") - F("date_livraison")))["m"]
    delai_moyen_jours = round(delai / timedelta(days=1), 2) if delai is not None else None

    avec_prevue = recues.filter(date_prevue__isnull=False)
    total_prevue = avec_prevue.count()
    otif_ok = avec_prevue.filter(date_reception__lte=F("date_prevue"),
                                 quantite_acceptee__gte=F("quantite_livree")).count()
    otif = round(otif_ok / total_prevue * 100, 1) if total_prevue else None

    debut = (maintenant.replace(day=1, hour=0, minute=0, second=0, microsecond=0) - timedelta(days=150)).replace(day=1)
    mensuel = (qs.filter(created_at__gte=debut).annotate(mois=TruncMonth("created_at")).values("mois")
               .annotate(nombre=Count("id"), volume=Sum("quantite_livree")).order_by("mois"))

    en_retard = qs.filter(date_prevue__lt=maintenant,
                          statut__in=[Livraison.EN_PREPARATION, Livraison.EN_TRANSIT, Livraison.EN_ATTENTE])
    return {
        "total": qs.count(),
        "par_statut": par_statut,
        "en_attente_reception": par_statut[Livraison.EN_ATTENTE],
        "en_cours": par_statut[Livraison.EN_PREPARATION] + par_statut[Livraison.EN_TRANSIT] + par_statut[Livraison.EN_ATTENTE],
        "taux_reussite": taux_reussite,
        "delai_moyen_jours": delai_moyen_jours,
        "otif": otif,
        "par_mode_transport": list(qs.values("mode_transport").annotate(nombre=Count("id")).order_by("-nombre")),
        "par_mois": [{"mois": m["mois"].strftime("%Y-%m"), "nombre": m["nombre"], "volume": str(m["volume"])} for m in mensuel],
        "en_retard": [{"id": l.id, "reference_livraison": l.reference_livraison, "statut": l.statut,
                       "date_prevue": l.date_prevue} for l in en_retard[:20]],
        "nombre_en_retard": en_retard.count(),
    }
