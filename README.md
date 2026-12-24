# Labo Rocket

Le site des athlètes Rocket Riviera : labo running et Hyrox.

Chaque athlète se connecte avec son adresse e-mail (lien reçu par e-mail, pas de mot de passe), donne son accord pour l'affichage de ses données, puis voit **uniquement son propre labo**. Le coach voit tous les labos et les relie depuis l'Espace coach.

## Comment c'est fait

| Partie | Rôle |
| --- | --- |
| `public/` | Les pages : labo (`index.html`), calculs (`moteur.js`, `run.js`, `hx.js`), explications (`infos.js`), connexion et accord (`connexion.js`), page « Tes données » (`confidentialite.html`). Polices et bibliothèques hébergées sur le site. |
| `api/nolio.js` | Lit Nolio pour l'Espace coach, avec la clé du coach. Réservé au coach connecté, lecture seule. |
| `api/config.js` | Donne à la page l'adresse publique de la base. |
| `api/sante.js` | Dit si la base et Nolio répondent (aucune donnée d'athlète). |
| `supabase/schema.sql` | La base et ses règles d'accès. |
| `scripts/nuit.mjs` + `.github/workflows/nuit.yml` | Mise à jour de tous les labos chaque nuit. |

### Qui voit quoi

Les règles sont dans la base elle-même (Supabase, règles par ligne) :

- un athlète ne lit que son labo (`labs`, `labrun`, `labhx` dont l'identifiant est son adresse e-mail), et seulement après avoir donné son accord ;
- il ne peut rien écrire, sauf son propre accord ;
- retirer son accord efface aussitôt son labo ;
- le coach (table `coachs`) lit et écrit tout ;
- Nolio n'est jamais appelé depuis le navigateur d'un athlète : la clé reste sur le serveur.

## Mise en route

1. **Base Supabase**, région Europe : exécuter `supabase/schema.sql`, puis ajouter l'adresse du coach :
   `insert into public.coachs (email) values ('adresse.du.coach@exemple.fr');`
2. **Connexion par e-mail** (Supabase › Authentication) :
   - URL Configuration : mettre l'adresse du site dans *Site URL* et dans *Redirect URLs* ;
   - SMTP : brancher un service d'envoi (par exemple Brevo, gratuit). Sans lui, Supabase n'envoie les liens qu'aux membres de l'équipe Supabase ;
   - facultatif : ajouter `{{ .Token }}` dans le modèle d'e-mail « Magic Link » pour envoyer aussi un code à taper.
3. **Clé Nolio** : dans Nolio › Paramètres › Application personnelle, créer une clé API en lecture seule.
4. **Vercel** : importer ce dépôt, puis ajouter les variables d'environnement
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `NOLIO_PAT`.
5. **Mise à jour de nuit** : dans GitHub › Settings › Secrets and variables › Actions, ajouter
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NOLIO_PAT`. On peut la lancer à la main depuis l'onglet Actions.
6. Vérifier : `https://<site>/api/sante` doit montrer `"base": true` et Nolio en `ok`.

Les clés secrètes (`NOLIO_PAT`, `SUPABASE_SERVICE_ROLE_KEY`) ne vont jamais dans le code : uniquement dans Vercel et dans les secrets GitHub.

## Plan Vercel

Le plan gratuit (Hobby) est réservé à un usage non commercial. Dès que des athlètes paient leur suivi, passer au plan Pro.
