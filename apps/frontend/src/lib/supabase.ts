// ============================================================================
//  Zentraler Supabase-Client
//  Wird in der gesamten App importiert. Liest die Zugangsdaten aus den
//  Vite-Umgebungsvariablen (.env, siehe .env.example).
// ============================================================================

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Früher, klarer Fehler – verhindert kryptische Folgefehler im Betrieb.
  throw new Error(
    "Supabase-Konfiguration fehlt. Bitte VITE_SUPABASE_URL und " +
      "VITE_SUPABASE_ANON_KEY in apps/frontend/.env setzen (siehe .env.example).",
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/** Name des privaten Storage-Buckets für die PDF-Notendateien. */
export const SCORES_BUCKET = "scores";
