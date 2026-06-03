// ============================================================================
//  ScoreUploader – PDF-Upload für ein Musikstück (UC-2)
//  Beim Upload wird strikt deklariert, ob es sich um eine Gesamtpartitur oder
//  eine Einzelstimme (mit Instrument) handelt – exakt wie im Konzept gefordert.
// ============================================================================

import { useState } from "react";
import {
  ALL_INSTRUMENTS,
  INSTRUMENT_LABELS,
  type Instrument,
} from "../../types/domain";
import { uploadScore } from "../../lib/api";

type ScoreKind = "full_score" | "part";

export function ScoreUploader({
  pieceId,
  uploadedBy,
  onUploaded,
}: {
  pieceId: string;
  uploadedBy: string;
  onUploaded: () => Promise<void>;
}) {
  const [kind, setKind] = useState<ScoreKind>("part");
  const [instrument, setInstrument] = useState<Instrument>("klarinette");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await uploadScore({
        pieceId,
        file,
        isFullScore: kind === "full_score",
        instrument: kind === "full_score" ? null : instrument,
        uploadedBy,
      });
      setFile(null);
      await onUploaded();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload fehlgeschlagen.");
    }
    setBusy(false);
  }

  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Art</label>
          <select
            className="input"
            value={kind}
            onChange={(e) => setKind(e.target.value as ScoreKind)}
          >
            <option value="part">Einzelstimme</option>
            <option value="full_score">Gesamtpartitur</option>
          </select>
        </div>

        {kind === "part" && (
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

        <div className="flex-1">
          <label className="label">PDF-Datei</label>
          <input
            type="file"
            accept="application/pdf"
            className="input file:mr-3 file:rounded file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-700"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <button className="btn-primary" disabled={!file || busy} onClick={() => void handleUpload()}>
          {busy ? "Lädt hoch …" : "Hochladen"}
        </button>
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
