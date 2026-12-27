// Onglet Running : repris du dashboard « Mon labo running »
'use strict';
const RUN_SOURCES = {
 "charge": {
  "tool": "get_training_load",
  "args": {
   "athlete": "{{athlete}}",
   "date_from": "{{d365}}",
   "date_to": "{{today}}",
   "mode": "real"
  }
 },
 "seances": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d182}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance,elevation_gain,load,debrief.rpe",
    "limit": 100
   },
   "path": "real/trainings/"
  }
 },
 "courses": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d365}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance,elevation_gain,load,debrief.rpe",
    "limit": 100
   },
   "path": "real/competitions/"
  }
 },
 "efforts": {
  "tool": "get_records",
  "args": {
   "athlete": "{{athlete}}",
   "axis": "time",
   "category": "par",
   "date_from": "{{d168}}",
   "date_to": "{{today}}",
   "sports": [
    "spt_kNYHjuEzDJRiYCX"
   ],
   "top": 10,
   "windows": [
    60,
    120,
    180,
    300,
    360,
    600,
    720,
    1200,
    1800,
    3600
   ]
  }
 },
 "vit8": {
  "tool": "get_records",
  "args": {
   "athlete": "{{athlete}}",
   "axis": "time",
   "category": "par",
   "date_from": "{{d56}}",
   "date_to": "{{today}}",
   "sports": [
    "spt_kNYHjuEzDJRiYCX"
   ],
   "top": 10,
   "windows": [
    60,
    180,
    300
   ]
  }
 },
 "vfc": {
  "tool": "list_metric_values",
  "args": {
   "athlete": "{{athlete}}",
   "date_from": "{{d90}}",
   "date_to": "{{today}}",
   "limit": 100,
   "metric": "mti_O9ozQaDoFSQHtIB"
  }
 },
 "fcr": {
  "tool": "list_metric_values",
  "args": {
   "athlete": "{{athlete}}",
   "date_from": "{{d90}}",
   "date_to": "{{today}}",
   "limit": 100,
   "metric": "mti_rmyBEtmSf3yaZ2A"
  }
 },
 "vma": {
  "tool": "list_metric_values",
  "args": {
   "athlete": "{{athlete}}",
   "limit": 5,
   "metric": "mti_WvZnNqGcSt3UaRL"
  }
 },
 "zones4": {
  "tool": "get_stats_chart",
  "args": {
   "athlete": "{{athlete}}",
   "chart": "zones_duration_pace",
   "date_from": "{{d28}}",
   "date_to": "{{today}}"
  }
 },
 "zones12": {
  "tool": "get_stats_chart",
  "args": {
   "athlete": "{{athlete}}",
   "chart": "zones_duration_pace",
   "date_from": "{{d84}}",
   "date_to": "{{today}}"
  }
 },
 "historique": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d365}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance",
    "limit": 100
   },
   "path": "real/trainings/"
  }
 },
 "vallons": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d365}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance,elevation_gain",
    "limit": 100
   },
   "path": "real/trainings/"
  }
 },
 "vo2max": {
  "tool": "list_metric_values",
  "args": {
   "athlete": "{{athlete}}",
   "metric": "mti_nVHlFsVMQ95bYkx",
   "date_from": "{{d182}}",
   "limit": 100
  }
 },
 "prevues": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d14}}",
    "date_to": "{{today}}",
    "fields": "id,date_start,name,sport",
    "limit": 100
   },
   "path": "planned/trainings/"
  }
 },
 "tests_nolio": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "q": "Test Vc",
    "limit": 20
   },
   "path": "metrics/items/"
  }
 },
 "cles": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d112}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance",
    "limit": 100
   },
   "path": "real/trainings/"
  }
 },
 "flux": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d112}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance",
    "limit": 100
   },
   "path": "real/trainings/"
  }
 }
};

const dashRun = creerDash();
(function (dash) {
// ---------- Lecture des réponses Nolio ----------

dash.loader('charge', {
  fn: ({ answer }) => {
    if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
    const rows = (answer.data && answer.data.data) || [];
    return {
      columns: ['date', 'fitness', 'fatigue', 'forme', 'charge'],
      rows: rows.map((r) => ({ date: r.date, fitness: r.fitness, fatigue: r.fatigue, forme: r.form, charge: r.load })),
    };
  },
});

// Séances et compétitions : une ligne par activité, toutes les pages lues
const labActivites = async ({ answer, call, args, ctx = TRI_VIDE }) => {
  const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
  const fail = (a) => { if (!a || a.ok === false) throw new Error((a && (a.error?.message || a.error || a.message)) || 'Réponse Nolio invalide'); };
  const SPORTS = {
    spt_kNYHjuEzDJRiYCX: ['Course à pied', 'Course'], spt_MN7QZspJBLkSzwy: ['Tapis', 'Course'], spt_YprHS7jgV5vdsz0: ['Trail', 'Course'],
    spt_l5JdauYgoPxMr3b: ['Renforcement', 'Renfo / Hyrox'], spt_vxmhSsLPpMbXD21: ['Musculation', 'Renfo / Hyrox'],
    spt_TBm3cSxOqH6FbkP: ['Hyrox', 'Renfo / Hyrox'], spt_9FIqze2P6j9a7pf: ['Crossfit', 'Renfo / Hyrox'],
    spt_dYV81BaVEnuwjh6: ['Ski Erg', 'Renfo / Hyrox'], spt_F4dGBUhCPwm4igv: ['Aviron indoor', 'Renfo / Hyrox'],
    spt_wSAjGr1yXKlkEVU: ['Home trainer', 'Autre'], spt_B41yRYTUXKNmWr8: ['Vélo route', 'Autre'], spt_jOetU543JVoHN6Q: ['VTT', 'Autre'],
    spt_VFbyK9MZJskA3oP: ['Elliptique', 'Autre'], spt_uS2L2ObBtjJyq6Z: ['Marche', 'Autre'], spt_H5vx5Of2XbeazSo: ['Randonnée', 'Autre'],
    spt_dP81BaVEnuwjh6X: ['Natation', 'Autre'], spt_a6Xa9wfD758iGSE: ['Yoga', 'Autre'], spt_e6h1cJmXxAHDEBF: ['Étirements', 'Autre'],
  };
  fail(answer);
  let items = [...((answer.data && answer.data.data) || [])];
  let more = !!(answer.data && answer.data.has_more);
  let pages = 0;
  while (more && items.length && pages < 8) {
    pages += 1;
    const next = await call('nolio_api_read', { path: args.path, params: { ...args.params, starting_after: items[items.length - 1].id } });
    fail(next);
    items = items.concat((next.data && next.data.data) || []);
    more = !!(next.data && next.data.has_more);
  }
  const competition = String(args.path).includes('competitions');
  const rows = items.map((r) => {
    // Un trek enregistré en course est rangé en marche ; les km courus dans un Hyrox restent dans le volume
    const s = ctx.tri.get(r.id) === 'marche' ? ['Marche', 'Autre'] : SPORTS[r.sport] || ['Autre', 'Autre'];
    const dur =r.duration && r.duration.value != null ? r.duration.value : null;
    const km = r.distance && r.distance.value != null ? r.distance.value : null;
    return {
      id: r.id, date: r.date_start, seance: T(r.name), sport: s[0], categorie: s[1],
      type: competition ? 'Compétition' : 'Séance',
      duree_s: dur, km: km != null ? Math.round(km * 100) / 100 : null,
      dplus: r.elevation_gain && r.elevation_gain.value != null ? r.elevation_gain.value : null,
      charge: r.load && r.load.coggan != null ? Math.round(r.load.coggan) : null,
      rpe: r.debrief && r.debrief.rpe != null ? r.debrief.rpe : null,
    };
  });
  return { columns: ['id', 'date', 'seance', 'sport', 'categorie', 'type', 'duree_s', 'km', 'dplus', 'charge', 'rpe'], rows, truncated: more };
};
dash.loader('seances', { description: 'Une ligne par séance réalisée (toutes les pages de Nolio), avec le sport ramené à Course, Renfo / Hyrox ou Autre.', fn: labActivites });
dash.loader('courses', { description: 'Une ligne par compétition courue, avec le sport ramené à Course, Renfo / Hyrox ou Autre.', fn: labActivites });

// Records (meilleure allure ou vitesse ascensionnelle sur une durée ou une distance)
const labRecords = ({ answer, ctx }) => {
  const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
  if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
  const rows = meilleursPassages(answer.data && answer.data.data, ctx).map((r) => ({
    fenetre: r.inner_val, type: r.record_type, valeur: r.value, unite: T(r.unit), date: r.date, seance: T(r.training_name), id: r.training_id,
  }));
  return { columns: ['fenetre', 'type', 'valeur', 'unite', 'date', 'seance', 'id'], rows };
};
dash.loader('efforts', { description: 'Meilleures allures par durée sur les 24 dernières semaines, une ligne par durée.', fn: labRecords });

// Temps par zone d'allure (les 12 zones Nolio, dans l'ordre)
const labZones = ({ answer }) => {
  const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
  if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
  const d = (answer.data && answer.data.data) || {};
  return { columns: ['ordre', 'zone', 'secondes'], rows: (d.rows || []).map((r, i) => ({ ordre: i + 1, zone: T(r.label), secondes: r.value })) };
};
dash.loader('zones4', { description: 'Secondes passées dans chaque zone d’allure sur 4 semaines.', fn: labZones });
dash.loader('zones12', { description: 'Secondes passées dans chaque zone d’allure sur 12 semaines.', fn: labZones });

// Valeurs quotidiennes d'une métrique (VFC, FC repos)
const labMetrique = ({ answer }) => {
  if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
  const rows = ((answer.data && answer.data.data) || []).map((r) => ({ date: r.date_start, valeur: r.value }));
  return { columns: ['date', 'valeur'], rows };
};
dash.loader('vfc', { description: 'VFC (RMSSD) de chaque matin, une ligne par jour.', fn: labMetrique });
dash.loader('fcr', { description: 'FC de repos de chaque jour, une ligne par jour.', fn: labMetrique });

// Courbes FC et vitesse des 30 dernières sorties de course (≥ 20 min, 16 semaines), sans les Hyrox ni les treks
dash.loader('flux', {
  fn: async ({ answer, call, args, ctx = TRI_VIDE }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    const fail = (a) => { if (!a || a.ok === false) throw new Error((a && (a.error?.message || a.error || a.message)) || 'Réponse Nolio invalide'); };
    const RUN = new Set(['spt_kNYHjuEzDJRiYCX', 'spt_YprHS7jgV5vdsz0']);
    const qui = args.params && args.params.athlete ? { athlete: args.params.athlete } : {};
    fail(answer);
    let items = [...((answer.data && answer.data.data) || [])];
    let more = !!(answer.data && answer.data.has_more);
    let pages = 0;
    while (more && items.length && pages < 4) {
      pages += 1;
      const next = await call('nolio_api_read', { path: args.path, params: { ...args.params, starting_after: items[items.length - 1].id } });
      fail(next);
      items = items.concat((next.data && next.data.data) || []);
      more = !!(next.data && next.data.has_more);
    }
    const runs = items.filter((r) => RUN.has(r.sport) && !ctx.tri.has(r.id) && r.duration && r.duration.value >= 1200).slice(0, 30);
    const out = [];
    for (let i = 0; i < runs.length; i += 5) {
      const lot = runs.slice(i, i + 5);
      const res = await Promise.all(lot.map((r) => call('get_training', { id: r.id, ...qui, streams: ['heartrate', 'pace'], max_points: 240 })));
      res.forEach((g, j) => {
        const r = lot[j];
        const s = g && g.streams;
        if (!g || g.ok === false || !s || !s.available || !s.time) return;
        for (let k = 0; k < s.time.length; k += 1) {
          out.push({
            id: r.id, date: r.date_start, seance: T(r.name), duree_s: r.duration.value,
            km: r.distance && r.distance.value != null ? r.distance.value : null,
            t: s.time[k], fc: s.heartrate ? s.heartrate[k] : null, v: s.pace ? s.pace[k] : null,
          });
        }
      });
    }
    return { columns: ['id', 'date', 'seance', 'duree_s', 'km', 't', 'fc', 'v'], rows: out };
  },
});

// VO2max estimée par la montre et envoyée à Nolio (Garmin par exemple) : sa tendance dit si la forme progresse
dash.loader('vo2max', {
  fn: async ({ answer, call, args }) => {
    if (!answer || answer.ok === false) return { columns: ['date', 'valeur'], rows: [] }; // facultatif
    let items = [...((answer.data && answer.data.data) || [])], more = !!(answer.data && answer.data.has_more), pages = 0;
    while (more && items.length && pages < 2) {
      pages += 1;
      const next = await call('list_metric_values', { ...args, starting_after: items[items.length - 1].id }).catch(() => null);
      if (!next || next.ok === false) break;
      items = items.concat((next.data && next.data.data) || []);
      more = !!(next.data && next.data.has_more);
    }
    const rows = items.filter((r) => r.value != null).map((r) => ({ date: r.date_start, valeur: Number(r.value) }));
    return { columns: ['date', 'valeur'], rows };
  },
});

// Séances prévues des 14 derniers jours : pour repérer celles qui n'ont pas été faites
dash.loader('prevues', {
  fn: ({ answer }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    if (!answer || answer.ok === false) return { columns: ['id', 'date', 'seance', 'sport'], rows: [] }; // facultatif
    const rows = ((answer.data && answer.data.data) || []).map((r) => ({ id: r.id, date: r.date_start, seance: T(r.name), sport: r.sport }));
    return { columns: ['id', 'date', 'seance', 'sport'], rows };
  },
});

// Tests 3′ / 12′ saisis dans Nolio : deux métriques du coach, « Test Vc 3 min » et « Test Vc 12 min » (en mètres),
// appariées par date
dash.loader('tests_nolio', {
  fn: async ({ answer, call, args }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    // Source facultative : si Nolio refuse, on fait sans (le test de l'Espace coach et les efforts suffisent)
    const vide = { columns: ['date', 'd3', 'd12', 'source'], rows: [] };
    if (!answer || answer.ok === false) return vide;
    // Les métriques du coach : un athlète pas encore inscrit ne les voit pas dans sa liste, on relit donc aussi celle du coach
    const coach = await call('nolio_api_read', { path: 'metrics/items/', params: { q: 'Test Vc', limit: 20 } });
    const brut = [...((answer.data && answer.data.data) || []), ...((coach && coach.ok !== false && coach.data && coach.data.data) || [])];
    const items = [...new Map(brut.map((m) => [m.id, { id: m.id, nom: String(T(m.name) || '') }])).values()];
    const trouve = (re) => items.find((m) => /test\s*vc/i.test(m.nom) && re.test(m.nom));
    const m3 = trouve(/(^|\D)3\s*(min|mn|′|')/i), m12 = trouve(/12\s*(min|mn|′|')/i);
    if (!m3 || !m12) return { columns: ['date', 'd3', 'd12', 'source'], rows: [] };
    const qui = args.params && args.params.athlete ? { athlete: args.params.athlete } : {};
    const lire = async (item) => {
      const r = await call('nolio_api_read', { path: 'metrics/values/', params: { ...qui, item, limit: 100 } });
      if (!r || r.ok === false) throw new Error((r && (r.error?.message || r.error)) || 'Réponse Nolio invalide');
      return ((r.data && r.data.data) || []).filter((v) => v.value != null).map((v) => ({ date: v.date_start, m: Number(v.value) }));
    };
    let v3, v12;
    try { v3 = await lire(m3.id); v12 = await lire(m12.id); } catch (e) { return vide; }
    const rows = v3.map((a) => { const b = v12.find((x) => x.date === a.date); return b ? { date: a.date, d3: Math.round(a.m), d12: Math.round(b.m), source: 'nolio' } : null; })
      .filter((x) => x && x.d3 >= 400 && x.d3 <= 1300 && x.d12 >= 1500 && x.d12 <= 4800 && x.d12 / 720 < x.d3 / 180);
    return { columns: ['date', 'd3', 'd12', 'source'], rows };
  },
});

// Séances clés : la plus récente des 16 semaines pour chaque allure spécifique (AS10, allure semi, allure marathon…),
// lue tour par tour : les répétitions sont les tours les plus rapides qui totalisent au moins 6 minutes
const LAB_CLES = [
  [1500, /\bas\s*1\s?500\b|allure\s*(sp[ée]cifique\s*)?1\s?500\b/i],
  [3000, /\bas\s*3\s?(000|k|km)\b|allure\s*(sp[ée]cifique\s*)?3\s?(000|k|km)\b/i],
  [5000, /\bas\s*5\s?(k|km)?\b|allure\s*(sp[ée]cifique\s*)?5\s?(k|km)\b/i],
  [10000, /\bas\s*10\s?(k|km)?\b|allure\s*(sp[ée]cifique\s*)?10\s?(k|km)\b/i],
  [21097, /\bas\s*(21|semi)\b|allure\s*(sp[ée]cifique\s*)?(semi|21\b)/i],
  [42195, /\bas\s*(42|marathon|mara)\b|allure\s*(sp[ée]cifique\s*)?(marathon|mara\b|42\b)/i],
];
const labRepetitions = (laps) => {
  const L = (laps || []).map((l, i) => ({ i, s: Number(l.duration) || 0, m: Number(l.distance) || 0 })).filter((l) => l.s > 0);
  const cands = L.filter((l) => l.s >= 60 && l.m >= 100).map((l) => ({ ...l, p: (l.s / l.m) * 1000 })).sort((a, b) => a.p - b.p);
  for (const c of cands) {
    const bloc = cands.filter((x) => x.p >= c.p && x.p <= c.p * 1.06);
    const s = bloc.reduce((a, x) => a + x.s, 0);
    if (s < 360) continue;
    const ids = new Set(bloc.map((x) => x.i)), lo = Math.min(...ids), hi = Math.max(...ids);
    const m = bloc.reduce((a, x) => a + x.m, 0);
    const recup = L.filter((l) => l.i > lo && l.i < hi && !ids.has(l.i)).reduce((a, l) => a + l.s, 0);
    return { reps: bloc.length, effort_s: s, effort_m: m, allure_s: (s / m) * 1000, recup_s: recup };
  }
  return null;
};
dash.loader('cles', {
  fn: async ({ answer, call, args, ctx = TRI_VIDE }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    const RUN = new Set(['spt_kNYHjuEzDJRiYCX', 'spt_YprHS7jgV5vdsz0', 'spt_MN7QZspJBLkSzwy']);
    const qui = args.params && args.params.athlete ? { athlete: args.params.athlete } : {};
    const vide = { columns: ['d', 'id', 'date', 'seance', 'reps', 'effort_s', 'effort_m', 'allure_s', 'recup_s'], rows: [] };
    if (!answer || answer.ok === false) return vide; // facultatif : sans liste, pas de colonne Séances
    let items = [...((answer.data && answer.data.data) || [])];
    let more = !!(answer.data && answer.data.has_more);
    let pages = 0;
    while (more && items.length && pages < 4) {
      pages += 1;
      const next = await call('nolio_api_read', { path: args.path, params: { ...args.params, starting_after: items[items.length - 1].id } });
      if (!next || next.ok === false) break;
      items = items.concat((next.data && next.data.data) || []);
      more = !!(next.data && next.data.has_more);
    }
    const runs = items.filter((r) => RUN.has(r.sport) && !ctx.tri.has(r.id)).sort((a, b) => (a.date_start < b.date_start ? 1 : -1));
    const rows = [];
    // Jusqu'à 4 séances exploitables par distance (la plus récente sert à la colonne Séances, les autres à la courbe),
    // 16 lectures au plus en tout
    let lectures = 0;
    for (const [d, re] of LAB_CLES) {
      let pris = 0;
      for (const r of runs.filter((x) => re.test(T(x.name) || '')).slice(0, 6)) {
        if (pris >= 4 || lectures >= 16) break;
        lectures += 1;
        let g = null;
        try { g = await call('get_training', { id: r.id, ...qui, laps: true }); } catch (e) { g = null; }
        const rep = g && g.ok !== false ? labRepetitions(g.laps) : null;
        if (!rep) continue;
        rows.push({ d, id: r.id, date: r.date_start, seance: T(r.name), ...rep });
        pris += 1;
      }
    }
    return { columns: ['d', 'id', 'date', 'seance', 'reps', 'effort_s', 'effort_m', 'allure_s', 'recup_s'], rows };
  },
});

dash.loader('vit8', { description: 'Meilleures allures sur 1, 3 et 5 minutes des 8 dernières semaines.', fn: labRecords });
dash.loader('vma', { description: 'La VMA enregistrée dans Nolio, la plus récente en premier.', fn: labMetrique });

// Les 5 sorties les plus vallonnées de l'année : courbes d'altitude pour la montée et la descente
dash.loader('vallons', {
  fn: async ({ answer, call, args, ctx = TRI_VIDE }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    const fail = (a) => { if (!a || a.ok === false) throw new Error((a && (a.error?.message || a.error || a.message)) || 'Réponse Nolio invalide'); };
    const RUN = new Set(['spt_kNYHjuEzDJRiYCX', 'spt_YprHS7jgV5vdsz0']);
    const qui = args.params && args.params.athlete ? { athlete: args.params.athlete } : {};
    fail(answer);
    let items = [...((answer.data && answer.data.data) || [])];
    let more = !!(answer.data && answer.data.has_more);
    let pages = 0;
    while (more && items.length && pages < 8) {
      pages += 1;
      const next = await call('nolio_api_read', { path: args.path, params: { ...args.params, starting_after: items[items.length - 1].id } });
      fail(next);
      items = items.concat((next.data && next.data.data) || []);
      more = !!(next.data && next.data.has_more);
    }
    const dplus = (r) => (r.elevation_gain && r.elevation_gain.value != null ? r.elevation_gain.value : 0);
    const top = items.filter((r) => RUN.has(r.sport) && !ctx.tri.has(r.id) && dplus(r) >= 80).sort((a, b) => dplus(b) - dplus(a)).slice(0, 5);
    const res = await Promise.all(top.map((r) => call('get_training', { id: r.id, ...qui, streams: ['altitude', 'pace'], max_points: 300 })));
    const out = [];
    res.forEach((g, j) => {
      const r = top[j];
      const s = g && g.streams;
      if (!g || g.ok === false || !s || !s.available || !s.time || !s.altitude) return;
      for (let k = 0; k < s.time.length; k += 1) {
        out.push({ id: r.id, date: r.date_start, seance: T(r.name), dplus: dplus(r), duree_s: r.duration ? r.duration.value : null, t: s.time[k], alt: s.altitude[k], v: s.pace ? s.pace[k] : null });
      }
    });
    return { columns: ['id', 'date', 'seance', 'dplus', 'duree_s', 't', 'alt', 'v'], rows: out, truncated: more };
  },
});

// ---------- Calculs ----------

dash.calc('qui', {
  inputs: ['roster'],
  fn: (roster) => {
    const id = dash.params().athlete || '';
    const a = roster.find((r) => r.id === id);
    return [{ id, nom: a ? a.nom : 'Athlète' }];
  },
});

dash.calc('etat', {
  inputs: ['charge', 'vfc', 'fcr'],
  fn: (charge, vfc, fcr) => {
    const asc = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
    const sign = (x) => (x > 0 ? `+${x}` : `${x}`);
    const c = [...charge].sort(asc);
    if (!c.length) return [];
    const last = c[c.length - 1];
    const prev = c[Math.max(0, c.length - 29)];
    const tsb = Math.round(last.forme), ctl = Math.round(last.fitness), atl = Math.round(last.fatigue);
    const dctl = Math.round(last.fitness - prev.fitness);
    const etat = tsb > 20 ? 'très reposé, attention au désentraînement' : tsb > 5 ? 'frais' : tsb >= -10 ? 'équilibré' : tsb >= -30 ? 'en charge' : 'en surcharge';
    const row = {
      date: last.date, ctl, atl, tsb, tsb_txt: sign(tsb), ctl_delta: dctl, ctl_delta_txt: dctl ? sign(dctl) : 'stable',
      ctl_ton: dctl > 0 ? 'ok' : dctl < 0 ? 'warn' : '', etat,
      tsb_ton: tsb < -30 ? 'bad' : tsb < -10 ? 'warn' : 'ok',
      vfc_jour: null, vfc_7: null, vfc_base: null, vfc_norme: null, vfc_statut: null, vfc_ton: null,
      fcr_jour: null, fcr_7: null, fcr_base: null, fcr_delta_txt: null, fcr_ton: null,
    };
    const v = vfc.filter((r) => r.valeur != null).sort(asc);
    if (v.length >= 14) {
      const v7 = v.slice(-7).map((r) => r.valeur), base = v.slice(-67, -7).map((r) => r.valeur);
      const m7 = mean(v7), mb = mean(base), s = sd(base);
      row.vfc_jour = Math.round(v[v.length - 1].valeur);
      row.vfc_7 = Math.round(m7);
      row.vfc_base = Math.round(mb);
      row.vfc_norme = `${Math.round(mb - s)}–${Math.round(mb + s)} ms`;
      row.vfc_statut = m7 > mb + s ? 'au-dessus de la norme' : m7 < mb - s ? 'sous la norme' : 'dans la norme';
      row.vfc_ton = m7 < mb - s ? 'warn' : 'ok';
    }
    const f = fcr.filter((r) => r.valeur != null).sort(asc);
    if (f.length >= 14) {
      const f7 = mean(f.slice(-7).map((r) => r.valeur)), fb = mean(f.slice(-67, -7).map((r) => r.valeur));
      row.fcr_jour = Math.round(f[f.length - 1].valeur);
      row.fcr_7 = Math.round(f7);
      row.fcr_base = Math.round(fb);
      const d = Math.round((f7 - fb) * 10) / 10;
      row.fcr_delta_txt = `${d > 0 ? '+' : ''}${String(d).replace('.', ',')} bpm`;
      row.fcr_ton = d > 3 ? 'warn' : 'ok';
    }
    return [row];
  },
});

dash.calc('hebdo', {
  inputs: ['seances', 'courses'],
  fn: (seances, courses) => {
    const today = dash.params().today;
    const monday = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
    const end = new Date(`${monday(today)}T00:00:00Z`);
    const weeks = new Map();
    for (let i = 25; i >= 0; i -= 1) {
      const d = new Date(end); d.setUTCDate(d.getUTCDate() - 7 * i);
      const k = d.toISOString().slice(0, 10);
      weeks.set(k, { semaine: k, km_course: 0, h_course: 0, h_autres: 0, charge: 0, seances_course: 0, seances: 0 });
    }
    for (const a of seances.concat(courses)) {
      const w = weeks.get(monday(a.date));
      if (!w) continue;
      const h = (a.duree_s || 0) / 3600;
      if (a.categorie === 'Course') { w.km_course += a.km || 0; w.h_course += h; w.seances_course += 1; } else w.h_autres += h;
      w.charge += a.charge || 0;
      w.seances += 1;
    }
    return [...weeks.values()].map((w) => ({
      ...w, km_course: Math.round(w.km_course * 10) / 10, h_course: Math.round(w.h_course * 10) / 10,
      h_autres: Math.round(w.h_autres * 10) / 10, charge: Math.round(w.charge),
    }));
  },
});

dash.calc('semaine', {
  inputs: ['hebdo'],
  fn: (hebdo) => {
    if (!hebdo.length) return [];
    const cur = hebdo[hebdo.length - 1];
    const prev = hebdo.slice(-5, -1);
    const moy = prev.reduce((s, w) => s + w.km_course, 0) / Math.max(1, prev.length);
    return [{
      semaine: cur.semaine, km: cur.km_course, km_txt: `${String(cur.km_course).replace('.', ',')} km`,
      moy4_txt: `${String(Math.round(moy * 10) / 10).replace('.', ',')} km`, seances: cur.seances,
      heures_txt: `${String(Math.round((cur.h_course + cur.h_autres) * 10) / 10).replace('.', ',')} h`,
    }];
  },
});

// Tous les tests 3′ / 12′ : ceux de l'Espace coach et ceux de Nolio (le même jour, celui de l'Espace coach l'emporte)
dash.calc('tests_vc', {
  inputs: ['test_vc', 'tests_nolio'],
  fn: (test_vc, tests_nolio) => {
    const parDate = new Map();
    for (const t of [...(tests_nolio || []), ...(test_vc || []).map((x) => ({ ...x, source: 'coach' }))]) {
      if (t && t.date && t.d3 > 0 && t.d12 > t.d3) parDate.set(t.date, t);
    }
    return [...parDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1)).map((t) => {
      const vc = (t.d12 - t.d3) / 540, dp = t.d3 - vc * 180, kmh = Math.round(vc * 36) / 10;
      return { date: t.date, d3: t.d3, d12: t.d12, source: t.source, vc_ms: Math.round(vc * 1000) / 1000, vc_kmh: kmh, vc_txt: `${kmh.toFixed(1).replace('.', ',')} km/h`, dprime_m: Math.round(dp), allure_txt: labF.allure(1000 / vc) };
    });
  },
});

dash.calc('cs', {
  inputs: ['efforts', 'tests_vc'],
  fn: (efforts, test_vc) => {
    // 24 semaines, comme le prédicteur : un effort plus ancien ne dit plus rien de la forme d'aujourd'hui
    const jour = Date.parse(dash.params().today), recent = (d) => !(jour - Date.parse(d) > 167 * 86400000);
    const historique = dash.data('historique').data || [], courses = (dash.data('courses').data || []).filter((c) => recent(c.date));
    const pace = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const fdate = (d) => { const x = new Date(`${d}T12:00:00`); return isNaN(x) ? d : x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); };
    const fit = (pts) => {
      const n = pts.length, mt = pts.reduce((s, p) => s + p.t, 0) / n, md = pts.reduce((s, p) => s + p.d, 0) / n;
      let sxy = 0, sxx = 0, syy = 0;
      for (const p of pts) { sxy += (p.t - mt) * (p.d - md); sxx += (p.t - mt) ** 2; syy += (p.d - md) ** 2; }
      const cs = sxy / sxx;
      return { cs, dp: md - cs * mt, r2: n > 2 ? (sxy * sxy) / (sxx * syy) : null };
    };
    const ligne = (cs, dp, r2, pts, source, source_txt) => {
      const kmh = Math.round(cs * 3.6 * 10) / 10, r = r2 == null ? null : Math.round(r2 * 1000) / 1000;
      return [{
        vc_ms: Math.round(cs * 1000) / 1000, vc_kmh: kmh, vc_txt: `${kmh.toFixed(1).replace('.', ',')} km/h`,
        vc_allure_txt: `${pace(1000 / cs)}/km`, dprime_m: Math.round(dp), dprime_txt: `${Math.round(dp)} m`,
        r2: r, r2_txt: r == null ? '—' : String(r).replace('.', ','), efforts: pts.length, source, source_txt,
        points: pts.map((p) => ({ t: Math.round(p.t), d: Math.round(p.d), quoi: p.quoi, date: p.date })),
      }];
    };
    // 1. Test 3' / 12' (Espace coach ou Nolio) de moins de 6 mois : il passe avant tout le reste
    const t = (test_vc || []).filter((x) => x && x.d3 > 0 && x.d12 > x.d3 && !(jour - Date.parse(x.date) > 182 * 86400000)).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (t && t.d12 - t.d3 > 0) {
      const cs = (t.d12 - t.d3) / 540;
      return ligne(cs, t.d3 - cs * 180, null, [{ t: 180, d: t.d3, quoi: 'Test 3 min', date: t.date }, { t: 720, d: t.d12, quoi: 'Test 12 min', date: t.date }], 'test', `Test 3′ / 12′ du ${fdate(t.date)}`);
    }
    // 2. Efforts entiers : courses et contre-la-montre de 2 à 20 minutes, courus d'un bloc
    const horsRoute = /\bcross\b|trail|ultra/i, entiers = new Map();
    for (const c of courses) {
      if (c.categorie !== 'Course' || !c.km || !(c.duree_s >= 120 && c.duree_s <= 1200) || horsRoute.test(c.seance || '') || (c.dplus != null && c.dplus / c.km > 12)) continue;
      entiers.set(c.date, { t: c.duree_s, d: c.km * 1000, quoi: c.seance || 'Course', date: c.date });
    }
    const parId = new Map(historique.map((h) => [h.id, h]));
    for (const e of efforts || []) {
      if (e.type !== 'time' || !(e.valeur > 0)) continue;
      const h = parId.get(e.id);
      if (!h || h.categorie !== 'Course' || !h.km || !(h.duree_s >= 120 && h.duree_s <= 1200) || entiers.has(h.date)) continue;
      // Toute la séance courue presque aussi vite que son meilleur passage : un effort d'un bloc, pas un fractionné
      if ((h.km * 1000) / h.duree_s >= 0.95 * (1000 / e.valeur)) entiers.set(h.date, { t: h.duree_s, d: h.km * 1000, quoi: e.seance || 'Effort', date: h.date });
    }
    const E = [...entiers.values()].sort((a, b) => a.t - b.t);
    if (E.length >= 2 && E[E.length - 1].t - E[0].t >= 300) {
      const f = fit(E);
      if (f.cs > 0 && f.dp > 0) return ligne(f.cs, f.dp, f.r2, E, 'entiers', `${E.length} efforts courus d’un bloc, de 2 à 20 minutes`);
    }
    // 3. En secours : meilleurs passages de 3 à 20 minutes, souvent pris dans des efforts plus longs
    const pts = (efforts || []).filter((r) => r.type === 'time' && r.fenetre >= 180 && r.fenetre <= 1200 && r.valeur > 0)
      .map((r) => ({ t: r.fenetre, d: (r.fenetre / r.valeur) * 1000, quoi: `Meilleur passage de ${Math.round(r.fenetre / 60)} min (${r.seance || 'séance'})`, date: r.date }));
    if (pts.length < 3) return [];
    const f = fit(pts);
    return ligne(f.cs, f.dp, f.r2, pts, 'estimation', 'Estimation : meilleurs passages de 3 à 20 minutes, souvent pris dans des efforts plus longs');
  },
});

dash.calc('derive', {
  inputs: ['flux'],
  fn: (flux) => {
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const pace = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const dur = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`; };
    const groups = new Map();
    for (const p of flux) { if (!groups.has(p.id)) groups.set(p.id, []); groups.get(p.id).push(p); }
    const sorties = [];
    for (const [id, pts] of groups) {
      const s0 = pts[0];
      if (!(s0.duree_s >= 1800)) continue;
      const mv = pts.filter((p) => p.t >= 600 && p.v >= 1.5 && p.fc >= 60).sort((a, b) => a.t - b.t);
      if (mv.length < 30) continue;
      const vs = mv.map((p) => p.v), mvv = mean(vs);
      const cv = Math.sqrt(mean(vs.map((x) => (x - mvv) ** 2))) / mvv;
      // FC du premier et du dernier tiers, comparées tranche de vitesse par tranche de vitesse
      const tranches = (a) => { const m = new Map(); for (const p of a) { const k = Math.round(p.v * 3.6 * 2) / 2; if (!m.has(k)) m.set(k, []); m.get(k).push(p.fc); } return m; };
      const n3 = Math.floor(mv.length / 3);
      const b1 = tranches(mv.slice(0, n3)), b3 = tranches(mv.slice(-n3));
      let poids = 0, somme = 0, c1 = 0, c3 = 0;
      for (const [k, a1] of b1) {
        const a3 = b3.get(k);
        if (!a3 || a1.length < 4 || a3.length < 4) continue;
        const w = Math.min(a1.length, a3.length), h1 = median(a1), h3 = median(a3);
        somme += w * ((h3 - h1) / h1) * 100; poids += w; c1 += a1.length; c3 += a3.length;
      }
      const comparable = poids > 0 && c1 >= 0.3 * n3 && c3 >= 0.3 * n3;
      const drift = comparable ? Math.round((somme / poids) * 10) / 10 : null;
      sorties.push({ id, s0, mv, cv, drift, comparable, douteuse: comparable && (drift < -5 || drift > 25), reguliere: cv <= 0.15 });
    }
    // Vitesse de référence : 12 km/h si au moins 3 sorties y passent, sinon la vitesse la plus courante
    const autour = (mv, v) => mv.filter((p) => p.v * 3.6 >= v - 0.5 && p.v * 3.6 < v + 0.5).map((p) => p.fc);
    const sures = sorties.filter((x) => !x.douteuse);
    let vref = 12;
    if (sures.filter((x) => autour(x.mv, 12).length >= 6).length < 3) {
      const cpt = new Map();
      for (const x of sures) for (const p of x.mv) { const k = Math.round(p.v * 3.6); cpt.set(k, (cpt.get(k) || 0) + 1); }
      const best = [...cpt.entries()].sort((a, b) => b[1] - a[1])[0];
      if (best) vref = best[0];
    }
    const out = sorties.map(({ id, s0, mv, cv, drift, comparable, douteuse, reguliere }) => {
      const at = autour(mv, vref);
      return {
        id, date: s0.date, seance: s0.seance, duree_s: s0.duree_s, duree_txt: dur(s0.duree_s),
        km: s0.km != null ? Math.round(s0.km * 10) / 10 : null,
        allure_txt: s0.km ? `${pace(s0.duree_s / s0.km)}/km` : '—',
        fc_moy: Math.round(mean(mv.map((p) => p.fc))),
        derive_pct: drift, derive_txt: drift == null ? '—' : `${drift > 0 ? '+' : ''}${String(drift).replace('.', ',')} %`,
        variation: Math.round(cv * 1000) / 10,
        regularite_txt: `${String(Math.round(cv * 1000) / 10).replace('.', ',')} %`,
        fiable: comparable && !douteuse && reguliere ? 'oui' : 'non',
        lecture: douteuse ? 'FC douteuse (capteur ?)' : !reguliere ? 'fractionné, écarté' : !comparable ? 'pas assez longtemps à la même allure' : 'comptée',
        vref, vref_txt: `${vref} km/h`,
        fc_ref: !douteuse && at.length >= 6 ? Math.round(median(at)) : null,
      };
    });
    return out.sort((a, b) => (a.date < b.date ? 1 : -1));
  },
});

// Endurance en mots simples : de combien le cœur monte, à la même allure, entre le début et la fin d'une sortie
const labVerdictEndurance = (d) => (d <= 3 ? 'Très bien' : d <= 5 ? 'Bien' : d <= 8 ? 'À travailler' : 'Fragile');

dash.calc('endurance_durees', {
  inputs: ['derive'],
  fn: (derive) => {
    const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const fr = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
    const ok = derive.filter((r) => r.fiable === 'oui');
    return [[1800, 'Plus de 30 min'], [3600, 'Plus de 60 min'], [5400, 'Plus de 90 min'], [7200, 'Plus de 2 h']].map(([lim, tranche]) => {
      const g = ok.filter((r) => r.duree_s > lim);
      const m = g.length ? median(g.map((r) => r.derive_pct)) : null;
      return {
        tranche, sorties: g.length, derive_med: m,
        derive_txt: g.length ? `${m > 0 ? '+' : ''}${fr(m)} %` : '—',
        variation_txt: g.length ? `${fr(median(g.map((r) => r.variation)))} %` : '—',
        verdict: m == null ? '—' : g.length === 1 ? 'À confirmer (1 sortie)' : labVerdictEndurance(m),
      };
    });
  },
});

dash.calc('endurance_resume', {
  inputs: ['endurance_durees'],
  fn: (durees) => {
    // La tranche la plus longue avec au moins 2 sorties : c'est elle qui dit le plus sur l'endurance
    const t = [...durees].reverse().find((r) => r.sorties >= 2 && r.derive_med != null) || durees.find((r) => r.sorties >= 1 && r.derive_med != null);
    if (!t) return [];
    const d = t.derive_med, v = labVerdictEndurance(d);
    const fr = (x) => String(Math.round(Math.abs(x) * 10) / 10).replace('.', ',');
    const monte = d > 0.5 ? `ton cœur monte de ${fr(d)} %` : d < -0.5 ? `ton cœur baisse même de ${fr(d)} %` : 'ton cœur ne bouge presque pas';
    const conseil = {
      'Très bien': 'Ton endurance tient très bien la durée.',
      Bien: 'Ton endurance est solide.',
      'À travailler': 'Ton endurance a de la marge : des sorties longues à allure vraiment facile et régulière la feront progresser.',
      Fragile: 'Ton endurance lâche vite sur la durée : plus de sorties longues à allure facile, en restant régulier, et pense à boire.',
    }[v];
    return [{ phrase: `Sur tes sorties ${t.tranche.toLowerCase().replace('plus de', 'de plus de')}, ${monte} entre le début et la fin, à la même allure : ${v.toLowerCase()}. ${conseil}`, verdict: v }];
  },
});

dash.calc('cardio', {
  inputs: ['flux', 'derive'],
  fn: (flux, derive) => {
    const q = (s, p) => { const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
    const exclues = new Set(derive.filter((r) => r.lecture.startsWith('FC douteuse')).map((r) => r.id));
    const bands = new Map();
    for (const p of flux) {
      if (exclues.has(p.id) || p.t < 600 || p.v == null || p.fc == null || p.v < 1.9 || p.v > 6.5 || p.fc < 80 || p.fc > 215) continue;
      const b = Math.floor(p.v * 3.6 * 2) / 2;
      if (!bands.has(b)) bands.set(b, []);
      bands.get(b).push(p.fc);
    }
    return [...bands.entries()].filter(([, a]) => a.length >= 15).sort((a, b) => a[0] - b[0]).map(([b, a]) => {
      const s = a.sort((x, y) => x - y);
      return { vitesse_kmh: b + 0.25, tranche: `${String(b).replace('.', ',')}–${String(b + 0.5).replace('.', ',')} km/h`, fc_med: Math.round(q(s, 0.5)), fc_q25: Math.round(q(s, 0.25)), fc_q75: Math.round(q(s, 0.75)), points: s.length };
    });
  },
});

dash.calc('terrain', {
  inputs: ['vallons'],
  fn: (vallons) => {
    const SAUT = 0.75;
    const groups = new Map();
    for (const p of vallons) { if (p.alt == null || p.t == null) continue; if (!groups.has(p.id)) groups.set(p.id, []); groups.get(p.id).push(p); }
    const out = [];
    for (const [id, pts] of groups) {
      const s = pts.sort((a, b) => a.t - b.t);
      // altitude nettoyée : on cumule les variations plausibles, on ignore les sauts
      const z = [0];
      let sauts = 0;
      for (let k = 1; k < s.length; k += 1) {
        const dt = s[k].t - s[k - 1].t, d = s[k].alt - s[k - 1].alt;
        if (dt <= 0 || Math.abs(d) / dt > SAUT) { z.push(z[k - 1]); sauts += 1; } else z.push(z[k - 1] + d);
      }
      const plafond = s[0].dplus ? s[0].dplus * 1.05 + 5 : Infinity;
      let up = 0, down = 0, j = 0;
      for (let i = 0; i < s.length; i += 1) {
        if (j < i) j = i;
        while (j < s.length && s[j].t - s[i].t < 600) j += 1;
        if (j >= s.length) break;
        const gain = z[j] - z[i];
        if (Math.abs(gain) > plafond) continue;
        const rate = (gain / (s[j].t - s[i].t)) * 3600;
        if (rate > up) up = rate;
        if (-rate > down) down = -rate;
      }
      out.push({ id, date: s[0].date, seance: s[0].seance, dplus: s[0].dplus, vam_mh: Math.round(up), vdm_mh: Math.round(down), sauts });
    }
    return out.sort((a, b) => b.dplus - a.dplus);
  },
});

dash.calc('matrix', {
  inputs: ['enduraw', 'derive', 'terrain', 'vit8', 'charge', 'seances', 'courses', 'cs', 'vma'],
  fn: (enduraw, derive, terrain, vit8, charge, seances, courses, cs, vma) => {
    // Mesures Nolio du 14 déc. 2026, jour de la capture Enduraw : le point d'étalonnage (Vc mesurée sur les 24 semaines d'avant, comme aujourd'hui)
    const ETALON = { Endurance: 0.7, 'Montée': 502, Descente: 649, Vitesse: 16.9, 'Résilience': 672, Physiologie: 14.9 };
    // Points gagnés par unité de mesure (≈ 18,7 points par écart-type supposé de la population)
    const PENTE = { Endurance: -6.2, 'Montée': 0.075, Descente: 0.053, Vitesse: 7.5, Physiologie: 9.35 };
    const fr = (x, d = 1) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');
    const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const today = dash.params().today;
    const moi = false; // le site n'affiche pas de comparaison avec la capture qui sert d'étalon
    const ref = (axe) => enduraw.find((r) => r.axe === axe) || {};
    const ligne = (axe, x, mesure, bareme) => {
      const e = ref(axe).score;
      const x0 = ETALON[axe];
      let score = null;
      if (x != null && isFinite(x) && e != null && x0 != null) {
        const s = axe === 'Résilience' ? (x0 > 0 ? e * (x / x0) : null) : e + PENTE[axe] * (x - x0);
        score = s == null ? null : Math.max(0, Math.min(100, Math.round(s * 10) / 10));
      }
      const d = moi && score != null && e != null ? Math.round((score - e) * 10) / 10 : null;
      return {
        axe, score, score_txt: score == null ? '—' : fr(score), enduraw: moi ? e ?? null : null, enduraw_txt: moi && e != null ? fr(e) : '—',
        depuis_txt: d == null ? '—' : `${d > 0 ? '+' : ''}${fr(d)}`,
        mesure_val: x == null || !isFinite(x) ? null : x, mesure, bareme: x0 == null ? 'étalonnage en attente' : bareme,
      };
    };
    const rows = [];
    // Endurance : découplage cardiaque médian à vitesse égale des sorties retenues (≥ 30 min)
    const fiables = derive.filter((r) => r.fiable === 'oui').map((r) => r.derive_pct);
    const dec = fiables.length ? Math.round(median(fiables) * 10) / 10 : null;
    rows.push(ligne('Endurance', dec, dec == null ? 'aucune sortie retenue' : `ton cœur monte de ${dec > 0 ? '+' : ''}${fr(dec)} % en fin de sortie, à allure égale (${fiables.length} sortie${fiables.length > 1 ? 's' : ''})`, '−6,2 pts par point de hausse du cœur'));
    // Montée et descente continues sur 10 min (sorties vallonnées de l'année)
    const vam = terrain.length ? Math.max(...terrain.map((r) => r.vam_mh)) : null;
    const vdm = terrain.length ? Math.max(...terrain.map((r) => r.vdm_mh)) : null;
    rows.push(ligne('Montée', vam, vam == null ? 'pas de sortie vallonnée sur 12 mois' : `${vam} m/h tenus 10 min (${terrain.length} sortie${terrain.length > 1 ? 's' : ''} vallonnée${terrain.length > 1 ? 's' : ''})`, '+7,5 pts par 100 m/h'));
    rows.push(ligne('Descente', vdm, vdm == null ? 'pas de sortie vallonnée sur 12 mois' : `${vdm} m/h de descente tenus 10 min`, '+5,3 pts par 100 m/h'));
    // Vitesse : meilleure vitesse sur 3 min des 8 dernières semaines
    const e3 = vit8.find((r) => r.type === 'time' && r.fenetre === 180);
    const v3 = e3 ? Math.round((3600 / e3.valeur) * 100) / 100 : null;
    rows.push(ligne('Vitesse', v3, v3 == null ? 'pas d’effort de 3 min en 8 semaines' : `${fr(v3)} km/h sur 3 min (8 semaines)`, '+7,5 pts par km/h'));
    // Résilience : charge des 28 derniers jours, tous sports (renfo, Hyrox, circuits compris)
    const c = [...charge].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-28);
    const charge28 = c.length ? Math.round(c.reduce((s, r) => s + (r.charge || 0), 0)) : null;
    const debut = new Date(`${today}T00:00:00Z`); debut.setUTCDate(debut.getUTCDate() - 27);
    const d0 = debut.toISOString().slice(0, 10);
    const jours = new Set(seances.concat(courses).filter((a) => a.date >= d0 && a.date <= today).map((a) => a.date)).size;
    rows.push(ligne('Résilience', charge28, charge28 == null ? 'pas de charge sur 28 jours' : `charge 28 j : ${charge28} (${jours} jours actifs sur 28, circuits compris)`, 'proportionnel à la charge 28 j'));
    // Physiologie : vitesse critique, rapportée à ta VMA Nolio
    const vc = cs.length ? Math.round(cs[0].vc_ms * 3.6 * 100) / 100 : null;
    const v = [...vma].filter((r) => r.valeur != null).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const pctVma = vc && v ? Math.round((vc / v.valeur) * 100) : null;
    rows.push(ligne('Physiologie', vc, vc == null ? 'vitesse critique non calculable' : `vitesse critique ${fr(vc, 2)} km/h${pctVma ? ` (${pctVma} % de la VMA ${fr(v.valeur)})` : ''}`, '+9,4 pts par km/h'));
    return rows;
  },
});

dash.calc('matrix_score', {
  inputs: ['matrix'],
  fn: (matrix) => {
    const s = matrix.map((r) => r.score).filter((x) => x != null);
    const m = s.length ? Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10 : null;
    const e = matrix.map((r) => r.enduraw).filter((x) => x != null);
    const me = e.length ? Math.round((e.reduce((a, b) => a + b, 0) / e.length) * 10) / 10 : null;
    return [{ score: m, score_txt: m == null ? '—' : String(m).replace('.', ','), enduraw_txt: me == null ? '—' : String(me).replace('.', ','), axes: s.length }];
  },
});

dash.calc('zones', {
  inputs: ['zones4', 'zones12'],
  fn: (zones4, zones12) => {
    const t4 = zones4.reduce((s, r) => s + r.secondes, 0) || 1, t12 = zones12.reduce((s, r) => s + r.secondes, 0) || 1;
    return zones12.map((z) => {
      const a = zones4.find((r) => r.zone === z.zone);
      return { ordre: z.ordre, zone: `Z${z.ordre} ${z.zone}`, pct_4: Math.round(((a ? a.secondes : 0) / t4) * 1000) / 10, pct_12: Math.round((z.secondes / t12) * 1000) / 10 };
    });
  },
});

dash.calc('intensite', {
  inputs: ['zones4', 'zones12'],
  fn: (zones4, zones12) => {
    const blocs = [['Bas (Z1–Z3)', 1, 3], ['Modéré (Z4–Z7)', 4, 7], ['Haut (Z8–Z12)', 8, 12]];
    const part = (rows, lo, hi) => { const t = rows.reduce((s, r) => s + r.secondes, 0) || 1; return Math.round((rows.filter((r) => r.ordre >= lo && r.ordre <= hi).reduce((s, r) => s + r.secondes, 0) / t) * 100); };
    return blocs.map(([bloc, lo, hi]) => ({ bloc, pct_4: part(zones4, lo, hi), pct_12: part(zones12, lo, hi) }));
  },
});

dash.calc('vfc_tendance', {
  inputs: ['vfc'],
  fn: (vfc) => {
    const v = vfc.filter((r) => r.valeur != null).sort((a, b) => (a.date < b.date ? -1 : 1));
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    return v.map((r, i) => {
      const w7 = v.slice(Math.max(0, i - 6), i + 1).map((x) => x.valeur);
      const b = v.slice(Math.max(0, i - 66), Math.max(0, i - 6)).map((x) => x.valeur);
      const row = { date: r.date, valeur: r.valeur, moy7: Math.round(mean(w7) * 10) / 10, bas: null, haut: null };
      if (b.length >= 14) { const m = mean(b), s = Math.sqrt(mean(b.map((x) => (x - m) ** 2))); row.bas = Math.round((m - s) * 10) / 10; row.haut = Math.round((m + s) * 10) / 10; }
      return row;
    });
  },
});

dash.calc('fcr_tendance', {
  inputs: ['fcr'],
  fn: (fcr) => {
    const v = fcr.filter((r) => r.valeur != null).sort((a, b) => (a.date < b.date ? -1 : 1));
    return v.map((r, i) => { const w = v.slice(Math.max(0, i - 6), i + 1).map((x) => x.valeur); return { date: r.date, valeur: r.valeur, moy7: Math.round((w.reduce((s, x) => s + x, 0) / w.length) * 10) / 10 }; });
  },
});

dash.calc('dernieres', {
  inputs: ['seances', 'courses'],
  fn: (seances, courses) => {
    const pace = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const dur = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`; };
    return seances.concat(courses).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 12).map((a) => ({
      id: a.id, date: a.date, seance: a.type === 'Compétition' ? `Compétition · ${a.seance}` : a.seance, sport: a.sport,
      duree_txt: a.duree_s ? dur(a.duree_s) : '—', km_txt: a.km ? `${String(Math.round(a.km * 10) / 10).replace('.', ',')} km` : '—',
      allure_txt: a.categorie === 'Course' && a.km ? `${pace(a.duree_s / a.km)}/km` : '—',
      charge: a.charge, rpe: a.rpe,
    }));
  },
});

// Séances des 12 derniers mois, toutes les pages : le volume avant chaque course passée
const labActivitesAn = async ({ answer, call, args, ctx = TRI_VIDE }) => {
  const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
  const fail = (a) => { if (!a || a.ok === false) throw new Error((a && (a.error?.message || a.error || a.message)) || 'Réponse Nolio invalide'); };
  const SPORTS = { spt_kNYHjuEzDJRiYCX: ['Course à pied', 'Course'], spt_MN7QZspJBLkSzwy: ['Tapis', 'Course'], spt_YprHS7jgV5vdsz0: ['Trail', 'Course'] };
  fail(answer);
  let items = [...((answer.data && answer.data.data) || [])];
  let more = !!(answer.data && answer.data.has_more);
  let pages = 0;
  while (more && items.length && pages < 9) {
    pages += 1;
    const next = await call('nolio_api_read', { path: args.path, params: { ...args.params, starting_after: items[items.length - 1].id } });
    fail(next);
    items = items.concat((next.data && next.data.data) || []);
    more = !!(next.data && next.data.has_more);
  }
  const rows = items.map((r) => {
    const s = ctx.tri.get(r.id) === 'marche' ? ['Marche', 'Autre'] : SPORTS[r.sport] || ['Autre', 'Autre'];
    const km =r.distance && r.distance.value != null ? r.distance.value : null;
    return { id: r.id, date: r.date_start, sport: s[0], categorie: s[1], duree_s: r.duration && r.duration.value != null ? r.duration.value : null, km: km != null ? Math.round(km * 100) / 100 : null };
  });
  return { columns: ['id', 'date', 'sport', 'categorie', 'duree_s', 'km'], rows, truncated: more };
};
dash.loader('historique', { description: 'Une ligne par séance des 12 derniers mois (toutes les pages de Nolio) : sert à mesurer le volume avant chaque course passée.', fn: labActivitesAn });

// Mise en forme partagée par les calculs ci-dessous
const labF = {
  hms: (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h${String(m).padStart(2, '0')}'${String(x).padStart(2, '0')}` : `${m}'${String(x).padStart(2, '0')}`; },
  allure: (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}/km`; },
  fr1: (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ','),
  pct: (e) => (e == null ? '—' : `${e > 0 ? '+' : e < 0 ? '−' : ''}${(Math.round(Math.abs(Math.exp(e) - 1) * 1000) / 10).toFixed(1).replace('.', ',')} %`),
  nom: { 5000: '5 km', 10000: '10 km', 21097: 'Semi', 42195: 'Marathon' },
  vdot: (d, t) => { const m = t / 60, v = d / m; return (-4.6 + 0.182258 * v + 0.000104 * v * v) / (0.8 + 0.1894393 * Math.exp(-0.012778 * m) + 0.2989558 * Math.exp(-0.1932605 * m)); },
};
// Un chrono officiel que tu m’as donné remplace le temps de la montre (même athlète, même jour, même distance à 5 % près)
const labOfficiel = (courses, chronos, athlete) => courses.map((c) => {
  const o = chronos.find((x) => (x.athlete || '') === athlete && x.date === c.date && c.km && Math.abs(x.distance_m / (c.km * 1000) - 1) < 0.05);
  return o ? { ...c, km: o.distance_m / 1000, duree_s: o.temps_s, officiel: true } : c;
});

// Chronos prédits : tout part de la vitesse critique du bloc « Vitesse critique » (test 3′ / 12′ en priorité)
// Jusqu'au 10 km : (distance − D′) ÷ Vc. Semi et marathon : un pourcentage de Vc qui dépend du volume.
const labVolume = (runs, jour) => {
  const age = (d) => (Date.parse(jour) - Date.parse(d)) / 86400000;
  const course = runs.filter((r) => r.categorie === 'Course' && r.km && r.date);
  // Semaines réellement couvertes par les données (12 au plus), pour ne pas diluer un athlète arrivé récemment
  const couverture = course.length ? Math.min(84, Math.max(7, age(course.reduce((m, r) => (r.date < m ? r.date : m), course[0].date)) + 1)) : 84;
  return course.filter((r) => age(r.date) >= 0 && age(r.date) < 84).reduce((a, r) => a + r.km, 0) / (couverture / 7);
};

// Séance clé → course : allure des répétitions, + 1 % par tranche de 10 % de récup (récup ÷ effort, 6 % au plus),
// + 2 % chaque fois que la distance de course double par rapport à l'effort total de la séance,
// − 2 % pour l'affûtage et le jour de course : la séance est courue fatigué, la course reposé
const LAB_AFFUTAGE = 0.02;
const labDepuisSeance = (c, D) => {
  const recup = Math.min(0.06, 0.1 * (c.recup_s / c.effort_s));
  const volume = D > c.effort_m ? 0.02 * Math.log2(D / c.effort_m) : 0;
  const allure = c.allure_s * (1 + recup) * (1 + volume) * (1 - LAB_AFFUTAGE);
  return { t: (allure * D) / 1000, allure, recup, volume, h: Math.min(0.08, 0.03 + (recup + volume) / 2) };
};

dash.calc('predicteur', {
  inputs: ['cs', 'seances', 'courses', 'cles'],
  fn: (cs, seances, courses, cles) => {
    if (!cs.length || !(cs[0].vc_ms > 0)) return [];
    const { vc_ms: vc, dprime_m: dp, source } = cs[0];
    const jour = dash.params().today || new Date().toISOString().slice(0, 10);
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const kmSem = labVolume([...seances, ...courses], jour);
    const pM = clamp(0.85 + 0.00096 * (kmSem - 45), 0.78, 0.95);
    const pS = clamp((1 + pM) / 2, 0.86, 0.97);
    const plus = source === 'estimation' ? 0.01 : 0;
    // Fourchette courte pour tenir sur téléphone : à la minute au-delà d'une heure
    const court = (x) => { if (x < 3600) return labF.hms(x); const m = Math.round(x / 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
    return [[1500, '1 500 m', 0.02], [3000, '3 km', 0.02], [5000, '5 km', 0.02], [10000, '10 km', 0.025], [21097, 'Semi', 0.035], [42195, 'Marathon', 0.05]].map(([D, nom, marge]) => {
      const pct = D === 42195 ? pM : D === 21097 ? pS : null;
      const t = pct ? D / (vc * pct) : (D - dp) / vc;
      const h = marge + plus;
      const cle = (cles || []).find((c) => c.d === D);
      const sc = cle ? labDepuisSeance(cle, D) : null;
      return {
        seances_s: sc ? Math.round(sc.t) : null, seances_txt: sc ? labF.hms(sc.t) : '—',
        seances_detail: sc ? `${nom} : « ${cle.seance} » du ${new Date(`${cle.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}, ${cle.reps} répétition${cle.reps > 1 ? 's' : ''} à ${labF.allure(cle.allure_s)} (${Math.round(cle.effort_s / 60)} min d’effort, ${Math.round(cle.recup_s / 60)} min de récup) → ${labF.allure(sc.allure)} avec l’affûtage, soit ${labF.hms(sc.t)} (${court(sc.t * (1 - sc.h))}–${court(sc.t * (1 + sc.h))}).` : '',
        distance: nom, d: D, temps_s: Math.round(t), temps_txt: labF.hms(t), allure_txt: labF.allure((t / D) * 1000).replace('/km', ''),
        fourchette_txt: `${court(t * (1 - h))}–${court(t * (1 + h))}`, marge_txt: `± ${labF.fr1(h * 100)} %`,
        calcul_txt: pct ? `${Math.round(pct * 100)} % de Vc` : 'Vc et D′',
        pct: pct ? Math.round(pct * 1000) / 1000 : null, km_sem: Math.round(kmSem * 10) / 10,
      };
    });
  },
});

dash.calc('predicteur_info', {
  inputs: ['predicteur', 'cs', 'courses', 'chronos', 'qui'],
  fn: (predicteur, cs, courses, chronos, qui) => {
    if (!predicteur.length || !cs.length) return [];
    const c = cs[0], semi = predicteur.find((r) => r.d === 21097), mara = predicteur.find((r) => r.d === 42195);
    const calcul_txt = `Ta Vc : ${c.vc_txt} et ta D′ : ${c.dprime_txt} (${c.source_txt.charAt(0).toLowerCase()}${c.source_txt.slice(1)}). `
      + `Semi à ${Math.round(semi.pct * 100)} % de ta Vc et marathon à ${Math.round(mara.pct * 100)} %, d’après tes ${labF.fr1(mara.km_sem)} km de course par semaine (12 dernières semaines).`;
    const conseil_txt = c.source === 'estimation'
      ? 'Ta Vc est estimée sur des passages souvent pris dans des séances ou des cross, pas faits à fond : elle est sans doute un peu basse, et les chronos un peu lents. Un test 3′ / 12′ la rend fiable.'
      : '';
    // Pour comparer : la dernière course sur route des 12 mois (chrono officiel s'il a été saisi)
    const athlete = qui && qui[0] ? qui[0].id : '';
    const jour = Date.parse(dash.params().today || new Date().toISOString().slice(0, 10));
    const NOMS = { 1500: '1 500 m', 3000: '3 km', 5000: '5 km', 10000: '10 km', 15000: '15 km', 21097: 'semi', 42195: 'marathon' };
    const nomD = (d) => { const k = Object.keys(NOMS).find((x) => Math.abs(d / Number(x) - 1) <= 0.04); return k ? NOMS[k] : `${labF.fr1(d / 1000)} km`; };
    const route = labOfficiel(courses, chronos, athlete)
      .filter((x) => x.sport === 'Course à pied' && x.km >= 0.8 && x.duree_s && (jour - Date.parse(x.date)) / 86400000 <= 365 && (x.dplus == null || x.dplus / x.km <= 15) && !/\bcross\b|trail|ultra/i.test(x.seance || x.nom || ''))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    const der = route[0];
    const compare_txt = der
      ? `Pour comparer : ta dernière course sur route, ${der.seance || der.nom || 'course'} (${nomD(der.km * 1000)}), en ${labF.hms(der.duree_s)}${der.officiel ? ' (officiel)' : ''} le ${new Date(`${der.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}.`
      : '';
    const fourchette_txt = `Fourchette de la Vc : ${predicteur.map((r) => `${r.distance} ${r.fourchette_txt}`).join(' · ')}.`;
    const det = predicteur.filter((r) => r.seances_detail).map((r) => r.seances_detail);
    const seances_txt = det.length
      ? `Colonne Séances, d’après ta dernière séance à allure spécifique : ${det.join(' ')}`
      : 'Colonne Séances : pas de séance à allure spécifique (AS10, allure semi, allure marathon…) dans tes 16 dernières semaines.';
    return [{ calcul_txt, conseil_txt, compare_txt, fourchette_txt, seances_txt, avec_seances: det.length > 0 }];
  },
});

// Tes allures : les 12 zones de Jerem, calées sur la vitesse critique (Vc ≈ 90 % de la VMA)
const LAB_ZONES_VC = [
  ['Récup', 56, 61], ['Régénération', 61, 72], ['EF actif', 72, 81], ['Steady', 81, 84], ['Marathon', 84, 89], ['Tempo', 89, 92],
  ['Semi', 92, 96], ['10 km', 96, 99], ['5 km', 99, 106], ['3 000 m', 106, 109], ['1 500 m', 109, 117], ['Supra', 117, 122],
];
dash.calc('allures_vc', {
  inputs: ['cs'],
  fn: (cs) => {
    if (!cs.length || !(cs[0].vc_ms > 0)) return [];
    const vc = cs[0].vc_ms;
    return LAB_ZONES_VC.map(([nom, a, b], i) => ({
      ordre: i + 1, zone: `Z${i + 1} ${nom}`, pct_txt: `${a}–${b} %`,
      allure_txt: `${labF.allure(1000 / (vc * b / 100)).replace('/km', '')} – ${labF.allure(1000 / (vc * a / 100)).replace('/km', '')}`,
      kmh_txt: `${labF.fr1(vc * 3.6 * a / 100)} – ${labF.fr1(vc * 3.6 * b / 100)}`,
    }));
  },
});

// Statut d'entraînement (à la manière des montres) : charge 7 jours face aux 4 semaines, progression
// (test 3′/12′ récent, sinon FC à vitesse égale), VFC face à ta norme
const LAB_STATUTS = {
  productif: ['Productif', '#14a44d', 'Ta forme progresse avec ta charge actuelle. Continue comme ça, en gardant de vraies récups.'],
  maintien: ['Maintien', '#d49a00', 'Ta charge entretient ta forme. Pour progresser, il faudra un peu plus de volume ou d’intensité.'],
  non_productif: ['Non productif', '#e8711a', 'Tu t’entraînes normalement mais ta forme baisse : fatigue, sommeil ou stress sont à surveiller.'],
  recuperation: ['Récupération', '#2f7fd8', 'Charge plus légère : ton corps récupère et ta forme remonte.'],
  pic: ['Pic de forme', '#7b5cd6', 'Charge réduite et forme intacte : c’est le bon moment pour une course.'],
  surcharge: ['Surcharge', '#c9353a', 'Charge bien au-dessus de tes habitudes : risque de grosse fatigue ou de blessure, lève le pied quelques jours.'],
  tension: ['Sous tension', '#c43cae', 'Ta VFC est sous tes valeurs habituelles : ton corps encaisse mal en ce moment, privilégie la récup.'],
  desentrainement: ['Désentraînement', '#8a8f98', 'Charge en forte baisse depuis plusieurs semaines : ta forme commence à baisser.'],
  pause: ['En pause', '#8a8f98', ''],
  aucun: ['Aucun statut', '#8a8f98', 'Pas encore assez de données : il faut quelques semaines de charge dans Nolio et des sorties avec cardio.'],
};
dash.calc('statut', {
  inputs: ['charge', 'vo2max', 'vfc_tendance', 'tests_vc', 'seances', 'courses'],
  fn: (charge, vo2max, vfc, tests, seances, courses) => {
    const jour = dash.params().today || new Date().toISOString().slice(0, 10), J = Date.parse(jour);
    const age = (d) => Math.round((J - Date.parse(d)) / 86400000);
    const median = (a) => { const t = [...a].sort((x, y) => x - y), m = Math.floor(t.length / 2); return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
    const c = [...charge].filter((r) => r.date <= jour).sort((a, b) => (a.date < b.date ? -1 : 1));
    const somme = (de, a) => c.filter((r) => age(r.date) >= de && age(r.date) < a).reduce((x, r) => x + (r.charge || 0), 0);
    const a7 = somme(0, 7), sem = somme(0, 28) / 4, ratio = sem > 0 ? a7 / sem : null;
    const der = c[c.length - 1] || {}, ctl28 = c.find((r) => age(r.date) <= 28) || {};
    const ctlMax = Math.max(0, ...c.filter((r) => age(r.date) <= 42).map((r) => r.fitness || 0));
    const fitDelta = der.fitness != null && ctl28.fitness ? der.fitness / ctl28.fitness - 1 : null;
    const acts = [...seances, ...courses].filter((a) => a.date && a.date <= jour);
    const derniere = acts.reduce((m, a) => (a.date > m ? a.date : m), '');

    // Progression : la VO2max de la montre (10 derniers jours face aux 3 semaines d'avant), sinon le dernier test 3′/12′
    // de moins de 8 semaines face au précédent
    let prog = null, prog_txt = 'Progression : pas de VO2max de montre dans Nolio ni de test 3′ / 12′ récent pour juger.';
    const moy = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const vo = (vo2max || []).filter((r) => r.date && r.date <= jour).sort((a, b) => (a.date < b.date ? 1 : -1));
    const vRec = vo.filter((r) => age(r.date) <= 10).map((r) => r.valeur), vAv = vo.filter((r) => age(r.date) > 10 && age(r.date) <= 31).map((r) => r.valeur);
    const T = [...(tests || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
    const tl = T[T.length - 1], tp = T[T.length - 2];
    if (vRec.length >= 2 && vAv.length >= 3) {
      const d = moy(vRec) - moy(vAv);
      prog = d >= 0.4 ? 1 : d <= -0.4 ? -1 : 0;
      prog_txt = `Progression : VO2max de ta montre à ${Number.isInteger(vRec[0]) ? vRec[0] : labF.fr1(vRec[0])}, ${prog === 1 ? 'en hausse' : prog === -1 ? 'en baisse' : 'stable'} (${d >= 0 ? '+' : ''}${labF.fr1(d)} sur les 10 derniers jours).`;
    } else if (tl && tp && age(tl.date) <= 56) {
      const dv = tl.vc_ms / tp.vc_ms - 1;
      prog = dv >= 0.01 ? 1 : dv <= -0.01 ? -1 : 0;
      prog_txt = `Progression : Vc ${tl.vc_txt} au dernier test, ${dv >= 0 ? '+' : ''}${labF.fr1(dv * 100)} % depuis le précédent.`;
    }
    // VFC : moyenne 7 jours face à la norme des 2 mois d'avant
    const vd = [...(vfc || [])].filter((r) => r.moy7 != null).sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
    let vfcEtat = null, vfc_txt = 'VFC : pas de mesure récente dans Nolio.';
    if (vd && age(vd.date) <= 7 && vd.bas != null) {
      vfcEtat = vd.moy7 < vd.bas ? 'basse' : vd.moy7 > vd.haut ? 'haute' : 'equilibree';
      vfc_txt = `VFC : ${labF.fr1(vd.moy7)} ms en moyenne sur 7 jours, ${vfcEtat === 'basse' ? 'sous ta norme' : vfcEtat === 'haute' ? 'au-dessus de ta norme' : 'équilibrée'} (${labF.fr1(vd.bas)}–${labF.fr1(vd.haut)} ms).`;
    }
    const niveau = ratio == null ? '' : ratio < 0.8 ? 'basse' : ratio < 1.3 ? 'optimale' : ratio < 1.5 ? 'élevée' : 'très élevée';
    const charge_txt = ratio == null ? 'Charge : pas de charge dans Nolio sur 4 semaines.' : `Charge : ${Math.round(a7)} sur 7 jours, ×${labF.fr1(ratio)} ta moyenne des 4 semaines (${niveau}).`;

    let k;
    if (derniere && age(derniere) >= 10) k = 'pause';
    else if (c.length < 21 || ratio == null) k = 'aucun';
    else if (ratio >= 1.5 || (der.forme != null && der.forme <= -30)) k = 'surcharge';
    else if (vfcEtat === 'basse') k = 'tension';
    else if (der.forme != null && der.forme >= 5 && der.forme <= 25 && der.fitness >= 0.9 * ctlMax && ratio < 1 && prog !== -1) k = 'pic';
    else if (ratio < 0.6 && fitDelta != null && fitDelta <= -0.15) k = 'desentrainement';
    else if (ratio < 0.8) k = 'recuperation';
    else if (prog === 1) k = 'productif';
    else if (prog === -1) k = 'non_productif';
    else k = 'maintien';
    const [nom, couleur, msg0] = LAB_STATUTS[k];
    // Sans mesure de progression, « Maintien » ne veut dire que « charge normale »
    const message = k === 'maintien' && prog == null ? 'Charge normale. Pour savoir si ta forme progresse, il faut une VO2max de montre dans Nolio ou un test 3′ / 12′ régulier.' : msg0;
    return [{
      statut: k, nom, couleur, message: k === 'pause' ? `Pas de séance depuis ${age(derniere)} jours.` : message,
      prog_txt, vfc_txt, charge_txt, ratio: ratio == null ? null : Math.round(ratio * 100) / 100, prog,
    }];
  },
});

// Progression : ce que le site a prédit au fil du temps (une prédiction Vc gardée à chaque mise à jour), les tests 3′/12′,
// les séances à allure spécifique et les vraies courses, distance par distance
const LAB_PROG_D = [[5000, '5 km'], [10000, '10 km'], [21097, 'Semi'], [42195, 'Marathon']];
dash.calc('progression', {
  inputs: ['historique_pred', 'predicteur', 'tests_vc', 'cles', 'courses', 'chronos', 'qui'],
  fn: (hist, predicteur, tests, cles, courses, chronos, qui) => {
    const jour = dash.params().today || new Date().toISOString().slice(0, 10), J = Date.parse(jour);
    const age = (d) => (J - Date.parse(d)) / 86400000;
    const pts = new Map();
    const mettre = (p) => { if (p.temps_s > 0 && p.date && age(p.date) >= 0 && age(p.date) <= 400) pts.set(`${p.type}|${p.d}|${p.date}|${p.label || ''}`, p); };
    for (const p of hist || []) if (p.type === 'vc') mettre(p);
    for (const r of predicteur || []) if (LAB_PROG_D.some(([D]) => D === r.d) && r.temps_s) mettre({ type: 'vc', d: r.d, date: jour, temps_s: r.temps_s, label: 'Prédiction Vc' });
    for (const t of tests || []) for (const D of [5000, 10000]) mettre({ type: 'test', d: D, date: t.date, temps_s: Math.round((D - t.dprime_m) / t.vc_ms), label: `Test 3′ / 12′ (Vc ${t.vc_txt})` });
    for (const c of cles || []) if (LAB_PROG_D.some(([D]) => D === c.d)) mettre({ type: 'seance', d: c.d, date: c.date, temps_s: Math.round(labDepuisSeance(c, c.d).t), label: c.seance });
    const athlete = qui && qui[0] ? qui[0].id : '';
    for (const x of labOfficiel(courses || [], chronos || [], athlete)) {
      if (x.sport !== 'Course à pied' || !x.km || !x.duree_s || (x.dplus != null && x.dplus / x.km > 15) || /\bcross\b|trail|ultra/i.test(x.seance || x.nom || '')) continue;
      const D = LAB_PROG_D.map(([d]) => d).find((d) => Math.abs((x.km * 1000) / d - 1) <= 0.04);
      if (D) mettre({ type: 'course', d: D, date: x.date, temps_s: Math.round((x.duree_s * D) / (x.km * 1000)), label: `${x.seance || x.nom || 'Course'}${x.officiel ? ' (officiel)' : ''}` });
    }
    return [...pts.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  },
});

// VO2max de la montre, gardée pour la courbe
dash.calc('vo2max_serie', { inputs: ['vo2max'], fn: (vo2max) => [...(vo2max || [])].sort((a, b) => (a.date < b.date ? -1 : 1)) });

// À surveiller (pour l'Espace coach) : charge qui grimpe, fatigue, RPE en hausse, inactivité, test trop ancien
dash.calc('surveiller', {
  inputs: ['charge', 'seances', 'courses', 'tests_vc', 'prevues', 'statut'],
  fn: (charge, seances, courses, tests, prevues, statut) => {
    const jour = dash.params().today || new Date().toISOString().slice(0, 10), J = Date.parse(jour);
    const age = (d) => Math.round((J - Date.parse(d)) / 86400000);
    const out = [];
    const c = [...charge].filter((r) => r.date <= jour).sort((a, b) => (a.date < b.date ? -1 : 1));
    const somme = (de, a) => c.filter((r) => age(r.date) >= de && age(r.date) < a).reduce((x, r) => x + (r.charge || 0), 0);
    const a7 = somme(0, 7), c28 = somme(0, 28) / 4;
    if (c28 > 50 && a7 / c28 >= 1.5) out.push({ niveau: 'alerte', quoi: 'charge', texte: `Charge qui grimpe vite : ${Math.round(a7)} sur 7 jours, ×${labF.fr1(a7 / c28)} la moyenne des 4 semaines` });
    const der = c[c.length - 1];
    if (der && der.forme != null && der.forme <= -30) out.push({ niveau: 'alerte', quoi: 'fatigue', texte: `Très fatigué : forme à ${Math.round(der.forme)}` });
    const acts = [...seances, ...courses].filter((a) => a.date && a.date <= jour);
    const rpe = (de, a) => { const v = acts.filter((x) => x.rpe != null && age(x.date) >= de && age(x.date) < a).map((x) => x.rpe); return v.length ? { m: v.reduce((x, y) => x + y, 0) / v.length, n: v.length } : null; };
    const r7 = rpe(0, 7), r28 = rpe(7, 35);
    if (r7 && r28 && r7.n >= 2 && r28.n >= 4 && r7.m - r28.m >= 1.5) out.push({ niveau: 'alerte', quoi: 'rpe', texte: `Ressenti plus dur : RPE moyen ${labF.fr1(r7.m)} cette semaine contre ${labF.fr1(r28.m)} avant` });
    // Séances prévues (jusqu'à hier) sans aucune activité la veille, le jour même ou le lendemain
    const jours = new Set(acts.map((a) => a.date));
    const decale = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
    const sautees = (prevues || []).filter((p) => p.date && p.date < jour && age(p.date) <= 14 && ![-1, 0, 1].some((n) => jours.has(decale(p.date, n))));
    if (sautees.length) out.push({ niveau: sautees.length >= 2 ? 'alerte' : 'info', quoi: 'sautees', texte: `${sautees.length} séance${sautees.length > 1 ? 's' : ''} prévue${sautees.length > 1 ? 's' : ''} non faite${sautees.length > 1 ? 's' : ''} en 14 jours` });
    const derniere = acts.reduce((m, a) => (a.date > m ? a.date : m), '');
    if (!derniere) out.push({ niveau: 'info', quoi: 'inactif', texte: 'Aucune séance dans Nolio sur 6 mois' });
    else if (age(derniere) > 7) out.push({ niveau: age(derniere) > 14 ? 'alerte' : 'info', quoi: 'inactif', texte: `Pas de séance depuis ${age(derniere)} jours` });
    const st = (statut || [])[0];
    if (st && ['tension', 'non_productif'].includes(st.statut)) out.push({ niveau: 'alerte', quoi: 'statut', texte: `Statut : ${st.nom}` });
    if (st && st.statut === 'desentrainement') out.push({ niveau: 'info', quoi: 'statut', texte: 'Statut : Désentraînement' });
    const t = [...(tests || [])].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!t) out.push({ niveau: 'info', quoi: 'test', texte: 'Pas encore de test 3′ / 12′' });
    else if (age(t.date) > 84) out.push({ niveau: 'info', quoi: 'test', texte: `Test 3′ / 12′ de plus de 12 semaines (${new Date(`${t.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })})` });
    return out;
  },
});

// ---------- Valeurs simples (tuiles, phrases) ----------
dash.draw('val', (el) => {
  const id = el.getAttribute('data-source');
  const d = dash.data(id);
  if (d.status === 'loading') { el.textContent = '—'; return; }
  el.classList.remove('dash-skeleton');
  if (d.status !== 'ok' || !Array.isArray(d.data)) { el.textContent = '—'; return; }
  let row = null;
  const r = el.getAttribute('data-row');
  const w = el.getAttribute('data-where');
  if (r != null) row = d.data[r === 'last' ? d.data.length - 1 : Number(r)];
  else if (w) { const [k, v] = w.split('='); row = d.data.find((x) => String(x[decodeURIComponent(k)]) === decodeURIComponent(v)); }
  const v = row ? row[el.getAttribute('data-field')] : null;
  el.textContent = v == null || v === '' ? '—' : String(v);
  const tone = el.getAttribute('data-tone');
  el.classList.remove('lab-ok', 'lab-warn', 'lab-bad');
  if (tone && row && row[tone]) el.classList.add(`lab-${row[tone]}`);
});

// ---------- Tableaux ----------
const labTable = (name, id, key, colonnes) => {
  dash.draw(name, (tb) => {
    const d = dash.data(id);
    if (d.status !== 'ok' || !Array.isArray(d.data)) { tb.replaceChildren(); return; }
    const cols = typeof colonnes === 'function' ? colonnes() : colonnes;
    tb.replaceChildren(...d.data.map((row) => {
      const tr = document.createElement('tr');
      tr.setAttribute('data-key', encodeURIComponent(String(row[key])));
      for (const c of cols) {
        const td = document.createElement('td');
        const v = typeof c.f === 'function' ? c.f(row) : row[c.k];
        td.textContent = v == null || v === '' ? '—' : String(v);
        if (c.cls) td.className = c.cls;
        if (td.textContent === '—') td.classList.add('vide');
        tr.appendChild(td);
      }
      return tr;
    }));
  });
};
labTable('t-allures', 'allures_vc', 'zone', [
  { k: 'zone' }, { k: 'pct_txt', cls: 'num' }, { k: 'allure_txt', cls: 'num' }, { k: 'kmh_txt', cls: 'num' },
]);
labTable('t-tests-vc', 'tests_vc', 'date', [
  { k: 'date', f: (r) => new Date(`${r.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' }) },
  { k: 'd3', cls: 'num', f: (r) => `${r.d3} m` }, { k: 'd12', cls: 'num', f: (r) => `${r.d12} m` }, { k: 'vc_txt', cls: 'num' }, { k: 'dprime_m', cls: 'num', f: (r) => `${r.dprime_m} m` },
]);
labTable('t-predicteur', 'predicteur', 'distance', [
  { k: 'distance' }, { k: 'temps_txt', cls: 'num' }, { k: 'seances_txt', cls: 'num col-seances' }, { k: 'allure_txt', cls: 'num' },
]);
const moi = () => !dash.params().athlete;
labTable('t-matrix', 'matrix', 'axe', () => [
  { k: 'axe' }, { k: 'score_txt', cls: 'num' }, { k: 'mesure' }, { k: 'bareme', cls: 'muted' },
]);
labTable('t-durees', 'endurance_durees', 'tranche', [{ k: 'tranche' }, { k: 'sorties', cls: 'num' }, { k: 'derive_txt', cls: 'num' }, { k: 'verdict' }]);
labTable('t-terrain', 'terrain', 'id', [
  { k: 'date', f: (r) => lab.fdy(lab.parse(r.date)) }, { k: 'seance' }, { k: 'dplus', cls: 'num', f: (r) => `${r.dplus} m` },
  { k: 'vam_mh', cls: 'num', f: (r) => `${r.vam_mh} m/h` }, { k: 'vdm_mh', cls: 'num', f: (r) => `${r.vdm_mh} m/h` },
]);
labTable('t-intensite', 'intensite', 'bloc', [{ k: 'bloc' }, { k: 'pct_4', cls: 'num', f: (r) => `${r.pct_4} %` }, { k: 'pct_12', cls: 'num', f: (r) => `${r.pct_12} %` }]);
labTable('t-derive', 'derive', 'id', [
  { k: 'date', f: (r) => lab.fd(lab.parse(r.date)) }, { k: 'seance' }, { k: 'duree_txt', cls: 'num' }, { k: 'allure_txt', cls: 'num' },
  { k: 'fc_moy', cls: 'num' }, { k: 'derive_txt', cls: 'num' }, { k: 'regularite_txt', cls: 'num' }, { k: 'lecture' },
]);
labTable('t-dernieres', 'dernieres', 'id', [
  { k: 'date', f: (r) => lab.fd(lab.parse(r.date)) }, { k: 'seance' }, { k: 'sport' }, { k: 'duree_txt', cls: 'num' },
  { k: 'km_txt', cls: 'num' }, { k: 'allure_txt', cls: 'num' }, { k: 'charge', cls: 'num' }, { k: 'rpe', cls: 'num' },
]);

// ---------- Runner Matrix (radar) ----------
dash.draw('radar', (el) => {
  if (!lab.ready(el, 'matrix')) return;
  const rows = dash.data('matrix').data;
  const W = Math.max(240, Math.floor(el.clientWidth || 320));
  const H = Math.min(380, Math.max(260, W * 0.8));
  el.replaceChildren();
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('class', 'lab-svg').attr('role', 'img')
    .attr('aria-label', `Profil coureur : ${rows.map((r) => `${r.axe} ${r.score ?? 'non noté'}`).join(', ')}`);
  const cx = W / 2, cy = H / 2 + 4;
  const R = Math.max(60, Math.min(W / 2 - (W < 460 ? 112 : 88), H / 2 - 34));
  const n = rows.length;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const at = (i, v) => [cx + Math.cos(ang(i)) * R * (v ?? 0) / 100, cy + Math.sin(ang(i)) * R * (v ?? 0) / 100];
  const g = svg.append('g');
  [25, 50, 75, 100].forEach((lv) => g.append('polygon').attr('class', 'lab-ring').attr('points', rows.map((_, i) => at(i, lv).join(',')).join(' ')));
  rows.forEach((_, i) => g.append('line').attr('class', 'lab-ring').attr('x1', cx).attr('y1', cy).attr('x2', at(i, 100)[0]).attr('y2', at(i, 100)[1]));
  if (rows.some((r) => r.enduraw != null)) {
    g.append('polygon').attr('points', rows.map((r, i) => at(i, r.enduraw).join(',')).join(' '))
      .style('fill', 'none').style('stroke', dash.colors[1]).style('stroke-width', 2).style('stroke-dasharray', '5 4');
  }
  const pts = rows.map((r, i) => at(i, r.score));
  const poly = g.append('polygon').attr('points', pts.map((p) => p.join(',')).join(' '))
    .style('fill', dash.colors[0]).style('fill-opacity', 0.18).style('stroke', dash.colors[0]).style('stroke-width', 2);
  const tip = lab.tip(el);
  const f1 = (v) => (v == null ? '—' : lab.n(v, 1));
  rows.forEach((r, i) => {
    const a = ang(i), lx = cx + Math.cos(a) * (R + 14), ly = cy + Math.sin(a) * (R + 14);
    const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    const t = g.append('text').attr('class', 'lab-radar-label').attr('x', lx).attr('y', ly + (Math.sin(a) > 0.5 ? 10 : Math.sin(a) < -0.5 ? -4 : 4)).attr('text-anchor', anchor);
    const long = W < 460 && r.axe.indexOf(' de ') > 0;
    if (long) { t.append('tspan').text(r.axe.split(' de ')[0]); t.append('tspan').attr('x', lx).attr('dy', 15).text(`de ${r.axe.split(' de ')[1]}`); } else t.append('tspan').text(r.axe);
    t.append('tspan').attr('class', 'lab-radar-score').attr('dx', 6).text(f1(r.score));
    g.append('circle').attr('cx', pts[i][0]).attr('cy', pts[i][1]).attr('r', 4.5).style('fill', dash.colors[0])
      .on('pointerenter', () => tip.show([r.enduraw != null ? `${r.axe} : ${f1(r.score)} (repère : ${f1(r.enduraw)})` : `${r.axe} : ${f1(r.score)}`, r.mesure, `Barème : ${r.bareme}`], pts[i][0], pts[i][1]))
      .on('pointerleave', () => tip.hide());
  });
  if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches && !el.__anim && rows.some((r) => r.score != null)) {
    el.__anim = true;
    poly.attr('transform', `translate(${cx},${cy}) scale(0.2) translate(${-cx},${-cy})`).transition().duration(600).attr('transform', null);
  }
});

// ---------- Forme / fatigue ----------
dash.draw('forme', (el) => {
  if (!lab.ready(el, 'charge')) return;
  const all = dash.data('charge').data.map((r) => ({ ...r, d: lab.parse(r.date) })).sort((a, b) => a.d - b.d);
  if (!all.length) { lab.empty(el, 'Aucune donnée de charge.'); return; }
  const last = all[all.length - 1].d;
  const from = d3.utcMonth.offset(last, -(window.labRange || 6));
  const rows = all.filter((r) => r.d >= from);
  const f = lab.frame(el, { h: 300, ml: 34, mb: 24, label: 'Courbes fitness, fatigue et forme' });
  const topH = f.ih * 0.62, gap = 18, botH = f.ih - topH - gap;
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => r.d)).range([0, f.iw]);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => Math.max(r.fitness, r.fatigue)) * 1.08 || 10]).nice().range([topH, 0]);
  const ext = d3.max(rows, (r) => Math.abs(r.forme)) || 10;
  const y2 = d3.scaleLinear().domain([-ext, ext]).nice().range([topH + gap + botH, topH + gap]);
  lab.axisY(f.g, y, f.iw, (v) => v, 4);
  const a2 = f.g.append('g').attr('class', 'lab-axis').call(d3.axisLeft(y2).ticks(3).tickSize(-f.iw));
  a2.select('.domain').remove(); a2.selectAll('.tick line').attr('class', 'lab-grid');
  f.g.append('line').attr('class', 'lab-ref').attr('x1', 0).attr('x2', f.iw).attr('y1', y2(0)).attr('y2', y2(0));
  lab.axisX(f.g, x, f.ih, (d) => lab.fm(d), d3.utcMonth.every(Math.max(1, Math.ceil((window.labRange || 6) * 46 / f.iw))));
  const line = (k, sc) => d3.line().x((r) => x(r.d)).y((r) => sc(r[k]));
  f.g.append('path').datum(rows).attr('class', 'lab-line').style('stroke', dash.colors[0]).attr('d', line('fitness', y));
  f.g.append('path').datum(rows).attr('class', 'lab-line lab-thin').style('stroke', dash.colors[1]).attr('d', line('fatigue', y));
  f.g.append('path').datum(rows).attr('class', 'lab-area').style('fill', dash.colors[2])
    .attr('d', d3.area().x((r) => x(r.d)).y0(y2(0)).y1((r) => y2(r.forme)));
  f.g.append('path').datum(rows).attr('class', 'lab-line lab-thin').style('stroke', dash.colors[2]).attr('d', line('forme', y2));
  const tip = lab.tip(el);
  const cur = f.g.append('line').attr('class', 'lab-cursor').attr('y1', 0).attr('y2', f.ih).style('opacity', 0);
  const bis = d3.bisector((r) => r.d).center;
  f.g.append('rect').attr('width', f.iw).attr('height', f.ih).attr('fill', 'transparent')
    .on('pointermove', (ev) => {
      const [mx] = d3.pointer(ev); const r = rows[bis(rows, x.invert(mx))];
      cur.attr('x1', x(r.d)).attr('x2', x(r.d)).style('opacity', 1);
      tip.show([lab.fdy(r.d), `Fitness ${lab.n(r.fitness, 1)}`, `Fatigue ${lab.n(r.fatigue, 1)}`, `Forme ${lab.n(r.forme, 1)}`, `Charge du jour ${lab.n(r.charge, 0)}`], x(r.d) + f.ml, y(r.fitness) + f.mt);
    })
    .on('pointerleave', () => { tip.hide(); cur.style('opacity', 0); });
});

// ---------- Volume hebdo ----------
dash.draw('volume', (el) => {
  if (!lab.ready(el, 'hebdo')) return;
  const rows = dash.data('hebdo').data.map((r) => ({ ...r, d: lab.parse(r.semaine) }));
  const f = lab.frame(el, { h: 240, ml: 34, label: 'Kilomètres de course par semaine sur 26 semaines' });
  const x = d3.scaleBand().domain(rows.map((r) => r.semaine)).range([0, f.iw]).padding(0.22);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.km_course) || 10]).nice().range([f.ih, 0]);
  lab.axisY(f.g, y, f.iw, (v) => v, 4);
  const step = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor(f.iw / 60))));
  const ax = f.g.append('g').attr('class', 'lab-axis').attr('transform', `translate(0,${f.ih})`)
    .call(d3.axisBottom(x).tickSizeOuter(0).tickValues(rows.filter((_, i) => (rows.length - 1 - i) % step === 0).map((r) => r.semaine)).tickFormat((s) => lab.fd(lab.parse(s))));
  ax.select('.domain').attr('class', 'lab-grid');
  const tip = lab.tip(el);
  f.g.selectAll('rect.bar').data(rows).join('rect').attr('class', 'bar')
    .attr('x', (r) => x(r.semaine)).attr('width', x.bandwidth()).attr('y', (r) => y(r.km_course)).attr('height', (r) => f.ih - y(r.km_course))
    .attr('rx', 2).style('fill', (r, i) => (i === rows.length - 1 ? 'var(--cds-chart-muted)' : dash.colors[0]))
    .on('pointerenter', (ev, r) => tip.show([`Semaine du ${lab.fdy(r.d)}`, `${lab.n(r.km_course, 1)} km de course · ${lab.n(r.h_course, 1)} h`, `Autres sports : ${lab.n(r.h_autres, 1)} h`, `${r.seances} séances · charge ${r.charge}`], x(r.semaine) + f.ml + x.bandwidth() / 2, y(r.km_course) + f.mt))
    .on('pointerleave', () => tip.hide());
});

// ---------- Vitesse critique : profil vitesse / durée ----------
dash.draw('cs-chart', (el) => {
  if (!lab.ready(el, 'efforts', 'cs')) return;
  const pts = dash.data('efforts').data.filter((r) => r.type === 'time' && r.valeur > 0).map((r) => ({ ...r, kmh: 3600 / r.valeur }));
  const cs = dash.data('cs').data[0];
  if (!pts.length || !cs) { lab.empty(el, 'Pas assez d’efforts pour calculer la vitesse critique.'); return; }
  // Points du calcul : le test, les efforts entiers, ou en secours les meilleurs passages
  const calc = cs.points ? cs.points.map((p) => ({ ...p, kmh: (p.d / p.t) * 3.6 })) : pts.filter((p) => p.fenetre >= 180 && p.fenetre <= 1200).map((p) => ({ t: p.fenetre, kmh: p.kmh, quoi: `Meilleur passage de ${lab.durShort(p.fenetre)}`, date: p.date }));
  const entiers = cs.source === 'test' || cs.source === 'entiers';
  const f = lab.frame(el, { h: 250, ml: 34, mb: 28, label: 'Meilleure vitesse par durée et modèle de vitesse critique' });
  const x = d3.scaleLog().domain([50, 4000]).range([0, f.iw]);
  const model = d3.range(Math.log(120), Math.log(3800), 0.05).map((l) => Math.exp(l)).map((t) => ({ t, kmh: (cs.vc_ms + cs.dprime_m / t) * 3.6 }));
  const tous = [...pts.map((p) => p.kmh), ...calc.map((p) => p.kmh)];
  const y = d3.scaleLinear().domain([Math.min(d3.min(tous), cs.vc_kmh) - 1, d3.max(tous) + 0.8]).nice().range([f.ih, 0]);
  lab.axisY(f.g, y, f.iw, (v) => v, 4);
  const ticks = [60, 180, 300, 600, 1200, 1800, 3600].filter((t) => f.iw > 320 || [60, 300, 1200, 3600].includes(t));
  const ax = f.g.append('g').attr('class', 'lab-axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).tickValues(ticks).tickSizeOuter(0).tickFormat((t) => (t < 3600 ? `${t / 60}′` : '1 h')));
  ax.select('.domain').attr('class', 'lab-grid');
  f.g.append('line').attr('class', 'lab-ref').attr('x1', 0).attr('x2', f.iw).attr('y1', y(cs.vc_kmh)).attr('y2', y(cs.vc_kmh));
  f.g.append('text').attr('class', 'lab-note').attr('x', f.iw).attr('y', y(cs.vc_kmh) + 15).attr('text-anchor', 'end').text(`Vc ${cs.vc_txt}`);
  f.g.append('path').datum(model).attr('class', 'lab-line lab-thin').style('stroke', dash.colors[1]).style('stroke-dasharray', '4 3')
    .attr('d', d3.line().x((p) => x(p.t)).y((p) => y(p.kmh)));
  const tip = lab.tip(el);
  // Meilleurs passages de la montre : en gris quand le calcul repose sur des efforts entiers ou un test
  f.g.selectAll('circle.seg').data(pts).join('circle').attr('class', 'seg').attr('cx', (p) => x(p.fenetre)).attr('cy', (p) => y(p.kmh)).attr('r', 4)
    .style('fill', (p) => (!entiers && p.fenetre >= 180 && p.fenetre <= 1200 ? dash.colors[0] : 'var(--cds-chart-muted)'))
    .on('pointerenter', (ev, p) => tip.show([`Meilleur passage sur ${lab.durShort(p.fenetre)}`, `${lab.pace(p.valeur)}/km · ${lab.n(p.kmh, 1)} km/h`, `${lab.fdy(lab.parse(p.date))} · ${p.seance}`], x(p.fenetre) + f.ml, y(p.kmh) + f.mt))
    .on('pointerleave', () => tip.hide());
  if (entiers) f.g.selectAll('circle.calc').data(calc).join('circle').attr('class', 'calc').attr('cx', (p) => x(p.t)).attr('cy', (p) => y(p.kmh)).attr('r', 6.5)
    .style('fill', dash.colors[0]).style('stroke', 'var(--bg)').style('stroke-width', 2)
    .on('pointerenter', (ev, p) => tip.show([p.quoi, `${lab.durShort(p.t)} · ${Math.round(p.d)} m`, `${lab.pace(1000 / (p.d / p.t))}/km · ${lab.n(p.kmh, 1)} km/h`, lab.fdy(lab.parse(p.date))], x(p.t) + f.ml, y(p.kmh) + f.mt))
    .on('pointerleave', () => tip.hide());
});

// ---------- Progression : chronos prédits, tests, séances et courses ----------
const LAB_PROG_STYLE = { vc: ['Prédiction Vc', 0], test: ['Test 3′ / 12′', 3], seance: ['Séance spécifique', 1], course: ['Course', 2] };
const labCouleur = (i) => (dash.colors && dash.colors[i]) || ['#002b5c', '#d49a00', '#14a44d', '#7b5cd6'][i];
dash.draw('progression-chart', (el) => {
  if (!lab.ready(el, 'progression')) return;
  const tous = dash.data('progression').data, sec = el.closest('section');
  const leg = sec && sec.querySelector('#prog-legende');
  const compte = (D) => tous.filter((p) => p.d === D).length;
  if (!window.labDist || !compte(window.labDist)) window.labDist = compte(10000) ? 10000 : [5000, 21097, 42195].sort((a, b) => compte(b) - compte(a))[0];
  const D = window.labDist, nom = (LAB_PROG_D.find(([d]) => d === D) || [0, ''])[1];
  if (sec) sec.querySelectorAll('#prog-seg button').forEach((b) => { b.setAttribute('aria-pressed', String(Number(b.dataset.d) === D)); b.disabled = !compte(Number(b.dataset.d)); });
  const rows = tous.filter((p) => p.d === D).map((p) => ({ ...p, t: lab.parse(p.date) })).sort((a, b) => a.t - b.t);
  if (!rows.length) { lab.empty(el, 'Pas encore de point sur cette distance.'); if (leg) leg.textContent = ''; return; }
  const long = d3.max(rows, (r) => r.temps_s) >= 3600;
  const f = lab.frame(el, { h: 260, ml: long ? 44 : 48, mb: 26, label: `Évolution de tes chronos sur ${nom}` });
  const [t0, t1] = d3.extent(rows, (r) => r.t);
  const x = d3.scaleUtc().domain([d3.utcDay.offset(t0, -10), d3.utcDay.offset(t1, 10)]).range([0, f.iw]);
  const tmin = d3.min(rows, (r) => r.temps_s), tmax = d3.max(rows, (r) => r.temps_s), pad = Math.max(10, (tmax - tmin) * 0.15);
  const y = d3.scaleLinear().domain([tmax + pad, tmin - pad]).range([f.ih, 0]); // le plus rapide en haut
  // Au-delà d'une heure, graduations à la minute (3h05) pour tenir sur téléphone
  lab.axisY(f.g, y, f.iw, (v) => (long ? `${Math.floor(Math.round(v / 60) / 60)}h${String(Math.round(v / 60) % 60).padStart(2, '0')}` : labF.hms(v)), 4);
  lab.axisX(f.g, x, f.ih, (d) => lab.fd(d), Math.max(2, Math.floor(f.iw / 85))).select('.domain').attr('class', 'lab-grid');
  const vc = rows.filter((r) => r.type === 'vc');
  if (vc.length > 1) f.g.append('path').datum(vc).attr('class', 'lab-line').style('stroke', dash.colors[0]).attr('d', d3.line().x((r) => x(r.t)).y((r) => y(r.temps_s)));
  const tip = lab.tip(el);
  const montrer = (ev, r) => tip.show([`${lab.fdy(r.t)} · ${LAB_PROG_STYLE[r.type][0]}`, r.label, `${labF.hms(r.temps_s)} (${labF.allure((r.temps_s / D) * 1000)})`], x(r.t) + f.ml, y(r.temps_s) + f.mt);
  const coul = (r) => labCouleur(LAB_PROG_STYLE[r.type][1]);
  f.g.selectAll('circle.p').data(rows.filter((r) => r.type !== 'test')).join('circle').attr('class', 'p')
    .attr('cx', (r) => x(r.t)).attr('cy', (r) => y(r.temps_s)).attr('r', (r) => (r.type === 'course' ? 6.5 : r.type === 'seance' ? 5 : 4))
    .style('fill', (r) => (r.type === 'seance' ? 'var(--bg)' : coul(r))).style('stroke', (r) => (r.type === 'seance' ? coul(r) : 'var(--bg)')).style('stroke-width', 2)
    .on('pointerenter', montrer).on('pointerleave', () => tip.hide());
  f.g.selectAll('path.t').data(rows.filter((r) => r.type === 'test')).join('path').attr('class', 't')
    .attr('d', d3.symbol().type(d3.symbolDiamond).size(110)).attr('transform', (r) => `translate(${x(r.t)},${y(r.temps_s)})`)
    .style('fill', coul).style('stroke', 'var(--bg)').style('stroke-width', 1.5)
    .on('pointerenter', montrer).on('pointerleave', () => tip.hide());
  if (leg) {
    const types = Object.keys(LAB_PROG_STYLE).filter((k) => rows.some((r) => r.type === k));
    const pastilles = types.map((k) => `<span><i style='background:${k === 'seance' ? 'transparent' : labCouleur(LAB_PROG_STYLE[k][1])};border-color:${labCouleur(LAB_PROG_STYLE[k][1])}${k === 'test' ? ';border-radius:2px;transform:rotate(45deg) scale(.85)' : ''}'></i>${LAB_PROG_STYLE[k][0]}</span>`).join('');
    // Une phrase sur l'évolution de la prédiction, dès 2 semaines d'écart
    let phrase = '';
    if (vc.length > 1 && (vc[vc.length - 1].t - vc[0].t) >= 14 * 86400000) {
      const a = vc[0], b = vc[vc.length - 1], d = b.temps_s - a.temps_s;
      phrase = ` Prédiction sur ${nom} : ${labF.hms(a.temps_s)} le ${lab.fd(a.t)}, ${labF.hms(b.temps_s)} aujourd’hui (${d <= 0 ? '−' : '+'}${labF.hms(Math.abs(d))}).`;
    }
    leg.innerHTML = pastilles + (phrase ? `<b>${phrase}</b>` : '');
  }
});

// ---------- VO2max de la montre ----------
dash.draw('vo2-chart', (el) => {
  if (!lab.ready(el, 'vo2max_serie')) return;
  const rows = dash.data('vo2max_serie').data.map((r) => ({ ...r, d: lab.parse(r.date) })).sort((a, b) => a.d - b.d);
  if (rows.length < 5) { el.replaceChildren(); return; }
  const f = lab.frame(el, { h: 180, ml: 34, mb: 24, label: 'VO2max estimée par ta montre' });
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => r.d)).range([0, f.iw]);
  const y = d3.scaleLinear().domain([d3.min(rows, (r) => r.valeur) - 1.5, d3.max(rows, (r) => r.valeur) + 1.5]).nice().range([f.ih, 0]);
  lab.axisY(f.g, y, f.iw, (v) => v, 4);
  lab.axisX(f.g, x, f.ih, (d) => lab.fm(d), d3.utcMonth.every(Math.max(1, Math.ceil(6 * 46 / f.iw))));
  f.g.append('path').datum(rows).attr('class', 'lab-line').style('stroke', dash.colors[0]).attr('d', d3.line().curve(d3.curveStepAfter).x((r) => x(r.d)).y((r) => y(r.valeur)));
  const tip = lab.tip(el), bis = d3.bisector((r) => r.d).center;
  const cur = f.g.append('line').attr('class', 'lab-cursor').attr('y1', 0).attr('y2', f.ih).style('opacity', 0);
  f.g.append('rect').attr('width', f.iw).attr('height', f.ih).attr('fill', 'transparent')
    .on('pointermove', (ev) => { const [mx] = d3.pointer(ev); const r = rows[bis(rows, x.invert(mx))]; cur.attr('x1', x(r.d)).attr('x2', x(r.d)).style('opacity', 1); tip.show([lab.fdy(r.d), `VO2max ${r.valeur}`], x(r.d) + f.ml, y(r.valeur) + f.mt); })
    .on('pointerleave', () => { tip.hide(); cur.style('opacity', 0); });
});

// ---------- Évolution de la Vc, test après test ----------
dash.draw('vc-evol', (el) => {
  if (!lab.ready(el, 'tests_vc')) return;
  const rows = dash.data('tests_vc').data.map((r) => ({ ...r, t: lab.parse(r.date) }));
  el.hidden = rows.length < 2;
  if (rows.length < 2) { el.replaceChildren(); return; }
  const f = lab.frame(el, { h: 200, ml: 34, mb: 28, label: 'Évolution de la vitesse critique, test après test' });
  const x = d3.scaleTime().domain(d3.extent(rows, (r) => r.t)).range([10, f.iw - 10]);
  const y = d3.scaleLinear().domain([d3.min(rows, (r) => r.vc_kmh) - 0.5, d3.max(rows, (r) => r.vc_kmh) + 0.5]).nice().range([f.ih, 0]);
  lab.axisY(f.g, y, f.iw, (v) => lab.n(v, 1), 4);
  const ax = f.g.append('g').attr('class', 'lab-axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(Math.min(rows.length, f.iw > 320 ? 6 : 3)).tickSizeOuter(0).tickFormat((d) => d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })));
  ax.select('.domain').attr('class', 'lab-grid');
  f.g.append('path').datum(rows).attr('class', 'lab-line').style('stroke', dash.colors[0]).attr('d', d3.line().x((r) => x(r.t)).y((r) => y(r.vc_kmh)));
  const tip = lab.tip(el);
  f.g.selectAll('circle.t').data(rows).join('circle').attr('class', 't').attr('cx', (r) => x(r.t)).attr('cy', (r) => y(r.vc_kmh)).attr('r', 5.5)
    .style('fill', dash.colors[0]).style('stroke', 'var(--bg)').style('stroke-width', 2)
    .on('pointerenter', (ev, r) => tip.show([`Test du ${lab.fdy(r.t)}`, `3′ : ${r.d3} m · 12′ : ${r.d12} m`, `Vc ${r.vc_txt} (${r.allure_txt}) · D′ ${r.dprime_m} m`], x(r.t) + f.ml, y(r.vc_kmh) + f.mt))
    .on('pointerleave', () => tip.hide());
});

// ---------- Coût cardiaque par vitesse ----------
dash.draw('cardio-chart', (el) => {
  if (!lab.ready(el, 'cardio')) return;
  const rows = dash.data('cardio').data;
  if (rows.length < 2) { lab.empty(el, 'Pas assez de points de FC et de vitesse sur les sorties récentes.'); return; }
  const f = lab.frame(el, { h: 250, ml: 34, mb: 28, label: 'Fréquence cardiaque médiane selon la vitesse' });
  const x = d3.scaleLinear().domain(d3.extent(rows, (r) => r.vitesse_kmh)).nice().range([0, f.iw]);
  const y = d3.scaleLinear().domain([d3.min(rows, (r) => r.fc_q25) - 5, d3.max(rows, (r) => r.fc_q75) + 5]).nice().range([f.ih, 0]);
  lab.axisY(f.g, y, f.iw, (v) => v, 4);
  lab.axisX(f.g, x, f.ih, (v) => `${v}`, Math.max(3, Math.floor(f.iw / 60))).select('.domain').attr('class', 'lab-grid');
  f.g.append('path').datum(rows).attr('class', 'lab-band').style('fill', dash.colors[0])
    .attr('d', d3.area().x((r) => x(r.vitesse_kmh)).y0((r) => y(r.fc_q25)).y1((r) => y(r.fc_q75)));
  f.g.append('path').datum(rows).attr('class', 'lab-line').style('stroke', dash.colors[0]).attr('d', d3.line().x((r) => x(r.vitesse_kmh)).y((r) => y(r.fc_med)));
  const tip = lab.tip(el);
  f.g.selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.vitesse_kmh)).attr('cy', (r) => y(r.fc_med)).attr('r', 3.5).style('fill', dash.colors[0])
    .on('pointerenter', (ev, r) => tip.show([r.tranche, `FC médiane ${r.fc_med} bpm`, `Moitié des points entre ${r.fc_q25} et ${r.fc_q75} bpm`, `${r.points} points`], x(r.vitesse_kmh) + f.ml, y(r.fc_med) + f.mt))
    .on('pointerleave', () => tip.hide());
  f.g.append('text').attr('class', 'lab-note').attr('x', f.iw).attr('y', f.ih - 6).attr('text-anchor', 'end').text('km/h');
});

// ---------- FC à la vitesse de référence au fil des sorties ----------
dash.draw('fc12-chart', (el) => {
  if (!lab.ready(el, 'derive')) return;
  const rows = dash.data('derive').data.filter((r) => r.fc_ref != null).map((r) => ({ ...r, d: lab.parse(r.date) })).sort((a, b) => a.d - b.d);
  if (rows.length < 2) { lab.empty(el, 'Pas assez de sorties passées à la vitesse de référence.'); return; }
  const f = lab.frame(el, { h: 220, ml: 34, label: `FC médiane à ${rows[0].vref_txt}, sortie par sortie` });
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => r.d)).range([0, f.iw]);
  const y = d3.scaleLinear().domain([d3.min(rows, (r) => r.fc_ref) - 4, d3.max(rows, (r) => r.fc_ref) + 4]).nice().range([f.ih, 0]);
  lab.axisY(f.g, y, f.iw, (v) => v, 4);
  lab.axisX(f.g, x, f.ih, (d) => lab.fd(d), Math.max(2, Math.floor(f.iw / 80))).select('.domain').attr('class', 'lab-grid');
  f.g.append('path').datum(rows).attr('class', 'lab-line lab-thin').style('stroke', dash.colors[0]).attr('d', d3.line().x((r) => x(r.d)).y((r) => y(r.fc_ref)));
  const tip = lab.tip(el);
  f.g.selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.d)).attr('cy', (r) => y(r.fc_ref)).attr('r', 4).style('fill', dash.colors[0])
    .on('pointerenter', (ev, r) => tip.show([`${lab.fdy(r.d)} · ${r.seance}`, `FC médiane à ${r.vref_txt} : ${r.fc_ref} bpm`, `Dérive ${r.derive_txt}`], x(r.d) + f.ml, y(r.fc_ref) + f.mt))
    .on('pointerleave', () => tip.hide());
});

// ---------- Zones d'allure ----------
dash.draw('zones-chart', (el) => {
  if (!lab.ready(el, 'zones')) return;
  const rows = dash.data('zones').data;
  if (!rows.length) { lab.empty(el, 'Aucun temps en zone sur la période.'); return; }
  el.replaceChildren();
  const W = Math.max(240, Math.floor(el.clientWidth || 320));
  const barH = 11, gap = 3, rowH = 2 * barH + gap + 9, H = rows.length * rowH + 10;
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('class', 'lab-svg').attr('role', 'img')
    .attr('aria-label', 'Part du temps par zone d’allure sur 4 et 12 semaines');
  const probe = svg.append('g');
  const lw = d3.max(rows, (r) => { const t = probe.append('text').attr('class', 'lab-axis-text').text(r.zone); const l = t.node().getComputedTextLength(); t.remove(); return l; }) || 80;
  const ml = Math.min(W * 0.45, lw + 10), mr = 44;
  const g = svg.append('g').attr('transform', `translate(${ml},4)`);
  const iw = W - ml - mr;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => Math.max(r.pct_4, r.pct_12)) || 1]).range([0, iw]);
  const tip = lab.tip(el);
  rows.forEach((r, i) => {
    const y0 = i * rowH;
    g.append('text').attr('class', 'lab-axis-text').attr('x', -8).attr('y', y0 + barH + gap / 2 + 4).attr('text-anchor', 'end').text(r.zone);
    [['pct_4', 0, '4 semaines'], ['pct_12', 1, '12 semaines']].forEach(([k, j, lbl]) => {
      g.append('rect').attr('x', 0).attr('y', y0 + j * (barH + gap)).attr('width', Math.max(1, x(r[k]))).attr('height', barH).attr('rx', 2)
        .style('fill', dash.colors[j])
        .on('pointerenter', () => tip.show([r.zone, `${lbl} : ${lab.n(r[k], 1)} % du temps`], x(r[k]) + ml, y0 + 4))
        .on('pointerleave', () => tip.hide());
      g.append('text').attr('class', 'lab-axis-text lab-small').attr('x', x(r[k]) + 4).attr('y', y0 + j * (barH + gap) + barH - 1).text(`${lab.n(r[k], 1)} %`);
    });
  });
});

// ---------- VFC et FC repos ----------
const labSerie = (name, id, { band, unit, label }) => {
  dash.draw(name, (el) => {
    if (!lab.ready(el, id)) return;
    const rows = dash.data(id).data.map((r) => ({ ...r, d: lab.parse(r.date) }));
    if (rows.length < 2) { lab.empty(el, 'Pas assez de mesures sur 90 jours.'); return; }
    const f = lab.frame(el, { h: 220, ml: 34, label });
    const x = d3.scaleUtc().domain(d3.extent(rows, (r) => r.d)).range([0, f.iw]);
    const lo = d3.min(rows, (r) => Math.min(r.valeur, band && r.bas != null ? r.bas : Infinity));
    const hi = d3.max(rows, (r) => Math.max(r.valeur, band && r.haut != null ? r.haut : -Infinity));
    const y = d3.scaleLinear().domain([lo - 3, hi + 3]).nice().range([f.ih, 0]);
    lab.axisY(f.g, y, f.iw, (v) => v, 4);
    lab.axisX(f.g, x, f.ih, (d) => lab.fd(d), Math.max(2, Math.floor(f.iw / 80))).select('.domain').attr('class', 'lab-grid');
    if (band) {
      const b = rows.filter((r) => r.bas != null);
      f.g.append('path').datum(b).attr('class', 'lab-band').style('fill', 'var(--cds-chart-muted)')
        .attr('d', d3.area().x((r) => x(r.d)).y0((r) => y(r.bas)).y1((r) => y(r.haut)));
    }
    f.g.selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.d)).attr('cy', (r) => y(r.valeur)).attr('r', 2.5)
      .style('fill', dash.colors[0]).style('opacity', 0.45);
    f.g.append('path').datum(rows).attr('class', 'lab-line').style('stroke', dash.colors[0]).attr('d', d3.line().x((r) => x(r.d)).y((r) => y(r.moy7)));
    const tip = lab.tip(el);
    const cur = f.g.append('line').attr('class', 'lab-cursor').attr('y1', 0).attr('y2', f.ih).style('opacity', 0);
    const bis = d3.bisector((r) => r.d).center;
    f.g.append('rect').attr('width', f.iw).attr('height', f.ih).attr('fill', 'transparent')
      .on('pointermove', (ev) => {
        const [mx] = d3.pointer(ev); const r = rows[bis(rows, x.invert(mx))];
        cur.attr('x1', x(r.d)).attr('x2', x(r.d)).style('opacity', 1);
        const lines = [lab.fdy(r.d), `Mesure ${lab.n(r.valeur, 0)} ${unit}`, `Moyenne 7 j ${lab.n(r.moy7, 1)} ${unit}`];
        if (band && r.bas != null) lines.push(`Norme ${lab.n(r.bas, 0)}–${lab.n(r.haut, 0)} ${unit}`);
        tip.show(lines, x(r.d) + f.ml, y(r.valeur) + f.mt);
      })
      .on('pointerleave', () => { tip.hide(); cur.style('opacity', 0); });
  });
};
labSerie('vfc-chart', 'vfc_tendance', { band: true, unit: 'ms', label: 'VFC quotidienne, moyenne 7 jours et norme' });
labSerie('fcr-chart', 'fcr_tendance', { band: false, unit: 'bpm', label: 'FC de repos quotidienne et moyenne 7 jours' });


// ---------- Mise en page de l'onglet ----------
const V = (src, champ, cls = '', ton = '') => `<span class='${cls}' data-draw='val' data-source='${src}' data-field='${champ}' data-row='0'${ton ? ` data-tone='${ton}'` : ''}>—</span>`;
const B = (src, champ) => `<b data-draw='val' data-source='${src}' data-field='${champ}' data-row='0'>—</b>`;
const tuile = (id, titre, src, champ, note, ton = '', unite = '') => `<div class='lab-tile' id='${id}'><span class='lab-label'>${titre}</span><span>${V(src, champ, 'lab-big', ton)}${unite ? `<span class='lab-unit'>${unite}</span>` : ''}</span><span class='lab-note-line'>${note}</span></div>`;
const mini = (titre, src, champ) => `<div><div class='lab-label'>${titre}</div>${V(src, champ, 'lab-big')}</div>`;
// Tableau : [titre, « num » ou vide] par colonne ; empile = fiches au lieu de colonnes sur téléphone
const table = (nom, cols, empile) => `<div class='lab-tablewrap'><table class='lab-table${empile ? ' stack' : ''}'><thead><tr>${cols.map(([t, c]) => `<th${c ? ` class='${c}'` : ''}>${t}</th>`).join('')}</tr></thead><tbody data-draw='${nom}'></tbody></table></div>`;
const legende = (l) => `<div class='lab-legend'>${l.map(([t, i, tiret]) => `<span><i class='lab-sw${tiret ? ' lab-sw-dash' : ''}' ${tiret ? 'data-swatch-line' : 'data-swatch'}='${i}'></i>${t}</span>`).join('')}</div>`;
const N = 'num';

dash.sortie = ['charge', 'efforts', 'etat', 'semaine', 'matrix', 'matrix_score', 'endurance_durees', 'terrain', 'hebdo', 'cs', 'tests_vc', 'allures_vc', 'statut', 'endurance_resume', 'progression', 'vo2max_serie', 'surveiller', 'predicteur', 'predicteur_info', 'cardio', 'derive', 'zones', 'intensite', 'vfc_tendance', 'fcr_tendance', 'dernieres'];

// base = blocs déjà présents dans le site (VMA et zones, zones cardiaques, records)
dash.html = (base, estMoi) => `<div class='lab'>
  ${base.hero}
  <section id='statut'>
    <h2>Ton statut d’entraînement</h2>
    <div class='lab-statut'><span class='lab-pastille' id='statut-pastille'></span><div><div class='lab-big'>${V('statut', 'nom')}</div><p class='lab-sub'>${V('statut', 'message')}</p></div></div>
    <ul class='lab-statut-liste'><li>${V('statut', 'prog_txt')}</li><li>${V('statut', 'vfc_txt')}</li><li>${V('statut', 'charge_txt')}</li></ul>
  </section>

  <section id='forme'>
    <h2>Ta forme du moment</h2>
    <p class='lab-lede'>Forme à ${B('etat', 'tsb_txt')} (${V('etat', 'etat')}), fitness à ${B('etat', 'ctl')} (${V('etat', 'ctl_delta_txt')} en 4 semaines)<span id='lede-vfc'> et VFC moyenne sur 7 jours à ${B('etat', 'vfc_7')} ms, ${V('etat', 'vfc_statut')}</span>.</p>
    <div class='lab-tiles'>
      ${tuile('tuile-forme', 'Forme (TSB)', 'etat', 'tsb_txt', V('etat', 'etat'), 'tsb_ton')}
      ${tuile('tuile-fitness', 'Fitness (CTL)', 'etat', 'ctl', `${V('etat', 'ctl_delta_txt', '', 'ctl_ton')} sur 28 jours`)}
      ${tuile('tuile-fatigue', 'Fatigue (ATL)', 'etat', 'atl', 'charge des 7 derniers jours')}
      ${tuile('tuile-semaine', 'Course cette semaine', 'semaine', 'km_txt', `moyenne des 4 semaines d’avant : ${V('semaine', 'moy4_txt')}`)}
      ${tuile('tuile-vfc', 'VFC (RMSSD), moyenne 7 j', 'etat', 'vfc_7', `norme ${V('etat', 'vfc_norme')}`, 'vfc_ton', 'ms')}
      ${tuile('tuile-fcr', 'FC de repos, moyenne 7 j', 'etat', 'fcr_7', `${V('etat', 'fcr_delta_txt', '', 'fcr_ton')} par rapport aux 60 jours d’avant`, '', 'bpm')}
    </div>
    <div class='lab-cardhead'><h3>Forme et fatigue</h3>
      <div class='lab-seg' role='group' aria-label='Période affichée'>${[3, 6, 12].map((m) => `<button type='button' data-m='${m}' aria-pressed='${m === (window.labRange || 6)}'>${m} mois</button>`).join('')}</div></div>
    <p class='lab-sub'>Fitness : ta charge sur environ 6 semaines. Fatigue : ta charge sur environ 1 semaine. Forme = fitness − fatigue, en bas : sous −10 tu es en charge, au-dessus de +5 tu es frais.</p>
    ${legende([['Fitness (CTL)', 0], ['Fatigue (ATL)', 1], ['Forme (TSB)', 2]])}
    <div class='lab-chart lab-chart-tall' data-draw='forme'></div>
  </section>

  <section id='predicteur'>
    <h2>Tes chronos prédits</h2>
    <p class='lab-sub'>Deux estimations : ta vitesse critique (voir le bloc Vitesse critique) et tes séances à allure spécifique. Parcours plat et conditions normales supposés.</p>
    ${table('t-predicteur', [['Distance'], ['Vc', N], ['Séances', 'num col-seances'], ['Allure Vc', N]])}
    <p class='lab-sub lab-apres'>${V('predicteur_info', 'calcul_txt')}</p>
    <p class='lab-sub'>${V('predicteur_info', 'fourchette_txt')}</p>
    <p class='lab-sub'>${V('predicteur_info', 'seances_txt')}</p>
    <p class='lab-sub' id='pred-conseil'>${V('predicteur_info', 'conseil_txt')}</p>
    <p class='lab-sub' id='pred-compare'>${V('predicteur_info', 'compare_txt')}</p>
  </section>

  <section id='progression'>
    <h2>Ta progression</h2>
    <p class='lab-sub'>Plus un point est haut, plus le chrono est rapide. La ligne, c’est ce que le site prédit avec ta Vc, gardé à chaque mise à jour. Les points : tes tests 3′ / 12′, tes séances à allure spécifique et tes vraies courses.</p>
    <div class='lab-seg' role='group' aria-label='Distance affichée' id='prog-seg'>${LAB_PROG_D.map(([d, n]) => `<button type='button' data-d='${d}' aria-pressed='false'>${n}</button>`).join('')}</div>
    <div class='lab-chart' data-draw='progression-chart'></div>
    <p class='lab-legende' id='prog-legende'></p>
    <div id='bloc-vo2'><h3>Ta VO2max (montre)</h3><p class='lab-sub'>Celle que ta montre envoie à Nolio, sur 6 mois. Elle bouge lentement : une hausse d’un point, c’est déjà un vrai progrès.</p><div class='lab-chart' data-draw='vo2-chart'></div></div>
  </section>

  <section id='matrix'>
    <h2>Profil coureur</h2>
    <p class='lab-sub'>Score moyen ${B('matrix_score', 'score_txt')}/100. Six qualités notées d’après tes données Nolio, avec le même barème pour tous les athlètes du groupe. Touche un point pour voir la mesure.</p>
    <div class='lab-split lab-large'><div class='lab-chart lab-radar' data-draw='radar'></div>
    ${table('t-matrix', [['Axe'], ['Score', N], ['Mesure'], ['Barème']], true)}</div>
    <div class='lab-grid2'>
      <div id='endurance'><h3>Ton endurance : ton cœur tient-il la distance ?</h3>
        <p class='lab-sub'>Quand tu cours longtemps à la même allure, ton cœur finit par monter un peu. Moins il monte entre le début et la fin de la sortie, plus tu es endurant. Repère : moins de 3 %, très bien ; jusqu’à 5 %, bien ; au-delà de 8 %, fragile.</p>
        <p class='lab-lede' id='endurance-phrase'>${V('endurance_resume', 'phrase')}</p>
        ${table('t-durees', [['Durée de la sortie'], ['Sorties', N], ['Le cœur monte de', N], ['Verdict']])}</div>
      <div id='terrain'><h3>Montée et descente : tes sorties les plus vallonnées</h3><p class='lab-sub'>Les 5 sorties de l’année avec le plus de D+, et ce que tu y as tenu sur 10 minutes en montée et en descente.</p>${table('t-terrain', [['Date'], ['Séance'], ['D+', N], ['Montée 10 min', N], ['Descente 10 min', N]])}</div>
    </div>
  </section>

  ${base.records}

  <section id='vitesse-critique'>
    <h2>Vitesse critique</h2>
    <p class='lab-sub'>La vitesse que tu peux tenir longtemps sans t’épuiser, et D′, ta réserve au-dessus. Calculée en priorité sur un test 3′ / 12′ de moins de 6 mois (saisi dans l’Espace coach ou dans Nolio), sinon sur tes 24 dernières semaines : courses et contre-la-montre de 2 à 20 minutes courus d’un bloc (gros points), ou à défaut tes meilleurs passages.</p>
    <p class='lab-sub'>Calcul : ${V('cs', 'source_txt')}</p>
    <div class='lab-mini'>${mini('Vc', 'cs', 'vc_txt')}${mini('Allure Vc', 'cs', 'vc_allure_txt')}${mini('D′', 'cs', 'dprime_txt')}${mini('Ajustement R²', 'cs', 'r2_txt')}</div>
    <div class='lab-chart' data-draw='cs-chart'></div>
    <div id='bloc-tests-vc'>
      <h3>Tes tests 3′ / 12′</h3>
      <div class='lab-chart' data-draw='vc-evol' id='vc-evol'></div>
      ${table('t-tests-vc', [['Date'], ['3′', N], ['12′', N], ['Vc', N], ['D′', N]])}
    </div>
  </section>

  <section id='allures'>
    <h2>Tes allures</h2>
    <p class='lab-sub'>Tes zones d’entraînement, de Z1 à Z12, calculées sur ta vitesse critique (${V('cs', 'vc_txt')}).</p>
    ${table('t-allures', [['Zone'], ['% Vc', N], ['Allure /km', N], ['km/h', N]])}
  </section>

  <section id='volume'>
    <h2>Kilomètres de course par semaine</h2>
    <p class='lab-sub'>26 semaines, séances et compétitions (route, tapis, trail). La barre grise est la semaine en cours. Touche une barre pour les heures, les autres sports et la charge.</p>
    <div class='lab-chart' data-draw='volume'></div>
  </section>

  <section id='cardio'>
    <h2>Efficacité cardiaque</h2>
    <p class='lab-sub'>Tes 30 dernières sorties d’au moins 20 minutes (16 semaines), sauf celles où le capteur décroche.</p>
    <div class='lab-grid2'>
      <div><h3>Ce que te coûte chaque vitesse</h3><p class='lab-sub'>FC médiane par tranche de 0,5 km/h, et la moitié centrale des points (bande). Plus la courbe descend avec le temps, plus tu es efficace.</p><div class='lab-chart' data-draw='cardio-chart'></div></div>
      <div><h3>FC à ${V('derive', 'vref_txt')}, sortie par sortie</h3><p class='lab-sub'>FC médiane à ± 0,5 km/h de cette vitesse. Plus bas = plus efficace.</p><div class='lab-chart' data-draw='fc12-chart'></div></div>
    </div>
    <details class='lab-details'><summary>Endurance, sortie par sortie</summary>
      <p class='lab-sub'>De combien ton cœur monte, à la même allure, entre le premier et le dernier tiers de chaque sortie (après les 10 premières minutes). Les fractionnés et les sorties où le capteur semble faux ne comptent pas.</p>
      ${table('t-derive', [['Date'], ['Séance'], ['Durée', N], ['Allure', N], ['FC moy.', N], ['Le cœur monte de', N], ['Régularité', N], ['Lecture']])}</details>
  </section>

  <section id='intensite'>
    <h2>Intensité dans tes 12 zones</h2>
    <p class='lab-sub'>Part du temps passé dans chaque zone d’allure, de Z1 (récup) à Z12 (supra).</p>
    ${legende([['4 dernières semaines', 0], ['12 dernières semaines', 1]])}
    <div class='lab-split'><div class='lab-chart lab-zones' data-draw='zones-chart'></div>
    ${table('t-intensite', [['Bloc'], ['4 semaines', N], ['12 semaines', N]])}</div>
  </section>
  ${base.hr}

  <section id='recuperation'>
    <h2>Récupération</h2>
    <p class='lab-sub'>90 derniers jours. Points : mesure du matin. Ligne : moyenne sur 7 jours. Bande grise : ta norme. Une VFC qui sort de la bande par le bas, ou une FC de repos qui monte de plus de 3 bpm, invite à alléger.</p>
    <div class='lab-grid2'><div id='bloc-vfc'><h3>VFC (RMSSD, ms)</h3><div class='lab-chart' data-draw='vfc-chart'></div></div>
    <div id='bloc-fcr'><h3>FC de repos (bpm)</h3><div class='lab-chart' data-draw='fcr-chart'></div></div></div>
  </section>

  <section id='seances'>
    <h2>Tes dernières séances</h2>
    <p class='lab-sub'>Toutes disciplines, compétitions comprises. Charge : score Nolio de la séance.</p>
    ${table('t-dernieres', [['Date'], ['Séance'], ['Sport'], ['Durée', N], ['Distance', N], ['Allure', N], ['Charge', N], ['RPE', N]])}
  </section>
  <p class='note' id='run-vides' hidden></p>

</div>`;

// Masque ce qui n'a pas de données et le dit une fois, en bas
dash.onData((el) => {
  const l = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : []; };
  const e = l('etat')[0] || {};
  const vides = [];
  const cacher = (id, vide, nom) => { const s = el.querySelector(`#${id}`); if (!s) return; s.hidden = !!vide; if (vide && nom) vides.push(nom); };
  cacher('forme', !l('etat').length, 'forme et fatigue');
  cacher('predicteur', !l('predicteur').some((r) => r.temps_s), 'chronos prédits');
  cacher('progression', !l('progression').length); cacher('bloc-vo2', l('vo2max_serie').length < 5);
  el.querySelectorAll('#prog-seg button').forEach((b) => { b.onclick = () => { window.labDist = Number(b.dataset.d); dash.draw('progression-chart'); }; });
  const stt = l('statut')[0]; cacher('statut', !stt);
  const pas = el.querySelector('#statut-pastille'); if (pas && stt) { pas.style.background = stt.couleur; pas.title = stt.nom; }
  cacher('bloc-tests-vc', !l('tests_vc').length); cacher('allures', !l('allures_vc').length);
  const pi = l('predicteur_info')[0] || {};
  cacher('pred-conseil', !pi.conseil_txt); cacher('pred-compare', !pi.compare_txt);
  const sp = el.querySelector('#predicteur'); if (sp) sp.classList.toggle('sans-seances', !pi.avec_seances);
  cacher('matrix', !l('matrix').some((r) => r.score != null && r.axe !== 'Résilience'), 'Profil coureur');
  cacher('endurance', !l('endurance_durees').some((r) => r.sorties)); cacher('endurance-phrase', !l('endurance_resume').length);
  cacher('terrain', !l('terrain').length);
  cacher('vitesse-critique', !l('cs').length, 'vitesse critique');
  cacher('volume', !l('hebdo').some((r) => r.km_course), 'kilomètres par semaine');
  cacher('cardio', l('cardio').length < 2 && !l('derive').length, 'efficacité cardiaque');
  cacher('intensite', !l('zones').some((r) => r.pct_12), 'temps par zone');
  cacher('lede-vfc', e.vfc_7 == null); cacher('tuile-vfc', e.vfc_7 == null); cacher('tuile-fcr', e.fcr_7 == null);
  cacher('bloc-vfc', l('vfc_tendance').length < 2); cacher('bloc-fcr', l('fcr_tendance').length < 2);
  cacher('recuperation', l('vfc_tendance').length < 2 && l('fcr_tendance').length < 2, 'récupération (VFC, FC de repos)');
  cacher('seances', !l('dernieres').length, 'dernières séances');
  const p = el.querySelector('#run-vides');
  if (p) { p.hidden = !vides.length; p.textContent = `Pas encore assez de données dans Nolio pour : ${vides.join(', ')}.`; }
  el.querySelectorAll('.lab-seg:not(#prog-seg) button').forEach((b) => { b.onclick = () => { window.labRange = Number(b.dataset.m); el.querySelectorAll('.lab-seg:not(#prog-seg) button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); dash.draw('forme'); }; });
});

})(dashRun);
