// Vérifie que la personne qui appelle est bien le coach.
// Supabase contrôle le jeton de connexion et la table des coachs ; le résultat est gardé une minute.

const memoire = new Map();

export async function estCoach(jeton) {
  if (!jeton || jeton.length > 4096) return false;
  const deja = memoire.get(jeton);
  if (deja && deja.fin > Date.now()) return deja.oui;
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return false;
  let oui = false;
  try {
    const r = await fetch(url.replace(/\/+$/, '') + '/rest/v1/rpc/est_coach', {
      method: 'POST',
      headers: { apikey: anon, authorization: 'Bearer ' + jeton, 'content-type': 'application/json' },
      body: '{}'
    });
    oui = r.ok && (await r.json()) === true;
  } catch { oui = false; }
  if (memoire.size > 500) memoire.clear();
  memoire.set(jeton, { oui, fin: Date.now() + 60_000 });
  return oui;
}

export const jetonDe = req => String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
