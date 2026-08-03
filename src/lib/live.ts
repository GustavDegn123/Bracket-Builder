import { createEditTokenClient, supabase } from "./supabaseClient";
import type { TournamentFormat, TournamentState } from "./types";

const EDIT_TOKENS_KEY = "live_edit_tokens";
const UNIQUE_VIOLATION = "23505";
const UPDATE_DEBOUNCE_MS = 400;

const LIVE_COLUMNS = "id, slug, name, format, state, status, created_at, updated_at";

export type LiveTournamentStatus = "active" | "finished";

export interface LiveTournamentRow {
  id: string;
  slug: string;
  name: string;
  format: TournamentFormat;
  state: TournamentState;
  status: LiveTournamentStatus;
  created_at: string;
  updated_at: string;
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "turnering";
}

function randomToken(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function loadEditTokens(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(EDIT_TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveEditToken(slug: string, token: string): void {
  if (typeof window === "undefined") return;
  const tokens = loadEditTokens();
  tokens[slug] = token;
  window.localStorage.setItem(EDIT_TOKENS_KEY, JSON.stringify(tokens));
}

export function getEditToken(slug: string): string | null {
  return loadEditTokens()[slug] ?? null;
}

export async function createLiveTournament(state: TournamentState): Promise<{ slug: string; editToken: string }> {
  const base = slugify(state.tournamentName || "turnering");
  const editToken = randomToken();

  for (let attempt = 0; attempt < 6; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { error } = await supabase.from("live_tournaments").insert({
      slug,
      name: state.tournamentName || "Turnering",
      format: state.format,
      state,
      edit_token: editToken,
      status: "active",
    });
    if (!error) {
      saveEditToken(slug, editToken);
      return { slug, editToken };
    }
    if (error.code !== UNIQUE_VIOLATION) throw error;
  }

  throw new Error("Kunne ikke oprette et unikt live-link. Prøv igen.");
}

const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();

/** Pushes the latest tournament state to the live row, debounced per slug so rapid clicks don't flood the database. */
export function updateLiveState(slug: string, state: TournamentState, editToken: string): void {
  const existing = debounceTimers.get(slug);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    debounceTimers.delete(slug);
    const client = createEditTokenClient(editToken);
    client
      .from("live_tournaments")
      .update({ state, updated_at: new Date().toISOString() })
      .eq("slug", slug)
      .then(({ error }) => {
        if (error) console.error("Kunne ikke opdatere live-turnering:", error);
      });
  }, UPDATE_DEBOUNCE_MS);

  debounceTimers.set(slug, timer);
}

export async function finishLive(slug: string, editToken: string): Promise<void> {
  const client = createEditTokenClient(editToken);
  const { error } = await client.from("live_tournaments").update({ status: "finished" }).eq("slug", slug);
  if (error) throw error;
}

export async function fetchLiveTournament(slug: string): Promise<LiveTournamentRow | null> {
  const { data, error } = await supabase.from("live_tournaments").select(LIVE_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data as LiveTournamentRow | null;
}

/** Subscribes to realtime changes for a live tournament row. Returns an unsubscribe function. */
export function subscribeToLive(slug: string, onUpdate: (row: LiveTournamentRow) => void): () => void {
  const channel = supabase
    .channel(`live-tournament-${slug}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "live_tournaments", filter: `slug=eq.${slug}` },
      (payload) => {
        const row = (payload.new ?? payload.old) as LiveTournamentRow | undefined;
        if (row) onUpdate(row);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
