// ============================================================================
//  RequireRole – Routen-Wächter für RBAC
//  Rendert die Kind-Inhalte nur, wenn die Rolle des Users die Bedingung erfüllt.
//  Andernfalls Weiterleitung auf das persönliche Noten-Dashboard.
// ============================================================================

import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import type { AppRole } from "../types/domain";

export function RequireRole({
  allow,
  children,
}: {
  /** Prädikat: Darf diese Rolle die Seite sehen? */
  allow: (role: AppRole) => boolean;
  children: ReactNode;
}) {
  const { member } = useAuth();
  if (!member) return null;
  if (!allow(member.role)) return <Navigate to="/noten" replace />;
  return <>{children}</>;
}
