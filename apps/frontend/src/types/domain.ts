// ============================================================================
//  Domänen-Typen für Orgahub
//  Spiegeln 1:1 das SQL-Schema (supabase/migrations/0001_init_orgahub.sql).
// ============================================================================

/** Funktionale Vereinsrolle – Kern des RBAC-Konzepts (Konzept Abschnitt 4). */
export type AppRole = "mitglied" | "vorstand" | "muko" | "dirigent";

/** Instrumentenregister eines Mitglieds bzw. einer Einzelstimme. */
export type Instrument =
  | "floete"
  | "klarinette"
  | "saxophon"
  | "trompete"
  | "horn"
  | "posaune"
  | "tuba"
  | "schlagzeug"
  | "sonstiges";

/** Ein Vereinsmitglied (verknüpft mit einem Supabase-Auth-User). */
export interface Member {
  id: string;
  full_name: string;
  email: string;
  role: AppRole;
  primary_instrument: Instrument;
  /**
   * Aufnahme-Status:
   *  - false: hat sich registriert, wartet auf Freischaltung durch Vorstand/MuKo
   *  - true:  vollwertiges, aktives Mitglied mit App-Zugriff
   */
  active: boolean;
  joined_at: string; // ISO-Datum
  created_at: string;
}

/** Ein Musikstück mit Metadaten. */
export interface Piece {
  id: string;
  title: string;
  composer: string | null;
  arranger: string | null;
  genre: string | null;
  archived: boolean;
  created_by: string | null;
  created_at: string;
}

/** Eine PDF-Datei: Gesamtpartitur oder Einzelstimme. */
export interface Score {
  id: string;
  piece_id: string;
  is_full_score: boolean;
  instrument: Instrument | null;
  storage_path: string;
  uploaded_by: string | null;
  created_at: string;
}

/** Zuteilung eines Stücks an Band / Register / Einzelmitglied. */
export interface Assignment {
  id: string;
  piece_id: string;
  target_instrument: Instrument | null;
  target_member: string | null;
  assigned_by: string | null;
  created_at: string;
}

// ----------------------------------------------------------------------------
//  Anzeige-Helfer: lesbare Labels für Enums
// ----------------------------------------------------------------------------

export const ROLE_LABELS: Record<AppRole, string> = {
  mitglied: "Mitglied",
  vorstand: "Vorstand",
  muko: "Musikkommission",
  dirigent: "Dirigent",
};

export const INSTRUMENT_LABELS: Record<Instrument, string> = {
  floete: "Flöte",
  klarinette: "Klarinette",
  saxophon: "Saxophon",
  trompete: "Trompete",
  horn: "Horn",
  posaune: "Posaune",
  tuba: "Tuba",
  schlagzeug: "Schlagzeug",
  sonstiges: "Sonstiges",
};

export const ALL_ROLES: AppRole[] = ["mitglied", "vorstand", "muko", "dirigent"];
export const ALL_INSTRUMENTS: Instrument[] = [
  "floete",
  "klarinette",
  "saxophon",
  "trompete",
  "horn",
  "posaune",
  "tuba",
  "schlagzeug",
  "sonstiges",
];

// ----------------------------------------------------------------------------
//  Rollen-basierte Berechtigungs-Helfer (UI-Spiegel der RLS-Policies)
// ----------------------------------------------------------------------------

/** MuKo & Dirigent dürfen das Archiv verwalten (Upload, Zuteilung, Partituren). */
export const canManageArchive = (role: AppRole): boolean =>
  role === "muko" || role === "dirigent";

/** Nur der Vorstand darf Mitglieder verwalten. */
export const canManageMembers = (role: AppRole): boolean => role === "vorstand";

/**
 * Wer darf neu registrierte Mitglieder aufnehmen/freischalten (active setzen)?
 * Laut Konzept: Vorstand sowie MuKo/Dirigent.
 */
export const canActivateMembers = (role: AppRole): boolean =>
  role === "vorstand" || canManageArchive(role);
