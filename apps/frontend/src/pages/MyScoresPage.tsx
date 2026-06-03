// ============================================================================
//  UC-4: Zugewiesene Noten einsehen (Persönliches Noten-Dashboard)
//  Das Mitglied sieht ausschließlich die Noten, die ihm laut RLS freigegeben
//  sind. Die Filterlogik passiert serverseitig – wir zeigen einfach an, was
//  zurückkommt, gruppiert nach Musikstück.
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import {
  INSTRUMENT_LABELS,
  type Piece,
  type Score,
} from "../types/domain";
import { listPieces, listScores } from "../lib/api";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { Badge } from "../components/ui/Badge";
import { PdfViewer } from "../components/PdfViewer";

export function MyScoresPage() {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [scores, setScores] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState<{ path: string; title: string } | null>(null);

  useEffect(() => {
    async function load() {
      // Dank RLS liefern diese Abfragen nur die freigegebenen Inhalte.
      const [p, s] = await Promise.all([listPieces(), listScores()]);
      setPieces(p);
      setScores(s);
      setLoading(false);
    }
    void load();
  }, []);

  // Noten nach Stück gruppieren – nur Stücke mit sichtbaren Noten anzeigen.
  const grouped = useMemo(() => {
    return pieces
      .map((piece) => ({
        piece,
        scores: scores.filter((s) => s.piece_id === piece.id),
      }))
      .filter((g) => g.scores.length > 0);
  }, [pieces, scores]);

  if (loading) return <Spinner label="Deine Noten werden geladen …" />;

  return (
    <>
      <PageHeader
        title="Meine Noten"
        description="Alle Stücke und Stimmen, die aktuell für dich freigegeben sind."
      />

      {grouped.length === 0 ? (
        <div className="card text-center text-sm text-slate-500">
          Dir wurden noch keine Noten zugewiesen. Sobald die Musikkommission ein
          Stück für dich oder dein Register freigibt, erscheint es hier.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {grouped.map(({ piece, scores }) => (
            <div key={piece.id} className="card flex flex-col">
              <h3 className="text-lg font-semibold text-slate-900">{piece.title}</h3>
              <p className="mb-3 text-sm text-slate-500">
                {[piece.composer, piece.genre].filter(Boolean).join(" · ") || "—"}
              </p>

              <ul className="mt-auto space-y-2">
                {scores.map((score) => (
                  <li key={score.id}>
                    <button
                      className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-brand-300 hover:bg-brand-50"
                      onClick={() =>
                        setViewer({ path: score.storage_path, title: piece.title })
                      }
                    >
                      <span>
                        {score.is_full_score ? (
                          <Badge color="indigo">Partitur</Badge>
                        ) : (
                          <Badge color="green">
                            {score.instrument
                              ? INSTRUMENT_LABELS[score.instrument]
                              : "Stimme"}
                          </Badge>
                        )}
                      </span>
                      <span className="text-brand-600">Öffnen →</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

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
