import { supabase } from "./supabaseClient";
import type { BracketData, Group, GroupScoreMap, TournamentFormat } from "./types";

export interface HistoryGroupData {
  groups: Group[];
  scores: GroupScoreMap;
  advancePerGroup: number;
}

export interface HistoryEntry {
  id: string;
  tournament_name: string;
  format: TournamentFormat;
  has_group_stage: boolean;
  champion_name: string;
  team_names: string[];
  bracket_data: BracketData;
  group_data: HistoryGroupData | null;
  created_at: string;
}

export async function saveTournamentToHistory(entry: {
  tournamentName: string;
  format: TournamentFormat;
  hasGroupStage: boolean;
  championName: string;
  teamNames: string[];
  bracketData: BracketData;
  groupData: HistoryGroupData | null;
}): Promise<void> {
  const { error } = await supabase.from("tournament_history").insert({
    tournament_name: entry.tournamentName || "Turnering",
    format: entry.format,
    has_group_stage: entry.hasGroupStage,
    champion_name: entry.championName,
    team_names: entry.teamNames,
    bracket_data: entry.bracketData,
    group_data: entry.groupData,
  });
  if (error) throw error;
}

export async function fetchHistory(): Promise<HistoryEntry[]> {
  const { data, error } = await supabase
    .from("tournament_history")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as HistoryEntry[];
}

export async function fetchHistoryEntry(id: string): Promise<HistoryEntry | null> {
  const { data, error } = await supabase.from("tournament_history").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as HistoryEntry | null;
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  const { error } = await supabase.from("tournament_history").delete().eq("id", id);
  if (error) throw error;
}
