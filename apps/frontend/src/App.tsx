// ============================================================================
//  App – Wurzelkomponente mit Routing
//  - Ohne gültige Session: nur Login.
//  - Mit Session, aber ohne Vereinsprofil: Hinweis (Profil fehlt).
//  - Mit Session + Profil: rollenbasierte App mit geschützten Routen.
// ============================================================================

import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { canManageArchive, canManageMembers } from "./types/domain";
import { Spinner } from "./components/ui/Spinner";
import { AppLayout } from "./components/AppLayout";
import { RequireRole } from "./components/RequireRole";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { MyScoresPage } from "./pages/MyScoresPage";
import { MembersPage } from "./pages/MembersPage";
import { ArchivePage } from "./pages/ArchivePage";
import { AssignmentsPage } from "./pages/AssignmentsPage";

export function App() {
  const { ready, session, member, signOut } = useAuth();
  // Umschaltung zwischen Login- und Registrierungs-Ansicht (ohne Session).
  const [authView, setAuthView] = useState<"login" | "register">("login");

  // Warten bis der initiale Auth-Check abgeschlossen ist.
  if (!ready) return <Spinner label="Orgahub wird gestartet …" />;

  // Nicht eingeloggt → Login oder Registrierung.
  if (!session) {
    return authView === "register" ? (
      <RegisterPage onBackToLogin={() => setAuthView("login")} />
    ) : (
      <LoginPage onRegister={() => setAuthView("register")} />
    );
  }

  // Eingeloggt, aber kein Vereinsprofil verknüpft.
  if (!member) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-center">
        <div className="card max-w-md">
          <h2 className="mb-2 text-lg font-semibold">Kein Vereinsprofil gefunden</h2>
          <p className="text-sm text-slate-500">
            Dein Konto ist angemeldet, aber es existiert noch kein Mitgliedseintrag.
            Bitte wende dich an den Vorstand, damit dein Profil angelegt wird.
          </p>
        </div>
      </div>
    );
  }

  // Eingeloggt mit Profil, aber noch nicht freigeschaltet → Warte-Ansicht.
  if (!member.active) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-center">
        <div className="card max-w-md space-y-4">
          <h2 className="text-lg font-semibold">Konto wartet auf Freischaltung</h2>
          <p className="text-sm text-slate-500">
            Hallo {member.full_name}, deine Registrierung ist eingegangen. Ein
            Mitglied des Vorstands oder der Musikkommission muss dich noch
            aufnehmen, bevor du Zugriff erhältst.
          </p>
          <button
            type="button"
            className="btn-ghost border border-slate-200"
            onClick={() => void signOut()}
          >
            Abmelden
          </button>
        </div>
      </div>
    );
  }

  // Eingeloggt mit Profil → vollständige App.
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/noten" element={<MyScoresPage />} />

          <Route
            path="/mitglieder"
            element={
              <RequireRole allow={canManageMembers}>
                <MembersPage />
              </RequireRole>
            }
          />
          <Route
            path="/archiv"
            element={
              <RequireRole allow={canManageArchive}>
                <ArchivePage />
              </RequireRole>
            }
          />
          <Route
            path="/zuteilung"
            element={
              <RequireRole allow={canManageArchive}>
                <AssignmentsPage />
              </RequireRole>
            }
          />

          <Route path="*" element={<Navigate to="/noten" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
