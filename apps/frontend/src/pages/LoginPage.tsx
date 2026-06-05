// ============================================================================
//  LoginPage – Einstieg in Orgahub
//  Klassisches E-Mail/Passwort-Login. Neue Mitglieder können über den
//  Registrieren-Link ein Konto anlegen (siehe RegisterPage).
// ============================================================================

import { useState } from "react";
import { useAuth } from "../auth/AuthContext";

interface LoginPageProps {
  /** Zur Registrierungs-Ansicht wechseln. */
  onRegister: () => void;
}

export function LoginPage({ onRegister }: LoginPageProps) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLogin(mail: string, pass: string) {
    setBusy(true);
    setError(null);
    const { error } = await signIn(mail, pass);
    if (error) setError(error);
    setBusy(false);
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleLogin(email, password);
          }}
          className="card space-y-4"
        >
          <div>
            <label className="label" htmlFor="email">E-Mail</label>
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
            <label className="label" htmlFor="password">Passwort</label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Anmelden …" : "Anmelden"}
          </button>

          <p className="text-center text-sm text-slate-500">
            Noch kein Konto?{" "}
            <button
              type="button"
              className="font-medium text-brand-700 hover:underline"
              onClick={onRegister}
            >
              Jetzt registrieren
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
