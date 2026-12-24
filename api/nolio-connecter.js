// Début de la connexion Nolio : renvoie l'adresse de la page d'accord de Nolio. Réservé au coach.
import { estCoach, jetonDe } from '../lib/auth.js';
import { oauthConfigure, creerEtat, urlAutorisation } from '../lib/oauth.js';

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST seulement' });
  if (!(await estCoach(jetonDe(req)))) return res.status(403).json({ error: 'Réservé au coach' });
  if (!oauthConfigure()) return res.status(503).json({ error: 'Il manque NOLIO_CLIENT_SECRET dans les réglages Vercel.' });
  return res.status(200).json({ url: urlAutorisation(creerEtat()) });
}
