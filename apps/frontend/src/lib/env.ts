// ============================================================================
//  Umgebungs-Konfiguration
//  Zentrale Auswertung der VITE_ENVIRONMENT-Variable. Bestimmt u. a., ob die
//  E-Mail-Verifizierung bei der Registrierung verlangt wird.
// ============================================================================

/** Bekannte Laufzeitumgebungen. */
export type AppEnvironment = "prod" | "intg" | "entw" | "dev";

const ALL_ENVIRONMENTS: AppEnvironment[] = ["prod", "intg", "entw", "dev"];

/**
 * Aktuelle Umgebung aus VITE_ENVIRONMENT.
 * Fallback auf "dev", falls nicht oder ungültig gesetzt (sicherste Variante
 * für lokale Entwicklung – ohne E-Mail-Verifizierung).
 */
export const APP_ENVIRONMENT: AppEnvironment = (() => {
  const raw = (import.meta.env.VITE_ENVIRONMENT ?? "").toString().trim().toLowerCase();
  return (ALL_ENVIRONMENTS as string[]).includes(raw)
    ? (raw as AppEnvironment)
    : "dev";
})();

/**
 * Ist die E-Mail-Verifizierung aktiv?
 *  - dev                  -> AUS  (keine Verifizierung, sofortiger Zugang)
 *  - entw | intg | prod   -> AN   (E-Mail muss bestätigt werden)
 */
export const emailVerificationEnabled: boolean = APP_ENVIRONMENT !== "dev";
