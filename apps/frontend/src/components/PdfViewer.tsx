// ============================================================================
//  PdfViewer – sicherer Modal-Viewer für Notendateien
//  Holt zur Laufzeit eine kurzlebige signierte URL aus dem privaten Bucket
//  und zeigt das PDF im <iframe>. Die Datei wird nie öffentlich verlinkt.
// ============================================================================

import { useEffect, useState } from "react";
import { getSignedScoreUrl } from "../lib/api";

export function PdfViewer({
  storagePath,
  title,
  onClose,
}: {
  storagePath: string;
  title: string;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getSignedScoreUrl(storagePath)
      .then((signed) => active && setUrl(signed))
      .catch((e) => active && setError(e.message ?? "Datei konnte nicht geladen werden."));
    return () => {
      active = false;
    };
  }, [storagePath]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/70 p-4">
      <div className="mb-3 flex items-center justify-between text-white">
        <h2 className="text-sm font-medium">{title}</h2>
        <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={onClose}>
          Schließen
        </button>
      </div>

      <div className="flex-1 overflow-hidden rounded-lg bg-white">
        {error && (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-red-600">
            {error}
          </div>
        )}
        {!error && !url && (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            PDF wird geladen …
          </div>
        )}
        {url && <iframe src={url} title={title} className="h-full w-full" />}
      </div>
    </div>
  );
}
