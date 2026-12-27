// Bouton « i » sur chaque bloc : comment le chiffre est obtenu. Un clic ouvre, un second clic referme.
'use strict';
(function () {
  const L = (items) => '<ul>' + items.map((x) => '<li>' + x + '</li>').join('') + '</ul>';
  const P = (t) => '<p>' + t + '</p>';

  const INFOS = {
    running: {
      running: P('<b>VMA</b> : la dernière valeur enregistrée dans Nolio par ton coach. Le graphique reprend tes 10 dernières mesures.')
        + P('<b>Zones d’allure</b> : celles que ton coach a réglées dans Nolio pour la course à pied. Elles ne bougent que quand il les change.')
        + P('<b>Records 5 et 10 km</b> : voir le bloc Records plus bas.'),
      statut: P('Un résumé à la manière des montres, calculé par le site avec ce que Nolio connaît de toi :')
        + L(['<b>Charge</b> : tes 7 derniers jours face à ta moyenne des 4 semaines (tous sports). Optimale entre ×0,8 et ×1,3.',
          '<b>Progression</b> : la VO2max que ta montre envoie à Nolio (Garmin par exemple), tes 10 derniers jours face aux 3 semaines d’avant ; sinon ta Vc au dernier test 3′ / 12′ face au précédent (test de moins de 8 semaines).',
          '<b>VFC</b> : ta moyenne des 7 derniers jours face à ta norme des 2 mois d’avant, quand ta montre l’envoie à Nolio.'])
        + L(['<b>Productif</b> : charge normale et forme qui progresse. <b>Maintien</b> : charge normale, forme stable. <b>Non productif</b> : charge normale mais forme qui baisse.',
          '<b>Récupération</b> : charge plus légère que d’habitude. <b>Pic de forme</b> : charge réduite, fraîcheur et fitness intacts, idéal pour courir.',
          '<b>Surcharge</b> : charge ×1,5 ou plus, ou très grosse fatigue. <b>Sous tension</b> : VFC sous ta norme. <b>Désentraînement</b> : charge en forte baisse et fitness en recul. <b>En pause</b> : pas de séance depuis 10 jours.'])
        + P('Ce n’est pas le calcul d’une marque de montre : ce sont des règles simples, que ton coach garde en tête avec tes ressentis.'),
      forme: P('Nolio donne une charge à chaque séance, tous sports confondus (durée × intensité). À partir de là, Nolio calcule :')
        + L(['<b>Fitness (CTL)</b> : ta charge moyenne sur environ 6 semaines, ce que tu as construit.',
          '<b>Fatigue (ATL)</b> : ta charge moyenne sur environ 7 jours.',
          '<b>Forme (TSB)</b> = fitness − fatigue. Au-dessus de +20 : très reposé ; de +5 à +20 : frais ; de −10 à +5 : équilibré ; de −30 à −10 : en charge ; sous −30 : surcharge.',
          '<b>« en 4 semaines »</b> : ton fitness d’aujourd’hui moins celui d’il y a 28 jours.',
          '<b>VFC et FC de repos</b> : moyenne de tes 7 dernières mesures du matin, comparée aux 60 jours d’avant. La norme VFC = ta moyenne ± un écart type.'])
        + P('Une tuile manque ? Il faut au moins 14 mesures du matin dans Nolio pour la VFC et la FC de repos.'),
      predicteur: P('Tout part de ta vitesse critique (Vc) et de ta D′, les mêmes que dans le bloc Vitesse critique : un test 3′ / 12′ saisi par ton coach passe en priorité.')
        + L(['<b>Du 1 500 m au 10 km</b> : chrono = (distance − D′) ÷ Vc.',
          '<b>Semi et marathon</b> : on les court en dessous de sa Vc. Le marathon est pris à 85 % de ta Vc pour 45 km de course par semaine, un peu plus si tu cours plus, un peu moins si tu cours moins (de 78 à 95 %). Le semi est à mi-chemin entre ce pourcentage et 100 %. Le volume compte tes 12 dernières semaines.',
          '<b>Fourchette</b> : ± 2 % jusqu’au 5 km, ± 2,5 % sur 10 km, ± 3,5 % sur semi, ± 5 % sur marathon, et 1 point de plus quand ta Vc n’est qu’estimée.'])
        + P('<b>Colonne Séances</b> : ta séance à allure spécifique la plus récente des 16 dernières semaines pour chaque distance (AS10, allure semi, allure marathon, AS42…), lue tour par tour. Les répétitions sont tes tours les plus rapides, qui totalisent au moins 6 minutes.')
        + L(['On part de l’allure moyenne de tes répétitions.',
          '<b>+ 1 % par tranche de 10 % de récup</b> (temps de récup ÷ temps d’effort, 6 % au plus) : les récups rendent l’allure plus facile à tenir qu’en course.',
          '<b>+ 2 % chaque fois que la distance de course double</b> par rapport à ce que tu as couru en répétitions : 20 minutes à allure marathon ne disent pas tout d’un marathon.',
          '<b>− 2 % pour l’affûtage</b> : la séance est courue en pleine charge, la course reposé et le jour J.',
          '<b>Fourchette</b> : ± 3 % pour une séance proche de la course, jusqu’à ± 8 % quand il faut beaucoup extrapoler.'])
        + P('Il faut que la séance porte l’allure dans son nom et que tes tours soient enregistrés (tour par répétition ou au kilomètre). Si ta Vc vient de passages pas faits à fond, sa colonne sort trop lente : un test 3′ / 12′ corrige ça. La dernière course sur route est là pour comparer, elle n’entre pas dans les calculs.'),
      progression: P('Tes chronos dans le temps, distance par distance (touche 5 km, 10 km, Semi ou Marathon). Plus un point est haut, plus le chrono est rapide.')
        + L(['<b>La ligne</b> : la prédiction faite avec ta Vc. Le site la garde à chaque mise à jour de ton labo, la courbe se remplit donc avec le temps.',
          '<b>Les losanges</b> : tes tests 3′ / 12′ (5 km et 10 km).',
          '<b>Les ronds creux</b> : tes séances à allure spécifique (AS10, allure marathon…), traduites en chrono comme dans la colonne Séances.',
          '<b>Les gros ronds</b> : tes vraies courses sur route, ramenées à la distance exacte (chrono officiel s’il a été saisi).'])
        + P('<b>VO2max</b> : celle que ta montre envoie à Nolio. Elle bouge lentement : gagner un point est déjà un vrai progrès.'),
      matrix: P('Six axes notés de 0 à 100 d’après Nolio :')
        + L(['<b>Endurance</b> : de combien ton cœur monte entre le début et la fin de tes sorties régulières d’au moins 30 minutes, à la même allure (voir plus bas).',
          '<b>Montée et descente</b> : ce que tu tiens le mieux sur 10 minutes dans tes 5 sorties les plus vallonnées de l’année.',
          '<b>Vitesse</b> : ta meilleure vitesse sur 3 minutes des 8 dernières semaines.',
          '<b>Résilience</b> : ta charge des 28 derniers jours, tous sports.',
          '<b>Physiologie</b> : ta vitesse critique.'])
        + P('La colonne Barème donne la règle de chaque axe. C’est un barème maison, le même pour tout le groupe : un repère, pas un test validé.')
        + P('Un axe vide ou bas veut souvent dire qu’il manque la donnée : pas de sortie vallonnée, ou pas d’effort vraiment à fond sur la période.'),
      endurance: P('<b>L’idée</b> : quand tu cours longtemps à la même allure, ton cœur finit par monter un peu, même si tu ne vas pas plus vite. C’est la fatigue qui s’installe. Plus ton endurance est bonne, moins il monte.')
        + P('<b>Exemple</b> : tu cours 1 h à 5:30/km. Sur le premier tiers, ton cœur est à 140 ; sur le dernier tiers, à la même allure, il est à 146. Il est monté de 6 battements, soit environ 4 % : c’est bien.')
        + L(['<b>Moins de 3 %</b> : très bien, ton endurance tient la durée.',
          '<b>De 3 à 5 %</b> : bien.',
          '<b>De 5 à 8 %</b> : à travailler.',
          '<b>Plus de 8 %</b> : fragile, ton endurance lâche vite.'])
        + P('Le site ne garde que tes sorties régulières : les fractionnés, les sorties où le capteur cardio décroche, les Hyrox et les treks sont écartés. Les 10 premières minutes ne comptent pas, le temps que le cœur se cale. La chaleur, la déshydratation et le manque de sommeil font aussi monter le cœur : un mauvais chiffre isolé n’est pas grave.')
        + P('<b>Pour progresser</b> : des sorties longues à allure vraiment facile et régulière.'),
      terrain: P('Les 5 sorties de l’année avec le plus de D+. Sur chacune, le site cherche, à partir de l’altitude de ta montre, les 10 minutes où tu as monté le plus vite et celles où tu es descendu le plus vite, en mètres par heure.')
        + P('Les treks et la marche enregistrés en course sont écartés : une sortie d’au moins 30 minutes à plus de 11 minutes par kilomètre, chaque tranche de 100 m de D+ comptant pour 1 km. Une séance prévue par ton coach n’est jamais écartée.'),
      records: P('Pour chaque distance, le meilleur temps parmi :')
        + L(['les records de ta montre dans Nolio (ton meilleur passage sur la distance, même au milieu d’une sortie) ;',
          'tes courses officielles dans Nolio, quand la distance réelle tombe entre −1,5 % et +5 % ;',
          'les chronos ajoutés par ton coach.'])
        + P('Deux colonnes : les 12 derniers mois et depuis toujours. Les passages relevés pendant un Hyrox sont écartés : en salle, la montre se trompe souvent de distance et invente des records.'),
      'vitesse-critique': P('Le modèle relie distance et temps : distance = Vc × temps + D′. Le site l’alimente, dans l’ordre :')
        + L(['<b>un test 3′ / 12′ de moins de 6 mois</b> (le plus fiable), saisi par ton coach dans l’Espace coach ou dans Nolio (métriques « Test Vc 3 min » et « Test Vc 12 min », en mètres, le même jour) : Vc = (distance en 12′ − distance en 3′) ÷ 9 minutes ;',
          '<b>sinon tes efforts entiers</b> : courses et contre-la-montre de 2 à 20 minutes, courus d’un bloc, des 24 dernières semaines (gros points) ;',
          '<b>sinon une estimation</b> à partir de tes meilleurs passages de 3 à 20 minutes des 24 dernières semaines. Ils sont souvent pris au milieu d’efforts plus longs, donc pas faits à fond : la D′ sort alors trop basse.'])
        + P('Avec plusieurs points, le site trace la droite qui passe au plus près.')
        + L(['<b>Vc</b> = la pente de cette droite : la vitesse que tu peux tenir longtemps.',
          '<b>D′</b> = la distance que tu peux courir au-dessus de Vc avant de t’épuiser.',
          '<b>R²</b> : plus il est proche de 1, mieux les points sont alignés (pas de R² avec seulement deux points).',
          '<b>Chronos prédits</b> : voir le bloc du même nom, plus haut.'])
        + P('Les passages relevés pendant un Hyrox ou un trek ne comptent pas. Sans effort vraiment à fond sur ces durées, la Vc est sous-estimée.')
        + P('<b>Tes tests 3′ / 12′</b> : tous tes tests, avec la courbe de ta Vc dès le deuxième. Refaire le test toutes les 8 à 12 semaines suffit.'),
      allures: P('Les 12 zones de ton coach, de Z1 Récup à Z12 Supra, exprimées en pourcentage de ta vitesse critique. Elles reprennent ses zones en % de VMA, avec une Vc d’environ 90 % de la VMA.')
        + L(['<b>Allure</b> : de la plus rapide à la plus lente de la zone.',
          '<b>% Vc</b> : par exemple, la zone 10 km va de 96 à 99 % de ta Vc, la zone Marathon de 84 à 89 %.'])
        + P('Avec une Vc seulement estimée (sans test 3′ / 12′), toutes ces allures sortent un peu lentes.'),
      volume: P('Somme des kilomètres de tes séances et compétitions de course (route, tapis, trail), semaine par semaine du lundi au dimanche, sur 26 semaines. Les kilomètres courus pendant un Hyrox comptent. Les treks et la marche enregistrés en course ne comptent pas.'),
      cardio: P('À partir des courbes de fréquence cardiaque et d’allure de tes 30 dernières sorties d’au moins 20 minutes (16 semaines). Les sorties où le capteur décroche, les Hyrox enregistrés en course et les treks sont écartés.')
        + L(['<b>À gauche</b> : ta FC médiane pour chaque tranche de 0,5 km/h.',
          '<b>À droite</b> : ta FC médiane autour d’une même vitesse, sortie par sortie. Si elle baisse avec le temps, tu deviens plus efficace.']),
      intensite: P('Temps passé dans chacune de tes 12 zones d’allure, d’après Nolio, sur 4 et 12 semaines. Bas = Z1 à Z3, modéré = Z4 à Z7, haut = Z8 à Z12.'),
      'zones-fc': P('Les zones de fréquence cardiaque réglées dans Nolio par ton coach. Elles ne changent que quand il les met à jour.'),
      recuperation: P('Tes mesures du matin dans Nolio (VFC en RMSSD, FC de repos), sur 90 jours. La ligne est la moyenne sur 7 jours. La bande grise est ta norme : ta moyenne des 60 jours d’avant ± un écart type. Il faut au moins 14 mesures pour afficher le bloc.'),
      seances: P('Tes séances réalisées dans Nolio, toutes disciplines. Charge : le score calculé par Nolio. RPE : le ressenti noté après la séance, de 1 à 10.'),
    },
    hyrox: {
      resume: L(['<b>Test Jerem</b> : ton dernier test × un ratio (voir le bloc Test Jerem).',
        '<b>Estimation par tes séances</b> : voir le bloc Estimation.',
        '<b>Prochaine course</b> : la prochaine compétition prévue dans ton calendrier Nolio.',
        '<b>Forme</b> : la même que dans l’onglet Running, calculée par Nolio.']),
      niveau: P('Top % = ta place divisée par le nombre de finishers de ta division, d’après les résultats officiels. En duo et en relais, c’est le temps de l’équipe.')
        + P('Paliers : Élite jusqu’au Top 1 %, Très haut niveau jusqu’à 5 %, Avancé jusqu’à 15 %, Confirmé jusqu’à 35 %, Intermédiaire jusqu’à 65 %, En progression au-delà.'),
      hyrox: P('Résultats officiels de la course, ajoutés par ton coach : le temps de chaque run, de chaque station et de la roxzone, avec ta place dans ta division. Les comparaisons avec une autre course se font toujours dans la même division.'),
      profil: P('Pour chaque segment, la part des concurrents de ta division que tu as battus sur ce segment : 100 = le plus rapide du jour, 50 = au milieu.')
        + P('Un point fort est au moins 8 points au-dessus de ta moyenne sur la course, un point faible 8 points en dessous. La tenue compare tes runs 2 à 4 à tes runs 6 à 8.'),
      'liste-courses': P('Toutes tes courses Hyrox, avec ton Top % dans ta division. Une date approximative est signalée quand le jour exact n’est pas connu.'),
      qualites: P('Notes de 0 à 100 (50 ≈ un hybride amateur moyen), à partir de tes 8 dernières semaines et de tes records des 12 derniers mois :')
        + L(['<b>Endurance</b> : à 65 % ta VO2max estimée sur ton meilleur 5 ou 10 km, à 35 % tes heures d’endurance par semaine.',
          '<b>Résistance</b> : tes séances dures par semaine (fractionné, seuil, piste, ou RPE de 7 et plus), plus la moitié de tes séances Hyrox.',
          '<b>Vitesse</b> : ton meilleur 1 km. <b>Puissance</b> : ton meilleur 400 m. Ceux relevés pendant un Hyrox ne comptent pas, la montre s’y trompe trop.',
          '<b>Force</b> : tes séances de muscu ou de renfo d’au moins 15 minutes par semaine. Nolio ne voit pas les charges : c’est la régularité qui est notée, pas le poids soulevé.',
          '<b>Endurance de force</b> : ton Test Jerem des 6 derniers mois ; sinon ta meilleure course Hyrox en solo de l’année ; sinon tes heures par semaine de travail en endurance de force. Les séances Hyrox, Crossfit, SkiErg, rameur, circuits et renfo comptent en entier. Les montres enregistrent souvent un Hyrox en « Musculation », « Renforcement », « Autre » ou en course : le site compare donc chaque séance à celle que ton coach avait prévue ce jour-là dans Nolio, à son nom, à sa description et à ton commentaire. Une séance « Autre » ne compte que si elle correspond à un Hyrox ou un circuit, ou si tu enregistres d’habitude tes Hyrox comme ça. Une course sans nom précis (« Course à pied », « Tapis ») un jour de Hyrox prévu compte comme la partie course de la séance. Une séance notée sans durée prend la durée prévue ; la muscu compte pour moitié, et en entier quand la séance a été dure (RPE de 7 et plus). Une séance de muscu ou de renfo compte aussi en Force.'])
        + P('<b>« Non noté »</b> : quand il n’y a rien à mesurer, par exemple aucune séance Hyrox ou circuit en 8 semaines et pas de Test Jerem. La note serait 0 alors que la qualité n’est pas nulle : le site préfère ne pas noter.')
        + P('Chez les femmes, les allures sont comparées avec 12 % d’écart. Ce sont des repères simples, pas un test validé.'),
      'test-jerem': P('Chrono Hyrox prédit = temps du test × un ratio : ×1,62 en solo et ×1,54 en duo par défaut. Ces ratios viennent de courses déjà vérifiées, et ton coach peut les régler.')
        + P('<b>Quel test viser</b> : ton objectif de course divisé par le même ratio.'),
      estimation: L(['<b>Course</b> : 8 × 1 km à ton allure 5 km des 12 derniers mois, plus un écart (35 s/km par défaut) pour la fatigue des stations.',
        '<b>Stations et roxzone</b> : les temps saisis par ton coach, sinon les temps médians de la catégorie Open (zone8.fit).',
        '<b>En duo</b> : les stations sont multipliées par 0,70 par défaut, car le travail est partagé.'])
        + P('Comparer cette estimation au Test Jerem aide à repérer ce qui cloche : une station trop optimiste, ou une allure de course surestimée.'),
      reglages: P('Visible par le coach seul. Ce qui est enregistré ici sert tout de suite pour cet athlète. Les ratios et le facteur duo valent pour tous les labos, à leur prochaine mise à jour.'),
      volume: P('Heures par semaine sur les 8 dernières semaines, d’après la durée de tes séances dans Nolio. Course = course à pied, tapis, trail. Hyrox, circuits, renfo = séances Hyrox, Crossfit, SkiErg, rameur, muscu et renfo.'),
      seances: P('Tes séances des 8 dernières semaines rangées dans Nolio en Hyrox, Crossfit, SkiErg, rameur, muscu ou renfo. Quand ton coach avait prévu une séance ce jour-là, c’est son nom qui s’affiche, et « compté Hyrox » signale une séance de renfo ou de muscu reconnue comme un Hyrox ou un circuit. Commentaire : celui laissé dans Nolio après la séance.'),
    },
  };

  let n = 0;
  function poser(app) {
    const onglet = app.querySelector('#resume, #liste-courses, #hyrox') ? 'hyrox' : app.querySelector('#running, #forme') ? 'running' : null;
    if (!onglet) return;
    for (const [id, html] of Object.entries(INFOS[onglet])) {
      const bloc = app.querySelector('#' + CSS.escape(id));
      if (!bloc || bloc.dataset.info) continue;
      const titre = bloc.querySelector(':scope > h2, :scope > h3, :scope > .card > h2, :scope h2');
      if (!titre) continue;
      bloc.dataset.info = '1';
      if (id === 'hyrox' && /^Pas encore/.test(titre.textContent.trim())) continue; // rien à expliquer sans course
      n += 1;
      const pid = 'info-' + n;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'info-btn'; b.textContent = 'i';
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', pid);
      b.setAttribute('aria-label', 'Comment c’est calculé');
      b.title = 'Comment c’est calculé';
      titre.appendChild(b);
      const p = document.createElement('div');
      p.className = 'info-panel'; p.id = pid; p.hidden = true;
      p.innerHTML = '<div class="info-head">Comment c’est calculé</div>' + html;
      titre.insertAdjacentElement('afterend', p);
    }
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.info-btn');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const p = document.getElementById(b.getAttribute('aria-controls'));
    if (!p) return;
    const ouvrir = p.hidden;
    p.hidden = !ouvrir;
    b.setAttribute('aria-expanded', String(ouvrir));
  }, true);

  function lancer() {
    const app = document.getElementById('app');
    if (!app) return;
    poser(app);
    new MutationObserver(() => poser(app)).observe(app, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lancer); else lancer();
})();
