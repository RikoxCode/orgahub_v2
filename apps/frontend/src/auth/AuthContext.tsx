// ============================================================================
//  AuthContext – zentrale Authentifizierung & RBAC
//  Stellt der gesamten App den eingeloggten Auth-User UND dessen
//  Vereins-Profil (inkl. Rolle) zur Verfügung.
// ============================================================================

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { emailVerificationEnabled } from "../lib/env";
import type { Instrument, Member } from "../types/domain";

/** Eingabedaten für die Selbst-Registrierung eines neuen Mitglieds. */
export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  primaryInstrument: Instrument;
}

/** Ergebnis eines Registrierungsversuchs. */
export interface SignUpResult {
  error: string | null;
  /**
   * true, wenn der User seine E-Mail noch bestätigen muss, bevor er sich
   * anmelden kann (gesteuert über VITE_ENVIRONMENT, siehe lib/env.ts).
   * In der dev-Umgebung (Verifizierung aus) ist dies false und die Session
   * wird sofort gültig.
   */
  needsEmailConfirmation: boolean;
}

interface AuthState {
  /** Wird true, sobald der initiale Session-Check abgeschlossen ist. */
  ready: boolean;
  session: Session | null;
  /** Das Vereinsprofil des eingeloggten Users (mit Rolle), falls vorhanden. */
  member: Member | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  /** Selbst-Registrierung: legt Auth-User an, Profil entsteht per DB-Trigger. */
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  /** Profil neu laden, z. B. nach Rollenänderung. */
  refreshMember: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [member, setMember] = useState<Member | null>(null);

  // Lädt das members-Profil zum aktuellen Auth-User.
  async function loadMember(userId: string | undefined) {
    if (!userId) {
      setMember(null);
      return;
    }
    const { data } = await supabase
      .from("members")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    setMember((data as Member) ?? null);
  }

  // Initialer Session-Check + Listener auf Auth-Änderungen.
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadMember(data.session?.user.id);
      setReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, next) => {
      setSession(next);
      await loadMember(next?.user.id);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      session,
      member,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return { error: error?.message ?? null };
      },
      signUp: async ({ fullName, email, password, primaryInstrument }) => {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            // Diese Metadaten liest der DB-Trigger handle_new_user(), um das
            // (inaktive) members-Profil automatisch anzulegen.
            data: {
              full_name: fullName,
              primary_instrument: primaryInstrument,
            },
            // Ziel-URL für den Bestätigungslink – nur relevant, wenn die
            // E-Mail-Verifizierung aktiv ist (alle Umgebungen außer dev).
            // In dev bleibt es ungesetzt, da kein Bestätigungslink versendet wird.
            ...(emailVerificationEnabled
              ? { emailRedirectTo: `${window.location.origin}/` }
              : {}),
          },
        });

        if (error) {
          return { error: error.message, needsEmailConfirmation: false };
        }

        // In Umgebungen mit Verifizierung liefert Supabase keinen aktiven
        // Session-Zustand zurück (Session null). In dev ist die Session sofort
        // vorhanden. Wir koppeln das Ergebnis primär an das Umgebungs-Flag und
        // berücksichtigen zusätzlich den tatsächlichen Session-Zustand.
        const needsEmailConfirmation = emailVerificationEnabled && !data.session;

        return { error: null, needsEmailConfirmation };
      },
      signOut: async () => {
        await supabase.auth.signOut();
        setMember(null);
      },
      refreshMember: () => loadMember(session?.user.id),
    }),
    [ready, session, member],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Hook für den Zugriff auf den Auth-Status in jeder Komponente. */
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth muss innerhalb von <AuthProvider> verwendet werden.");
  return ctx;
}
