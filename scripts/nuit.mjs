// Mise à jour de nuit : ouvre l'Espace coach dans un navigateur sans écran,
// branché directement sur la base (clé de service) et sur Nolio (clé du coach),
// puis laisse la « mise à jour du jour » refaire tous les labos reliés.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import { appelNolio } from '../lib/nolio.js';
import { fournisseurJeton } from '../lib/oauth.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(ici, '..', 'public');
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NOLIO_CLIENT_ID, NOLIO_CLIENT_SECRET } = process.env;
const NOLIO_PAT = process.env.NOLIO_PAT || process.env.NOLIO_PAD;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !(NOLIO_PAT || (NOLIO_CLIENT_ID && NOLIO_CLIENT_SECRET))) {
  console.error('Il manque un secret : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, et NOLIO_PAT ou NOLIO_CLIENT_ID + NOLIO_CLIENT_SECRET.');
  process.exit(1);
}
const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

// Jeton Nolio : la clé NOLIO_PAT si elle existe, sinon la connexion du coach rangée dans la base (renouvelée au besoin)
const optsNolio = NOLIO_PAT ? {} : {
  jeton: fournisseurJeton({
    async lire() { const r = await sb.from('nolio_jeton').select('access_token,refresh_token,expire_le').eq('id', 1).maybeSingle(); if (r.error) throw new Error(r.error.message); return r.data; },
    async ecrire(t) { const r = await sb.from('nolio_jeton').upsert({ id: 1, ...t, maj: new Date().toISOString() }); if (r.error) throw new Error(r.error.message); }
  })
};

const { data: coachs, error: errCoach } = await sb.from('coachs').select('email');
if (errCoach || !coachs?.length) { console.error('Aucun compte coach dans la base.', errCoach?.message || ''); process.exit(1); }
const coach = String(process.env.COACH_EMAIL || coachs[0].email).toLowerCase();

/* ---------- les fichiers du site, servis en local ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2' };
const serveur = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (p.startsWith('/api/')) { res.writeHead(404).end(); return; }
  const f = path.resolve(racine, '.' + (p === '/' ? '/index.html' : p));
  if (!f.startsWith(racine + path.sep)) { res.writeHead(403).end(); return; }
  try { res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }).end(await readFile(f)); }
  catch { res.writeHead(404).end(); }
});
await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
const port = serveur.address().port;

/* ---------- la base, avec la clé de service ---------- */
const verifier = r => { if (r.error) throw new Error(r.error.message); return r; };
async function base(op, collection, id, data) {
  if (op === 'get') {
    const r = verifier(await sb.from('docs').select('data').eq('collection', collection).eq('id', id).maybeSingle());
    return r.data ? { exists: true, data: r.data.data } : { exists: false, data: null };
  }
  if (op === 'set') { verifier(await sb.from('docs').upsert({ collection, id, data, updated_at: new Date().toISOString() })); return null; }
  if (op === 'delete') { verifier(await sb.from('docs').delete().eq('collection', collection).eq('id', id)); return null; }
  if (op === 'list') {
    if (collection === 'consentements') {
      const r = verifier(await sb.from('consentements').select('email,accepte_le'));
      return (r.data || []).map(x => ({ id: x.email, data: { accepte_le: x.accepte_le } }));
    }
    const r = verifier(await sb.from('docs').select('id,data').eq('collection', collection));
    return (r.data || []).map(x => ({ id: x.id, data: x.data }));
  }
  throw new Error('Opération inconnue : ' + op);
}

/* ---------- le navigateur ---------- */
const navigateur = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const contexte = await navigateur.newContext({ locale: 'fr-FR', timezoneId: 'Europe/Paris', viewport: { width: 1280, height: 900 } });
const page = await contexte.newPage();
let appels = 0;
await page.exposeFunction('nuitBase', (op, collection, id, data) => base(op, collection, id, data));
await page.exposeFunction('nuitNolio', async (tool, input) => {
  appels++;
  try { return await appelNolio(tool, input, optsNolio); }
  catch (e) { return { ok: false, status: e.status || 502, error: e.message }; }
});
await page.addInitScript(COACH => {
  const db = {
    doc(chemin) {
      const i = chemin.indexOf('/'), c = chemin.slice(0, i), id = chemin.slice(i + 1);
      return {
        id,
        get: async () => { const r = await window.nuitBase('get', c, id, null); return { exists: r.exists, id, data: () => r.data }; },
        set: async d => { await window.nuitBase('set', c, id, d); },
        delete: async () => { await window.nuitBase('delete', c, id, null); }
      };
    },
    collection(c) {
      return { get: async () => { const l = await window.nuitBase('list', c, null, null); return { docs: l.map(x => ({ id: x.id, data: () => x.data })) }; } };
    }
  };
  const user = { id: async () => COACH, isOwner: async () => true, canEdit: async () => true };
  const mcp = { callTool: async (_serveur, tool, input) => ({ payload: await window.nuitNolio(tool, input) }) };
  window.claude = { use: async q => q === 'db' ? db : q === 'user' ? user : q === 'mcp' ? mcp : null };
}, coach);
page.on('pageerror', e => console.error('Erreur dans la page :', e.message));

const debut = Date.now();
await page.goto(`http://127.0.0.1:${port}/#coach`);
let dernier = '';
const suivi = setInterval(async () => {
  const t = await page.textContent('#auto').catch(() => '');
  if (t && t !== dernier) { dernier = t; console.log(t); }
}, 15_000);

let fin = null;
try {
  await page.waitForFunction(() => window.__majFinie, null, { timeout: 55 * 60_000, polling: 2000 });
  fin = await page.evaluate(() => window.__majFinie);
} catch {
  fin = { erreur: 'Temps dépassé' };
}
clearInterval(suivi);
const mot = await page.textContent('#auto').catch(() => '');
if (mot) console.log(mot);
const minutes = ((Date.now() - debut) / 60_000).toFixed(1);
console.log(`Bilan : ${JSON.stringify(fin)} · ${appels} lectures Nolio · ${minutes} min`);
await navigateur.close();
serveur.close();
process.exit(fin?.erreur || fin?.arret ? 1 : 0);
