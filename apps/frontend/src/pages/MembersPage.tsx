// ============================================================================
//  UC-1: Mitglieder verwalten (Vorstands-Ansicht)
//  Der Vorstand sieht alle Mitglieder und kann Rolle sowie Instrument anpassen.
//  Schreibrechte werden serverseitig durch die RLS-Policies erzwungen.
// ============================================================================

import { useEffect, useState } from "react";
import {
  ALL_INSTRUMENTS,
  ALL_ROLES,
  INSTRUMENT_LABELS,
  ROLE_LABELS,
  type Member,
} from "../types/domain";
import { listMembers, updateMember } from "../lib/api";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";

export function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  async function reload() {
    setLoading(true);
    setMembers(await listMembers());
    setLoading(false);
  }

  useEffect(() => {
    void reload();
  }, []);

  async function handleChange(
    member: Member,
    patch: Partial<Pick<Member, "role" | "primary_instrument" | "active">>,
  ) {
    setSavingId(member.id);
    await updateMember(member.id, patch);
    await reload();
    setSavingId(null);
  }

  if (loading) return <Spinner label="Mitglieder werden geladen …" />;

  const pending = members.filter((m) => !m.active);

  return (
    <>
      <PageHeader
        title="Mitgliederverwaltung"
        description="Neue Registrierungen aufnehmen sowie Rollen und Instrumentenregister pflegen."
      />

      {pending.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {pending.length === 1
            ? "1 neue Registrierung wartet auf Freischaltung."
            : `${pending.length} neue Registrierungen warten auf Freischaltung.`}
        </div>
      )}

      <div className="card overflow-hidden p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">E-Mail</th>
              <th className="px-4 py-3">Rolle</th>
              <th className="px-4 py-3">Instrument</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Aktion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.id} className={savingId === m.id ? "opacity-50" : ""}>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {m.full_name}
                </td>
                <td className="px-4 py-3 text-slate-500">{m.email}</td>
                <td className="px-4 py-3">
                  <select
                    className="input max-w-[12rem]"
                    value={m.role}
                    disabled={savingId === m.id}
                    onChange={(e) =>
                      void handleChange(m, { role: e.target.value as Member["role"] })
                    }
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select
                    className="input max-w-[12rem]"
                    value={m.primary_instrument}
                    disabled={savingId === m.id}
                    onChange={(e) =>
                      void handleChange(m, {
                        primary_instrument: e.target.value as Member["primary_instrument"],
                      })
                    }
                  >
                    {ALL_INSTRUMENTS.map((i) => (
                      <option key={i} value={i}>
                        {INSTRUMENT_LABELS[i]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  {m.active ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      Aktiv
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                      Wartet
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {m.active ? (
                    <button
                      type="button"
                      className="btn-ghost border border-slate-200 text-xs"
                      disabled={savingId === m.id}
                      onClick={() => void handleChange(m, { active: false })}
                    >
                      Sperren
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary text-xs"
                      disabled={savingId === m.id}
                      onClick={() => void handleChange(m, { active: true })}
                    >
                      Aufnehmen
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
