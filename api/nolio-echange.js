// Retour de Nolio : échange le code contre les jetons et les range dans la base. Réservé au coach.
import { estCoach, jetonDe } from '../lib/auth.js';
import { oauthConfigure, verifierEtat, echangerCode, stockageCoach, oublierJeton, fournisseurJeton } from '../lib/oauth.js';
import { santeNolio } from '../lib/nolio.js';

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST seulement' });
  const jeton = jetonDe(req);
  if (!(await estCoach(jeton))) return res.status(403).json({ error: 'Réservé au coach : connecte-toi avec ton adresse de coach.' });
  if (!oauthConfigure()) return res.status(503).json({ error: 'Il manque NOLIO_CLIENT_SECRET dans les réglages Vercel.' });
  let corps = req.body || {};
  if (typeof corps === 'string') { try { corps = JSON.parse(corps || '{}'); } catch { corps = {}; } }
  const { code, state } = corps;
  if (!code || typeof code !== 'string' || code.length > 2048) return res.status(400).json({ error: 'Code de Nolio manquant.' });
  if (!verifierEtat(state)) return res.status(400).json({ error: 'Demande expirée ou inconnue : recommence depuis « Connecter Nolio ».' });
  try {
    const stock = stockageCoach(jeton);
    await stock.ecrire(await echangerCode(code));
    oublierJeton();
    const etat = await santeNolio({ jeton: fournisseurJeton(stock) });
    return res.status(200).json({ ok: true, nolio: etat });
  } catch (e) {
    return res.status(e.status && e.status < 500 ? 400 : 502).json({ error: e.message || 'Connexion impossible' });
  }
}
