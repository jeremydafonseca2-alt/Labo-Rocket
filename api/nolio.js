// Lecture de Nolio pour l'Espace coach. Réservé au coach connecté.
import { appelNolio, OUTILS } from '../lib/nolio.js';
import { estCoach, jetonDe } from '../lib/auth.js';

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ payload: { ok: false, status: 405, error: 'POST seulement' } });
  if (!(await estCoach(jetonDe(req)))) return res.status(403).json({ payload: { ok: false, status: 403, error: 'Réservé au coach' } });
  let corps = req.body || {};
  if (typeof corps === 'string') { try { corps = JSON.parse(corps || '{}'); } catch { corps = {}; } }
  const { tool, input } = corps;
  if (!OUTILS.has(tool)) return res.status(400).json({ payload: { ok: false, status: 400, error: 'Outil non permis' } });
  try {
    const payload = await appelNolio(tool, input || {});
    return res.status(200).json({ payload });
  } catch (e) {
    return res.status(200).json({ payload: { ok: false, status: e.status || 502, error: e.message || 'Nolio ne répond pas' } });
  }
}
