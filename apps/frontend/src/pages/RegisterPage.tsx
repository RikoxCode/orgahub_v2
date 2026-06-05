// ============================================================================
//  RegisterPage – Selbst-Registrierung neuer Mitglieder
//  Legt einen Auth-User an; das (zunächst inaktive) Vereinsprofil wird per
//  DB-Trigger automatisch erstellt. Erst nach Freischaltung durch Vorstand/MuKo
//  erhält das Mitglied Zugriff auf die App.
// ============================================================================

import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  ALL_INSTRUMENTS,
  INSTRUMENT_LABELS,
  type Instrument,
} from "../types/domain";

interface RegisterPageProps {
  /** Zurück zur Login-Ansicht wechseln. */
  onBackToLogin: () => void;
}

export function RegisterPage({ onBackToLogin }: RegisterPageProps) {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [primaryInstrument, setPrimaryInstrument] =
    useState<Instrument>("sonstiges");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // null = Formular, sonst Erfolgs-Hinweis (mit/ohne E-Mail-Bestätigung).
  const [done, setDone] = useState<null | { needsEmailConfirmation: boolean }>(
    null,
  );

  async function handleSubmit() {
    setBusy(true);
    setError(null);
    const { error, needsEmailConfirmation } = await signUp({
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      primaryInstrument,
    });
    setBusy(false);
    if (error) {
      setError(error);
      return;
    }
    setDone({ needsEmailConfirmation });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-brand-700">Orgahub</h1>
          <p className="mt-1 text-sm text-slate-500">
            Digitales Musikvereins-Management
          </p>
        </div>

        {done ? (
          // -------------------------------------------------------------------
          //  Erfolgs-Ansicht nach der Registrierung
          // -------------------------------------------------------------------
          <div className="card space-y-4 text-center">
            <h2 className="text-lg font-semibold text-slate-800">
              Registrierung erfolgreich
            </h2>

            {done.needsEmailConfirmation ? (
              <p className="text-sm text-slate-500">
                Wir haben dir eine E-Mail geschickt. Bitte bestätige zuerst
                deine Adresse über den Link in der Mail.
              </p>
            ) : (
              <p className="text-sm text-slate-500">
                Dein Konto wurde angelegt. Ein Mitglied des Vorstands oder der
                Musikkommission muss dich nun freischalten, bevor du Zugriff
                erhältst.
              </p>
            )}

            <button
              type="button"
              className="btn-primary w-full"
              onClick={onBackToLogin}
            >
              Zur Anmeldung
            </button>
          </div>
        ) : (
          // -------------------------------------------------------------------
          //  Registrierungs-Formular
          // -------------------------------------------------------------------
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmit();
            }}
            className="card space-y-4"
          >
            <div>
              <label className="label" htmlFor="fullName">
                Name
              </label>
              <input
                id="fullName"
                type="text"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Vor- und Nachname"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="email">
                E-Mail
              </label>
              <input
                id="email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@verein.de"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="password">
                Passwort
              </label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                placeholder="mindestens 6 Zeichen"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="instrument">
                Hauptinstrument
              </label>
              <select
                id="instrument"
                className="input"
                value={primaryInstrument}
                onChange={(e) =>
                  setPrimaryInstrument(e.target.value as Instrument)
                }
              >
                {ALL_INSTRUMENTS.map((i) => (
                  <option key={i} value={i}>
                    {INSTRUMENT_LABELS[i]}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? "Registrieren …" : "Registrieren"}
            </button>

            <p className="text-center text-sm text-slate-500">
              Bereits ein Konto?{" "}
              <button
                type="button"
                className="font-medium text-brand-700 hover:underline"
                onClick={onBackToLogin}
              >
                Anmelden
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
