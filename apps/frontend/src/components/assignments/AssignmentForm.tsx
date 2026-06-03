// ============================================================================
//  AssignmentForm – Formular zum Anlegen einer Zuteilung (UC-3)
//  Der Zuteilungs-Modus bestimmt, wie target_instrument / target_member
//  befüllt werden.
// ============================================================================

import { useState } from "react";
import {
  ALL_INSTRUMENTS,
  INSTRUMENT_LABELS,
  type Instrument,
  type Member,
  type Piece,
} from "../../types/domain";

type Mode = "band" | "register" | "member";

interface NewAssignmentInput {
  pieceId: string;
  targetInstrument: Instrument | null;
  targetMember: string | null;
}

export function AssignmentForm({
  pieces,
  members,
  onCreate,
}: {
  pieces: Piece[];
  members: Member[];
  onCreate: (input: NewAssignmentInput) => Promise<void>;
}) {
  const [pieceId, setPieceId] = useState("");
  const [mode, setMode] = useState<Mode>("band");
  const [instrument, setInstrument] = useState<Instrument>("klarinette");
  const [memberId, setMemberId] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    if (!pieceId) return;
    if (mode === "member" && !memberId) return;

    setBusy(true);
    await onCreate({
      pieceId,
      targetInstrument: mode === "register" ? instrument : null,
      targetMember: mode === "member" ? memberId : null,
    });
    setBusy(false);
  }

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
    >
      <div className="min-w-[14rem] flex-1">
        <label className="label">Musikstück</label>
        <select className="input" value={pieceId} onChange={(e) => setPieceId(e.target.value)} required>
          <option value="">– bitte wählen –</option>
          {pieces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Freigabe an</label>
        <select className="input" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          <option value="band">Gesamte Band</option>
          <option value="register">Register (Instrument)</option>
          <option value="member">Einzelnes Mitglied</option>
        </select>
      </div>

      {mode === "register" && (
        <div>
          <label className="label">Instrument</label>
          <select
            className="input"
            value={instrument}
            onChange={(e) => setInstrument(e.target.value as Instrument)}
          >
            {ALL_INSTRUMENTS.map((i) => (
              <option key={i} value={i}>
                {INSTRUMENT_LABELS[i]}
              </option>
            ))}
          </select>
        </div>
      )}

      {mode === "member" && (
        <div className="min-w-[12rem]">
          <label className="label">Mitglied</label>
          <select className="input" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">– bitte wählen –</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </select>
        </div>
      )}

      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? "Speichern …" : "Zuteilen"}
      </button>
    </form>
  );
}
