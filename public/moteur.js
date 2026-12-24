// Moteur commun aux onglets Running et Hyrox : données, calculs, dessins et lecture de Nolio
'use strict';
let dashActif = null; // l'onglet affiché
function creerDash() {
  const loaders = {}, calcs = {}, draws = {}, hooks = [];
  let params = {}, rows = {}, memo = {}, racine = null;
  const dessinerUn = (nom, el) => { try { draws[nom](el); } catch (e) { console.error(nom, e); } };
  const dash = {
    colors: ['var(--run)', 'var(--sta)', 'var(--tiers)'],
    params: () => params,
    setParams(p) { params = { ...params, ...p }; memo = {}; dash.dessiner(); },
    loader(id, d) { loaders[id] = d.fn; },
    calc(id, d) { calcs[id] = d; },
    onData(fn) { hooks.push(fn); },
    // Une donnée chargée passe avant un calcul du même nom : la page d'un athlète reçoit les résultats déjà calculés
    data(id) {
      if (rows[id] !== undefined) return { status: 'ok', data: rows[id] };
      if (memo[id]) return memo[id];
      const c = calcs[id];
      if (!c) return { status: 'missing', data: [] };
      const entrees = c.inputs.map((i) => dash.data(i));
      let r;
      if (entrees.some((e) => e.status !== 'ok')) r = { status: 'missing', data: [] };
      else try { r = { status: 'ok', data: c.fn(...entrees.map((e) => e.data)) }; } catch (e) { console.error(id, e); r = { status: 'error', data: [] }; }
      memo[id] = r;
      return r;
    },
    draw(nom, fn) { if (fn) draws[nom] = fn; else if (racine) racine.querySelectorAll(`[data-draw='${nom}']`).forEach((el) => dessinerUn(nom, el)); },
    dessiner() {
      if (!racine) return;
      racine.querySelectorAll('[data-draw]').forEach((el) => { const n = el.getAttribute('data-draw'); if (draws[n]) dessinerUn(n, el); });
      hooks.forEach((f) => { try { f(racine); } catch (e) { console.error(e); } });
    },
    charger(r, p) { rows = r || {}; params = p || {}; memo = {}; },
    // Met de côté le labo affiché pendant qu'on en calcule un autre ; la fonction rendue le remet en place
    garder() { const s = [rows, params, memo]; return () => { [rows, params, memo] = s; }; },
    monter(el) {
      racine = el; dashActif = dash;
      el.querySelectorAll('[data-swatch]').forEach((s) => { s.style.background = dash.colors[Number(s.getAttribute('data-swatch'))]; });
      el.querySelectorAll('[data-swatch-line]').forEach((s) => { s.style.borderTopColor = dash.colors[Number(s.getAttribute('data-swatch-line'))]; });
      dash.dessiner();
    },
    demonter() { racine = null; },
    lire: (id, x) => loaders[id](x),
  };
  return dash;
}

// Dates des requêtes, dans le fuseau du lecteur
function datesNolio(id) {
  const pad = (n) => String(n).padStart(2, '0'), now = new Date();
  const back = (n) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  return { athlete: id, today: back(0), d14: back(13), d28: back(27), d56: back(55), d84: back(83), d90: back(89), d112: back(111), d168: back(167), d182: back(181), d365: back(364), dfut: back(-365) };
}
// Remplace les {{dates}} et retire l'athlète vide (= toi)
function remplir(x, p) {
  if (typeof x === 'string') return x.replace(/\{\{(\w+)\}\}/g, (_, k) => p[k] ?? '');
  if (Array.isArray(x)) return x.map((v) => remplir(v, p));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, remplir(v, p)]).filter(([k, v]) => !(k === 'athlete' && !v)));
  return x;
}
// Tri des sorties enregistrées en course qui n'en sont pas : Hyrox (jour de course ou de séance prévue) et marche ou trek
const TRI_VIDE = { ok: false, tri: new Map(), ecarte: () => false };
async function trierSorties(appel, id, datesOfficielles) {
  const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
  const ROUTE = 'spt_kNYHjuEzDJRiYCX', TAPIS = 'spt_MN7QZspJBLkSzwy', TRAIL = 'spt_YprHS7jgV5vdsz0';
  const COURSE = new Set([ROUTE, TAPIS, TRAIL]), HYROX = 'spt_TBm3cSxOqH6FbkP', CROSSFIT = 'spt_9FIqze2P6j9a7pf';
  const GENERIQUE = /^\s*(course( à pied| a pied)?( - tapis)?|course sur tapis|tapis|running|run|treadmill( running)?)\s*$/i;
  const pad = (n) => String(n).padStart(2, '0');
  const jour = (n) => { const a = new Date(), d = new Date(a.getFullYear(), a.getMonth(), a.getDate() - n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const qui = id ? { athlete: id } : {};
  const tout = async (path, params) => {
    let items = [], suite = {}, more = true;
    for (let k = 0; more && k < 12; k += 1) {
      const a = await appel('nolio_api_read', { path, params: { ...qui, ...params, limit: 100, ...suite } });
      const lot = (a && a.data && a.data.data) || [];
      items = items.concat(lot);
      more = !!(a && a.data && a.data.has_more) && lot.length > 0;
      if (more) suite = { starting_after: lot[lot.length - 1].id };
    }
    return items;
  };
  // 18 mois : une course d'il y a un an est testée sur les 24 semaines qui la précèdent
  const periode = { date_from: jour(540), date_to: jour(0) };
  const [reel, prevus, objectifs, courues] = await Promise.all([
    tout('real/trainings/', { ...periode, fields: 'id,name,date_start,sport,duration,distance,elevation_gain,planned' }),
    tout('planned/trainings/', { ...periode, fields: 'id,date_start,sport' }),
    tout('planned/competitions/', { fields: 'id,name,date_start,sport' }),
    tout('real/competitions/', { fields: 'id,name,date_start,sport' }),
  ]);
  const estHx = (sp) => sp === HYROX || sp === CROSSFIT;
  const joursCourseHx = new Set(datesOfficielles || []);
  for (const c of objectifs.concat(courues)) if (c.sport === HYROX || /hyrox/i.test(T(c.name) || '')) joursCourseHx.add(c.date_start);
  const prevuHx = new Set(prevus.filter((p) => estHx(p.sport)).map((p) => p.id));
  const jourHx = new Set(prevus.filter((p) => estHx(p.sport)).map((p) => p.date_start));
  const jourCourse = new Set(prevus.filter((p) => COURSE.has(p.sport)).map((p) => p.date_start));
  const tri = new Map(), connus = new Set();
  for (const r of reel) {
    connus.add(r.id);
    if (!COURSE.has(r.sport)) continue;
    if (r.planned) { if (prevuHx.has(r.planned)) tri.set(r.id, 'hyrox'); continue; }
    const nom = String(T(r.name) || ''), sansNom = GENERIQUE.test(nom), j = r.date_start;
    if (/^\s*hyrox\b/i.test(nom) || (joursCourseHx.has(j) && (sansNom || !jourCourse.has(j))) || (sansNom && jourHx.has(j) && !jourCourse.has(j))) { tri.set(r.id, 'hyrox'); continue; }
    // Marche ou trek : une demi-heure ou plus, à plus de 11 min par km-effort (1 km ou 100 m de D+)
    const s = r.duration && r.duration.value, km = r.distance && r.distance.value, dplus = (r.elevation_gain && r.elevation_gain.value) || 0;
    if (r.sport !== TAPIS && s >= 1800 && km >= 1 && s / (km + dplus / 100) > 660) tri.set(r.id, 'marche');
  }
  return {
    ok: true, tri,
    // Un passage chronométré pendant un Hyrox ou un trek ne compte pas ; une compétition de course compte toujours
    ecarte: (rid, date) => tri.has(rid) || (!connus.has(rid) && joursCourseHx.has(date) && !/^cmp_/.test(rid || '')),
  };
}
// Records Nolio : le meilleur passage de chaque durée ou distance, une fois les Hyrox et les treks écartés
function meilleursPassages(lignes, ctx) {
  const m = new Map();
  for (const r of lignes || []) {
    if ((ctx || TRI_VIDE).ecarte(r.training_id, r.date)) continue;
    const k = `${r.record_type || ''}|${r.inner_val}`, b = m.get(k);
    if (!b || Number(r.value) < Number(b.value)) m.set(k, r);
  }
  return [...m.values()];
}
// Lit toutes les sources d'un onglet, quatre à la fois ; une source en échec est signalée sans bloquer les autres
async function lireSources(dash, sources, p, appel, avance, ctx = TRI_VIDE) {
  const rows = {}, manques = [], file = Object.entries(sources);
  const ouvrier = async () => {
    while (file.length) {
      const [id, s] = file.shift();
      try { const args = remplir(s.args, p); rows[id] = (await dash.lire(id, { answer: await appel(s.tool, args), call: (t, a) => appel(t, remplir(a, p)).catch((e) => ({ ok: false, error: e?.message })), args, ctx })).rows; }
      catch (e) { console.error(id, e); manques.push(id); }
      avance();
    }
  };
  await Promise.all([1, 2, 3, 4].map(ouvrier));
  return { rows, manques };
}

// Outils partagés par les dessins
(function () {
  const fr = d3.timeFormatLocale({
    dateTime: '%A %e %B %Y à %X', date: '%d/%m/%Y', time: '%H:%M:%S', periods: ['', ''],
    days: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
    shortDays: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
    months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    shortMonths: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  });
  const lab = {};
  lab.parse = d3.utcParse('%Y-%m-%d');
  lab.fd = fr.utcFormat('%e %b');
  lab.fdy = fr.utcFormat('%e %b %Y');
  lab.fm = fr.utcFormat('%b');
  lab.fmy = fr.utcFormat('%b %y');
  lab.n = (x, d = 0) => (x == null || Number.isNaN(x) ? '—' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
  lab.pace = (s) => { if (s == null || !isFinite(s)) return '—'; s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  lab.dur = (s) => {
    if (s == null || !isFinite(s)) return '—';
    s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? `${h}h${String(m).padStart(2, '0')}'${String(x).padStart(2, '0')}` : `${m}'${String(x).padStart(2, '0')}`;
  };
  lab.durShort = (s) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${lab.n(s / 3600, s % 3600 ? 1 : 0)} h`);

  // État d'une ou plusieurs sources : 'ok', 'loading', 'error' ou 'wait'
  lab.state = (...ids) => {
    const st = ids.map((id) => dashActif.data(id).status);
    if (st.every((s) => s === 'ok')) return 'ok';
    if (st.some((s) => s === 'error' || s === 'missing')) return 'error';
    if (st.some((s) => s === 'loading')) return 'loading';
    return 'wait';
  };
  // Prépare un bloc de dessin selon l'état ; renvoie true si on peut dessiner
  lab.ready = (el, ...ids) => {
    const s = lab.state(...ids);
    if (s === 'ok') { el.classList.remove('dash-skeleton'); return true; }
    if (s === 'loading') { el.replaceChildren(); el.classList.add('dash-skeleton'); return false; }
    el.classList.remove('dash-skeleton');
    const p = document.createElement('p');
    p.className = 'lab-empty';
    p.textContent = s === 'error' ? 'Ces données n’ont pas pu être chargées depuis Nolio.' : '—';
    el.replaceChildren(p);
    return false;
  };
  lab.empty = (el, text) => {
    const p = document.createElement('p'); p.className = 'lab-empty'; p.textContent = text; el.replaceChildren(p);
  };
  // Cadre SVG à la largeur du bloc
  lab.frame = (el, { h = 240, ml = 40, mr = 14, mt = 12, mb = 26, label = '' } = {}) => {
    el.replaceChildren();
    const w = Math.max(240, Math.floor(el.clientWidth || 320));
    const svg = d3.select(el).append('svg').attr('width', w).attr('height', h)
      .attr('role', 'img').attr('aria-label', label).attr('class', 'lab-svg');
    const g = svg.append('g').attr('transform', `translate(${ml},${mt})`);
    return { svg, g, w, h, ml, mt, iw: w - ml - mr, ih: h - mt - mb };
  };
  // Infobulle gardée dans le bloc
  lab.tip = (el) => {
    const t = document.createElement('div');
    t.className = 'lab-tip'; t.hidden = true; el.appendChild(t);
    return {
      show(lines, x, y) {
        t.replaceChildren(...lines.map((s, i) => { const d = document.createElement('div'); d.textContent = s; if (i === 0) d.className = 'lab-tip-h'; return d; }));
        t.hidden = false;
        const W = el.clientWidth, tw = t.offsetWidth, th = t.offsetHeight;
        let left = x + 14; if (left + tw > W) left = x - tw - 14; if (left < 0) left = Math.max(0, W - tw);
        let top = y - th / 2; if (top < 0) top = 0;
        t.style.left = `${left}px`; t.style.top = `${top}px`;
      },
      hide() { t.hidden = true; },
    };
  };
  lab.axisY = (g, scale, iw, fmt, ticks = 4) => {
    const a = g.append('g').attr('class', 'lab-axis').call(d3.axisLeft(scale).ticks(ticks).tickSize(-iw).tickFormat(fmt));
    a.select('.domain').remove();
    a.selectAll('.tick line').attr('class', 'lab-grid');
    return a;
  };
  lab.axisX = (g, scale, ih, fmt, ticks) => {
    const a = g.append('g').attr('class', 'lab-axis').attr('transform', `translate(0,${ih})`)
      .call(d3.axisBottom(scale).ticks(ticks).tickSizeOuter(0).tickFormat(fmt));
    return a;
  };
  // Temps : '5:30', '5'30', '1:25:06' ou '85' (minutes) -> secondes
  lab.lireTemps = (txt) => {
    if (txt == null) return null;
    const q = String.fromCharCode(34);
    const t = String(txt).trim().split(q).join('').replace(/[’']/g, ':').replace(',', '.');
    if (!t) return null;
    const p = t.split(':').map((x) => x.trim()).filter((x) => x !== '');
    if (!p.length || p.some((x) => !/^[0-9]+([.][0-9]+)?$/.test(x))) return NaN;
    const n = p.map(Number);
    if (n.length === 1) return Math.round(n[0] * 60);
    if (n.length === 2) return Math.round(n[0] * 60 + n[1]);
    return Math.round(n[0] * 3600 + n[1] * 60 + n[2]);
  };
  lab.mmss = (s) => { if (s == null || !isFinite(s)) return ''; s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  window.lab = lab;
})();

