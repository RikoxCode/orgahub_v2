// ============================================================================
//  LoginPage – Einstieg in Orgahub
//  Bietet ein klassisches E-Mail/Passwort-Login sowie Schnellzugang-Buttons
//  für die vier Demo-Personas aus dem Konzept.
// ============================================================================

import { useState } from "react";
import { useAuth } from "../auth/AuthContext";

const DEMO_PERSONAS = [
  { name: "Christian (Dirigent)", email: "christian@orgahub.demo" },
  { name: "Sabine (MuKo)", email: "sabine@orgahub.demo" },
  { name: "Thomas (Vorstand)", email: "thomas@orgahub.demo" },
  { name: "Laura (Mitglied)", email: "laura@orgahub.demo" },
];

const DEMO_PASSWORD = "orgahub123";

export function LoginPage() {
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
        </form>

        {/* Schnellzugang für die Demo-Personas */}
        <div className="mt-6">
          <p className="mb-2 text-center text-xs uppercase tracking-wide text-slate-400">
            Demo-Zugänge (Passwort: {DEMO_PASSWORD})
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.email}
                type="button"
                className="btn-ghost border border-slate-200 text-xs"
                disabled={busy}
                onClick={() => void handleLogin(p.email, DEMO_PASSWORD)}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
