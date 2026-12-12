import { useState, useEffect } from 'react';
import { RefreshCw, Trash2, PlusCircle, ScanLine } from 'lucide-react';
import { api } from '../services/api.js';
import PageHeader from '../components/PageHeader.jsx';

export default function QRCodePage() {
  const [qrCodes, setQRCodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.list('qr-codes');
      const list = Array.isArray(data) ? data : data.results || [];
      setQRCodes(list);
    } catch (err) {
      console.error("Erreur de chargement des QR Codes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSync = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/qr-codes/sync_from_stock/');
      const data = await res.json();
      await loadData();
      setMsg(`${data.created || 0} nouveaux codes créés !`);
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert('Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoGenerate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/qr-codes/auto-generate/', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la génération');
      await loadData();
      setMsg(`${data.created} QR Codes générés (${data.skipped} déjà existants) !`);
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(`Erreur : ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async (id) => {
    try {
      await fetch(`/api/qr-codes/${id}/register_scan/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'Page QR Code' }),
      });
      await loadData();
      setMsg('Scan enregistré !');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert('Erreur lors du scan');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce QR Code ?')) return;

    try {
      await api.remove('qr-codes', id);
      await loadData();
      setMsg('QR Code supprimé avec succès !');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert('Erreur lors de la suppression du QR Code');
    }
  };

  return (
    <div className="p-6">
      <PageHeader title="Gestion des QR Codes" subtitle="Générer et gérer les codes de traçabilité des lots." />

      <div className="mb-6">
        <button
          onClick={handleSync}
          disabled={loading}
          className="btn-primary flex items-center gap-2"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Synchronisation...' : 'Scanner le Stock'}
        </button>
        <button
          onClick={handleAutoGenerate}
          disabled={loading}
          className="btn-primary flex items-center gap-2 mt-3"
        >
          <PlusCircle size={18} />
          {loading ? 'Génération...' : 'Générer Automatiquement'}
        </button>
      </div>

      {msg && (
        <div className="mb-6 p-3 bg-green-500/20 text-green-400 rounded border border-green-500/50">
          {msg}
        </div>
      )}

      <div className="panel p-4">
        <h3 className="font-bold text-white mb-4 border-b border-slate-700 pb-2">
          Lots détectés ({qrCodes.length})
        </h3>
        <div className="space-y-4">
          {qrCodes.map((qc) => (
            <div
              key={qc.id}
              className="p-4 rounded border border-slate-700 bg-slate-800/50"
            >
              <div className="font-bold text-white">Lot: {qc.lot}</div>
              <div className="text-sm text-slate-400">Matière: {qc.matiere_nom || 'Inconnue'}</div>
              <div className="text-sm text-slate-400">Scans : {qc.nb_scans}</div>
              {qc.image_url && (
                <img
                  src={qc.image_url}
                  alt={`QR Code ${qc.lot}`}
                  width={120}
                  height={120}
                  className="mt-3 rounded bg-white p-1"
                />
              )}
              <button
                onClick={() => handleScan(qc.id)}
                className="mt-2 btn-primary flex items-center gap-2"
              >
                <ScanLine size={16} /> Enregistrer un scan
              </button>
              <button
                onClick={() => handleDelete(qc.id)}
                className="mt-2 btn-danger flex items-center gap-2"
              >
                <Trash2 size={16} /> Supprimer
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
