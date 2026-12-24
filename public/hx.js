// Onglet Hyrox : repris du dashboard « Hyrox · Rocket Hybride »
'use strict';
const HX_SOURCES = {
 "seances": {
  "tool": "nolio_api_read",
  "args": {
   "params": {
    "athlete": "{{athlete}}",
    "date_from": "{{d56}}",
    "date_to": "{{today}}",
    "fields": "id,name,date_start,sport,duration,distance,load,debrief,planned",
    "limit": 100
   },
   "path": "real/trainings/"
  }
 },
 "tests": {
  "tool": "list_metric_values",
  "args": {
   "athlete": "{{athlete}}",
   "limit": 100,
   "metric": "mti_3KrKLAdN5P0xMmL"
  }
 },
 "courses": {
  "tool": "get_calendar",
  "args": {
   "athlete": "{{athlete}}",
   "date_from": "{{today}}",
   "date_to": "{{dfut}}",
   "limit": 20,
   "mode": "planned",
   "types": [
    "competitions"
   ]
  }
 },
 "records": {
  "tool": "get_records",
  "args": {
   "athlete": "{{athlete}}",
   "axis": "distance",
   "category": "par",
   "date_from": "{{d365}}",
   "date_to": "{{today}}",
   "sports": [
    "spt_kNYHjuEzDJRiYCX"
   ],
   "top": 10,
   "windows": [
    400,
    1000,
    5000,
    10000,
    21097
   ]
  }
 }
};

const dashHx = creerDash();
(function (dash) {
// ---------- Lecture des réponses Nolio ----------

// Résultats du Test Jerem (métrique Nolio, saisie en mm,ss : 52,39 = 52′39″)
dash.loader('tests', {
  fn: ({ answer }) => {
    if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
    const rows = ((answer.data && answer.data.data) || []).filter((r) => r.value != null).map((r) => {
      const v = Number(r.value);
      const min = Math.floor(v + 1e-9);
      const sec = Math.round((v - min) * 100);
      return { date: r.date_start, valeur: v, secondes: sec < 60 ? min * 60 + sec : null };
    });
    return { columns: ['date', 'valeur', 'secondes'], rows };
  },
});

// Séances des 8 dernières semaines, toutes les pages, avec le commentaire de l'athlète
dash.loader('seances', {
  fn: async ({ answer, call, args, ctx = TRI_VIDE }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    const fail = (a) => { if (!a || a.ok === false) throw new Error((a && (a.error?.message || a.error || a.message)) || 'Réponse Nolio invalide'); };
    const SPORTS = {
      spt_kNYHjuEzDJRiYCX: ['Course à pied', 'Course'], spt_MN7QZspJBLkSzwy: ['Tapis', 'Course'], spt_YprHS7jgV5vdsz0: ['Trail', 'Course'],
      spt_TBm3cSxOqH6FbkP: ['Hyrox', 'Hyrox / circuits'], spt_9FIqze2P6j9a7pf: ['Crossfit', 'Hyrox / circuits'], spt_5QuWzDE19QO2TKj: ['Autre', 'Hyrox / circuits'],
      spt_l5JdauYgoPxMr3b: ['Renforcement', 'Hyrox / circuits'], spt_vxmhSsLPpMbXD21: ['Musculation', 'Hyrox / circuits'],
      spt_dYV81BaVEnuwjh6: ['Ski Erg', 'Hyrox / circuits'], spt_F4dGBUhCPwm4igv: ['Aviron indoor', 'Hyrox / circuits'],
    };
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
    // Séances prévues par le coach : la montre enregistre souvent un Hyrox en « Musculation », « Renforcement », « Autre » ou en course
    let prevus = [];
    try {
      const pp = { ...args.params, fields: 'id,name,date_start,sport,description,duration', limit: 100 };
      delete pp.starting_after;
      const rp = await call('nolio_api_read', { path: 'planned/trainings/', params: pp });
      if (rp && rp.ok !== false) {
        prevus = (rp.data && rp.data.data) || [];
        if (rp.data && rp.data.has_more && prevus.length) {
          const r2 = await call('nolio_api_read', { path: 'planned/trainings/', params: { ...pp, starting_after: prevus[prevus.length - 1].id } });
          if (r2 && r2.ok !== false) prevus = prevus.concat((r2.data && r2.data.data) || []);
        }
      }
    } catch (e) { prevus = []; }
    const nomSp = (sp) => (SPORTS[sp] || [])[0], famSp = (sp) => (SPORTS[sp] || [])[1];
    const hxf = (sp) => famSp(sp) === 'Hyrox / circuits';
    const genre = (sp) => (['Musculation', 'Renforcement'].includes(nomSp(sp)) ? 'force' : 'spec');
    const P = prevus.filter((p) => hxf(p.sport)), pris = new Set(), lien = new Map();
    const R = items.filter((r) => hxf(r.sport));
    for (const r of R) { const p = r.planned && P.find((x) => x.id === r.planned); if (p) { lien.set(r.id, p); pris.add(p.id); } }
    for (const r of [...R].sort((a, b) => ((b.duration && b.duration.value) || 0) - ((a.duration && a.duration.value) || 0))) {
      if (lien.has(r.id)) continue;
      const libres = P.filter((p) => !pris.has(p.id) && p.date_start === r.date_start);
      const p = libres.find((x) => genre(x.sport) === genre(r.sport)) || libres[0];
      if (p) { lien.set(r.id, p); pris.add(p.id); }
    }
    // Course sans nom précis, un jour de Hyrox prévu sans course prévue : c'est la partie course de la séance (échauffement, runs, compromised)
    const GENERIQUE = /^\s*(course( à pied| a pied)?( - tapis)?|course sur tapis|tapis|running|run|treadmill( running)?)\s*$/i;
    const hxJour = new Map();
    for (const p of P) if (['Hyrox', 'Crossfit'].includes(nomSp(p.sport))) hxJour.set(p.date_start, p);
    const courseJour = new Set(prevus.filter((p) => famSp(p.sport) === 'Course').map((p) => p.date_start));
    for (const r of items) {
      if (famSp(r.sport) !== 'Course' || r.planned || !GENERIQUE.test(T(r.name) || '')) continue;
      const p = hxJour.get(r.date_start);
      if (p && !courseJour.has(r.date_start)) lien.set(r.id, p);
    }
    // « Autre » ne compte comme Hyrox que si la séance est rapprochée d'un Hyrox ou d'un circuit prévu, si les mots le disent,
    // ou si cet athlète enregistre d'habitude ses Hyrox en « Autre » (au moins une fois rapproché d'un Hyrox prévu)
    const autreHx = items.some((r) => nomSp(r.sport) === 'Autre' && lien.has(r.id));
    const RX_CIRCUIT = /hyrox|circuit|wod|metcon|amrap|emom|for time|crossfit|wall ?balls?|sled|burpee|ski ?erg|rameur|simu/i;
    const rows = items.map((r) => {
      let s = ctx.tri.get(r.id) === 'marche' ? ['Marche', 'Autre'] : SPORTS[r.sport] || ['Autre sport', 'Autre'];
      const p = lien.get(r.id), ps = p ? (nomSp(p.sport) || 'Autre sport') : null;
      const textes = [T(r.name), r.debrief ? T(r.debrief.comment) : '', p ? T(p.name) : '', p ? String(T(p.description) || '').slice(0, 400) : ''].join(' ');
      const mots = RX_CIRCUIT.test(textes);
      if (s[0] === 'Autre' && !p && !mots && !autreHx) s = ['Autre sport', 'Autre'];
      const partieCourse = s[1] === 'Course' && (!!p || ctx.tri.get(r.id) === 'hyrox');
      const famille = partieCourse ? 'Hyrox / circuits' : s[1];
      // Séance notée sans durée (saisie à la main) : on prend la durée prévue par le coach
      let duree = r.duration && r.duration.value != null ? r.duration.value : null, estimee = false;
      if (famille === 'Hyrox / circuits' && p && (!duree || duree < 300) && p.duration && p.duration.value >= 600) { duree = p.duration.value; estimee = true; }
      return {
        id: r.id, date: r.date_start, seance: T(r.name), sport: s[0], famille,
        prevu: p ? T(p.name) : null, prevu_sport: ps, duree_estimee: estimee,
        circuit: famille === 'Hyrox / circuits' && (partieCourse || ps === 'Hyrox' || ps === 'Crossfit' || mots),
        duree_s: duree,
        km: r.distance && r.distance.value != null ? Math.round(r.distance.value * 100) / 100 : null,
        charge: r.load && r.load.coggan != null ? Math.round(r.load.coggan) : null,
        rpe: r.debrief && r.debrief.rpe != null ? r.debrief.rpe : null,
        commentaire: r.debrief ? String(T(r.debrief.comment) || '').trim() : '',
      };
    });
    return { columns: ['id', 'date', 'seance', 'sport', 'famille', 'duree_s', 'km', 'charge', 'rpe', 'commentaire', 'prevu', 'prevu_sport', 'circuit', 'duree_estimee'], rows, truncated: more };
  },
});

dash.loader('records', {
  fn: ({ answer, ctx }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
    const rows = meilleursPassages(((answer.data && answer.data.data) || []).filter((r) => !r.record_type || r.record_type === 'distance'), ctx).map((r) => ({ distance_m: r.inner_val, allure_s: r.value, date: r.date, seance: T(r.training_name) }));
    return { columns: ['distance_m', 'allure_s', 'date', 'seance'], rows };
  },
});

dash.loader('courses', {
  fn: ({ answer }) => {
    const T = (v) => (v && typeof v === 'object' && 'untrusted_text' in v ? v.untrusted_text : v);
    if (!answer || answer.ok === false) throw new Error((answer && (answer.error?.message || answer.error || answer.message)) || 'Réponse Nolio invalide');
    const rows = (answer.competitions || []).map((c) => ({ id: c.id, date: c.date_start, nom: T(c.name), hyrox: c.sport === 'spt_TBm3cSxOqH6FbkP' }));
    return { columns: ['id', 'date', 'nom', 'hyrox'], rows };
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

dash.calc('reglage', {
  inputs: ['reglages'],
  fn: (reglages) => {
    const cle = dash.params().athlete || 'moi';
    const r = reglages.find((x) => x.id === cle) || {};
    const g = reglages.find((x) => x.id === 'ratios') || {};
    const num = (v, d) => (v == null || v === '' || !isFinite(Number(v)) ? d : Number(v));
    const ratioSolo = num(g.ratio_solo, 1.62), ratioDuo = num(g.ratio_duo, 1.54), facteurDuo = num(g.facteur_duo, 0.7);
    const def = reglages.find((x) => x.id === 'defaut') || {};
    const format = (r.format || def.format) === 'duo' ? 'duo' : 'solo';
    return [{
      cle, format, sexe: (r.sexe || def.sexe) === 'F' ? 'F' : 'H', ecart_course: num(r.ecart_course, 35),
      ratio_solo: ratioSolo, ratio_duo: ratioDuo, facteur_duo: facteurDuo,
      ratio: format === 'duo' ? ratioDuo : ratioSolo,
      ski: num(r.ski, null), push: num(r.push, null), pull: num(r.pull, null), bbj: num(r.bbj, null),
      row: num(r.row, null), farmers: num(r.farmers, null), lunges: num(r.lunges, null), wb: num(r.wb, null), roxzone: num(r.roxzone, null),
      enregistre: r.id ? 'oui' : 'non',
    }];
  },
});

dash.calc('tests_liste', {
  inputs: ['tests', 'reglage'],
  fn: (tests, reglage) => {
    const hms = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h${String(m).padStart(2, '0')}'${String(x).padStart(2, '0')}` : `${m}'${String(x).padStart(2, '0')}`; };
    const g = reglage[0] || { ratio_solo: 1.62, ratio_duo: 1.54 };
    return [...tests].sort((a, b) => (a.date < b.date ? 1 : -1)).map((t) => ({
      date: t.date,
      test_txt: t.secondes == null ? `${t.valeur} (format à corriger)` : hms(t.secondes),
      solo_txt: t.secondes == null ? '—' : hms(t.secondes * g.ratio_solo),
      duo_txt: t.secondes == null ? '—' : hms(t.secondes * g.ratio_duo),
    }));
  },
});

dash.calc('prediction', {
  inputs: ['tests', 'reglage'],
  fn: (tests, reglage) => {
    const hms = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h${String(m).padStart(2, '0')}'${String(x).padStart(2, '0')}` : `${m}'${String(x).padStart(2, '0')}`; };
    const g = reglage[0];
    const t = [...tests].filter((x) => x.secondes != null).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!t || !g) return [{ test_txt: 'aucun', date: null, pred_s: null, pred_txt: '—', ratio_txt: g ? `×${String(g.ratio).replace('.', ',')}` : '—', format: g ? g.format : 'solo' }];
    const p = t.secondes * g.ratio;
    return [{ test_txt: hms(t.secondes), date: t.date, test_s: t.secondes, pred_s: Math.round(p), pred_txt: hms(p), ratio_txt: `×${String(g.ratio).replace('.', ',')}`, format: g.format }];
  },
});

dash.calc('estimation', {
  inputs: ['records', 'reference', 'reglage'],
  fn: (records, reference, reglage) => {
    const ms = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}'${String(s % 60).padStart(2, '0')}`; };
    const g = reglage[0];
    if (!g) return [];
    const ref = (cle) => { const r = reference.find((x) => x.cle === cle); return r ? (g.sexe === 'F' ? Number(r.femme_s) : Number(r.homme_s)) : null; };
    const r5 = records.find((r) => r.distance_m === 5000), r10 = records.find((r) => r.distance_m === 10000);
    let course, source;
    if (r5) { course = 8 * (r5.allure_s + g.ecart_course); source = `allure 5 km ${ms(r5.allure_s)}/km + ${g.ecart_course} s`; }
    else if (r10) { course = 8 * (r10.allure_s + g.ecart_course - 10); source = `allure 10 km ${ms(r10.allure_s)}/km + ${g.ecart_course - 10} s`; }
    else { course = ref('course'); source = 'médiane Open (pas de record de course)'; }
    const rows = [{ ordre: 0, segment: 'Course 8 × 1 km', temps_s: Math.round(course), temps_txt: ms(course), source }];
    for (const r of [...reference].filter((x) => x.cle !== 'course').sort((a, b) => a.ordre - b.ordre)) {
      const perso = g[r.cle];
      let t = perso != null ? perso : ref(r.cle);
      let src = perso != null ? 'temps saisi par ton coach' : `médiane Open ${g.sexe === 'F' ? 'femmes' : 'hommes'}`;
      if (g.format === 'duo' && r.cle !== 'roxzone') { t *= g.facteur_duo; src += ` × ${String(g.facteur_duo).replace('.', ',')} (duo)`; }
      rows.push({ ordre: r.ordre, segment: r.segment, temps_s: Math.round(t), temps_txt: ms(t), source: src });
    }
    return rows;
  },
});

dash.calc('estimation_total', {
  inputs: ['estimation', 'prediction'],
  fn: (estimation, prediction) => {
    const hms = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h${String(m).padStart(2, '0')}'${String(x).padStart(2, '0')}` : `${m}'${String(x).padStart(2, '0')}`; };
    const ms = (s) => { const a = Math.abs(Math.round(s)); return `${Math.floor(a / 60)}'${String(a % 60).padStart(2, '0')}`; };
    if (!estimation.length) return [];
    const total = estimation.reduce((s, r) => s + r.temps_s, 0);
    const course = estimation.find((r) => r.ordre === 0);
    const p = prediction[0] && prediction[0].pred_s;
    const ecart = p ? total - p : null;
    return [{
      total_s: total, total_txt: hms(total),
      part_course_txt: `${Math.round((course.temps_s / total) * 100)} %`,
      ecart_txt: ecart == null ? 'pas de test à comparer' : `${ecart >= 0 ? '+' : '−'}${ms(ecart)}`,
      lecture: ecart == null ? 'Pas encore de Test Jerem à comparer.' : Math.abs(ecart) <= 180 ? 'Les deux méthodes concordent (moins de 3 minutes d’écart).' : ecart > 0 ? 'Les séances donnent plus lent que le test : les temps de stations ou de roxzone utilisés sont sans doute trop prudents.' : 'Les séances donnent plus rapide que le test : les temps de stations ou l’allure en course sont sans doute trop optimistes.',
    }];
  },
});

dash.calc('hyrox_seances', {
  inputs: ['seances'],
  fn: (seances) => {
    const dur = (s) => { if (!s) return '—'; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`; };
    return seances.filter((s) => s.famille === 'Hyrox / circuits').sort((a, b) => (a.date < b.date ? 1 : -1)).map((s) => ({
      id: s.id, date: s.date, seance: s.prevu || s.seance, sport: s.circuit && !['Hyrox', 'Crossfit'].includes(s.sport) ? `${s.sport}, compté Hyrox` : s.sport, duree_txt: s.duree_estimee ? `${dur(s.duree_s)} (prévue)` : dur(s.duree_s), rpe: s.rpe, commentaire: s.commentaire || '—',
    }));
  },
});

dash.calc('volume', {
  inputs: ['seances'],
  fn: (seances) => {
    const today = dash.params().today;
    const monday = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
    const end = new Date(`${monday(today)}T00:00:00Z`);
    const weeks = new Map();
    for (let i = 7; i >= 0; i -= 1) { const d = new Date(end); d.setUTCDate(d.getUTCDate() - 7 * i); const k = d.toISOString().slice(0, 10); weeks.set(k, { semaine: k, h_course: 0, h_hyrox: 0, km: 0 }); }
    for (const s of seances) {
      const w = weeks.get(monday(s.date));
      if (!w) continue;
      const h = (s.duree_s || 0) / 3600;
      if (s.famille === 'Course') { w.h_course += h; w.km += s.km || 0; } else if (s.famille === 'Hyrox / circuits') w.h_hyrox += h;
    }
    return [...weeks.values()].map((w) => ({ ...w, h_course: Math.round(w.h_course * 10) / 10, h_hyrox: Math.round(w.h_hyrox * 10) / 10, km: Math.round(w.km * 10) / 10 }));
  },
});

dash.calc('etat', {
  inputs: ['charge'],
  fn: (charge) => {
    const c = [...charge].sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!c.length) return [];
    const last = c[c.length - 1], prev = c[Math.max(0, c.length - 29)];
    const sign = (x) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');
    const tsb = Math.round(last.forme), dctl = Math.round(last.fitness - prev.fitness);
    return [{
      ctl: Math.round(last.fitness), atl: Math.round(last.fatigue), tsb, tsb_txt: sign(tsb), ctl_delta_txt: sign(dctl),
      etat: tsb > 20 ? 'très reposé' : tsb > 5 ? 'frais' : tsb >= -10 ? 'équilibré' : tsb >= -30 ? 'en charge' : 'en surcharge',
      tsb_ton: tsb < -30 ? 'bad' : tsb < -10 ? 'warn' : 'ok', ctl_ton: dctl > 0 ? 'ok' : dctl < 0 ? 'warn' : '',
    }];
  },
});

dash.calc('prochaine', {
  inputs: ['courses'],
  fn: (courses) => {
    const today = dash.params().jour || dash.params().today;
    const fut = [...courses].filter((c) => c.date >= today).sort((a, b) => (a.date < b.date ? -1 : 1));
    const c = fut.find((x) => x.hyrox) || fut[0];
    if (!c) return [{ nom: 'aucune course prévue', date: null, jours_txt: '—' }];
    const j = Math.round((new Date(`${c.date}T00:00:00Z`) - new Date(`${today}T00:00:00Z`)) / 86400000);
    return [{ nom: c.nom, date: c.date, jours: j, jours_txt: j === 0 ? 'aujourd’hui' : `dans ${j} jour${j > 1 ? 's' : ''}` }];
  },
});


// ---------- Courses Hyrox : résultats officiels relevés sur Hyranking ----------
(function () {
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const pad = (n) => String(n).padStart(2, '0');
  const hms = (s) => {
    if (s == null || !isFinite(s)) return '—';
    s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? `${h}h${pad(m)}'${pad(x)}` : `${m}'${pad(x)}`;
  };
  const allure = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const fr1 = (x) => (x == null || !isFinite(x) ? '—' : x < 9.95 ? (Math.round(x * 10) / 10).toFixed(1).replace('.', ',') : String(Math.round(x)));
  const entier = (n) => Number(n).toLocaleString('fr-FR');
  const dateTxt = (r) => {
    const [y, m, d] = String(r.date).split('-').map(Number);
    return r.date_mois ? `${MOIS[m - 1]} ${y}` : `${d} ${MOIS[m - 1]} ${y}`;
  };
  const palier = (top, niv) => {
    const p = top <= 1 ? 'Élite' : top <= 5 ? 'Très haut niveau' : top <= 15 ? 'Avancé' : top <= 35 ? 'Confirmé' : top <= 65 ? 'Intermédiaire' : 'En progression';
    return niv === 'Pro' ? `${p} (champ Pro)` : p;
  };
  const AXES = [['Course', 'run'], ['SkiErg', 'ski'], ['Sled push', 'push'], ['Sled pull', 'pull'], ['Burpees', 'bbj'], ['Rameur', 'row'], ['Farmers', 'farmers'], ['Fentes', 'lunges'], ['Wall balls', 'wb'], ['Roxzone', 'rox']];
  const battus = (p, n) => Math.round(1000 * (1 - (p - 0.5) / n)) / 10;
  const jours = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000);
  window.hx = { hms, fr1, dateTxt, palier, AXES, battus, jours };
})();

dash.calc('hx_info', {
  inputs: ['hx_athletes', 'hx_resultats', 'qui'],
  fn: (athletes, res, qui) => {
    const id = (qui[0] && qui[0].id) || '';
    const a = athletes.find((x) => (x.id || '') === id) || {};
    const n = res.filter((r) => (r.athlete || '') === id).length;
    const defaut = n ? 'Toutes ses courses trouvées sur son profil Hyranking.' : 'Aucune course trouvée à ce nom sur Hyranking.';
    return [{ id, profil: a.profil || '', recherche: a.recherche || defaut, sexe: a.sexe || 'H' }];
  },
});

dash.calc('hx_mes_courses', {
  inputs: ['hx_resultats', 'qui'],
  fn: (res, qui) => {
    const id = (qui[0] && qui[0].id) || '';
    return res.filter((r) => (r.athlete || '') === id).sort((a, b) => (a.date < b.date ? 1 : -1)).map((r) => {
      const top = (100 * r.rang) / r.n;
      return {
        cle: r.cle, course_id: r.course_id, date: r.date, date_txt: hx.dateTxt(r), course: r.evenement, division: r.division,
        format: r.format, niveau_div: r.niveau_div, avec: r.avec ? (r.note ? `${r.avec} (${r.note})` : r.avec) : (r.note || '—'),
        temps_s: r.total_s, temps_txt: hx.hms(r.total_s), rang_txt: `${Number(r.rang).toLocaleString('fr-FR')} / ${Number(r.n).toLocaleString('fr-FR')}`,
        top: Math.round(top * 10) / 10, top_txt: `Top ${hx.fr1(top)} %`, niveau: hx.palier(top, r.niveau_div),
        age_txt: r.rang_ag ? `${r.rang_ag} / ${r.n_ag}${r.categorie_age ? ` (${r.categorie_age})` : ''}` : '—',
        detail: r.detail ? 1 : 0, source: r.source,
      };
    });
  },
});

dash.calc('hx_niveau', {
  inputs: ['hx_mes_courses'],
  fn: (courses) => {
    const today = dash.params().today;
    const der = courses[0];
    const meilleur = (fmt) => {
      const l = courses.filter((c) => c.format === fmt);
      const recent = l.filter((c) => hx.jours(c.date, today) <= 365);
      const pool = recent.length ? recent : l;
      const b = [...pool].sort((a, c) => a.top - c.top)[0];
      if (!b) return { t: '—', n: fmt === 'solo' ? 'pas de course en solo' : 'pas de course en duo' };
      return { t: b.top_txt, n: `${b.course}, ${b.date_txt} · ${b.niveau}${recent.length ? '' : ' · plus d’un an'}` };
    };
    const s = meilleur('solo'), d = meilleur('duo');
    return [{
      n_courses: courses.length,
      der_top_txt: der ? der.top_txt : '—', der_note: der ? `${der.course}, ${der.date_txt} · ${der.division} · ${der.temps_txt}` : 'aucune course trouvée',
      solo_top_txt: s.t, solo_note: s.n, duo_top_txt: d.t, duo_note: d.n,
    }];
  },
});

dash.calc('hx_choix', {
  inputs: ['hx_mes_courses'],
  fn: (courses) => {
    const l = courses.filter((c) => c.detail);
    return l.map((c, i) => ({ course_id: c.course_id, label: `${c.date_txt} · ${c.course} · ${c.division}`, avant: l[i + 1] ? l[i + 1].course_id : '', avant_txt: l[i + 1] ? `${l[i + 1].course}, ${l[i + 1].date_txt}` : '' }));
  },
});

dash.calc('hx_courant', {
  inputs: ['hx_choix'],
  fn: (choix) => {
    const voulu = dash.params().hx_course || '';
    const c = choix.find((x) => x.course_id === voulu) || choix[0];
    return c ? [c] : [];
  },
});

dash.calc('hx_profil', {
  inputs: ['hx_resultats', 'hx_courant', 'qui'],
  fn: (res, courant, qui) => {
    const id = (qui[0] && qui[0].id) || '';
    const c = courant[0];
    if (!c) return [];
    const ligne = (cid) => res.find((r) => r.course_id === cid && (r.athlete || '') === id && r.detail);
    const r = ligne(c.course_id), av = c.avant ? ligne(c.avant) : null;
    if (!r) return [];
    const out = [];
    hx.AXES.forEach(([axe, k], ordre) => {
      const p = r[`${k}_p`], t = r[`${k}_s`], n = r.champ || r.n;
      if (p == null || t == null) return;
      const top = (100 * p) / n;
      const pa = av ? av[`${k}_p`] : null, na = av ? av.champ || av.n : null;
      out.push({
        ordre, axe, score: hx.battus(p, n), top: Math.round(top * 10) / 10,
        avant: pa ? hx.battus(pa, na) : null,
        tip1: `${axe} : Top ${hx.fr1(top)} % (${p} / ${Number(n).toLocaleString('fr-FR')})`,
        tip2: k === 'run' ? `${hx.hms(t)} pour 8 km, ${Math.floor(t / 8 / 60)}:${String(Math.round(t / 8) % 60).padStart(2, '0')}/km` : hx.hms(t),
        tip3: pa ? `${c.avant_txt} : Top ${hx.fr1((100 * pa) / na)} %` : '',
      });
    });
    return out;
  },
});

dash.calc('hx_points', {
  inputs: ['hx_profil', 'hx_resultats', 'hx_courant', 'qui'],
  fn: (ax, res, courant, qui) => {
    const id = (qui[0] && qui[0].id) || '';
    const c = courant[0];
    if (!c || !ax.length) return [{ forts: '—', faibles: '—', profil: 'Pas de temps par segment pour cet athlète.', tenue: '' }];
    const moy = ax.reduce((s, p) => s + p.score, 0) / ax.length;
    const tri = [...ax].sort((a, b) => b.score - a.score);
    let forts = tri.filter((p) => p.score >= moy + 8).slice(0, 3);
    let faibles = [...tri].reverse().filter((p) => p.score <= moy - 8).slice(0, 3);
    if (!forts.length) forts = tri.slice(0, 2);
    if (!faibles.length) faibles = [...tri].reverse().slice(0, 2);
    const txt = (l) => l.map((p) => `${p.axe} (Top ${hx.fr1(p.top)} %)`).join(', ');
    const run = ax.find((p) => p.axe === 'Course');
    const st = ax.filter((p) => p.axe !== 'Course' && p.axe !== 'Roxzone');
    const stMoy = st.reduce((s, p) => s + p.score, 0) / (st.length || 1);
    const ecart = run ? run.score - stMoy : 0;
    const runTop = run ? hx.fr1(run.top) : '—', stTop = hx.fr1(100 - stMoy);
    const profil = ecart >= 15 ? `Profil coureur : course au Top ${runTop} %, stations en moyenne au Top ${stTop} %.`
      : ecart <= -15 ? `Profil stations : stations en moyenne au Top ${stTop} %, course au Top ${runTop} %.`
        : `Profil équilibré : course au Top ${runTop} %, stations en moyenne au Top ${stTop} %.`;
    const r = res.find((x) => x.course_id === c.course_id && (x.athlete || '') === id) || {};
    const sc = (k) => (r[`${k}_p`] ? hx.battus(r[`${k}_p`], r.champ || r.n) : null);
    const moyK = (ks) => { const v = ks.map(sc).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const debut = moyK(['r2', 'r3', 'r4']), fin = moyK(['r6', 'r7', 'r8']);
    let tenue = '';
    if (debut != null && fin != null) {
      const d = fin - debut, chiffres = `Top ${hx.fr1(100 - debut)} % sur les runs 2 à 4, Top ${hx.fr1(100 - fin)} % sur les runs 6 à 8.`;
      tenue = d <= -8 ? `Les runs baissent en fin de course : ${chiffres}` : d >= 8 ? `Les runs remontent en fin de course : ${chiffres}` : `Les runs tiennent du début à la fin : ${chiffres}`;
    }
    return [{ forts: txt(forts), faibles: txt(faibles), profil, tenue }];
  },
});

// ---------- Qualités physiques d’après les séances ----------
dash.calc('qualites', {
  inputs: ['seances', 'records', 'tests', 'reglage', 'hx_info', 'hx_mes_courses'],
  fn: (seances, records, tests, reglage, info, courses) => {
    const g = reglage[0] || {};
    const sexe = g.enregistre === 'oui' ? g.sexe : ((info[0] && info[0].sexe) || 'H');
    const kF = sexe === 'F' ? 1.12 : 1;
    const today = dash.params().today;
    const clamp = (x) => Math.max(0, Math.min(100, x));
    const interp = (x, pts) => {
      if (x <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i += 1) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
      return pts[pts.length - 1][1];
    };
    const n1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
    const SEM = 8;
    const RX_FACILE = /^[ ]*(ef|footing|sl|sortie longue|r[ée]cup|endurance)([^a-z]|$)/i;
    const RX_DUR = /([0-9]+[ ]*[x×][ ]*[0-9]+)|vma|fraction|seuil|tempo|(^|[^a-z])as[ ]?(3000|5|10)([^0-9]|$)|c[ôo]tes?([^a-z]|$)|sprint|[0-9]+[/][0-9]+|athl[ée]|piste/i;
    let hFacile = 0, hDur = 0, nDur = 0, nForce = 0, hSpec = 0, nSpec = 0, hPlein = 0, hMoitie = 0;
    const specVus = new Set(); // les morceaux d'une même séance prévue comptent pour une séance
    for (const s of seances) {
      const h = (s.duree_s || 0) / 3600, nom = String(s.seance || '');
      if (s.famille === 'Course') {
        const charge = s.charge && h > 0 ? s.charge / h : 0;
        const dur = !RX_FACILE.test(nom) && (RX_DUR.test(nom) || (s.rpe != null && s.rpe >= 7) || charge >= 75);
        if (dur) { nDur += 1; hDur += h; } else hFacile += h;
      } else if (s.famille === 'Hyrox / circuits') {
        const circuit = s.circuit === true || /hyrox|circuit|wod|metcon|amrap|emom|for time|crossfit|wall ?balls?|sled|burpee|ski ?erg|rameur|simu/i.test(nom);
        if ((s.sport === 'Musculation' || s.sport === 'Renforcement') && !circuit) {
          if (!s.duree_s || s.duree_s >= 900) nForce += 1;
          // Endurance de force : le renfo (souvent des circuits en salle) compte en entier, la muscu pour moitié, en entier si elle a été dure (RPE 7 et plus)
          if (s.sport === 'Renforcement' || (s.rpe != null && s.rpe >= 7)) hPlein += h; else hMoitie += h;
        } else { const cle = s.prevu ? `${s.date}|${s.prevu}` : s.id; if (!specVus.has(cle)) { specVus.add(cle); nSpec += 1; } hSpec += h; hPlein += h; }
      } else if (!/marche|walk|rando/i.test(nom) && h >= 0.33) hFacile += h;
    }
    const parSem = (x) => x / SEM;
    const rec = (d) => records.find((r) => r.distance_m === d);
    const vdot = (d, sec) => { const t = sec / 60, v = d / t; const vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v; const pct = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); return vo2 / pct; };
    const lignes = [];
    // Endurance
    const cands = [5000, 10000].map((d) => { const r = rec(d); return r ? { d, sec: (r.allure_s * d) / 1000, v: vdot(d, (r.allure_s * d) / 1000) } : null; }).filter(Boolean).sort((a, b) => b.v - a.v);
    const hEnd = parSem(hFacile + hDur / 2);
    const vol = interp(hEnd, [[0, 0], [2, 35], [4, 65], [6, 85], [8, 100]]);
    if (cands.length) {
      const c = cands[0], cap = clamp(50 + (c.v * kF - 45) * 3);
      lignes.push({ axe: 'Endurance', score: Math.round(0.65 * cap + 0.35 * vol), base: 'mesurée + volume', mesure: `VO2max estimée ${n1(c.v)} (meilleur ${c.d / 1000} km en ${hx.hms(c.sec)}), ${n1(hEnd)} h/sem. d’endurance` });
    } else if (hEnd > 0) lignes.push({ axe: 'Endurance', score: Math.round(vol), base: 'volume', mesure: `${n1(hEnd)} h/sem. d’endurance (pas de record sur 5 ou 10 km)` });
    else lignes.push({ axe: 'Endurance', score: null, base: '—', mesure: 'ni record sur 5 ou 10 km, ni sortie d’endurance sur 8 semaines' });
    // Résistance
    const dSem = parSem(nDur + nSpec / 2);
    if (!dSem) lignes.push({ axe: 'Résistance', score: null, base: '—', mesure: 'aucune séance dure (fractionné, seuil, piste) ni séance Hyrox sur 8 semaines' });
    else lignes.push({ axe: 'Résistance', score: Math.round(interp(dSem, [[0, 0], [0.5, 25], [1, 45], [2, 75], [3, 95], [4, 100]])), base: 'volume', mesure: `${n1(parSem(nDur))} séance(s) de course dure par semaine (fractionné, seuil, piste) et ${n1(parSem(nSpec))} séance(s) Hyrox ou circuit` });
    // Vitesse et puissance
    const r1 = rec(1000), r4 = rec(400);
    if (r1) { const v = 3600 / r1.allure_s; lignes.push({ axe: 'Vitesse', score: Math.round(clamp(50 + (v * kF - 16) * 10)), base: 'mesurée', mesure: `meilleur 1 km en ${hx.hms(r1.allure_s)} (${n1(v)} km/h)` }); }
    else lignes.push({ axe: 'Vitesse', score: null, base: '—', mesure: 'pas de 1 km enregistré en course à pied sur 12 mois' });
    const v4 = r4 ? 3600 / r4.allure_s : null;
    if (v4 && v4 < 30) lignes.push({ axe: 'Puissance', score: Math.round(clamp(50 + (v4 * kF - 20) * 8)), base: 'mesurée', mesure: `meilleur 400 m en ${hx.hms(r4.allure_s * 0.4)} (${n1(v4)} km/h)` });
    else lignes.push({ axe: 'Puissance', score: null, base: '—', mesure: 'pas de 400 m fiable enregistré sur 12 mois' });
    // Force
    const fSem = parSem(nForce);
    if (!fSem) lignes.push({ axe: 'Force', score: null, base: '—', mesure: 'aucune séance de muscu ou renfo sur 8 semaines' });
    else lignes.push({ axe: 'Force', score: Math.round(interp(fSem, [[0, 0], [0.5, 20], [1, 40], [2, 70], [3, 90], [4, 100]])), base: 'volume', mesure: `${n1(fSem)} séance(s) de muscu ou renfo par semaine (Nolio ne voit pas les charges)` });
    // Endurance de force
    const test = [...tests].filter((t) => t.secondes != null && hx.jours(t.date, today) <= 183).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const solo = courses.filter((c) => c.format === 'solo' && hx.jours(c.date, today) <= 365).sort((a, b) => a.top - b.top)[0];
    if (test) {
      const pred = test.secondes * (g.ratio_solo || 1.62);
      const med = sexe === 'F' ? 5685 : 5150, sig = sexe === 'F' ? 0.13 : 0.17;
      const z = Math.log(pred / med) / sig, t = 1 / (1 + 0.2316419 * Math.abs(z));
      const q = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
      const top = 100 * (z > 0 ? 1 - q : q);
      lignes.push({ axe: 'Endurance de force', score: Math.round(clamp(100 - top)), base: 'mesurée', mesure: `Test Jerem ${hx.hms(test.secondes)} → ${hx.hms(pred)} en solo, environ Top ${hx.fr1(top)} % en Open` });
    } else if (solo) {
      lignes.push({ axe: 'Endurance de force', score: Math.round(clamp(100 - solo.top)), base: 'mesurée', mesure: `${solo.course}, ${solo.date_txt} : ${solo.top_txt} en solo` });
    } else {
      const hEF = hPlein + hMoitie / 2, hs = parSem(hEF);
      const hm = (x) => { const m = Math.round(x * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
      if (hEF < 2) lignes.push({ axe: 'Endurance de force', score: null, base: '—', mesure: `${hEF ? `${hm(hEF)}` : 'rien'} de Hyrox, circuits, renfo ou muscu en 8 semaines, sans Test Jerem ni course solo récents : trop peu pour noter` });
      else lignes.push({ axe: 'Endurance de force', score: Math.round(interp(hs, [[0, 0], [1, 30], [2, 55], [3, 75], [4, 90], [5, 100]])), base: 'volume', mesure: `${n1(hs)} h/sem. sur 8 semaines : ${hm(hPlein)} de Hyrox, circuits, renfo et muscu dure, plus ${hm(hMoitie)} d’autre muscu comptée pour moitié (pas de Test Jerem ni de course solo récents)` });
    }
    const ordre = ['Endurance', 'Résistance', 'Vitesse', 'Puissance', 'Force', 'Endurance de force'];
    return ordre.map((a) => lignes.find((l) => l.axe === a)).map((l) => ({
      ...l, score_txt: l.score == null ? 'non noté' : String(l.score), tip1: `${l.axe} : ${l.score == null ? 'non noté' : l.score}`, tip2: l.mesure,
    }));
  },
});

dash.calc('qualites_info', {
  inputs: ['qualites', 'seances'],
  fn: (q, seances) => {
    if (!seances.length) return [{ resume: 'Aucune séance dans Nolio sur les 8 dernières semaines : force, résistance et endurance de force ne peuvent pas être notées.' }];
    const notes = q.filter((x) => x.score != null).sort((a, b) => b.score - a.score);
    if (notes.length < 3) return [{ resume: 'Pas assez de données pour lire un profil.' }];
    const f = (l) => l.map((x) => `${x.axe.toLowerCase()} (${x.score})`).join(', ');
    const forts = notes.slice(0, 2), faibles = notes.slice(-2).reverse();
    return [{ resume: `Points forts : ${f(forts)}. À développer : ${f(faibles)}.` }];
  },
});

// ---------- Valeurs simples (tuiles, phrases) ----------
dash.draw('val', (el) => {
  const id = el.getAttribute('data-source');
  const d = dash.data(id);
  if (d.status === 'loading') { el.textContent = '—'; return; }
  el.classList.remove('dash-skeleton');
  if (d.status !== 'ok' || !Array.isArray(d.data)) { el.textContent = '—'; return; }
  const r = el.getAttribute('data-row');
  const row = r != null ? d.data[Number(r)] : null;
  const v = row ? row[el.getAttribute('data-field')] : null;
  el.textContent = v == null || v === '' ? '—' : String(v);
  const tone = el.getAttribute('data-tone');
  el.classList.remove('lab-ok', 'lab-warn', 'lab-bad');
  if (tone && row && row[tone]) el.classList.add(`lab-${row[tone]}`);
});

// ---------- Tableaux ----------
const labTable = (name, id, key, cols) => {
  dash.draw(name, (tb) => {
    const d = dash.data(id);
    if (d.status !== 'ok' || !Array.isArray(d.data)) { tb.replaceChildren(); return; }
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
const labDate = (iso) => (iso && iso !== '—' ? lab.fdy(lab.parse(iso)) : '—');
labTable('t-tests', 'tests_liste', 'date', [{ k: 'date', f: (r) => labDate(r.date) }, { k: 'test_txt', cls: 'num' }, { k: 'solo_txt', cls: 'num' }, { k: 'duo_txt', cls: 'num' }]);
labTable('t-estimation', 'estimation', 'segment', [{ k: 'segment' }, { k: 'temps_txt', cls: 'num' }, { k: 'source', cls: 'muted' }]);
labTable('t-hyrox', 'hyrox_seances', 'id', [{ k: 'date', f: (r) => labDate(r.date) }, { k: 'seance' }, { k: 'sport' }, { k: 'duree_txt', cls: 'num' }, { k: 'rpe', cls: 'num' }, { k: 'commentaire', cls: 'lab-comment' }]);
// Les tableaux attendent leurs données ; message quand un tableau est vide
dash.onData(() => {
  [['#tests-vide', 'tests_liste'], ['#hyrox-vide', 'hyrox_seances']].forEach(([sel, id]) => {
    const d = dash.data(id);
    const vide = d.status === 'ok' && Array.isArray(d.data) && d.data.length === 0;
    document.querySelectorAll(sel).forEach((p) => { p.hidden = !vide; });
  });
});

// ---------- Objectif -> test à viser ----------
dash.draw('cible', (el) => {
  const r = dash.data('reglage');
  const inp = document.querySelector('#objectif');
  const s = lab.lireTemps(inp ? inp.value : '');
  if (r.status !== 'ok' || !r.data || !r.data[0] || !s || Number.isNaN(s)) { el.textContent = 'Écris un temps, par exemple 1:20:00.'; return; }
  const g = r.data[0];
  el.textContent = `${lab.dur(s / g.ratio)} au Test Jerem (${g.format === 'duo' ? 'duo' : 'solo'}, ratio ×${lab.n(g.ratio, 2)})`;
});

// ---------- Heures par semaine ----------
dash.draw('volume', (el) => {
  if (!lab.ready(el, 'volume')) return;
  const rows = dash.data('volume').data.map((r) => ({ ...r, d: lab.parse(r.semaine) }));
  const f = lab.frame(el, { h: 220, ml: 30, label: 'Heures de course et d’Hyrox par semaine sur 8 semaines' });
  const x0 = d3.scaleBand().domain(rows.map((r) => r.semaine)).range([0, f.iw]).padding(0.25);
  const x1 = d3.scaleBand().domain(['h_course', 'h_hyrox']).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => Math.max(r.h_course, r.h_hyrox)) || 1]).nice().range([f.ih, 0]);
  lab.axisY(f.g, y, f.iw, (v) => `${v} h`, 4);
  const ax = f.g.append('g').attr('class', 'lab-axis').attr('transform', `translate(0,${f.ih})`)
    .call(d3.axisBottom(x0).tickSizeOuter(0).tickFormat((s) => lab.fd(lab.parse(s))));
  ax.select('.domain').attr('class', 'lab-grid');
  if (f.iw < 360) ax.selectAll('.tick text').attr('opacity', (_, i) => (i % 2 ? 0 : 1));
  const tip = lab.tip(el);
  rows.forEach((r) => {
    [['h_course', 0], ['h_hyrox', 1]].forEach(([k, j]) => {
      f.g.append('rect').attr('x', x0(r.semaine) + x1(k)).attr('width', x1.bandwidth()).attr('y', y(r[k])).attr('height', f.ih - y(r[k])).attr('rx', 2)
        .style('fill', dash.colors[j])
        .on('pointerenter', () => tip.show([`Semaine du ${lab.fdy(r.d)}`, `Course : ${lab.n(r.h_course, 1)} h (${lab.n(r.km, 1)} km)`, `Hyrox, circuits, renfo : ${lab.n(r.h_hyrox, 1)} h`], x0(r.semaine) + f.ml + x0.bandwidth() / 2, y(r[k]) + f.mt))
        .on('pointerleave', () => tip.hide());
    });
  });
});

// ---------- Réglages (coach seulement) : remplir le formulaire, enregistrer ----------
const STATIONS_REGLAGE = [['ski', 'SkiErg'], ['push', 'Sled push'], ['pull', 'Sled pull'], ['bbj', 'Burpees broad jump'], ['row', 'Rameur'], ['farmers', 'Farmers carry'], ['lunges', 'Fentes'], ['wb', 'Wall balls'], ['roxzone', 'Roxzone (total)']];
dash.onData((el) => {
  const g = (dash.data('reglage').data || [])[0], form = el.querySelector('#reglages');
  const obj = el.querySelector('#objectif');
  if (obj) obj.oninput = () => dash.draw('cible');
  if (!g || !form) return;
  const champ = (id) => form.querySelector(`#${id}`);
  const mettre = (id, v) => { if (document.activeElement !== champ(id)) champ(id).value = v; };
  mettre('f-format', g.format); mettre('f-sexe', g.sexe); mettre('f-ecart', String(g.ecart_course));
  STATIONS_REGLAGE.forEach(([c]) => mettre(`f-${c}`, g[c] == null ? '' : lab.mmss(g[c])));
  mettre('f-rsolo', String(g.ratio_solo)); mettre('f-rduo', String(g.ratio_duo)); mettre('f-fduo', String(g.facteur_duo));
  champ('f-save').onclick = async () => {
    const nombre = (id, d, min = 0.01) => { const t = champ(id).value.trim().replace(',', '.'); const v = Number(t); return t !== '' && isFinite(v) && v >= min ? v : d; };
    const ligne = { format: champ('f-format').value, sexe: champ('f-sexe').value, ecart_course: nombre('f-ecart', 35, 0) };
    const msg = champ('f-msg');
    for (const [c, nom] of STATIONS_REGLAGE) {
      const v = lab.lireTemps(champ(`f-${c}`).value);
      if (Number.isNaN(v) || (v != null && (v < 20 || v > 1800))) { msg.textContent = `Pas enregistré : le temps « ${nom} » doit être au format 4:30, entre 0:20 et 30:00.`; return; }
      ligne[c] = v;
    }
    const ratios = { ratio_solo: nombre('f-rsolo', 1.62), ratio_duo: nombre('f-rduo', 1.54), facteur_duo: nombre('f-fduo', 0.7) };
    champ('f-save').disabled = true;
    try { await dash.enregistrer(ligne, ratios); } catch (e) { msg.textContent = `Pas enregistré : ${e?.message || e}`; champ('f-save').disabled = false; }
  };
});

// ---------- Courses Hyrox ----------
labTable('t-qualites', 'qualites', 'axe', [{ k: 'axe' }, { k: 'score_txt', cls: 'num' }, { k: 'base', cls: 'muted' }, { k: 'mesure', cls: 'muted' }]);

// Radar générique : une ligne par axe (axe, score de 0 à 100, avant éventuel, tip1 à tip3)
const labRadar = (name, label) => dash.draw(name, (el) => {
  const ids = el.getAttribute('data-source').split(' ');
  if (!lab.ready(el, ...ids)) return;
  const rows = dash.data(ids[0]).data;
  if (!Array.isArray(rows) || !rows.length) { lab.empty(el, 'Pas encore assez de données.'); return; }
  const W = Math.max(240, Math.floor(el.clientWidth || 320));
  const H = Math.min(400, Math.max(280, W * 0.82));
  el.replaceChildren();
  const f0 = (v) => (v == null ? '—' : lab.n(v, 0));
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('class', 'lab-svg').attr('role', 'img')
    .attr('aria-label', `${label} : ${rows.map((r) => `${r.axe} ${f0(r.score)}`).join(', ')}`);
  const cx = W / 2, cy = H / 2 + 4;
  const R = Math.max(60, Math.min(W / 2 - (W < 460 ? 98 : 88), H / 2 - 36));
  const n = rows.length;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const at = (i, v) => [cx + Math.cos(ang(i)) * R * (v ?? 0) / 100, cy + Math.sin(ang(i)) * R * (v ?? 0) / 100];
  const g = svg.append('g');
  [25, 50, 75, 100].forEach((lv) => g.append('polygon').attr('class', 'lab-ring').attr('points', rows.map((_, i) => at(i, lv).join(',')).join(' ')));
  rows.forEach((_, i) => g.append('line').attr('class', 'lab-ring').attr('x1', cx).attr('y1', cy).attr('x2', at(i, 100)[0]).attr('y2', at(i, 100)[1]));
  if (rows.every((r) => r.avant != null)) {
    g.append('polygon').attr('points', rows.map((r, i) => at(i, r.avant).join(',')).join(' '))
      .style('fill', 'none').style('stroke', dash.colors[1]).style('stroke-width', 2).style('stroke-dasharray', '5 4');
  }
  const pts = rows.map((r, i) => at(i, r.score));
  const poly = g.append('polygon').attr('points', pts.map((p) => p.join(',')).join(' '))
    .style('fill', dash.colors[0]).style('fill-opacity', 0.18).style('stroke', dash.colors[0]).style('stroke-width', 2);
  const tip = lab.tip(el);
  rows.forEach((r, i) => {
    const a = ang(i), lx = cx + Math.cos(a) * (R + 14), ly = cy + Math.sin(a) * (R + 14);
    const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    const t = g.append('text').attr('class', 'lab-radar-label').attr('x', lx).attr('y', ly + (Math.sin(a) > 0.5 ? 10 : Math.sin(a) < -0.5 ? -4 : 4)).attr('text-anchor', anchor);
    const long = W < 460 && r.axe.indexOf(' de ') > 0;
    if (long) { t.append('tspan').text(r.axe.split(' de ')[0]); t.append('tspan').attr('x', lx).attr('dy', 15).text(`de ${r.axe.split(' de ')[1]}`); } else t.append('tspan').text(r.axe);
    t.append('tspan').attr('class', 'lab-radar-score').attr('dx', 6).text(f0(r.score));
    if (r.score == null) return;
    g.append('circle').attr('cx', pts[i][0]).attr('cy', pts[i][1]).attr('r', 4.5).style('fill', dash.colors[0])
      .on('pointerenter', () => tip.show([r.tip1, r.tip2, r.tip3].filter(Boolean), pts[i][0], pts[i][1]))
      .on('pointerleave', () => tip.hide());
  });
  if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches && !el.__anim && rows.some((r) => r.score != null)) {
    el.__anim = true;
    poly.attr('transform', `translate(${cx},${cy}) scale(0.2) translate(${-cx},${-cy})`).transition().duration(600).attr('transform', null);
  }
});
labRadar('hx-radar', 'Profil de course, part des concurrents battus par segment');
labRadar('q-radar', 'Qualités physiques notées de 0 à 100');


// ---------- Mise en page de l'onglet ----------
const V = (src, champ, cls = '', ton = '') => `<span class='${cls}' data-draw='val' data-source='${src}' data-field='${champ}' data-row='0'${ton ? ` data-tone='${ton}'` : ''}>—</span>`;
const tuile = (id, titre, src, champ, note, ton = '') => `<div class='lab-tile' id='${id}'><span class='lab-label'>${titre}</span>${V(src, champ, 'lab-big', ton)}<span class='lab-note-line'>${note}</span></div>`;
const table = (nom, cols, empile) => `<div class='lab-tablewrap'><table class='lab-table${empile ? ' stack' : ''}'><thead><tr>${cols.map(([t, c]) => `<th${c ? ` class='${c}'` : ''}>${t}</th>`).join('')}</tr></thead><tbody data-draw='${nom}'></tbody></table></div>`;
const N = 'num';

// base = blocs déjà présents dans le site (détail de la course choisie, liste des courses)
dash.html = (base, coach) => `<div class='lab'>
  <section id='resume'>
    <h2>Ton Hyrox en bref</h2>
    <div class='lab-tiles'>
      ${tuile('tuile-test', 'Prédiction par le Test Jerem', 'prediction', 'pred_txt', `dernier test : ${V('prediction', 'test_txt')}, ratio ${V('prediction', 'ratio_txt')}`)}
      ${tuile('tuile-estimation', 'Estimation par tes séances', 'estimation_total', 'total_txt', `écart avec le test : ${V('estimation_total', 'ecart_txt')}`)}
      ${tuile('tuile-prochaine', 'Prochaine course', 'prochaine', 'jours_txt', V('prochaine', 'nom'))}
      ${tuile('tuile-hforme', 'Forme (TSB)', 'etat', 'tsb_txt', `${V('etat', 'etat')}, fitness ${V('etat', 'ctl')}`, 'tsb_ton')}
    </div>
    <div id='niveau'><h3>Ton niveau</h3>
      <p class='lab-sub'>Le Top % te situe parmi tous les finishers de ta division sur la course. En duo et en relais, c’est le temps de l’équipe.</p>
      <div class='lab-tiles'>${tuile('tuile-derniere', 'Dernière course', 'hx_niveau', 'der_top_txt', V('hx_niveau', 'der_note'))}${tuile('tuile-solo', 'Meilleur niveau en solo', 'hx_niveau', 'solo_top_txt', V('hx_niveau', 'solo_note'))}${tuile('tuile-duo', 'Meilleur niveau en duo', 'hx_niveau', 'duo_top_txt', V('hx_niveau', 'duo_note'))}</div></div>
  </section>

  ${base.course}

  <section id='profil'>
    <h2>Points forts et points faibles sur cette course</h2>
    <p class='lab-sub'>Pour chaque segment, la part des concurrents de ta division que tu as battus : 100 = le plus rapide du jour, 50 = au milieu du classement.</p>
    <div class='lab-legend'><span><i class='lab-sw' data-swatch='0'></i>Course choisie</span><span id='leg-avant'><i class='lab-sw lab-sw-dash' data-swatch-line='1'></i>Ta course précédente</span></div>
    <div class='lab-split'><div class='lab-chart lab-radar' data-draw='hx-radar' data-source='hx_profil'></div>
    <div class='lab-stack'><p><b>Points forts :</b> ${V('hx_points', 'forts')}</p><p><b>À travailler :</b> ${V('hx_points', 'faibles')}</p><p>${V('hx_points', 'profil')}</p><p>${V('hx_points', 'tenue')}</p></div></div>
  </section>

  ${base.liste}

  <section id='qualites'>
    <h2>Tes qualités physiques</h2>
    <p class='lab-sub'>Notes de 0 à 100, où 50 vaut à peu près un hybride amateur moyen. Endurance, vitesse et puissance viennent de tes allures records, la force et la résistance de ce que tes 8 dernières semaines ont travaillé : Nolio ne voit pas les charges.</p>
    <div class='lab-split'><div class='lab-chart lab-radar' data-draw='q-radar' data-source='qualites'></div>
    <div><p>${V('qualites_info', 'resume')}</p>${table('t-qualites', [['Qualité'], ['Note', N], ['Source'], ['D’après']], true)}</div></div>
  </section>

  <div class='lab-grid2'>
    <section id='test-jerem'>
      <h2>Test Jerem</h2>
      <p class='lab-sub'>5 km, 1 000 m rameur, 100 m fentes, 1 000 m ski, 100 wall balls et 1 km, en continu aux charges Pro. Chrono Hyrox prédit = temps du test × ratio.</p>
      ${table('t-tests', [['Date'], ['Test', N], ['Prédit solo', N], ['Prédit duo', N]])}
      <p class='lab-empty' id='tests-vide' hidden>Pas encore de Test Jerem enregistré dans Nolio.</p>
      <h3>Quel test viser ?</h3>
      <label class='lab-field'>Ton objectif de course<input id='objectif' type='text' inputmode='numeric' placeholder='1:20:00' autocomplete='off'></label>
      <p><b data-draw='cible'>—</b></p>
    </section>
    <section id='estimation'>
      <h2>Estimation par tes séances</h2>
      <p class='lab-sub'>La course vient de ton allure 5 km dans Nolio. Les stations et la roxzone viennent des temps saisis par ton coach, sinon des médianes Open.</p>
      ${table('t-estimation', [['Segment'], ['Temps', N], ['D’où vient le temps']])}
      <p class='lab-apres'>Total estimé : ${V('estimation_total', 'total_txt', 'lab-fort')}, dont ${V('estimation_total', 'part_course_txt')} de course. ${V('estimation_total', 'lecture')}</p>
    </section>
  </div>

  ${coach ? `<section id='reglages' class='card'>
    <h2>Réglages de l’athlète</h2>
    <p class='lab-sub'>Visible par toi seul. Stations : le temps de l’athlète seul, au format minutes:secondes (4:30) ; vide = médiane Open. Les ratios et le facteur duo valent pour tous : les autres labos les prennent à leur prochaine mise à jour.</p>
    <div class='lab-form'>
      <label class='lab-field'>Format<select id='f-format'><option value='solo'>Solo</option><option value='duo'>Duo</option></select></label>
      <label class='lab-field'>Références<select id='f-sexe'><option value='H'>Hommes</option><option value='F'>Femmes</option></select></label>
      <label class='lab-field'>Écart course (s/km vs 5 km)<input id='f-ecart' type='number' min='0' max='120' step='1'></label>
      ${STATIONS_REGLAGE.map(([c, nom]) => `<label class='lab-field'>${nom}<input id='f-${c}' type='text' placeholder='médiane' autocomplete='off'></label>`).join('')}
      <label class='lab-field'>Ratio solo<input id='f-rsolo' type='number' min='1' max='3' step='0.01'></label>
      <label class='lab-field'>Ratio duo<input id='f-rduo' type='number' min='1' max='3' step='0.01'></label>
      <label class='lab-field'>Facteur stations duo<input id='f-fduo' type='number' min='0.3' max='1' step='0.01'></label>
    </div>
    <button type='button' class='btn' id='f-save'>Enregistrer</button> <span class='note' id='f-msg' role='status'></span>
  </section>` : ''}

  <section id='volume'>
    <h2>Heures par semaine</h2>
    <div class='lab-legend'><span><i class='lab-sw' data-swatch='0'></i>Course</span><span><i class='lab-sw' data-swatch='1'></i>Hyrox, circuits, renfo</span></div>
    <div class='lab-chart' data-draw='volume'></div>
  </section>

  <section id='seances'>
    <h2>Tes séances Hyrox et circuits, 8 semaines</h2>
    ${table('t-hyrox', [['Date'], ['Séance'], ['Sport'], ['Durée', N], ['RPE', N], ['Commentaire']], true)}
    <p class='lab-empty' id='hyrox-vide' hidden>Aucune séance Hyrox, circuit ou renfo sur les 8 dernières semaines.</p>
  </section>

</div>`;

dash.onData((el) => {
  const l = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : []; };
  const cacher = (id, vide) => { const s = el.querySelector(`#${id}`); if (s) s.hidden = !!vide; };
  const profil = l('hx_profil');
  cacher('niveau', !l('hx_mes_courses').length);
  cacher('profil', !profil.length);
  cacher('leg-avant', !(profil.length && profil.every((r) => r.avant != null)));
  cacher('tuile-hforme', !l('etat').length);
  // Sans allure de course, l'estimation ne serait faite que de médianes : on ne la montre pas
  const sansAllure = !l('records').some((r) => r.distance_m === 5000 || r.distance_m === 10000);
  cacher('estimation', sansAllure); cacher('tuile-estimation', sansAllure);
  cacher('tuile-test', !l('tests').some((t) => t.secondes != null));
  cacher('qualites', !l('qualites').some((q) => q.score > 0));
  cacher('volume', !l('volume').some((r) => r.h_course || r.h_hyrox));
});

})(dashHx);
