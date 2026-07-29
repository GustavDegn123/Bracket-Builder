"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createTeams, generateBracket } from "@/lib/bracket";
import { exportNodeAsPng, printPage } from "@/lib/export";
import { buildGroups, qualifyTeams, toBracketSize } from "@/lib/groups";
import { saveTournamentToHistory } from "@/lib/history";
import { clearTournament, loadTournament, saveTournament } from "@/lib/storage";
import type { PickMap, TournamentState } from "@/lib/types";
import Bracket from "@/components/Bracket";
import GroupStage from "@/components/GroupStage";
import TournamentSetupForm, { type SetupValues } from "@/components/TournamentSetupForm";

const EMPTY_STATE: TournamentState = {
  tournamentName: "",
  size: 8,
  format: "single",
  teamNames: Array(8).fill(""),
  teams: [],
  picks: {},
  isGenerated: false,
  hasGroupStage: false,
  groupCount: 2,
  advancePerGroup: 2,
  groupScores: {},
  groupStageLocked: false,
  knockoutTeams: [],
  historySaved: false,
};

export default function BracketApp() {
  const [state, setState] = useState<TournamentState>(() => ({ ...EMPTY_STATE, ...loadTournament() }));
  const bracketRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveTournament(state);
  }, [state]);

  const handleGenerate = useCallback((values: SetupValues) => {
    const teams = createTeams(values.teamNames, false);
    setState({
      tournamentName: values.tournamentName,
      size: values.size,
      format: values.format,
      teamNames: values.teamNames,
      teams,
      picks: {},
      isGenerated: true,
      hasGroupStage: values.hasGroupStage,
      groupCount: values.groupCount,
      advancePerGroup: values.advancePerGroup,
      groupScores: {},
      groupStageLocked: false,
      knockoutTeams: values.hasGroupStage ? [] : teams,
      historySaved: false,
    });
  }, []);

  const handleSelectWinner = useCallback((matchId: string, teamId: string | null) => {
    setState((prev) => {
      const nextPicks: PickMap = { ...prev.picks };
      if (teamId) {
        nextPicks[matchId] = teamId;
      } else {
        delete nextPicks[matchId];
      }
      return { ...prev, picks: nextPicks };
    });
  }, []);

  const handleGroupScoreChange = useCallback((matchId: string, teamAScore: number | null, teamBScore: number | null) => {
    setState((prev) => {
      const nextScores = { ...prev.groupScores };
      if (teamAScore === null && teamBScore === null) {
        delete nextScores[matchId];
      } else {
        nextScores[matchId] = [teamAScore, teamBScore];
      }
      return { ...prev, groupScores: nextScores };
    });
  }, []);

  const groups = useMemo(
    () => (state.hasGroupStage && !state.groupStageLocked ? buildGroups(state.teams, state.groupCount) : []),
    [state.hasGroupStage, state.groupStageLocked, state.teams, state.groupCount]
  );

  function handleContinueToKnockout() {
    const qualifiers = qualifyTeams(groups, state.groupScores, state.advancePerGroup);
    setState((prev) => ({ ...prev, knockoutTeams: qualifiers, groupStageLocked: true }));
  }

  function handleNewTournament() {
    if (!window.confirm("Start en ny turnering? Den nuværende bracket bliver slettet.")) return;
    clearTournament();
    setState(EMPTY_STATE);
  }

  function handleEditTeams() {
    setState((prev) => ({ ...prev, isGenerated: false }));
  }

  async function handleExportPng() {
    if (!bracketRef.current) return;
    const filename = `${state.tournamentName || "bracket"}.png`.replace(/\s+/g, "-").toLowerCase();
    await exportNodeAsPng(bracketRef.current, filename);
  }

  const showGroupStage = state.isGenerated && state.hasGroupStage && !state.groupStageLocked;
  const knockoutTeams = state.hasGroupStage ? state.knockoutTeams : state.teams;
  const knockoutSize = state.hasGroupStage ? toBracketSize(state.groupCount * state.advancePerGroup) : state.size;
  const bracketData =
    state.isGenerated && !showGroupStage && knockoutSize
      ? generateBracket(knockoutTeams, knockoutSize, state.format, state.picks)
      : null;

  useEffect(() => {
    if (!bracketData?.isComplete || !bracketData.champion || state.historySaved) return;
    saveTournamentToHistory({
      tournamentName: state.tournamentName,
      format: state.format,
      hasGroupStage: state.hasGroupStage,
      championName: bracketData.champion.name,
      teamNames: state.teamNames,
      bracketData,
      groupData: state.hasGroupStage
        ? { groups: buildGroups(state.teams, state.groupCount), scores: state.groupScores, advancePerGroup: state.advancePerGroup }
        : null,
    })
      .catch((err) => console.error("Kunne ikke gemme turnering i historik:", err))
      .finally(() => setState((prev) => ({ ...prev, historySaved: true })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bracketData?.isComplete, bracketData?.champion, state.historySaved]);

  if (!state.isGenerated) {
    return (
      <div className="flex flex-1 flex-col bg-white">
        <div className="flex justify-center px-6 py-3 sm:px-10">
          <Image
            src="/doek-intro.png"
            alt="DØK Intro"
            width={2000}
            height={628}
            priority
            className="h-auto w-full max-w-sm rounded-lg"
          />
        </div>
        <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4 sm:px-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Opret din turnering</h1>
          </div>
          <Link
            href="/history"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
          >
            Historik
          </Link>
        </header>
        <main className="flex-1 px-6 py-6 sm:px-10">
          <TournamentSetupForm
            initialValues={{
              tournamentName: state.tournamentName,
              size: state.size,
              format: state.format,
              teamNames: state.teamNames,
              hasGroupStage: state.hasGroupStage,
              groupCount: state.groupCount,
              advancePerGroup: state.advancePerGroup,
            }}
            onGenerate={handleGenerate}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-6 sm:px-10 print:hidden">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            {state.tournamentName || "Turnering"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/history"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
          >
            Historik
          </Link>
          <button
            onClick={handleEditTeams}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
          >
            Rediger hold
          </button>
          {!showGroupStage && (
            <>
              <button
                onClick={handleExportPng}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
              >
                Eksportér PNG
              </button>
              <button
                onClick={printPage}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
              >
                Print
              </button>
            </>
          )}
          <button
            onClick={handleNewTournament}
            className="rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800"
          >
            Ny turnering
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-x-auto px-6 py-10 sm:px-10 print:overflow-visible print:w-max">
        {showGroupStage ? (
          <GroupStage
            groups={groups}
            scores={state.groupScores}
            advancePerGroup={state.advancePerGroup}
            onScoreChange={handleGroupScoreChange}
            onContinue={handleContinueToKnockout}
          />
        ) : (
          bracketData && <Bracket ref={bracketRef} bracket={bracketData} onSelectWinner={handleSelectWinner} />
        )}
      </main>
    </div>
  );
}
