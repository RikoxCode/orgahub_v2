// ============================================================================
//  UC-2: Partituren & Noten hochladen (Notenarchiv – MuKo/Dirigent)
//  - Neues Musikstück mit Metadaten anlegen
//  - PDFs als Gesamtpartitur oder Einzelstimme (je Instrument) hochladen
//  - Hochgeladene Noten direkt im PDF-Viewer prüfen
// ============================================================================

import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  INSTRUMENT_LABELS,
  type Piece,
  type Score,
} from "../types/domain";
import { createPiece, listPieces, listScores } from "../lib/api";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { Badge } from "../components/ui/Badge";
import { PdfViewer } from "../components/PdfViewer";
import { NewPieceForm } from "../components/archive/NewPieceForm";
import { ScoreUploader } from "../components/archive/ScoreUploader";

export function ArchivePage() {
  const { member } = useAuth();
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [scoresByPiece, setScoresByPiece] = useState<Record<string, Score[]>>({});
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [viewer, setViewer] = useState<{ path: string; title: string } | null>(null);

  async function reload() {
    setLoading(true);
    const allPieces = await listPieces();
    const allScores = await listScores();
    const grouped: Record<string, Score[]> = {};
    for (const s of allScores) {
      (grouped[s.piece_id] ??= []).push(s);
    }
    setPieces(allPieces);
    setScoresByPiece(grouped);
    setLoading(false);
  }

  useEffect(() => {
    void reload();
  }, []);

  if (!member) return null;
  if (loading) return <Spinner label="Archiv wird geladen …" />;

  return (
    <>
      <PageHeader
        title="Notenarchiv"
        description="Musikstücke anlegen und Partituren sowie Einzelstimmen hochladen."
        action={
          <button className="btn-primary" onClick={() => setShowNew((v) => !v)}>
            {showNew ? "Abbrechen" : "Neues Stück"}
          </button>
        }
      />

      {showNew && (
        <div className="card mb-6">
          <NewPieceForm
            onCreate={async (input) => {
              await createPiece({ ...input, created_by: member.id });
              setShowNew(false);
              await reload();
            }}
          />
        </div>
      )}

      <div className="space-y-4">
        {pieces.length === 0 && (
          <p className="text-sm text-slate-500">Noch keine Musikstücke im Archiv.</p>
        )}

        {pieces.map((piece) => (
          <div key={piece.id} className="card">
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{piece.title}</h3>
                <p className="text-sm text-slate-500">
                  {[piece.composer, piece.arranger && `arr. ${piece.arranger}`, piece.genre]
                    .filter(Boolean)
                    .join(" · ") || "Keine Metadaten"}
                </p>
              </div>
            </div>

            {/* Liste der vorhandenen Noten zu diesem Stück */}
            <ul className="mb-4 divide-y divide-slate-100 rounded-lg border border-slate-100">
              {(scoresByPiece[piece.id] ?? []).map((score) => (
                <li
                  key={score.id}
                  className="flex items-center justify-between px-3 py-2 text-sm"
                >
                  <span className="flex items-center gap-2">
                    {score.is_full_score ? (
                      <Badge color="indigo">Gesamtpartitur</Badge>
                    ) : (
                      <Badge color="green">
                        Stimme:{" "}
                        {score.instrument
                          ? INSTRUMENT_LABELS[score.instrument]
                          : "Allgemein"}
                      </Badge>
                    )}
                    <span className="text-slate-500">{score.storage_path}</span>
                  </span>
                  <button
                    className="btn-ghost text-xs"
                    onClick={() =>
                      setViewer({ path: score.storage_path, title: piece.title })
                    }
                  >
                    Ansehen
                  </button>
                </li>
              ))}
              {(scoresByPiece[piece.id] ?? []).length === 0 && (
                <li className="px-3 py-2 text-sm text-slate-400">
                  Noch keine Dateien hochgeladen.
                </li>
              )}
            </ul>

            {/* Upload-Bereich */}
            <ScoreUploader
              pieceId={piece.id}
              uploadedBy={member.id}
              onUploaded={reload}
            />
          </div>
        ))}
      </div>

      {viewer && (
        <PdfViewer
          storagePath={viewer.path}
          title={viewer.title}
          onClose={() => setViewer(null)}
        />
      )}
    </>
  );
}
