// ============================================================================
//  Daten-API-Schicht
//  Bündelt alle Supabase-Datenbank- und Storage-Aufrufe an einem Ort.
//  Die UI-Komponenten bleiben dadurch schlank und gut lesbar.
//  RBAC wird serverseitig durch die RLS-Policies erzwungen – diese Funktionen
//  geben nur das zurück, was der eingeloggte User tatsächlich sehen darf.
// ============================================================================

import { supabase, SCORES_BUCKET } from "./supabase";
import type {
  Assignment,
  Instrument,
  Member,
  Piece,
  Score,
} from "../types/domain";

// --- Mitglieder --------------------------------------------------------------

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await supabase
    .from("members")
    .select("*")
    .order("full_name");
  if (error) throw error;
  return data as Member[];
}

export async function updateMember(
  id: string,
  patch: Partial<
    Pick<Member, "full_name" | "role" | "primary_instrument" | "active">
  >,
): Promise<void> {
  const { error } = await supabase.from("members").update(patch).eq("id", id);
  if (error) throw error;
}

// --- Musikstücke -------------------------------------------------------------

export async function listPieces(): Promise<Piece[]> {
  const { data, error } = await supabase
    .from("pieces")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Piece[];
}

export async function createPiece(input: {
  title: string;
  composer?: string;
  arranger?: string;
  genre?: string;
  created_by: string;
}): Promise<Piece> {
  const { data, error } = await supabase
    .from("pieces")
    .insert(input)
    .select("*")
    .single();
  if (error) throw error;
  return data as Piece;
}

// --- Noten / PDFs ------------------------------------------------------------

export async function listScores(pieceId?: string): Promise<Score[]> {
  let query = supabase.from("scores").select("*");
  if (pieceId) query = query.eq("piece_id", pieceId);
  const { data, error } = await query.order("created_at");
  if (error) throw error;
  return data as Score[];
}

/**
 * Lädt eine PDF-Datei in den privaten Bucket und legt den scores-Datensatz an.
 */
export async function uploadScore(input: {
  pieceId: string;
  file: File;
  isFullScore: boolean;
  instrument: Instrument | null;
  uploadedBy: string;
}): Promise<Score> {
  const safeName = input.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${input.pieceId}/${Date.now()}_${safeName}`;

  const upload = await supabase.storage
    .from(SCORES_BUCKET)
    .upload(path, input.file, { contentType: "application/pdf" });
  if (upload.error) throw upload.error;

  const { data, error } = await supabase
    .from("scores")
    .insert({
      piece_id: input.pieceId,
      is_full_score: input.isFullScore,
      instrument: input.instrument,
      storage_path: path,
      uploaded_by: input.uploadedBy,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Score;
}

/**
 * Erzeugt eine kurzlebige, signierte URL für eine Notendatei.
 * Funktioniert nur, wenn der User die Datei laut RLS sehen darf.
 */
export async function getSignedScoreUrl(
  storagePath: string,
  expiresInSeconds = 300,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(SCORES_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

// --- Zuteilungen -------------------------------------------------------------

export async function listAssignments(): Promise<Assignment[]> {
  const { data, error } = await supabase
    .from("assignments")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Assignment[];
}

export async function createAssignment(input: {
  pieceId: string;
  targetInstrument: Instrument | null;
  targetMember: string | null;
  assignedBy: string;
}): Promise<void> {
  const { error } = await supabase.from("assignments").insert({
    piece_id: input.pieceId,
    target_instrument: input.targetInstrument,
    target_member: input.targetMember,
    assigned_by: input.assignedBy,
  });
  if (error) throw error;
}

export async function deleteAssignment(id: string): Promise<void> {
  const { error } = await supabase.from("assignments").delete().eq("id", id);
  if (error) throw error;
}
