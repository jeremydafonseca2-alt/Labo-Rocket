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
 "rec24": {
  "tool": "get_records",
  "args": {
   "athlete": "{{athlete}}",
   "axis": "distance",
   "category": "par",
   "date_from": "{{d168}}",
   "date_to": "{{today}}",
   "sports": [
    "spt_kNYHjuEzDJRiYCX"
   ],
   "top": 10,
   "windows": [
    800,
    1000,
    1500,
    2000,
    3000,
    5000,
    10000,
    15000,
    21097,
    30000,
    42195
   ]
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
 "backtest": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d365}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance,elevation_gain",
    "limit": 100
   },
   "path": "real/competitions/"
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
dash.loader('rec24', { description: 'Meilleures allures par distance sur les 24 dernières semaines, une ligne par distance.', fn: labRecords });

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

dash.calc('cs', {
  inputs: ['efforts', 'test_vc'],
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
        vc_ms: Math.round(cs * 1000) / 1000, vc_kmh: kmh, vc_txt: `${String(kmh).replace('.', ',')} km/h`,
        vc_allure_txt: `${pace(1000 / cs)}/km`, dprime_m: Math.round(dp), dprime_txt: `${Math.round(dp)} m`,
        r2: r, r2_txt: r == null ? '—' : String(r).replace('.', ','), efforts: pts.length, source, source_txt,
        points: pts.map((p) => ({ t: Math.round(p.t), d: Math.round(p.d), quoi: p.quoi, date: p.date })),
      }];
    };
    // 1. Test 3' / 12' saisi par le coach : il passe avant tout le reste
    const t = (test_vc || []).filter((x) => x && x.d3 > 0 && x.d12 > x.d3).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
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

dash.calc('predictions', {
  inputs: ['cs'],
  fn: (cs) => {
    if (!cs.length) return [];
    const { vc_ms, dprime_m } = cs[0];
    const dur = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h${String(m).padStart(2, '0')}'${String(x).padStart(2, '0')}` : `${m}'${String(x).padStart(2, '0')}`; };
    const pace = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    return [[1500, '1 500 m'], [3000, '3 000 m'], [5000, '5 km'], [10000, '10 km']].map(([d, label]) => {
      const t = (d - dprime_m) / vc_ms;
      return { distance: label, temps_txt: dur(t), allure_txt: `${pace((t / d) * 1000)}/km` };
    });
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
        lecture: douteuse ? 'FC douteuse (capteur ?)' : !reguliere ? 'fractionné, écarté' : !comparable ? 'pas assez de passages à même allure' : 'retenue',
        vref, vref_txt: `${vref} km/h`,
        fc_ref: !douteuse && at.length >= 6 ? Math.round(median(at)) : null,
      };
    });
    return out.sort((a, b) => (a.date < b.date ? 1 : -1));
  },
});

dash.calc('endurance_durees', {
  inputs: ['derive'],
  fn: (derive) => {
    const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const fr = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
    const ok = derive.filter((r) => r.fiable === 'oui');
    return [[1800, 'Plus de 30 min'], [3600, 'Plus de 60 min'], [5400, 'Plus de 90 min'], [7200, 'Plus de 2 h']].map(([lim, tranche]) => {
      const g = ok.filter((r) => r.duree_s > lim);
      return {
        tranche, sorties: g.length,
        derive_txt: g.length ? `${median(g.map((r) => r.derive_pct)) > 0 ? '+' : ''}${fr(median(g.map((r) => r.derive_pct)))} %` : '—',
        variation_txt: g.length ? `${fr(median(g.map((r) => r.variation)))} %` : '—',
      };
    });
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
    rows.push(ligne('Endurance', dec, dec == null ? 'aucune sortie retenue' : `découplage médian à vitesse égale ${dec > 0 ? '+' : ''}${fr(dec)} % sur ${fiables.length} sortie${fiables.length > 1 ? 's' : ''}`, '−6,2 pts par point de découplage'));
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

// Prédicteur de course : trois méthodes, testées sur les courses passées de l’athlète, combinées avec une fourchette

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

// Pour chaque course sur route passée : les meilleurs passages des 24 semaines qui la précèdent, lus jusqu’à la veille
dash.loader('backtest', {
  fn: async ({ answer, call, args, ctx }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
    const STD = [5000, 10000, 21097, 42195];
    const comps = ((answer.data && answer.data.data) || [])
      .map((c) => ({ id: c.id, date: c.date_start, nom: T(c.name), sport: c.sport, km: c.distance && c.distance.value, s: c.duration && c.duration.value, dplus: c.elevation_gain && c.elevation_gain.value }))
      .filter((c) => c.sport === 'spt_kNYHjuEzDJRiYCX' && c.km && c.s && (c.dplus == null || c.dplus / c.km <= 12) && !/\bcross\b|trail|ultra/i.test(c.nom || ''))
      .map((c) => ({ ...c, std: STD.find((d) => c.km * 1000 >= d * 0.99 && c.km * 1000 <= d * 1.04) }))
      .filter((c) => c.std)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 6);
    const recul = (d, n) => new Date(Date.parse(d) - n * 86400000).toISOString().slice(0, 10);
    const rows = [];
    for (const c of comps) {
      let rep = null;
      try {
        rep = await call('get_records', { athlete: args.params.athlete, axis: 'distance', category: 'par', date_from: recul(c.date, 168), date_to: recul(c.date, 1), sports: ['spt_kNYHjuEzDJRiYCX'], top: 10, windows: [800, 1000, 1500, 2000, 3000, 5000, 10000, 15000, 21097, 30000, 42195] });
      } catch (e) { rep = null; }
      const base = { course_id: c.id, course_date: c.date, course_nom: c.nom, course_km: c.km, course_s: c.s, course_std: c.std };
      const recs = rep && rep.ok !== false && rep.data && Array.isArray(rep.data.data) ? meilleursPassages(rep.data.data.filter((r) => !r.record_type || r.record_type === 'distance'), ctx) : null;
      if (!recs) rows.push({ ...base, fenetre: null, valeur: null, date: null, lu: false });
      else if (!recs.length) rows.push({ ...base, fenetre: null, valeur: null, date: null, lu: true });
      else for (const r of recs) rows.push({ ...base, fenetre: r.inner_val, valeur: r.value, date: r.date, lu: true });
      try { await new Promise((ok) => setTimeout(ok, 1500)); } catch (e) { /* pas de minuterie : on enchaîne */ }
    }
    return { columns: ['course_id', 'course_date', 'course_nom', 'course_km', 'course_s', 'course_std', 'fenetre', 'valeur', 'date', 'lu'], rows };
  },
});

// Moteur de prédiction : trois méthodes indépendantes, puis combinaison pondérée et fourchette
const labPredire = ({ jour, bests, courses, runs, calib }) => {
  const t0 = Date.parse(jour);
  const age = (d) => (t0 - Date.parse(d)) / 86400000;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const STD = [5000, 10000, 21097, 42195];
  const NOMS = { 800: '800 m', 1000: '1 km', 1500: '1 500 m', 2000: '2 km', 3000: '3 km', 5000: '5 km', 10000: '10 km', 15000: '15 km', 21097: 'semi', 30000: '30 km', 42195: 'marathon' };
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const dateFr = (s) => `${Number(s.slice(8, 10))} ${MOIS[Number(s.slice(5, 7)) - 1]}`;
  const nomD = (d) => { const k = Object.keys(NOMS).find((x) => Math.abs(d / Number(x) - 1) <= 0.04); return k ? NOMS[k] : `${(Math.round(d / 100) / 10).toString().replace('.', ',')} km`; };
  // Volume : course (route, tapis, trail) des 12 dernières semaines, sur les semaines réellement couvertes par les données
  const couverture = runs.length ? Math.min(84, Math.max(7, age(runs.reduce((m, r) => (r.date < m ? r.date : m), runs[0].date)) + 1)) : 84;
  const kmSem = runs.filter((r) => r.categorie === 'Course' && r.km && age(r.date) >= 0 && age(r.date) < 84).reduce((a, r) => a + r.km, 0) / (couverture / 7);
  const dehors = runs.filter((r) => r.sport === 'Course à pied' && age(r.date) >= 0 && age(r.date) <= 168);
  const n = dehors.length;
  const longue = dehors.reduce((m, r) => Math.max(m, r.km || 0), 0);
  const route = courses.filter((c) => c.sport === 'Course à pied' && c.km >= 0.8 && c.duree_s && age(c.date) >= 0 && (c.dplus == null || c.dplus / c.km <= 15) && !/\bcross\b|trail|ultra/i.test(c.seance || c.nom || ''));
  const recentes = route.filter((c) => age(c.date) <= 168);
  const sources = recentes.map((c) => ({ d: c.km * 1000, t: c.duree_s, date: c.date, course: true }));
  for (const b of bests) {
    if (!(b.d > 0) || !(b.t > 0) || !b.date || age(b.date) < 0 || age(b.date) > 168) continue;
    if (sources.some((s) => s.course && s.date === b.date && Math.abs(s.d / b.d - 1) < 0.08)) continue;
    sources.push({ d: b.d, t: b.t, date: b.date, course: false });
  }
  const deficit = clamp((70 - kmSem) / 50, 0, 1);
  // Exposant personnel : une course courte (≤ 10 km) et une longue (≥ 20 km) de l'année, si l'athlète a les deux
  const annee = route.filter((c) => age(c.date) <= 365);
  const courtes = annee.filter((c) => c.km <= 10.6), longues = annee.filter((c) => c.km >= 20);
  const meilleure = (l, D) => l.reduce((b, c) => { const t = c.duree_s * Math.pow(D / (c.km * 1000), 1.06); return !b || t < b.t ? { c, t } : b; }, null);
  let kPerso = null;
  if (courtes.length && longues.length) {
    const a = meilleure(courtes, 10000), b = meilleure(longues, 42195);
    kPerso = clamp(Math.log(b.c.duree_s / a.c.duree_s) / Math.log((b.c.km * 1000) / (a.c.km * 1000)), 1.02, 1.18);
  }
  const extra = (dl) => (dl >= 20000 ? (0.08 * deficit + (longue < (0.6 * dl) / 1000 ? 0.01 : 0)) * (dl < 40000 ? 0.5 : 1) : 0);
  // Vers le haut (d’une course courte à une longue) : l’endurance d’aujourd’hui compte (volume, sortie longue).
  // Vers le bas (d’une course longue à une courte) : la course longue a été préparée, on garde un exposant modéré (1,07), ou ton exposant s’il est connu.
  const kEntre = (cible, source) => {
    const dl = Math.max(cible, source), ds = Math.min(cible, source);
    if (cible < source && source >= 20000) return kPerso && ds <= 12000 ? 0.5 * kPerso + 0.5 * 1.07 : 1.07;
    const base = 1.06 + extra(dl);
    return kPerso && dl >= 20000 && ds <= 12000 ? 0.5 * kPerso + 0.5 * base : base;
  };
  const pM = clamp(0.85 + 0.00096 * (kmSem - 45), 0.78, 0.95);
  const pS = clamp((1 + pM) / 2, 0.86, 0.97);
  // Vitesse critique sur les meilleurs passages de 2 à 25 minutes des 24 semaines
  const parD = new Map();
  for (const s of sources) if (s.d <= 5300 && s.t >= 120 && s.t <= 1500) { const k = Math.round(s.d); if (!parD.has(k) || parD.get(k).t > s.t) parD.set(k, s); }
  const pts = [...parD.values()];
  let cs = null, dprime = null;
  if (pts.length >= 2) {
    const tmin = Math.min(...pts.map((p) => p.t)), tmax = Math.max(...pts.map((p) => p.t));
    if (tmax / tmin >= 2) {
      const mt = pts.reduce((a, p) => a + p.t, 0) / pts.length, md = pts.reduce((a, p) => a + p.d, 0) / pts.length;
      const sxy = pts.reduce((a, p) => a + (p.t - mt) * (p.d - md), 0), sxx = pts.reduce((a, p) => a + (p.t - mt) ** 2, 0);
      const pente = sxy / sxx, orig = md - pente * mt;
      if (pente > 2 && pente < 7 && orig >= 0 && orig <= 800) { cs = pente; dprime = orig; }
    }
  }
  const out = {};
  for (const D of STD) {
    const m = {};
    // 1. Vitesse critique
    if (cs) m.cs = { t: D <= 10000 ? (D - dprime) / cs : D / (cs * (D === 42195 ? pM : pS)), base: D <= 10000 ? `Vc ${(Math.round(cs * 36) / 10).toString().replace('.', ',')} km/h` : `${Math.round((D === 42195 ? pM : pS) * 100)} % de Vc` };
    // 2. Façon Strava
    if (n >= 20 && sources.length) {
      const ps = [];
      for (const s of sources) {
        const ratio = D / s.d;
        if (ratio > 12 || ratio < 1 / 12) continue;
        const k = kEntre(D, s.d);
        ps.push({ s, l: Math.log(s.t * Math.pow(ratio, k)), w: Math.pow(0.5, age(s.date) / 42) * Math.pow(1 + 2 * Math.abs(Math.log(ratio)), -2) * (s.course ? 1 : 0.5) });
      }
      if (ps.length) {
        const lmin = Math.min(...ps.map((p) => p.l)), sw = ps.reduce((a, p) => a + p.w, 0);
        const se = ps.reduce((a, p) => a + p.w * Math.exp(-(p.l - lmin) / 0.03), 0);
        const top = ps.reduce((b, p) => (p.w * Math.exp(-(p.l - lmin) / 0.03) > b.w * Math.exp(-(b.l - lmin) / 0.03) ? p : b));
        m.strava = { t: Math.exp(lmin - 0.03 * Math.log(se / sw)), base: `${top.s.course ? 'course' : 'passage'} ${nomD(top.s.d)} du ${dateFr(top.s.date)}` };
      }
    }
    // 3. Dernières courses : Riegel (bien calibrée jusqu'au semi), Vickers et Vertosick pour le marathon
    const pool = recentes.length ? recentes : route.filter((c) => age(c.date) <= 365);
    if (pool.length) {
      // La course de référence : récente, proche de la distance, et parmi les plus rapides une fois projetée (une sortie de groupe ou un ultra pèse peu)
      const proj = (c) => c.duree_s * Math.pow(D / (c.km * 1000), kEntre(D, c.km * 1000));
      const choisir = (l) => {
        if (!l.length) return null;
        const lmin = Math.min(...l.map((c) => Math.log(proj(c))));
        const score = (c) => Math.pow(0.5, age(c.date) / 42) * Math.pow(1 + 2 * Math.abs(Math.log(D / (c.km * 1000))), -2) * Math.exp(-(Math.log(proj(c)) - lmin) / 0.03);
        return l.reduce((b, c) => (!b || score(c) > score(b) ? c : b), null);
      };
      const marathons = pool.filter((c) => c.km * 1000 >= 42195 * 0.99 && c.km * 1000 <= 42195 * 1.04);
      if (D === 42195 && !marathons.length) {
        const ref = choisir(pool.filter((c) => c.km * 1000 >= 4900 && c.km * 1000 <= 21097 * 1.04));
        if (ref) {
          const vR = 42195 / (ref.duree_s * Math.pow(42195 / (ref.km * 1000), 1.07));
          const v = 0.16018617 + 0.83076202 * vR + 0.06423826 * (kmSem / 1.609344 / 10);
          let t = 42195 / v;
          if (kPerso) t = Math.sqrt(t * proj(ref));
          m.courses = { t, base: `${kPerso ? 'Vickers + ton exposant' : 'Vickers'} · ${nomD(ref.km * 1000)} du ${dateFr(ref.date)}`, ancienne: !recentes.length };
        }
      } else {
        const ref = choisir(D === 42195 ? marathons : pool);
        if (ref) m.courses = { t: proj(ref), base: `Riegel · ${nomD(ref.km * 1000)} du ${dateFr(ref.date)}`, ancienne: !recentes.length };
      }
    }
    // Combinaison : poids par défaut, corrigés par l'historique de l'athlète
    const W = { 5000: { cs: 0.4, strava: 0.3, courses: 0.3 }, 10000: { cs: 0.35, strava: 0.3, courses: 0.35 }, 21097: { cs: 0.25, strava: 0.35, courses: 0.4 }, 42195: { cs: 0.25, strava: 0.3, courses: 0.45 } }[D];
    const SP = 0.03 * 0.03;
    let sw = 0, sl = 0;
    const ls = [];
    for (const k of Object.keys(m)) {
      const c = calib && calib[k] && calib[k].n ? calib[k] : null;
      const biais = c ? (c.biais * c.n) / (c.n + 2) : 0;
      const mse = c ? (c.n * c.mse + 2 * SP) / (c.n + 2) : SP;
      const l = Math.log(m[k].t) - biais;
      m[k].tc = Math.exp(l);
      // Sans course récente, la méthode façon Strava ne repose que sur des passages de séance (souvent pas à fond) : elle pèse moitié moins ; une course de plus de 24 semaines pèse un peu moins
      const fiab = k === 'strava' && !recentes.length ? 0.5 : k === 'courses' && m.courses.ancienne ? 0.7 : 1;
      const w = W[k] * fiab * (SP / mse);
      m[k].w = w; sw += w; sl += w * l; ls.push(l);
    }
    if (!sw) { out[D] = { D, methodes: m, t: null }; continue; }
    for (const k of Object.keys(m)) m[k].part = m[k].w / sw;
    const lf = sl / sw;
    const ecart = ls.length > 1 ? (Math.max(...ls) - Math.min(...ls)) / 2 : 0.02;
    let base = { 5000: 0.02, 10000: 0.025, 21097: 0.03, 42195: 0.045 }[D];
    if (calib && calib.ens && calib.ens.n >= 2) base = (2 * base + calib.ens.n * calib.ens.mae) / (2 + calib.ens.n);
    if (!recentes.length) base += 0.01;
    if (n < 20) base += 0.015;
    const h = Math.sqrt(base * base + ecart * ecart);
    const ref0 = { 5000: 0.02, 10000: 0.025, 21097: 0.03, 42195: 0.045 }[D];
    out[D] = { D, methodes: m, t: Math.exp(lf), bas: Math.exp(lf - h), haut: Math.exp(lf + h), h, confiance: h <= 1.2 * ref0 ? 'élevée' : h <= 1.8 * ref0 ? 'moyenne' : 'faible' };
  }
  return { out, n, kmSem, longue, cs, dprime, pM, pS, kPerso, recentes: recentes.length, sources: sources.length };
};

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

dash.calc('bilan', {
  inputs: ['backtest', 'courses', 'historique', 'chronos', 'qui'],
  fn: (backtest, courses, historique, chronos, qui) => {
    const athlete = qui && qui[0] ? qui[0].id : '';
    const off = labOfficiel(courses, chronos, athlete);
    const groupes = new Map();
    for (const r of backtest) { if (!groupes.has(r.course_id)) groupes.set(r.course_id, []); groupes.get(r.course_id).push(r); }
    const out = [];
    for (const [cid, rs] of groupes) {
      const r0 = rs[0];
      const D = r0.course_std;
      const o = off.find((c) => c.id === cid);
      const reel = o && o.officiel ? o.duree_s : r0.course_s;
      const bests = rs.filter((x) => x.fenetre && x.valeur).map((x) => ({ d: x.fenetre, t: (x.valeur * x.fenetre) / 1000, date: x.date }));
      const avant = (x) => x.date && x.date < r0.course_date;
      const res = labPredire({ jour: r0.course_date, bests, courses: off.filter(avant), runs: [...historique, ...courses].filter(avant), calib: null });
      const p = res.out[D];
      const e = (t) => (t ? Math.log(t / reel) : null);
      const m = p.methodes;
      out.push({
        cle: cid, date: r0.course_date, course: r0.course_nom, distance: labF.nom[D], d: D,
        reel_s: Math.round(reel), reel_txt: labF.hms(reel) + (o && o.officiel ? ' (officiel)' : ''),
        predit_s: p.t ? Math.round(p.t) : null, predit_txt: p.t ? labF.hms(p.t) : '—',
        ecart: e(p.t), ecart_txt: r0.lu ? labF.pct(e(p.t)) : 'données indisponibles',
        cs_e: m.cs ? e(m.cs.t) : null, cs_ecart_txt: m.cs ? labF.pct(e(m.cs.t)) : '—',
        strava_e: m.strava ? e(m.strava.t) : null, strava_ecart_txt: m.strava ? labF.pct(e(m.strava.t)) : '—',
        courses_e: m.courses ? e(m.courses.t) : null, courses_ecart_txt: m.courses ? labF.pct(e(m.courses.t)) : '—',
      });
    }
    return out.sort((a, b) => (a.date < b.date ? 1 : -1));
  },
});

dash.calc('calibration', {
  inputs: ['bilan'],
  fn: (bilan) => {
    const agg = (k) => {
      const es = bilan.map((r) => r[k]).filter((x) => x != null && isFinite(x));
      const n = es.length;
      return { n, biais: n ? es.reduce((a, x) => a + x, 0) / n : 0, mse: n ? es.reduce((a, x) => a + x * x, 0) / n : 0, mae: n ? es.reduce((a, x) => a + Math.abs(x), 0) / n : 0 };
    };
    const cs = agg('cs_e'), strava = agg('strava_e'), courses = agg('courses_e'), ens = agg('ecart');
    return [{
      n_courses: bilan.length,
      cs_n: cs.n, cs_biais: cs.biais, cs_mse: cs.mse,
      strava_n: strava.n, strava_biais: strava.biais, strava_mse: strava.mse,
      courses_n: courses.n, courses_biais: courses.biais, courses_mse: courses.mse,
      ens_n: ens.n, ens_mae: ens.mae, ens_biais: ens.biais,
    }];
  },
});

dash.calc('predicteur', {
  inputs: ['rec24', 'courses', 'seances', 'chronos', 'calibration', 'qui'],
  fn: (rec24, courses, seances, chronos, calibration, qui) => {
    const athlete = qui && qui[0] ? qui[0].id : '';
    const jour = dash.params().today || new Date().toISOString().slice(0, 10);
    const c0 = calibration[0];
    const calib = c0 ? {
      cs: { n: c0.cs_n, biais: c0.cs_biais, mse: c0.cs_mse }, strava: { n: c0.strava_n, biais: c0.strava_biais, mse: c0.strava_mse },
      courses: { n: c0.courses_n, biais: c0.courses_biais, mse: c0.courses_mse }, ens: { n: c0.ens_n, mae: c0.ens_mae },
    } : null;
    const off = labOfficiel(courses, chronos, athlete);
    const bests = rec24.filter((r) => r.type === 'distance' && r.valeur > 0).map((r) => ({ d: r.fenetre, t: (r.valeur * r.fenetre) / 1000, date: r.date }));
    const res = labPredire({ jour, bests, courses: off, runs: [...seances, ...courses], calib });
    const noms = { cs: 'Vc', strava: 'sorties', courses: 'courses' };
    return [5000, 10000, 21097, 42195].map((D) => {
      const p = res.out[D];
      const m = p.methodes;
      const meta = { sorties: res.n, km_sem: Math.round(res.kmSem * 10) / 10, longue_km: Math.round(res.longue * 10) / 10, courses_24s: res.recentes, k_perso: res.kPerso == null ? null : Math.round(res.kPerso * 1000) / 1000 };
      if (!p.t) return { distance: labF.nom[D], d: D, temps_s: null, temps_txt: '—', fourchette_txt: '—', allure_txt: '—', confiance: 'pas assez de données', marge_txt: '—', cs_txt: '—', strava_txt: '—', courses_txt: '—', reference_txt: '—', poids_txt: '—', vdot: null, vdot_txt: '—', ...meta };
      const v = labF.vdot(D, p.t);
      return {
        distance: labF.nom[D], d: D, temps_s: Math.round(p.t), temps_txt: labF.hms(p.t),
        fourchette_txt: `${labF.hms(p.bas)} – ${labF.hms(p.haut)}`, allure_txt: labF.allure((p.t / D) * 1000),
        confiance: p.confiance, marge_txt: `± ${labF.fr1(p.h * 100)} %`,
        cs_txt: m.cs ? labF.hms(m.cs.t) : '—', strava_txt: m.strava ? labF.hms(m.strava.t) : '—', courses_txt: m.courses ? labF.hms(m.courses.t) : '—',
        reference_txt: m.courses ? m.courses.base + (m.courses.ancienne ? ' (plus de 24 sem.)' : '') : '—',
        poids_txt: Object.keys(m).map((k) => `${noms[k]} ${Math.round(m[k].part * 100)} %`).join(' · '),
        vdot: Math.round(v * 10) / 10, vdot_txt: labF.fr1(v), ...meta,
      };
    });
  },
});

dash.calc('predicteur_info', {
  inputs: ['predicteur', 'calibration', 'vma'],
  fn: (predicteur, calibration, vma) => {
    const r0 = predicteur[0];
    if (!r0) return [];
    const c0 = calibration[0] || { n_courses: 0, ens_n: 0 };
    let resume = `${r0.sorties} sorties dehors sur 24 semaines · ${labF.fr1(r0.km_sem)} km de course par semaine (12 dernières) · plus longue sortie ${labF.fr1(r0.longue_km)} km · ${r0.courses_24s} course${r0.courses_24s > 1 ? 's' : ''} sur route en 24 semaines.`;
    if (r0.k_perso != null) resume += ` Ton exposant d’endurance (course courte → longue) : ${String(r0.k_perso).replace('.', ',')} (1,06 = profil endurant, 1,10 et plus = l’endurance limite).`;
    if (r0.sorties < 20) resume += ' Moins de 20 sorties dehors : la méthode des sorties ne peut pas calculer.';
    const calib_txt = c0.ens_n
      ? `Testé sur ${c0.ens_n} course${c0.ens_n > 1 ? 's' : ''} passée${c0.ens_n > 1 ? 's' : ''} : écart moyen ${labF.fr1(c0.ens_mae * 100)} %, ${c0.ens_biais > 0.005 ? 'plutôt trop lent' : c0.ens_biais < -0.005 ? 'plutôt trop rapide' : 'sans biais net'}. Les prédictions du jour sont corrigées d’après ces courses.`
      : 'Aucune course sur route des 12 mois à tester : poids et fourchettes par défaut. Le prédicteur s’affinera avec les prochaines courses.';
    const courts = predicteur.filter((r) => r.d <= 10000 && r.vdot != null).map((r) => r.vdot);
    const perf = courts.length ? courts.reduce((a, x) => a + x, 0) / courts.length : null;
    const v = [...vma].filter((x) => x.valeur > 0).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    return [{
      resume, calib_txt,
      vo2_perf: perf == null ? null : Math.round(perf * 10) / 10, vo2_perf_txt: perf == null ? '—' : labF.fr1(perf),
      vo2_vma_txt: v ? `${labF.fr1(v.valeur * 3.5)} (VMA ${labF.fr1(v.valeur)})` : '—',
      sorties_txt: String(r0.sorties), km_sem_txt: `${labF.fr1(r0.km_sem)} km/sem`,
    }];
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
labTable('t-pred', 'predictions', 'distance', [{ k: 'distance' }, { k: 'temps_txt', cls: 'num' }, { k: 'allure_txt', cls: 'num' }]);
labTable('t-predicteur', 'predicteur', 'distance', [
  { k: 'distance' }, { k: 'temps_txt', cls: 'num' }, { k: 'fourchette_txt', cls: 'num' }, { k: 'allure_txt', cls: 'num' }, { k: 'confiance' },
  { k: 'cs_txt', cls: 'num' }, { k: 'strava_txt', cls: 'num' }, { k: 'courses_txt', cls: 'num' }, { k: 'reference_txt' },
]);
labTable('t-bilan', 'bilan', 'cle', [
  { k: 'date', f: (r) => lab.fdy(lab.parse(r.date)) }, { k: 'course' }, { k: 'distance' }, { k: 'reel_txt', cls: 'num' }, { k: 'predit_txt', cls: 'num' },
  { k: 'ecart_txt', cls: 'num' }, { k: 'cs_ecart_txt', cls: 'num' }, { k: 'strava_ecart_txt', cls: 'num' }, { k: 'courses_ecart_txt', cls: 'num' },
]);
const moi = () => !dash.params().athlete;
labTable('t-matrix', 'matrix', 'axe', () => [
  { k: 'axe' }, { k: 'score_txt', cls: 'num' }, { k: 'mesure' }, { k: 'bareme', cls: 'muted' },
]);
labTable('t-durees', 'endurance_durees', 'tranche', [{ k: 'tranche' }, { k: 'sorties', cls: 'num' }, { k: 'derive_txt', cls: 'num' }, { k: 'variation_txt', cls: 'num' }]);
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

dash.sortie = ['charge', 'efforts', 'etat', 'semaine', 'matrix', 'matrix_score', 'endurance_durees', 'terrain', 'hebdo', 'cs', 'predictions', 'predicteur', 'predicteur_info', 'bilan', 'cardio', 'derive', 'zones', 'intensite', 'vfc_tendance', 'fcr_tendance', 'dernieres'];

// base = blocs déjà présents dans le site (VMA et zones, zones cardiaques, records)
dash.html = (base, estMoi) => `<div class='lab'>
  ${base.hero}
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
    <p class='lab-sub'>Trois méthodes calculées sur tes 24 dernières semaines (vitesse critique, méthode des sorties, courses récentes), combinées puis réglées sur tes courses passées. Parcours plat et conditions normales supposés.</p>
    ${table('t-predicteur', [['Distance'], ['Prédiction', N], ['Fourchette', N], ['Allure', N], ['Confiance'], ['Vitesse critique', N], ['Méthode des sorties', N], ['Courses', N], ['Course de référence']], true)}
    <p class='lab-sub lab-apres'>${V('predicteur_info', 'resume')}</p>
    <div class='lab-mini'>${mini('VO2max estimée (5 et 10 km)', 'predicteur_info', 'vo2_perf_txt')}${mini('VO2max par la VMA × 3,5', 'predicteur_info', 'vo2_vma_txt')}${mini('Sorties dehors, 24 semaines', 'predicteur_info', 'sorties_txt')}${mini('Volume, 12 semaines', 'predicteur_info', 'km_sem_txt')}</div>
    <div id='bilan'>
      <h3>Prévu la veille et réalisé</h3>
      <p class='lab-sub'>Tes 6 dernières courses sur route des 12 mois : ce que chaque méthode aurait prédit avec les seules données d’avant la course. Écart positif : prédiction trop lente ; négatif : trop rapide.</p>
      ${table('t-bilan', [['Date'], ['Course'], ['Distance'], ['Réel', N], ['Prédit la veille', N], ['Écart', N], ['Vc', N], ['Sorties', N], ['Courses', N]], true)}
    </div>
    <p class='lab-sub lab-apres'>${V('predicteur_info', 'calib_txt')}</p>
  </section>

  <section id='matrix'>
    <h2>Profil coureur</h2>
    <p class='lab-sub'>Score moyen ${B('matrix_score', 'score_txt')}/100. Six qualités notées d’après tes données Nolio, avec le même barème pour tous les athlètes du groupe. Touche un point pour voir la mesure.</p>
    <div class='lab-split lab-large'><div class='lab-chart lab-radar' data-draw='radar'></div>
    ${table('t-matrix', [['Axe'], ['Score', N], ['Mesure'], ['Barème']], true)}</div>
    <div class='lab-grid2'>
      <div id='endurance'><h3>Endurance : découplage par durée de sortie</h3><p class='lab-sub'>Tes sorties retenues parmi les 30 dernières. Sous 5 % de découplage, c’est solide.</p>${table('t-durees', [['Sorties'], ['Nombre', N], ['Découplage', N], ['Variation d’allure', N]])}</div>
      <div id='terrain'><h3>Montée et descente : tes sorties les plus vallonnées</h3><p class='lab-sub'>Les 5 sorties de l’année avec le plus de D+, et ce que tu y as tenu sur 10 minutes en montée et en descente.</p>${table('t-terrain', [['Date'], ['Séance'], ['D+', N], ['Montée 10 min', N], ['Descente 10 min', N]])}</div>
    </div>
  </section>

  ${base.records}

  <section id='vitesse-critique'>
    <h2>Vitesse critique</h2>
    <p class='lab-sub'>La vitesse que tu peux tenir longtemps sans t’épuiser, et D′, ta réserve au-dessus. Calculée en priorité sur un test 3′ / 12′, sinon sur tes 24 dernières semaines : courses et contre-la-montre de 2 à 20 minutes courus d’un bloc (gros points), ou à défaut tes meilleurs passages.</p>
    <p class='lab-sub'>Calcul : ${V('cs', 'source_txt')}</p>
    <div class='lab-mini'>${mini('Vc', 'cs', 'vc_txt')}${mini('Allure Vc', 'cs', 'vc_allure_txt')}${mini('D′', 'cs', 'dprime_txt')}${mini('Ajustement R²', 'cs', 'r2_txt')}</div>
    <div class='lab-split'><div class='lab-chart' data-draw='cs-chart'></div>
    <div><h3>Temps théoriques</h3>${table('t-pred', [['Distance'], ['Temps', N], ['Allure', N]])}</div></div>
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
    <details class='lab-details'><summary>Découplage cardiaque, sortie par sortie</summary>
      <p class='lab-sub'>Hausse de la FC à vitesse égale entre le premier et le dernier tiers de la sortie, après 10 minutes. Une sortie est écartée quand c’est du fractionné ou quand le capteur semble faux.</p>
      ${table('t-derive', [['Date'], ['Séance'], ['Durée', N], ['Allure', N], ['FC moy.', N], ['Dérive', N], ['Variation d’allure', N], ['Lecture']])}</details>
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
  cacher('bilan', !l('bilan').length);
  cacher('matrix', !l('matrix').some((r) => r.score != null && r.axe !== 'Résilience'), 'Profil coureur');
  cacher('endurance', !l('endurance_durees').some((r) => r.sorties));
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
  el.querySelectorAll('.lab-seg button').forEach((b) => { b.onclick = () => { window.labRange = Number(b.dataset.m); el.querySelectorAll('.lab-seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); dash.draw('forme'); }; });
});

})(dashRun);
