"use client";

import { useState } from "react";
import type { BracketSize, TournamentFormat } from "@/lib/types";

const SIZES: BracketSize[] = [4, 8, 16, 32, 64];

export interface SetupValues {
  tournamentName: string;
  size: BracketSize;
  format: TournamentFormat;
  teamNames: string[];
}

interface TournamentSetupFormProps {
  initialValues: SetupValues;
  onGenerate: (values: SetupValues) => void;
}

function resizeNames(names: string[], size: number): string[] {
  const next = names.slice(0, size);
  while (next.length < size) next.push("");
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
  const [teamNames, setTeamNames] = useState<string[]>(resizeNames(initialValues.teamNames, initialValues.size));
  const [error, setError] = useState<string | null>(null);

  function handleSizeChange(nextSize: BracketSize) {
    setSize(nextSize);
    setTeamNames((prev) => resizeNames(prev, nextSize));
  }

  const filledCount = teamNames.filter((n) => n.trim().length > 0).length;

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
      return resizeNames(shuffled, size);
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (filledCount < 2) {
      setError("Indtast mindst 2 holdnavne.");
      return;
    }
    setError(null);
    onGenerate({ tournamentName: tournamentName.trim() || "Turnering", size, format, teamNames });
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="tournamentName" className="text-sm font-medium text-slate-700">
          Turneringsnavn
        </label>
        <input
          id="tournamentName"
          type="text"
          value={tournamentName}
          onChange={(e) => setTournamentName(e.target.value)}
          placeholder="F.eks. Sommerturneringen 2026"
          className="rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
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
                  size === s ? "border-blue-700 bg-blue-700 text-white" : "border-slate-200 text-slate-700 hover:border-blue-300",
                ].join(" ")}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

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
                  format === f ? "border-blue-700 bg-blue-700 text-white" : "border-slate-200 text-slate-700 hover:border-blue-300",
                ].join(" ")}
              >
                {f === "single" ? "Single elimination" : "Double elimination"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            Holdnavne ({filledCount}/{size})
          </span>
          <button
            type="button"
            onClick={handleRandomize}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-700"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-sm font-medium text-red-600">{error}</p>}

      <button
        type="submit"
        className="w-full rounded-xl bg-blue-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-blue-800"
      >
        Generér bracket
      </button>
    </form>
  );
}
