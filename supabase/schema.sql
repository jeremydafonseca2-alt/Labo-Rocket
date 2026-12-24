-- Labo Rocket : base de données (Supabase, région Europe)
-- Règle d'or : chaque athlète ne lit que son propre labo ; le coach lit et écrit tout.

-- Les documents du site : une ligne par document, rangée par collection
--   labs / labrun / labhx  : le labo d'un athlète, id = son adresse e-mail (en minuscules)
--   ref                    : repères communs (barème Hyrox)
--   hyrox, chronos, coach  : saisies du coach, id = identifiant Nolio
create table if not exists public.docs (
  collection text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

-- Les comptes coach (adresse e-mail en minuscules)
create table if not exists public.coachs (
  email text primary key check (email = lower(email))
);

-- Le consentement de chaque athlète
create table if not exists public.consentements (
  email text primary key check (email = lower(email)),
  accepte_le timestamptz not null default now(),
  version text not null default '1'
);

alter table public.docs enable row level security;
alter table public.coachs enable row level security;
alter table public.consentements enable row level security;

-- L'adresse de la personne connectée (vérifiée par le lien reçu par e-mail)
create or replace function public.mon_email() returns text
language sql stable set search_path = ''
as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

-- Vrai si la personne connectée est le coach
-- (security invoker : la personne ne voit dans coachs que sa propre ligne, ce qui suffit)
create or replace function public.est_coach() returns boolean
language sql stable security invoker set search_path = ''
as $$ select exists (select 1 from public.coachs where email = public.mon_email() and public.mon_email() <> '') $$;

revoke all on function public.est_coach() from public, anon;
revoke all on function public.mon_email() from public, anon;
grant execute on function public.est_coach() to authenticated;
grant execute on function public.mon_email() to authenticated;

-- docs : le coach fait tout
drop policy if exists coach_tout on public.docs;
create policy coach_tout on public.docs
  for all to authenticated
  using (public.est_coach()) with check (public.est_coach());

-- docs : un athlète lit son propre labo, et seulement après avoir donné son accord
drop policy if exists athlete_son_labo on public.docs;
create policy athlete_son_labo on public.docs
  for select to authenticated
  using (
    collection in ('labs', 'labrun', 'labhx')
    and id = public.mon_email()
    and exists (select 1 from public.consentements c where c.email = public.mon_email())
  );

-- docs : les repères communs sont lisibles par tous les comptes connectés
drop policy if exists ref_lisible on public.docs;
create policy ref_lisible on public.docs
  for select to authenticated
  using (collection = 'ref');

-- coachs : chacun peut seulement vérifier s'il en fait partie (via est_coach), personne ne modifie depuis le site
drop policy if exists coach_se_voit on public.coachs;
create policy coach_se_voit on public.coachs
  for select to authenticated
  using (email = public.mon_email());

-- consentements : chacun gère le sien, le coach les voit tous
drop policy if exists consentement_le_mien on public.consentements;
create policy consentement_le_mien on public.consentements
  for all to authenticated
  using (email = public.mon_email()) with check (email = public.mon_email());

drop policy if exists consentement_coach on public.consentements;
create policy consentement_coach on public.consentements
  for select to authenticated
  using (public.est_coach());

-- Retirer son accord efface aussitôt son labo
create or replace function public.effacer_labo() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.docs where collection in ('labs', 'labrun', 'labhx') and id = old.email;
  return old;
end $$;

revoke all on function public.effacer_labo() from public, anon, authenticated;

drop trigger if exists retrait_consentement on public.consentements;
create trigger retrait_consentement
  after delete on public.consentements
  for each row execute function public.effacer_labo();

-- Personne n'accède aux tables sans être connecté
revoke all on public.docs, public.coachs, public.consentements from anon;
revoke all on public.docs, public.coachs, public.consentements from authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select on public.coachs to authenticated;
grant select, insert, update, delete on public.consentements to authenticated;

-- Inscription réservée : seules les adresses reliées par le coach (ou celles des coachs) peuvent créer un compte.
-- À activer dans Supabase › Authentication › Auth Hooks › « Before User Created » › Postgres › hook_inscription_reservee
create or replace function public.hook_inscription_reservee(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  adresse text := lower(coalesce(event -> 'user' ->> 'email', ''));
begin
  if adresse <> '' and (
    exists (select 1 from public.coachs where email = adresse)
    or exists (select 1 from public.docs where collection = 'labs' and id = adresse)
  ) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Adresse non inscrite'));
end $$;

revoke all on function public.hook_inscription_reservee(jsonb) from public, anon, authenticated;
grant execute on function public.hook_inscription_reservee(jsonb) to supabase_auth_admin;

-- Le compte du coach, à ajouter une fois (adresse en minuscules) :
-- insert into public.coachs (email) values ('ton.adresse@exemple.fr') on conflict do nothing;

-- Connexion Nolio du coach (jetons OAuth). Lisible et modifiable par le coach seulement ;
-- la mise à jour de nuit y accède avec la clé de service.
create table if not exists public.nolio_jeton (
  id int primary key default 1 check (id = 1),
  access_token text not null,
  refresh_token text,
  expire_le timestamptz,
  maj timestamptz not null default now()
);
alter table public.nolio_jeton enable row level security;
drop policy if exists nolio_jeton_coach on public.nolio_jeton;
create policy nolio_jeton_coach on public.nolio_jeton
  for all to authenticated
  using (public.est_coach()) with check (public.est_coach());
revoke all on public.nolio_jeton from anon, authenticated;
grant select, insert, update, delete on public.nolio_jeton to authenticated;
