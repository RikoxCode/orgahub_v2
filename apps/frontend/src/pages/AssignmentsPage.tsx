// ============================================================================
//  UC-3: Musikstücke zuweisen (Zuteilungs-Matrix – MuKo/Dirigent)
//  Ein Stück kann freigegeben werden für:
//    - die gesamte Band
//    - ein einzelnes Register (Instrument)
//    - ein einzelnes Mitglied
//  Erst durch eine Zuteilung erhalten normale Mitglieder Zugriff (UC-4).
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  INSTRUMENT_LABELS,
  type Assignment,
  type Member,
  type Piece,
} from "../types/domain";
import {
  createAssignment,
  deleteAssignment,
  listAssignments,
  listMembers,
  listPieces,
} from "../lib/api";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { Badge } from "../components/ui/Badge";
import { AssignmentForm } from "../components/assignments/AssignmentForm";

export function AssignmentsPage() {
  const { member } = useAuth();
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  async function reload() {
    setLoading(true);
    const [p, m, a] = await Promise.all([listPieces(), listMembers(), listAssignments()]);
    setPieces(p);
    setMembers(m);
    setAssignments(a);
    setLoading(false);
  }

  useEffect(() => {
    void reload();
  }, []);

  // Schnelle Nachschlage-Tabellen für lesbare Darstellung.
  const pieceById = useMemo(
    () => Object.fromEntries(pieces.map((p) => [p.id, p])),
    [pieces],
  );
  const memberById = useMemo(
    () => Object.fromEntries(members.map((m) => [m.id, m])),
    [members],
  );

  if (!member) return null;
  if (loading) return <Spinner label="Zuteilungen werden geladen …" />;

  /** Beschreibt das Ziel einer Zuteilung in Worten. */
  function describeTarget(a: Assignment): string {
    if (a.target_member) return `Mitglied: ${memberById[a.target_member]?.full_name ?? "?"}`;
    if (a.target_instrument) return `Register: ${INSTRUMENT_LABELS[a.target_instrument]}`;
    return "Gesamte Band";
  }

  return (
    <>
      <PageHeader
        title="Zuteilungs-Matrix"
        description="Stücke für die ganze Band, ein Register oder einzelne Mitglieder freigeben."
      />

      <div className="card mb-6">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">Neue Zuteilung</h3>
        <AssignmentForm
          pieces={pieces}
          members={members}
          onCreate={async (input) => {
            await createAssignment({ ...input, assignedBy: member.id });
            await reload();
          }}
        />
      </div>

      <div className="card overflow-hidden p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Musikstück</th>
              <th className="px-4 py-3">Freigegeben für</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {assignments.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {pieceById[a.piece_id]?.title ?? "Unbekanntes Stück"}
                </td>
                <td className="px-4 py-3">
                  <Badge
                    color={
                      a.target_member ? "indigo" : a.target_instrument ? "green" : "amber"
                    }
                  >
                    {describeTarget(a)}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    className="btn-danger text-xs"
                    onClick={async () => {
                      await deleteAssignment(a.id);
                      await reload();
                    }}
                  >
                    Entfernen
                  </button>
                </td>
              </tr>
            ))}
            {assignments.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-sm text-slate-400">
                  Noch keine Zuteilungen vorhanden.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
