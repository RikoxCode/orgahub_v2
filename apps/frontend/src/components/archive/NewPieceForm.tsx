// ============================================================================
//  NewPieceForm – Formular zum Anlegen eines neuen Musikstücks (UC-2)
// ============================================================================

import { useState } from "react";

interface NewPieceInput {
  title: string;
  composer?: string;
  arranger?: string;
  genre?: string;
}

export function NewPieceForm({
  onCreate,
}: {
  onCreate: (input: NewPieceInput) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [composer, setComposer] = useState("");
  const [arranger, setArranger] = useState("");
  const [genre, setGenre] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    if (!title.trim()) return;
    setBusy(true);
    await onCreate({
      title: title.trim(),
      composer: composer.trim() || undefined,
      arranger: arranger.trim() || undefined,
      genre: genre.trim() || undefined,
    });
    setBusy(false);
  }

  return (
    <form
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
    >
      <div className="sm:col-span-2">
        <label className="label">Titel *</label>
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="z. B. Böhmischer Traum"
          required
        />
      </div>
      <div>
        <label className="label">Komponist</label>
        <input className="input" value={composer} onChange={(e) => setComposer(e.target.value)} />
      </div>
      <div>
        <label className="label">Arrangeur</label>
        <input className="input" value={arranger} onChange={(e) => setArranger(e.target.value)} />
      </div>
      <div>
        <label className="label">Genre</label>
        <input className="input" value={genre} onChange={(e) => setGenre(e.target.value)} />
      </div>
      <div className="flex items-end">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Speichern …" : "Stück anlegen"}
        </button>
      </div>
    </form>
  );
}
