# Orgahub – Prototyp

Digitales Musikvereins-Management auf Basis von **React + TypeScript + Vite**
(Frontend) und **Supabase** (Auth, PostgreSQL, Row-Level-Security, Storage).

Dieser Prototyp setzt das in
[`Orgahub_Konzept_und_Architektur.md`](./Orgahub_Konzept_und_Architektur.md)
beschriebene Konzept inkl. RBAC und aller vier Use-Cases um.

## Projektstruktur

```
orgahub_v2/
├── apps/
│   └── frontend/              # React-Frontend (Vite + TS + Tailwind)
│       └── src/
│           ├── auth/          # AuthContext (Session + RBAC-Profil)
│           ├── components/    # Wiederverwendbare UI- & Feature-Komponenten
│           ├── lib/           # supabase-Client + Daten-API-Schicht
│           ├── pages/         # Eine Seite je Use-Case
│           └── types/         # Domänen-Typen & RBAC-Helfer
└── supabase/
    ├── migrations/
    │   └── 0001_init_orgahub.sql   # Schema + RBAC + RLS + Storage
    └── seed.sql                    # Demo-Personas & Beispieldaten
```

## Umgesetzte Use-Cases

| UC   | Beschreibung                          | Seite                | Rolle              |
| ---- | ------------------------------------- | -------------------- | ------------------ |
| UC-1 | Mitglieder verwalten                  | `/mitglieder`        | Vorstand           |
| UC-2 | Partituren & Noten hochladen          | `/archiv`            | MuKo / Dirigent    |
| UC-3 | Musikstücke zuweisen (Zuteilung)      | `/zuteilung`         | MuKo / Dirigent    |
| UC-4 | Zugewiesene Noten einsehen            | `/noten`             | alle               |

Das Berechtigungskonzept wird **serverseitig per Row-Level-Security** erzwungen.
Die UI blendet zusätzlich nicht erlaubte Bereiche aus (RBAC-gesteuertes Rendering).

## Schnellstart (alles vom Projekt-Root)

Alle Befehle laufen über die Root-`package.json` (npm-Workspaces). Die Supabase
CLI ist als Dev-Dependency installiert – **Docker muss laufen.**

```bash
npm install            # Abhängigkeiten für Root + Frontend installieren
npm run supabase:start # Lokalen Supabase-Stack starten (DB, Auth, Storage, Studio)
                       #   wendet automatisch migrations/ an und lädt seed.sql
npm run dev            # Frontend-Dev-Server auf http://localhost:5173
```

Oder beides verkettet:

```bash
npm start              # supabase:start + dev
```

### Verfügbare Root-Scripts

| Befehl                      | Wirkung                                                   |
| --------------------------- | -------------------------------------------------------- |
| `npm run dev`               | Frontend-Dev-Server (Vite)                               |
| `npm run build`             | Produktions-Build des Frontends                          |
| `npm run preview`           | Build-Vorschau                                           |
| `npm run lint`              | TypeScript-Typecheck                                     |
| `npm run supabase:start`    | Lokalen Supabase-Stack starten                           |
| `npm run supabase:stop`     | Stack stoppen                                            |
| `npm run supabase:status`   | Status & lokale URLs/Keys anzeigen                       |
| `npm run supabase:reset`    | DB zurücksetzen + Migrationen + Seed neu anwenden        |
| `npm start`                 | Supabase starten **und** Frontend-Dev-Server             |

### Frontend mit lokalem Supabase verbinden

Nach `npm run supabase:start` zeigt `npm run supabase:status` die lokale
`API URL` und den `anon key`. Diese in `apps/frontend/.env` eintragen:

```bash
cp apps/frontend/.env.example apps/frontend/.env
# VITE_SUPABASE_URL=http://localhost:54321
# VITE_SUPABASE_ANON_KEY=<anon key aus supabase status>
```

### Alternative: gehostetes Supabase-Projekt

1. Projekt auf [supabase.com](https://supabase.com) anlegen.
2. Im SQL-Editor `supabase/migrations/0001_init_orgahub.sql` ausführen.
3. Optional `supabase/seed.sql` ausführen. Hinweis: Das direkte Anlegen von
   `auth.users` funktioniert auf gehosteten Projekten ggf. nicht – dann die vier
   Demo-User unter **Authentication → Users** anlegen und die UUIDs im
   Seed-Skript ersetzen.
4. `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` (Project Settings → API) in
   `apps/frontend/.env` eintragen.

## Demo-Zugänge

Auf dem Login-Screen gibt es Schnellzugang-Buttons für die vier Personas
(Passwort jeweils `orgahub123`):

| Persona   | Rolle    | E-Mail                  |
| --------- | -------- | ----------------------- |
| Christian | Dirigent | christian@orgahub.demo  |
| Sabine    | MuKo     | sabine@orgahub.demo     |
| Thomas    | Vorstand | thomas@orgahub.demo     |
| Laura     | Mitglied | laura@orgahub.demo      |

## Architektur-Bezug

- **Präsentationsschicht:** komponentenbasiertes React-UI, rollenabhängiges Rendering.
- **Logikschicht:** Supabase Auth + RLS-Policies als RBAC-Middleware; signierte,
  kurzlebige URLs für den Dateizugriff (`getSignedScoreUrl`).
- **Datenschicht:** PostgreSQL für strukturierte Daten, privater Storage-Bucket
  (`scores`) für die PDF-Dateien – nicht öffentlich erreichbar.
