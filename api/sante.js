// État du site : base configurée, Nolio joignable. Aucune donnée d'athlète, seulement des codes de réponse.
import { santeNolio } from '../lib/nolio.js';

let dernier = null;

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (!dernier || dernier.fin < Date.now()) {
    const nolio = await santeNolio();
    dernier = {
      fin: Date.now() + 60_000,
      etat: { base: !!(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY), nolio, verifie: new Date().toISOString() }
    };
  }
  return res.status(200).json(dernier.etat);
}
