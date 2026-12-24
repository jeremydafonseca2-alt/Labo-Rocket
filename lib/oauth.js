// Connexion Nolio du coach par OAuth (bouton « Connecter Nolio » de l'Espace coach).
// Le secret de l'application reste dans les variables d'environnement ; les jetons sont rangés
// dans la table nolio_jeton, lisible par le coach seulement.
import crypto from 'node:crypto';

const AUTH_URL = process.env.NOLIO_AUTHORIZE_URL || 'https://www.nolio.io/api/authorize/';
const TOKEN_URL = process.env.NOLIO_TOKEN_URL || 'https://www.nolio.io/api/token/';
const MARGE = 2 * 60_000; // on renouvelle le jeton deux minutes avant son expiration

const erreur = (message, status = 502, extra = {}) => Object.assign(new Error(message), { status, ...extra });
const redirection = () => process.env.NOLIO_REDIRECT_URI || 'https://labo-rocket.vercel.app/nolio-retour.html';

export const oauthConfigure = () => !!(process.env.NOLIO_CLIENT_ID && process.env.NOLIO_CLIENT_SECRET);

/* ---------- état signé, pour vérifier que le retour de Nolio vient bien de notre demande ---------- */
const signer = texte => crypto.createHmac('sha256', process.env.NOLIO_CLIENT_SECRET).update(texte).digest('base64url');

export function creerEtat() {
  const charge = Buffer.from(JSON.stringify({ t: Date.now(), n: crypto.randomBytes(12).toString('base64url') })).toString('base64url');
  return charge + '.' + signer(charge);
}

export function verifierEtat(etat) {
  const [charge, sig] = String(etat || '').split('.');
  if (!charge || !sig || !oauthConfigure()) return false;
  const attendu = Buffer.from(signer(charge)), recu = Buffer.from(sig);
  if (attendu.length !== recu.length || !crypto.timingSafeEqual(attendu, recu)) return false;
  try {
    const { t } = JSON.parse(Buffer.from(charge, 'base64url').toString());
    return Date.now() - t < 15 * 60_000 && t <= Date.now() + 60_000;
  } catch { return false; }
}

export function urlAutorisation(etat) {
  const u = new URL(AUTH_URL);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('client_id', process.env.NOLIO_CLIENT_ID);
  u.searchParams.set('redirect_uri', redirection());
  u.searchParams.set('state', etat);
  return u.toString();
}

/* ---------- échanges avec Nolio ---------- */
async function demanderJeton(params, ancienRefresh = null) {
  const auth = Buffer.from(process.env.NOLIO_CLIENT_ID + ':' + process.env.NOLIO_CLIENT_SECRET).toString('base64');
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { authorization: 'Basic ' + auth, 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams(params)
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.access_token) {
    throw erreur('Nolio a refusé la connexion (' + r.status + (j?.error ? ', ' + j.error : '') + ')', r.status >= 400 && r.status < 500 ? 401 : 502);
  }
  return {
    access_token: j.access_token,
    refresh_token: j.refresh_token || ancienRefresh,
    expire_le: j.expires_in ? new Date(Date.now() + Number(j.expires_in) * 1000).toISOString() : null
  };
}

export const echangerCode = code => demanderJeton({ grant_type: 'authorization_code', code, redirect_uri: redirection() });
export const rafraichir = refresh => demanderJeton({ grant_type: 'refresh_token', refresh_token: refresh }, refresh);

/* ---------- rangement des jetons ---------- */
// Avec la connexion du coach (règles de la base : coach seulement)
export function stockageCoach(jetonSupabase) {
  const base = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/rest/v1/nolio_jeton';
  const h = { apikey: process.env.SUPABASE_ANON_KEY, authorization: 'Bearer ' + jetonSupabase };
  return {
    async lire() {
      const r = await fetch(base + '?id=eq.1&select=access_token,refresh_token,expire_le', { headers: h });
      if (!r.ok) throw erreur('Base indisponible (' + r.status + ')', 502);
      const l = await r.json();
      return l[0] || null;
    },
    async ecrire(t) {
      const r = await fetch(base, {
        method: 'POST',
        headers: { ...h, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ id: 1, ...t, maj: new Date().toISOString() })
      });
      if (!r.ok) throw erreur('Enregistrement de la connexion Nolio impossible (' + r.status + ')', 502);
    }
  };
}

/* ---------- jeton prêt à l'emploi, renouvelé si besoin ---------- */
let memo = null; // { access, expire } partagé entre les appels d'une même instance

export const oublierJeton = () => { memo = null; };

export function fournisseurJeton(stock) {
  let enCours = null;
  const obtenir = async (forcer = false) => {
    if (!forcer && memo && memo.expire > Date.now() + MARGE) return memo.access;
    if (enCours) return enCours;
    enCours = (async () => {
      let ligne = await stock.lire();
      if (!ligne?.access_token) throw erreur("Nolio n'est pas relié : touche « Connecter Nolio » dans l'Espace coach.", 401, { nonRelie: true });
      let expire = ligne.expire_le ? Date.parse(ligne.expire_le) : Date.now() + 3600_000;
      if (forcer || expire < Date.now() + MARGE) {
        if (!ligne.refresh_token) throw erreur('La connexion Nolio a expiré : touche « Connecter Nolio ».', 401, { nonRelie: true });
        try {
          const t = await rafraichir(ligne.refresh_token);
          await stock.ecrire(t);
          ligne = t;
        } catch (e) {
          // Un autre appel a peut-être déjà renouvelé le jeton entre-temps
          const l2 = await stock.lire().catch(() => null);
          if (l2?.access_token && l2.access_token !== ligne.access_token) ligne = l2;
          else throw erreur('La connexion Nolio a expiré : touche « Connecter Nolio ».', 401, { nonRelie: true });
        }
        expire = ligne.expire_le ? Date.parse(ligne.expire_le) : Date.now() + 3600_000;
      }
      memo = { access: ligne.access_token, expire };
      return memo.access;
    })().finally(() => { enCours = null; });
    return enCours;
  };
  const f = () => obtenir(false);
  f.forcer = () => { memo = null; return obtenir(true); };
  return f;
}
