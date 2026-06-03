// ============================================================================
//  AppLayout – Rahmen für alle eingeloggten Seiten
//  Enthält die rollenbasierte Navigation (RBAC-gesteuertes UI-Rendering) und
//  rendert die jeweils aktive Seite über <Outlet />.
// ============================================================================

import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { canManageArchive, canManageMembers } from "../types/domain";
import { RoleBadge } from "./ui/RoleBadge";

interface NavItem {
  to: string;
  label: string;
  /** Sichtbar nur, wenn diese Bedingung erfüllt ist (RBAC). */
  visible: boolean;
}

export function AppLayout() {
  const { member, signOut } = useAuth();
  if (!member) return null;

  const navItems: NavItem[] = [
    { to: "/noten", label: "Meine Noten", visible: true },
    { to: "/mitglieder", label: "Mitglieder", visible: canManageMembers(member.role) },
    { to: "/archiv", label: "Notenarchiv", visible: canManageArchive(member.role) },
    { to: "/zuteilung", label: "Zuteilung", visible: canManageArchive(member.role) },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Kopfzeile */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold text-brand-700">Orgahub</span>
            <nav className="flex items-center gap-1">
              {navItems
                .filter((item) => item.visible)
                .map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-brand-50 text-brand-700"
                          : "text-slate-600 hover:bg-slate-100"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-sm font-medium text-slate-800">
                {member.full_name}
              </div>
              <RoleBadge role={member.role} />
            </div>
            <button className="btn-ghost" onClick={() => void signOut()}>
              Abmelden
            </button>
          </div>
        </div>
      </header>

      {/* Seiteninhalt */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
