-- =============================================================================
--  ORGAHUB – Seed-Daten (Demo / Prototyp)
-- =============================================================================
--  Legt die vier Personas aus dem Konzept als Demo-Mitglieder an.
--
--  WICHTIG: Die zugehörigen Auth-User müssen zuerst existieren, da members.id
--  auf auth.users(id) verweist. Lege die User im Supabase-Dashboard unter
--  Authentication > Users an (oder per E-Mail-Signup) und trage hier die
--  jeweiligen UUIDs ein. Zur einfachen Demo verwenden wir feste UUIDs und
--  legen die Auth-User direkt mit an.
--
--  Passwort für alle Demo-User: "orgahub123"
-- =============================================================================

-- --- Auth-User anlegen (nur für lokale Demo / Self-Hosted) --------------------
-- Hinweis: Auf gehosteten Supabase-Projekten ist direktes Schreiben in
-- auth.users ggf. eingeschränkt. Dann User über das Dashboard anlegen und
-- die UUIDs unten ersetzen.

insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'christian@orgahub.demo', crypt('orgahub123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'sabine@orgahub.demo',    crypt('orgahub123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'thomas@orgahub.demo',    crypt('orgahub123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
  ('44444444-4444-4444-4444-444444444444', 'laura@orgahub.demo',     crypt('orgahub123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated')
on conflict (id) do nothing;


-- --- Mitglieder (Personas aus dem Konzept) -----------------------------------
insert into public.members (id, full_name, email, role, primary_instrument, joined_at)
values
  ('11111111-1111-1111-1111-111111111111', 'Christian Dirigent', 'christian@orgahub.demo', 'dirigent', 'sonstiges',   '2015-01-01'),
  ('22222222-2222-2222-2222-222222222222', 'Sabine Notenwart',   'sabine@orgahub.demo',    'muko',     'floete',      '2018-03-15'),
  ('33333333-3333-3333-3333-333333333333', 'Thomas Vorstand',    'thomas@orgahub.demo',    'vorstand', 'trompete',    '2012-09-01'),
  ('44444444-4444-4444-4444-444444444444', 'Laura Klarinette',   'laura@orgahub.demo',     'mitglied', 'klarinette',  '2021-06-20')
on conflict (id) do nothing;


-- --- Beispiel-Musikstücke ----------------------------------------------------
insert into public.pieces (id, title, composer, arranger, genre, created_by)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Böhmischer Traum', 'Norbert Gälle', 'N. Gälle', 'Polka',  '22222222-2222-2222-2222-222222222222'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Highlights from Frozen', 'Lopez/Anderson', 'M. Brown', 'Filmmusik', '22222222-2222-2222-2222-222222222222')
on conflict (id) do nothing;


-- --- Beispiel-Noten (storage_path ist Platzhalter bis echter Upload) ---------
insert into public.scores (id, piece_id, is_full_score, instrument, storage_path, uploaded_by)
values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', true,  null,        'demo/boehmischer_traum_partitur.pdf',  '22222222-2222-2222-2222-222222222222'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', false, 'klarinette','demo/boehmischer_traum_klarinette.pdf','22222222-2222-2222-2222-222222222222'),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', false, 'trompete',  'demo/boehmischer_traum_trompete.pdf',  '22222222-2222-2222-2222-222222222222')
on conflict (id) do nothing;


-- --- Beispiel-Zuteilung: Böhmischer Traum für die ganze Band -----------------
insert into public.assignments (id, piece_id, target_instrument, target_member, assigned_by)
values
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', null, null, '22222222-2222-2222-2222-222222222222')
on conflict (id) do nothing;
