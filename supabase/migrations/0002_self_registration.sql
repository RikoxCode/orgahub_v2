-- =============================================================================
--  ORGAHUB – Selbst-Registrierung von Mitgliedern
-- =============================================================================
--  Erweitert das Schema um die Möglichkeit, dass sich neue Mitglieder selbst
--  per E-Mail/Passwort registrieren. Das zugehörige Vereinsprofil wird dabei
--  AUTOMATISCH (per Trigger) angelegt, aber zunächst als INAKTIV markiert.
--
--  Erst wenn Vorstand oder MuKo das Mitglied "aufnehmen" (active = true setzen),
--  erhält es Zugriff auf die App.
--
--  Idempotent gestaltet, kann gefahrlos erneut ausgeführt werden.
-- =============================================================================


-- -----------------------------------------------------------------------------
--  1. SPALTE: members.active  (Aufnahme-Status)
-- -----------------------------------------------------------------------------
--  false = registriert, wartet auf Freischaltung durch Vorstand/MuKo
--  true  = vollwertiges, aktives Mitglied
--
--  Bestandsmitglieder (Seed/Migration) werden als aktiv betrachtet, daher
--  default true. Der Trigger für Neu-Registrierungen setzt explizit false.
-- -----------------------------------------------------------------------------

alter table public.members
  add column if not exists active boolean not null default true;

comment on column public.members.active is
  'Aufnahme-Status: false = wartet auf Freischaltung, true = aktives Mitglied.';


-- -----------------------------------------------------------------------------
--  2. TRIGGER-FUNKTION: handle_new_user
-- -----------------------------------------------------------------------------
--  Legt bei jedem neuen Auth-User automatisch ein members-Profil an.
--  Läuft als SECURITY DEFINER und umgeht damit korrekt die members_insert-
--  RLS-Policy (die sonst nur dem Vorstand das Einfügen erlaubt).
--
--  Die Profilfelder werden aus den user_metadata (raw_user_meta_data) gelesen,
--  die das Frontend beim signUp() mitsendet:
--    - full_name           (Pflicht im Formular)
--    - primary_instrument  (Auswahl im Formular, Fallback 'sonstiges')
--
--  Neue Mitglieder sind IMMER:
--    - role   = 'mitglied'  (Rollenvergabe bleibt dem Vorstand vorbehalten)
--    - active = false       (warten auf Freischaltung)
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name  text;
  v_instrument instrument;
begin
  -- Profil nur anlegen, falls noch keines existiert (z. B. Seed-User).
  if exists (select 1 from public.members where id = new.id) then
    return new;
  end if;

  -- Namen aus den Metadaten, sonst aus dem E-Mail-Lokalteil ableiten.
  v_full_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    split_part(new.email, '@', 1)
  );

  -- Instrument aus den Metadaten validieren; bei ungültigem/leerem Wert Fallback.
  begin
    v_instrument := (new.raw_user_meta_data ->> 'primary_instrument')::instrument;
  exception
    when others then
      v_instrument := 'sonstiges';
  end;
  if v_instrument is null then
    v_instrument := 'sonstiges';
  end if;

  insert into public.members (id, full_name, email, role, primary_instrument, active)
  values (new.id, v_full_name, new.email, 'mitglied', v_instrument, false);

  return new;
end;
$$;

comment on function public.handle_new_user() is
  'Legt bei Selbst-Registrierung automatisch ein inaktives members-Profil an.';


-- -----------------------------------------------------------------------------
--  3. TRIGGER auf auth.users
-- -----------------------------------------------------------------------------

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- -----------------------------------------------------------------------------
--  4. RLS-ANPASSUNG: members_select
-- -----------------------------------------------------------------------------
--  Der bestehende SELECT-Policy bleibt funktional gleich, wird hier aber neu
--  gesetzt, damit Vorstand/MuKo auch INAKTIVE (noch nicht freigeschaltete)
--  Mitglieder sehen können – das ist über is_vorstand()/is_archivar() bereits
--  abgedeckt. Eigenes Profil bleibt für jeden sichtbar (auch wenn inaktiv),
--  damit das Frontend den Warte-Status anzeigen kann.
-- -----------------------------------------------------------------------------

drop policy if exists members_select on public.members;
create policy members_select on public.members
  for select using (
    id = auth.uid()                 -- eigenes Profil (auch im Warte-Status)
    or public.is_vorstand()         -- Vorstand sieht alle (Verwaltung)
    or public.is_archivar()         -- MuKo/Dirigent: Leserecht (wer spielt was)
  );


-- -----------------------------------------------------------------------------
--  5. RLS-ANPASSUNG: members_update  (Freischaltung durch Vorstand UND MuKo)
-- -----------------------------------------------------------------------------
--  Bisher durfte nur der Vorstand Mitglieder ändern. Da die Aufnahme/
--  Freischaltung laut Anforderung durch "Vorstand/MuKo" erfolgt, erhält auch
--  MuKo/Dirigent (is_archivar) das Update-Recht.
-- -----------------------------------------------------------------------------

drop policy if exists members_update on public.members;
create policy members_update on public.members
  for update
  using (public.is_vorstand() or public.is_archivar())
  with check (public.is_vorstand() or public.is_archivar());
