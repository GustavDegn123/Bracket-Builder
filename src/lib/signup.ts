import { supabase } from "./supabaseClient";
import type { SignupEntry, SignupEntryStatus, SignupSession } from "./types";

const RESERVED_SLUGS = new Set(["admin"]);
const UNIQUE_VIOLATION = "23505";

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "turnering";
}

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}

export async function createSignupSession(name: string): Promise<SignupSession> {
  const base = slugify(name);

  for (let attempt = 0; attempt < 6; attempt++) {
    const useBase = attempt === 0 && !RESERVED_SLUGS.has(base);
    const slug = useBase ? base : `${base}-${randomSuffix()}`;
    const { data, error } = await supabase
      .from("signup_sessions")
      .insert({ slug, name, status: "open" })
      .select()
      .single();
    if (!error) return data as SignupSession;
    if (error.code !== UNIQUE_VIOLATION) throw error;
  }

  throw new Error("Kunne ikke oprette et unikt link. Prøv et andet navn.");
}

export async function fetchSignupSessions(): Promise<SignupSession[]> {
  const { data, error } = await supabase.from("signup_sessions").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data as SignupSession[];
}

export async function fetchOpenSignupSessions(): Promise<SignupSession[]> {
  const { data, error } = await supabase
    .from("signup_sessions")
    .select("*")
    .eq("status", "open")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as SignupSession[];
}

export async function fetchSignupSessionBySlug(slug: string): Promise<SignupSession | null> {
  const { data, error } = await supabase.from("signup_sessions").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data as SignupSession | null;
}

export async function closeSignupSession(id: string): Promise<void> {
  const { error } = await supabase.from("signup_sessions").update({ status: "closed" }).eq("id", id);
  if (error) throw error;
}

export async function fetchSignupEntries(sessionId: string): Promise<SignupEntry[]> {
  const { data, error } = await supabase
    .from("signup_entries")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data as SignupEntry[];
}

export async function submitSignupEntry(entry: {
  sessionId: string;
  teamName: string;
  participants: string;
  submittedBy: string;
}): Promise<void> {
  const { error } = await supabase.from("signup_entries").insert({
    session_id: entry.sessionId,
    team_name: entry.teamName,
    participants: entry.participants.trim() || null,
    submitted_by: entry.submittedBy,
    status: "pending",
  });
  if (error) throw error;
}

export async function updateSignupEntry(
  id: string,
  updates: { team_name?: string; participants?: string | null; status?: SignupEntryStatus }
): Promise<void> {
  const { error } = await supabase.from("signup_entries").update(updates).eq("id", id);
  if (error) throw error;
}

export async function deleteSignupEntry(id: string): Promise<void> {
  const { error } = await supabase.from("signup_entries").delete().eq("id", id);
  if (error) throw error;
}

/** Subscribes to realtime changes for a session's entries. Returns an unsubscribe function. */
export function subscribeToSignupEntries(sessionId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`signup-entries-${sessionId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "signup_entries", filter: `session_id=eq.${sessionId}` },
      onChange
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function mergeTeamName(entry: Pick<SignupEntry, "team_name" | "participants">): string {
  return entry.participants ? `${entry.team_name} (${entry.participants})` : entry.team_name;
}

/** Resolves a signup session by slug and returns the merged "Holdnavn (Deltagere)" strings for its approved entries. */
export async function getMergedTeamNamesForSlug(slug: string): Promise<string[]> {
  const session = await fetchSignupSessionBySlug(slug);
  if (!session) return [];
  const entries = await fetchSignupEntries(session.id);
  return entries.filter((e) => e.status === "approved").map(mergeTeamName);
}
