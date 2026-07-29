"use client";

import { useState } from "react";
import type { BracketSize, TournamentFormat } from "@/lib/types";
import { toBracketSize } from "@/lib/groups";

const SIZES: BracketSize[] = [4, 8, 16, 32, 64];

export interface SetupValues {
  tournamentName: string;
  size: BracketSize;
  format: TournamentFormat;
  teamNames: string[];
  hasGroupStage: boolean;
  groupCount: number;
  advancePerGroup: number;
}

interface TournamentSetupFormProps {
  initialValues: SetupValues;
  onGenerate: (values: SetupValues) => void;
}

function resizeNames(names: string[], count: number): string[] {
  const next = names.slice(0, count);
  while (next.length < count) next.push("");
  return next;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function TournamentSetupForm({ initialValues, onGenerate }: TournamentSetupFormProps) {
  const [tournamentName, setTournamentName] = useState(initialValues.tournamentName);
  const [size, setSize] = useState<BracketSize>(initialValues.size);
  const [format, setFormat] = useState<TournamentFormat>(initialValues.format);
  const [hasGroupStage, setHasGroupStage] = useState(initialValues.hasGroupStage);
  const [groupCount, setGroupCount] = useState(initialValues.groupCount);
  const [advancePerGroup, setAdvancePerGroup] = useState(initialValues.advancePerGroup);
  const [teamCount, setTeamCount] = useState(
    initialValues.hasGroupStage ? initialValues.teamNames.length : initialValues.size
  );
  const [teamNames, setTeamNames] = useState<string[]>(
    resizeNames(initialValues.teamNames, initialValues.hasGroupStage ? initialValues.teamNames.length : initialValues.size)
  );
  const [error, setError] = useState<string | null>(null);

  function handleSizeChange(nextSize: BracketSize) {
    setSize(nextSize);
    setTeamNames((prev) => resizeNames(prev, nextSize));
  }

  function handleTeamCountChange(next: number) {
    const clamped = Math.max(2, Math.min(64, Math.round(next) || 0));
    setTeamCount(clamped);
    setTeamNames((prev) => resizeNames(prev, clamped));
  }

  function handleToggleGroupStage(next: boolean) {
    setHasGroupStage(next);
    const count = next ? teamCount : size;
    setTeamNames((prev) => resizeNames(prev, count));
  }

  const filledCount = teamNames.filter((n) => n.trim().length > 0).length;
  const knockoutSize = hasGroupStage ? groupCount * advancePerGroup : size;
  const knockoutSizeValid = !hasGroupStage || toBracketSize(knockoutSize) !== null;
  const minGroupTeamCount = hasGroupStage ? Math.floor(teamCount / groupCount) : null;
  const groupSizeValid = !hasGroupStage || (minGroupTeamCount !== null && minGroupTeamCount >= Math.max(2, advancePerGroup));

  function updateName(index: number, value: string) {
    setTeamNames((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function handleRandomize() {
    setTeamNames((prev) => {
      const filled = prev.map((n) => n.trim()).filter((n) => n.length > 0);
      const shuffled = shuffle(filled);
      return resizeNames(shuffled, hasGroupStage ? teamCount : size);
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const requiredCount = hasGroupStage ? teamCount : size;
    if (filledCount < requiredCount) {
      setError(`Indtast alle ${requiredCount} holdnavne.`);
      return;
    }
    if (hasGroupStage && !knockoutSizeValid) {
      setError(`Antal grupper × avancerede pr. gruppe skal give 4, 8, 16, 32 eller 64 (er nu ${knockoutSize}).`);
      return;
    }
    if (hasGroupStage && !groupSizeValid) {
      setError(`Hver gruppe skal have mindst ${Math.max(2, advancePerGroup)} hold. Tilføj flere hold eller reducér antal grupper.`);
      return;
    }
    setError(null);
    onGenerate({
      tournamentName: tournamentName.trim() || "Turnering",
      size,
      format,
      teamNames,
      hasGroupStage,
      groupCount,
      advancePerGroup,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="tournamentName" className="text-sm font-medium text-slate-700">
          Turneringsnavn
        </label>
        <input
          id="tournamentName"
          type="text"
          value={tournamentName}
          onChange={(e) => setTournamentName(e.target.value)}
          placeholder="DØK Intro ølbowlingturnering"
          className="rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-slate-700">Gruppespil før slutspil</span>
        <div className="flex gap-2">
          {[false, true].map((option) => (
            <button
              key={String(option)}
              type="button"
              onClick={() => handleToggleGroupStage(option)}
              className={[
                "flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
                hasGroupStage === option ? "border-red-700 bg-red-700 text-white" : "border-slate-200 text-slate-700 hover:border-red-300",
              ].join(" ")}
            >
              {option ? "Ja, med grupper" : "Nej, ren knockout"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {hasGroupStage ? (
          <>
            <div className="flex flex-col gap-2">
              <label htmlFor="teamCount" className="text-sm font-medium text-slate-700">
                Antal hold
              </label>
              <input
                id="teamCount"
                type="number"
                min={2}
                max={64}
                value={teamCount}
                onChange={(e) => handleTeamCountChange(Number(e.target.value))}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="groupCount" className="text-sm font-medium text-slate-700">
                  Antal grupper
                </label>
                <input
                  id="groupCount"
                  type="number"
                  min={2}
                  max={32}
                  value={groupCount}
                  onChange={(e) => setGroupCount(Math.max(2, Math.round(Number(e.target.value)) || 2))}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="advancePerGroup" className="text-sm font-medium text-slate-700">
                  Avancerer pr. gruppe
                </label>
                <input
                  id="advancePerGroup"
                  type="number"
                  min={1}
                  max={4}
                  value={advancePerGroup}
                  onChange={(e) => setAdvancePerGroup(Math.max(1, Math.round(Number(e.target.value)) || 1))}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                />
              </div>
            </div>
            <p className={["col-span-full text-xs font-medium", knockoutSizeValid ? "text-slate-500" : "text-red-600"].join(" ")}>
              Slutspil med {knockoutSize} hold{knockoutSizeValid ? "" : " — skal være 4, 8, 16, 32 eller 64"}
            </p>
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-700">Bracket-størrelse</span>
            <div className="flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSizeChange(s)}
                  className={[
                    "rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
                    size === s ? "border-red-700 bg-red-700 text-white" : "border-slate-200 text-slate-700 hover:border-red-300",
                  ].join(" ")}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-slate-700">Format</span>
          <div className="flex gap-2">
            {(["single", "double"] as TournamentFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={[
                  "flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
                  format === f ? "border-red-700 bg-red-700 text-white" : "border-slate-200 text-slate-700 hover:border-red-300",
                ].join(" ")}
              >
                {f === "single" ? "Single elimination" : "Double elimination"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            🦆 Holdnavne ({filledCount}/{hasGroupStage ? teamCount : size})
          </span>
          <button
            type="button"
            onClick={handleRandomize}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
          >
            Randomize seeding
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {teamNames.map((name, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-right text-xs font-medium text-slate-400">{i + 1}</span>
              <input
                type="text"
                value={name}
                onChange={(e) => updateName(i, e.target.value)}
                placeholder={`Hold ${i + 1}`}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
              />
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-sm font-medium text-red-600">{error}</p>}

      <button
        type="submit"
        className="w-full rounded-xl bg-red-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-red-800"
      >
        Generér bracket
      </button>
    </form>
  );
}
