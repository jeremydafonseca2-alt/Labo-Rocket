// État du site. Sans connexion coach : seulement ce qui est configuré. Avec la connexion du coach :
// test de Nolio (codes de réponse seulement, aucune donnée d'athlète), noté dans la base pour le suivi.
import { santeNolio, clePersonnelle } from '../lib/nolio.js';
import { estCoach, jetonDe } from '../lib/auth.js';
import { oauthConfigure, fournisseurJeton, stockageCoach } from '../lib/oauth.js';

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  const etat = {
    base: !!(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
    nolio: { cle: !!clePersonnelle(), oauth: oauthConfigure() },
    verifie: new Date().toISOString()
  };
  const jeton = jetonDe(req);
  if (jeton && (await estCoach(jeton))) {
    const opts = clePersonnelle() ? {} : { jeton: fournisseurJeton(stockageCoach(jeton)) };
    Object.assign(etat.nolio, await santeNolio(opts));
    etat.nolio.relie = !!(etat.nolio.mcp?.ok || etat.nolio.api?.ok);
    // Trace pour le suivi à distance (lisible par le coach seulement)
    const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/rest/v1/docs';
    await fetch(url, {
      method: 'POST',
      headers: { apikey: process.env.SUPABASE_ANON_KEY, authorization: 'Bearer ' + jeton, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ collection: 'coach', id: 'etat_nolio', data: etat, updated_at: etat.verifie })
    }).catch(() => {});
  }
  return res.status(200).json(etat);
}
