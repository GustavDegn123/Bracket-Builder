"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createTeams, generateBracket } from "@/lib/bracket";
import { exportNodeAsPng, printPage } from "@/lib/export";
import { buildGroups, qualifyTeams, toBracketSize } from "@/lib/groups";
import { saveTournamentToHistory } from "@/lib/history";
import { createLiveTournament, finishLive, getEditToken, updateLiveState } from "@/lib/live";
import { getMergedTeamNamesForSlug } from "@/lib/signup";
import { clearTournament, loadTournament, saveTournament } from "@/lib/storage";
import type { BracketSize, PickMap, TournamentState } from "@/lib/types";
import Bracket from "@/components/Bracket";
import GroupStage from "@/components/GroupStage";
import TournamentSetupForm, { type SetupValues } from "@/components/TournamentSetupForm";

const KNOCKOUT_SIZES: BracketSize[] = [4, 8, 16, 32, 64];

function bracketSizeForCount(count: number): BracketSize {
  return KNOCKOUT_SIZES.find((s) => s >= count) ?? 64;
}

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
  liveSlug: null,
};

export default function BracketApp() {
  const [state, setState] = useState<TournamentState>(() => ({ ...EMPTY_STATE, ...loadTournament() }));
  const bracketRef = useRef<HTMLDivElement>(null);
  const [swapMode, setSwapMode] = useState(false);
  const [swapSelectedId, setSwapSelectedId] = useState<string | null>(null);
  const [liveLinkCopied, setLiveLinkCopied] = useState(false);
  const searchParams = useSearchParams();
  const signupSlug = searchParams.get("signup");
  const [signupPrefillReady, setSignupPrefillReady] = useState(false);

  useEffect(() => {
    saveTournament(state);
    if (state.liveSlug) {
      const editToken = getEditToken(state.liveSlug);
      if (editToken) updateLiveState(state.liveSlug, state, editToken);
    }
  }, [state]);

  useEffect(() => {
    if (!signupSlug || state.isGenerated) return;
    getMergedTeamNamesForSlug(signupSlug)
      .then((names) => {
        if (names.length === 0) return;
        const size = bracketSizeForCount(names.length);
        const teamNames = [...names, ...Array(Math.max(0, size - names.length)).fill("")].slice(0, size);
        setState((prev) => ({ ...prev, teamNames, size }));
        setSignupPrefillReady(true);
      })
      .catch((err) => console.error("Kunne ikke hente tilmeldte hold:", err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signupSlug]);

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
      liveSlug: null,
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

  function handleToggleSwapMode() {
    setSwapMode((prev) => !prev);
    setSwapSelectedId(null);
  }

  function handleSwapSelect(teamId: string) {
    if (swapSelectedId === null) {
      setSwapSelectedId(teamId);
      return;
    }
    if (swapSelectedId === teamId) {
      setSwapSelectedId(null);
      return;
    }
    const firstId = swapSelectedId;
    setSwapSelectedId(null);
    setState((prev) => {
      const teams = prev.hasGroupStage ? prev.knockoutTeams : prev.teams;
      const idxA = teams.findIndex((t) => t.id === firstId);
      const idxB = teams.findIndex((t) => t.id === teamId);
      if (idxA === -1 || idxB === -1) return prev;
      const nextTeams = [...teams];
      const seedA = nextTeams[idxA].seed;
      nextTeams[idxA] = { ...nextTeams[idxA], seed: nextTeams[idxB].seed };
      nextTeams[idxB] = { ...nextTeams[idxB], seed: seedA };
      return prev.hasGroupStage
        ? { ...prev, knockoutTeams: nextTeams, picks: {} }
        : { ...prev, teams: nextTeams, knockoutTeams: nextTeams, picks: {} };
    });
  }

  async function handleExportPng() {
    if (!bracketRef.current) return;
    const filename = `${state.tournamentName || "bracket"}.png`.replace(/\s+/g, "-").toLowerCase();
    await exportNodeAsPng(bracketRef.current, filename);
  }

  async function handleStartLive() {
    try {
      const { slug } = await createLiveTournament(state);
      setState((prev) => ({ ...prev, liveSlug: slug }));
    } catch (err) {
      console.error("Kunne ikke starte live-visning:", err);
      window.alert("Kunne ikke starte live-visning.");
    }
  }

  async function handleCopyLiveLink() {
    if (!state.liveSlug) return;
    const url = `${window.location.origin}/live/${state.liveSlug}`;
    await navigator.clipboard.writeText(url);
    setLiveLinkCopied(true);
    setTimeout(() => setLiveLinkCopied(false), 2000);
  }

  async function handleFinishLive() {
    if (!state.liveSlug) return;
    const editToken = getEditToken(state.liveSlug);
    if (!editToken) {
      setState((prev) => ({ ...prev, liveSlug: null }));
      return;
    }
    try {
      await finishLive(state.liveSlug, editToken);
    } catch (err) {
      console.error("Kunne ikke afslutte live-visning:", err);
    } finally {
      setState((prev) => ({ ...prev, liveSlug: null }));
    }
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
            key={signupPrefillReady ? "signup-prefilled" : "initial"}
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
          {state.liveSlug ? (
            <>
              <span className="flex items-center gap-1 rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white">
                🔴 LIVE
              </span>
              <button
                onClick={handleCopyLiveLink}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
              >
                {liveLinkCopied ? "Kopieret!" : "Kopiér live-link"}
              </button>
              <button
                onClick={handleFinishLive}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
              >
                Afslut live
              </button>
            </>
          ) : (
            <button
              onClick={handleStartLive}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
            >
              🦆 Start live
            </button>
          )}
          <button
            onClick={handleEditTeams}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
          >
            Rediger hold
          </button>
          {!showGroupStage && (
            <>
              <button
                onClick={handleToggleSwapMode}
                className={[
                  "rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                  swapMode
                    ? "border-red-700 bg-red-700 text-white hover:bg-red-800"
                    : "border-slate-200 text-slate-600 hover:border-red-300 hover:text-red-700",
                ].join(" ")}
              >
                {swapMode ? "Afslut ombytning" : "Byt om på hold"}
              </button>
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
        {swapMode && !showGroupStage && (
          <p className="mb-6 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700">
            🦆 Klik på to hold i første runde af Winners Bracket for at bytte deres pladser.
          </p>
        )}
        {showGroupStage ? (
          <GroupStage
            groups={groups}
            scores={state.groupScores}
            advancePerGroup={state.advancePerGroup}
            onScoreChange={handleGroupScoreChange}
            onContinue={handleContinueToKnockout}
          />
        ) : (
          bracketData && (
            <Bracket
              ref={bracketRef}
              bracket={bracketData}
              onSelectWinner={handleSelectWinner}
              swapMode={swapMode}
              swapSelectedId={swapSelectedId}
              onSwapSelect={handleSwapSelect}
            />
          )
        )}
      </main>
    </div>
  );
}
