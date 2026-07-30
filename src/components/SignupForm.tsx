"use client";

import { useEffect, useState } from "react";
import { fetchOpenSignupSessions, fetchSignupSessionBySlug, submitSignupEntry } from "@/lib/signup";
import type { SignupSession } from "@/lib/types";

interface SignupFormProps {
  fixedSlug?: string;
}

export default function SignupForm({ fixedSlug }: SignupFormProps) {
  const [sessions, setSessions] = useState<SignupSession[] | null>(null);
  const [fixedSession, setFixedSession] = useState<SignupSession | null | undefined>(fixedSlug ? undefined : null);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [participants, setParticipants] = useState("");
  const [submittedBy, setSubmittedBy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (fixedSlug) {
      fetchSignupSessionBySlug(fixedSlug)
        .then(setFixedSession)
        .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente tilmeldingen."));
    } else {
      fetchOpenSignupSessions()
        .then(setSessions)
        .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente åbne tilmeldinger."));
    }
  }, [fixedSlug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const sessionId = fixedSlug ? fixedSession?.id : selectedSessionId;
    if (!sessionId || !teamName.trim() || !submittedBy.trim()) {
      setError("Udfyld holdnavn og dit navn.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitSignupEntry({ sessionId, teamName: teamName.trim(), participants, submittedBy: submittedBy.trim() });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke tilmelde holdet.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setTeamName("");
    setParticipants("");
    setSubmittedBy("");
    setSubmitted(false);
  }

  if (fixedSlug && fixedSession === undefined && !error) {
    return <p className="text-sm text-slate-500">Henter tilmeldingen…</p>;
  }

  if (fixedSlug && fixedSession === null) {
    return <p className="text-sm text-slate-500">Denne tilmelding findes ikke.</p>;
  }

  if (fixedSlug && fixedSession && fixedSession.status !== "open") {
    return <p className="text-sm text-slate-500">Denne tilmelding er lukket.</p>;
  }

  if (!fixedSlug && sessions?.length === 0) {
    return <p className="text-sm text-slate-500">Der er ingen åbne tilmeldinger lige nu.</p>;
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-200 bg-red-50/40 px-6 py-8 text-center">
        <p className="text-lg font-semibold text-slate-900">🦆 Tak for tilmeldingen!</p>
        <p className="text-sm text-slate-600">Dit hold afventer godkendelse fra arrangøren.</p>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
        >
          Tilmeld et hold mere
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-lg flex-col gap-5">
      {fixedSlug && fixedSession && (
        <p className="text-sm font-medium text-slate-700">
          Du tilmelder dig <span className="text-red-700">{fixedSession.name}</span>
        </p>
      )}

      {!fixedSlug && (
        <div className="flex flex-col gap-2">
          <label htmlFor="session" className="text-sm font-medium text-slate-700">
            Turnering
          </label>
          <select
            id="session"
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
          >
            <option value="">Vælg turnering</option>
            {sessions?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="teamName" className="text-sm font-medium text-slate-700">
          Holdnavn
        </label>
        <input
          id="teamName"
          type="text"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="F.eks. Ænderne"
          className="rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="participants" className="text-sm font-medium text-slate-700">
          Deltagere
        </label>
        <input
          id="participants"
          type="text"
          value={participants}
          onChange={(e) => setParticipants(e.target.value)}
          placeholder="F.eks. Anna & Martin"
          className="rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="submittedBy" className="text-sm font-medium text-slate-700">
          Dit navn
        </label>
        <input
          id="submittedBy"
          type="text"
          value={submittedBy}
          onChange={(e) => setSubmittedBy(e.target.value)}
          placeholder="Hvem tilmelder holdet?"
          className="rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
        />
      </div>

      {error && <p className="text-sm font-medium text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-red-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
      >
        🦆 Tilmeld hold
      </button>
    </form>
  );
}
