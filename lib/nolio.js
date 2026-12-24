// Lecture de Nolio côté serveur, avec la clé API du coach.
// La clé reste dans les variables d'environnement : elle n'est jamais envoyée au navigateur.
// Seuls les outils de lecture ci-dessous sont permis : le site ne peut rien modifier dans Nolio.

export const OUTILS = new Set([
  'get_records', 'list_metric_values', 'list_zones', 'nolio_api_read', 'list_athletes',
  'get_calendar', 'get_training_load', 'get_stats_chart', 'get_training'
]);

const MCP_URL = process.env.NOLIO_MCP_URL || 'https://mcp.nolio.io/mcp';
const API_URL = (process.env.NOLIO_API_URL || 'https://www.nolio.io/api/v2').replace(/\/+$/, '');
const VERSION = '2025-06-18';

const erreur = (message, status = 502, extra = {}) => Object.assign(new Error(message), { status, ...extra });

function cle() {
  const k = process.env.NOLIO_PAT;
  if (!k) throw erreur('Clé Nolio absente : ajoute la variable NOLIO_PAT.', 500);
  return k;
}

/* ---------- serveur MCP de Nolio (mêmes réponses que dans Claude) ---------- */

let session = null;      // { id, version }
let ouverture = null;
let compteur = 1;
let mcpRefuse = false;   // la clé n'ouvre pas le serveur MCP : on passe par l'API pour ce qui le permet

async function lireMessage(res, id) {
  const type = res.headers.get('content-type') || '';
  const texte = await res.text();
  if (!texte) return null;
  if (type.includes('text/event-stream')) {
    let trouve = null;
    for (const bloc of texte.split(/\r?\n\r?\n/)) {
      const data = bloc.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n');
      if (!data) continue;
      try {
        const m = JSON.parse(data);
        if (m && (m.id === id || (!trouve && ('result' in m || 'error' in m)))) trouve = m;
      } catch { /* bloc illisible : on passe */ }
    }
    return trouve;
  }
  try { return JSON.parse(texte); } catch { return null; }
}

async function rpc(method, params, notification = false) {
  const id = notification ? undefined : compteur++;
  const headers = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    authorization: 'Bearer ' + cle()
  };
  if (session?.id) headers['mcp-session-id'] = session.id;
  if (session?.version) headers['mcp-protocol-version'] = session.version;
  const corps = { jsonrpc: '2.0', method, params };
  if (!notification) corps.id = id;
  const res = await fetch(MCP_URL, { method: 'POST', headers, body: JSON.stringify(corps) });
  if (notification) { await res.text().catch(() => {}); return { res, msg: null }; }
  return { res, msg: await lireMessage(res, id) };
}

async function ouvrir() {
  session = null;
  const { res, msg } = await rpc('initialize', {
    protocolVersion: VERSION,
    capabilities: {},
    clientInfo: { name: 'labo-rocket', version: '1.0' }
  });
  if (!res.ok || !msg?.result) {
    if (res.status === 401 || res.status === 403) mcpRefuse = true;
    throw erreur('Nolio refuse la connexion (' + res.status + ')', res.status, { mcp: true });
  }
  session = { id: res.headers.get('mcp-session-id') || null, version: msg.result.protocolVersion || VERSION };
  await rpc('notifications/initialized', {}, true).catch(() => {});
}

async function assurerSession() {
  if (session) return;
  if (!ouverture) ouverture = ouvrir().finally(() => { ouverture = null; });
  await ouverture;
}

function contenu(r) {
  const texte = (r.content || []).find(c => c.type === 'text')?.text;
  let p = null;
  if (texte) { try { p = JSON.parse(texte); } catch { p = null; } }
  if (!p && r.structuredContent && typeof r.structuredContent === 'object') p = r.structuredContent;
  if (!p) p = { ok: !r.isError, texte: texte || '' };
  if (r.isError && p.ok !== false) p = { ...p, ok: false };
  return p;
}

async function appelMcp(tool, input, essai = 0) {
  await assurerSession();
  const { res, msg } = await rpc('tools/call', { name: tool, arguments: input || {} });
  // Session expirée côté Nolio : on en rouvre une, une seule fois
  if ((res.status === 404 || res.status === 400) && session?.id && essai < 1) { session = null; return appelMcp(tool, input, essai + 1); }
  if (res.status === 401 || res.status === 403) { mcpRefuse = true; session = null; throw erreur('Nolio refuse la clé (' + res.status + ')', res.status, { mcp: true }); }
  if (!res.ok) throw erreur('Nolio ne répond pas (' + res.status + ')', res.status);
  if (msg?.error) {
    if (essai < 1 && /session/i.test(msg.error.message || '')) { session = null; return appelMcp(tool, input, essai + 1); }
    throw erreur('Nolio : ' + (msg.error.message || 'erreur'), 502);
  }
  if (!msg?.result) throw erreur('Réponse de Nolio illisible', 502);
  return contenu(msg.result);
}

/* ---------- API de Nolio, pour les lectures brutes ---------- */

async function appelApi(input) {
  const chemin = String(input?.path || '').replace(/^\/+/, '').replace(/^api\/v2\//, '');
  if (!chemin || !/^[a-z0-9_\-\/]+$/i.test(chemin) || chemin.includes('..')) throw erreur('Chemin Nolio refusé', 400);
  const url = new URL(API_URL + '/' + chemin);
  for (const [k, v] of Object.entries(input?.params || {})) {
    if (v == null) continue;
    if (Array.isArray(v)) v.forEach(x => url.searchParams.append(k, String(x)));
    else url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, { headers: { authorization: 'Bearer ' + cle(), accept: 'application/json' } });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return res.ok ? { ok: true, status: res.status, data } : { ok: false, status: res.status, error: data?.error || null };
}

/* ---------- point d'entrée ---------- */

export async function appelNolio(tool, input) {
  if (!OUTILS.has(tool)) throw erreur('Outil Nolio non permis : ' + tool, 400);
  const mode = process.env.NOLIO_MODE || 'mcp';
  if (tool === 'nolio_api_read' && (mode === 'api' || mcpRefuse)) return appelApi(input);
  try {
    return await appelMcp(tool, input);
  } catch (e) {
    if (e.mcp && tool === 'nolio_api_read') return appelApi(input);
    throw e;
  }
}

// État de la connexion, sans aucune donnée d'athlète : seulement des codes de réponse
export async function santeNolio() {
  const r = { cle: !!process.env.NOLIO_PAT, mcp: null, api: null };
  if (!r.cle) return r;
  try { const p = await appelMcp('nolio_api_read', { path: 'app/' }); r.mcp = { ok: p?.ok !== false, status: p?.status ?? 200 }; }
  catch (e) { r.mcp = { ok: false, status: e.status || 0 }; }
  try { const p = await appelApi({ path: 'app/' }); r.api = { ok: p.ok, status: p.status }; }
  catch (e) { r.api = { ok: false, status: e.status || 0 }; }
  return r;
}
