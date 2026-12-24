// Lecture de Nolio pour l'Espace coach. Réservé au coach connecté.
import { appelNolio, OUTILS, clePersonnelle } from '../lib/nolio.js';
import { estCoach, jetonDe } from '../lib/auth.js';
import { fournisseurJeton, stockageCoach } from '../lib/oauth.js';

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ payload: { ok: false, status: 405, error: 'POST seulement' } });
  const jeton = jetonDe(req);
  if (!(await estCoach(jeton))) return res.status(403).json({ payload: { ok: false, status: 403, error: 'Réservé au coach' } });
  let corps = req.body || {};
  if (typeof corps === 'string') { try { corps = JSON.parse(corps || '{}'); } catch { corps = {}; } }
  const { tool, input } = corps;
  if (!OUTILS.has(tool)) return res.status(400).json({ payload: { ok: false, status: 400, error: 'Outil non permis' } });
  // Clé NOLIO_PAT si elle existe, sinon la connexion OAuth du coach rangée dans la base
  const opts = clePersonnelle() ? {} : { jeton: fournisseurJeton(stockageCoach(jeton)) };
  try {
    const payload = await appelNolio(tool, input || {}, opts);
    return res.status(200).json({ payload });
  } catch (e) {
    return res.status(200).json({ payload: { ok: false, status: e.status || 502, error: e.message || 'Nolio ne répond pas', non_relie: !!e.nonRelie } });
  }
}
