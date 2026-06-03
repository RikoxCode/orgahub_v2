-- =============================================================================
--  ORGAHUB – Initiales Datenbankschema (Supabase / PostgreSQL)
-- =============================================================================
--  Bildet das Domänen- und Berechtigungskonzept aus
--  "Orgahub_Konzept_und_Architektur.md" ab:
--    - Mitgliederverwaltung (members)
--    - Bibliotheks-/Archivverwaltung (pieces, scores)
--    - Zuteilungs-/Berechtigungs-Engine (assignments)
--    - RBAC mit Row-Level-Security (RLS)
--
--  Dieses Skript ist idempotent gestaltet (DROP ... IF EXISTS),
--  damit es bei Bedarf erneut ausgeführt werden kann.
-- =============================================================================


-- -----------------------------------------------------------------------------
--  1. ENUMS – feste Wertelisten aus der Domäne
-- -----------------------------------------------------------------------------

-- Funktionale Vereinsrolle (RBAC-Kern, siehe Konzept Abschnitt 4)
do $$ begin
  create type app_role as enum ('mitglied', 'vorstand', 'muko', 'dirigent');
exception
  when duplicate_object then null;
end $$;

-- Instrumentenregister eines Mitglieds bzw. einer Einzelstimme
do $$ begin
  create type instrument as enum (
    'floete', 'klarinette', 'saxophon', 'trompete', 'horn',
    'posaune', 'tuba', 'schlagzeug', 'sonstiges'
  );
exception
  when duplicate_object then null;
end $$;


-- -----------------------------------------------------------------------------
--  2. TABELLE: members  (Mitgliederprofile)
-- -----------------------------------------------------------------------------
--  Jedes Mitglied ist 1:1 mit einem Supabase-Auth-User verknüpft.
--  Die Rolle bestimmt sämtliche Berechtigungen im System.
-- -----------------------------------------------------------------------------

create table if not exists public.members (
  id                uuid primary key references auth.users (id) on delete cascade,
  full_name         text        not null,
  email             text        not null,
  role              app_role    not null default 'mitglied',
  primary_instrument instrument not null default 'sonstiges',
  joined_at         date        not null default current_date,
  created_at        timestamptz not null default now()
);

comment on table public.members is 'Vereinsmitglieder inkl. funktionaler Rolle und Instrumentenregister.';


-- -----------------------------------------------------------------------------
--  3. TABELLE: pieces  (Musikstücke / Bibliotheks-Metadaten)
-- -----------------------------------------------------------------------------

create table if not exists public.pieces (
  id          uuid        primary key default gen_random_uuid(),
  title       text        not null,
  composer    text,
  arranger    text,
  genre       text,
  archived    boolean     not null default false,
  created_by  uuid        references public.members (id) on delete set null,
  created_at  timestamptz not null default now()
);

comment on table public.pieces is 'Musikstücke mit Metadaten (Komponist, Arrangeur, Genre).';


-- -----------------------------------------------------------------------------
--  4. TABELLE: scores  (PDF-Dateien: Partituren & Einzelstimmen)
-- -----------------------------------------------------------------------------
--  is_full_score = true  -> Gesamtpartitur (nur MuKo/Dirigent)
--  is_full_score = false -> Einzelstimme für ein Instrument
-- -----------------------------------------------------------------------------

create table if not exists public.scores (
  id            uuid        primary key default gen_random_uuid(),
  piece_id      uuid        not null references public.pieces (id) on delete cascade,
  is_full_score boolean     not null default false,
  instrument    instrument,                       -- nur bei Einzelstimmen relevant
  storage_path  text        not null,             -- Pfad im privaten Storage-Bucket
  uploaded_by   uuid        references public.members (id) on delete set null,
  created_at    timestamptz not null default now()
);

comment on table public.scores is 'PDF-Dateien je Musikstück: Gesamtpartitur oder Einzelstimme.';


-- -----------------------------------------------------------------------------
--  5. TABELLE: assignments  (Zuteilungs-/Berechtigungs-Engine, UC-3)
-- -----------------------------------------------------------------------------
--  Ein Stück kann zugeteilt werden:
--    - an die gesamte Band (target_instrument = NULL, target_member = NULL)
--    - an ein Register      (target_instrument gesetzt)
--    - an ein Einzelmitglied (target_member gesetzt)
-- -----------------------------------------------------------------------------

create table if not exists public.assignments (
  id                uuid        primary key default gen_random_uuid(),
  piece_id          uuid        not null references public.pieces (id) on delete cascade,
  target_instrument instrument,                   -- Registerweise Freigabe
  target_member     uuid        references public.members (id) on delete cascade,
  assigned_by       uuid        references public.members (id) on delete set null,
  created_at        timestamptz not null default now()
);

comment on table public.assignments is 'Zuteilung von Stücken an Band, Register oder Einzelmitglied.';


-- -----------------------------------------------------------------------------
--  6. HILFSFUNKTIONEN für RBAC
-- -----------------------------------------------------------------------------
--  SECURITY DEFINER, damit die RLS-Policies die members-Tabelle abfragen
--  können, ohne sich selbst rekursiv zu blockieren.
-- -----------------------------------------------------------------------------

create or replace function public.current_role()
returns app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.members where id = auth.uid();
$$;

create or replace function public.current_instrument()
returns instrument
language sql
stable
security definer
set search_path = public
as $$
  select primary_instrument from public.members where id = auth.uid();
$$;

-- Darf der eingeloggte User das Archiv vollständig verwalten? (MuKo/Dirigent)
create or replace function public.is_archivar()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_role() in ('muko', 'dirigent');
$$;

-- Darf der eingeloggte User Mitglieder verwalten? (Vorstand)
create or replace function public.is_vorstand()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_role() = 'vorstand';
$$;


-- -----------------------------------------------------------------------------
--  7. ROW-LEVEL-SECURITY aktivieren
-- -----------------------------------------------------------------------------

alter table public.members     enable row level security;
alter table public.pieces      enable row level security;
alter table public.scores      enable row level security;
alter table public.assignments enable row level security;


-- -----------------------------------------------------------------------------
--  8. RLS-POLICIES: members
-- -----------------------------------------------------------------------------

drop policy if exists members_select on public.members;
create policy members_select on public.members
  for select using (
    id = auth.uid()                 -- eigenes Profil
    or public.is_vorstand()         -- Vorstand sieht alle (Verwaltung)
    or public.is_archivar()         -- MuKo/Dirigent: Leserecht (wer spielt was)
  );

-- Nur der Vorstand darf Mitglieder anlegen, ändern, löschen.
drop policy if exists members_insert on public.members;
create policy members_insert on public.members
  for insert with check (public.is_vorstand());

drop policy if exists members_update on public.members;
create policy members_update on public.members
  for update using (public.is_vorstand()) with check (public.is_vorstand());

drop policy if exists members_delete on public.members;
create policy members_delete on public.members
  for delete using (public.is_vorstand());


-- -----------------------------------------------------------------------------
--  9. RLS-POLICIES: pieces
-- -----------------------------------------------------------------------------
--  MuKo/Dirigent: Vollzugriff.
--  Andere: dürfen ein Stück sehen, wenn ihnen mindestens eine Einzelstimme
--          daraus zugeteilt wurde.
-- -----------------------------------------------------------------------------

drop policy if exists pieces_select on public.pieces;
create policy pieces_select on public.pieces
  for select using (
    public.is_archivar()
    or exists (
      select 1
      from public.assignments a
      where a.piece_id = pieces.id
        and (
          a.target_member = auth.uid()                       -- direkt zugewiesen
          or a.target_instrument = public.current_instrument()-- Register-Freigabe
          or (a.target_member is null and a.target_instrument is null) -- ganze Band
        )
    )
  );

drop policy if exists pieces_insert on public.pieces;
create policy pieces_insert on public.pieces
  for insert with check (public.is_archivar());

drop policy if exists pieces_update on public.pieces;
create policy pieces_update on public.pieces
  for update using (public.is_archivar()) with check (public.is_archivar());

drop policy if exists pieces_delete on public.pieces;
create policy pieces_delete on public.pieces
  for delete using (public.is_archivar());


-- -----------------------------------------------------------------------------
--  10. RLS-POLICIES: scores
-- -----------------------------------------------------------------------------
--  Gesamtpartituren (is_full_score) sind AUSSCHLIESSLICH für MuKo/Dirigent.
--  Einzelstimmen sind sichtbar, wenn das zugehörige Stück dem User über eine
--  Zuteilung freigegeben ist UND die Stimme zu seinem Instrument passt.
-- -----------------------------------------------------------------------------

drop policy if exists scores_select on public.scores;
create policy scores_select on public.scores
  for select using (
    public.is_archivar()
    or (
      is_full_score = false
      and exists (
        select 1
        from public.assignments a
        where a.piece_id = scores.piece_id
          and (
            a.target_member = auth.uid()
            or a.target_instrument = scores.instrument
            or (a.target_member is null and a.target_instrument is null)
          )
      )
      -- Einzelstimme muss zum Instrument des Mitglieds passen (oder allgemein sein)
      and (scores.instrument is null or scores.instrument = public.current_instrument())
    )
  );

drop policy if exists scores_write on public.scores;
create policy scores_write on public.scores
  for all using (public.is_archivar()) with check (public.is_archivar());


-- -----------------------------------------------------------------------------
--  11. RLS-POLICIES: assignments
-- -----------------------------------------------------------------------------

drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments
  for select using (
    public.is_archivar()
    or target_member = auth.uid()
    or target_instrument = public.current_instrument()
    or (target_member is null and target_instrument is null)
  );

drop policy if exists assignments_write on public.assignments;
create policy assignments_write on public.assignments
  for all using (public.is_archivar()) with check (public.is_archivar());


-- -----------------------------------------------------------------------------
--  12. STORAGE: privater Bucket für die PDF-Notendateien
-- -----------------------------------------------------------------------------
--  Der Bucket ist NICHT öffentlich. Zugriff erfolgt ausschließlich über
--  kurzlebige signierte URLs, die das Frontend nach RLS-Prüfung anfordert.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('scores', 'scores', false)
on conflict (id) do nothing;

-- Hochladen / Verwalten der Dateien nur für MuKo/Dirigent.
drop policy if exists storage_scores_write on storage.objects;
create policy storage_scores_write on storage.objects
  for all
  using (bucket_id = 'scores' and public.is_archivar())
  with check (bucket_id = 'scores' and public.is_archivar());

-- Hinweis: Leserechte auf einzelne Objekte werden über signierte URLs
-- geregelt, die das Backend/Frontend erst nach erfolgreicher RLS-Prüfung
-- der scores-Tabelle erzeugt.
