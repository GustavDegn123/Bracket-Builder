"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  closeSignupSession,
  deleteSignupEntry,
  fetchSignupEntries,
  fetchSignupSessionBySlug,
  subscribeToSignupEntries,
  updateSignupEntry,
} from "@/lib/signup";
import type { SignupEntry, SignupSession } from "@/lib/types";

interface EditableFields {
  team_name: string;
  participants: string;
}

function EntryRow({
  entry,
  edited,
  onFieldChange,
  onSave,
  onApprove,
  onDelete,
}: {
  entry: SignupEntry;
  edited: EditableFields;
  onFieldChange: (field: keyof EditableFields, value: string) => void;
  onSave: () => void;
  onApprove?: () => void;
  onDelete: () => void;
}) {
  const dirty = edited.team_name !== entry.team_name || edited.participants !== (entry.participants ?? "");

  return (
    <li className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 px-4 py-3">
      <input
        type="text"
        value={edited.team_name}
        onChange={(e) => onFieldChange("team_name", e.target.value)}
        className="min-w-[10rem] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
      />
      <input
        type="text"
        value={edited.participants}
        onChange={(e) => onFieldChange("participants", e.target.value)}
        placeholder="Deltagere"
        className="min-w-[10rem] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
      />
      <span className="shrink-0 text-xs text-slate-400">Tastet af {entry.submitted_by}</span>
      {dirty && (
        <button
          type="button"
          onClick={onSave}
          className="shrink-0 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
        >
          Gem
        </button>
      )}
      {onApprove && (
        <button
          type="button"
          onClick={onApprove}
          className="shrink-0 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-800"
        >
          Godkend
        </button>
      )}
      <button
        type="button"
        onClick={onDelete}
        className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-red-300 hover:text-red-700"
      >
        Slet
      </button>
    </li>
  );
}

export default function SignupAdminSessionPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [session, setSession] = useState<SignupSession | null | undefined>(undefined);
  const [entries, setEntries] = useState<SignupEntry[]>([]);
  const [edits, setEdits] = useState<Record<string, EditableFields>>({});
  const [error, setError] = useState<string | null>(null);

  const loadEntries = useCallback((sessionId: string) => {
    fetchSignupEntries(sessionId)
      .then((next) => {
        setEntries(next);
        setEdits((prev) => {
          const nextEdits = { ...prev };
          for (const entry of next) {
            if (!nextEdits[entry.id]) {
              nextEdits[entry.id] = { team_name: entry.team_name, participants: entry.participants ?? "" };
            }
          }
          return nextEdits;
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente tilmeldte hold."));
  }, []);

  useEffect(() => {
    fetchSignupSessionBySlug(params.slug)
      .then((found) => {
        setSession(found);
        if (found) loadEntries(found.id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente tilmeldingen."));
  }, [params.slug, loadEntries]);

  useEffect(() => {
    if (!session) return;
    return subscribeToSignupEntries(session.id, () => loadEntries(session.id));
  }, [session, loadEntries]);

  function handleFieldChange(id: string, field: keyof EditableFields, value: string) {
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  }

  async function handleSave(id: string) {
    const edited = edits[id];
    if (!edited) return;
    try {
      await updateSignupEntry(id, { team_name: edited.team_name, participants: edited.participants.trim() || null });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke gemme ændringen.");
    }
  }

  async function handleApprove(id: string) {
    try {
      await updateSignupEntry(id, { status: "approved" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke godkende holdet.");
    }
  }

  async function handleDelete(id: string, teamName: string) {
    if (!window.confirm(`Slet "${teamName}"? Dette kan ikke fortrydes.`)) return;
    try {
      await deleteSignupEntry(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke slette holdet.");
    }
  }

  async function handleCloseAndSend() {
    if (!session) return;
    if (!window.confirm("Luk tilmeldingen og send de godkendte hold til bracket-opsætningen?")) return;
    try {
      await closeSignupSession(session.id);
      router.push(`/?signup=${session.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke lukke tilmeldingen.");
    }
  }

  const pending = entries.filter((e) => e.status === "pending");
  const approved = entries.filter((e) => e.status === "approved");

  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-6 sm:px-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            {session ? session.name : "Tilmelding"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/signup/admin"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
          >
            Tilbage
          </Link>
          {session?.status === "open" && (
            <button
              onClick={handleCloseAndSend}
              className="rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800"
            >
              Luk tilmelding og send til bracket
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 px-6 py-8 sm:px-10">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          {session === undefined && !error && <p className="text-sm text-slate-500">Henter tilmeldingen…</p>}
          {session === null && <p className="text-sm text-slate-500">Tilmeldingen blev ikke fundet.</p>}

          {session && (
            <>
              <section className="flex flex-col gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-red-700">🦆 Afventer ({pending.length})</h2>
                {pending.length === 0 ? (
                  <p className="text-sm text-slate-500">Ingen hold afventer godkendelse.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {pending.map((entry) => (
                      <EntryRow
                        key={entry.id}
                        entry={entry}
                        edited={edits[entry.id] ?? { team_name: entry.team_name, participants: entry.participants ?? "" }}
                        onFieldChange={(field, value) => handleFieldChange(entry.id, field, value)}
                        onSave={() => handleSave(entry.id)}
                        onApprove={() => handleApprove(entry.id)}
                        onDelete={() => handleDelete(entry.id, entry.team_name)}
                      />
                    ))}
                  </ul>
                )}
              </section>

              <section className="flex flex-col gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-red-700">🦆 Godkendt ({approved.length})</h2>
                {approved.length === 0 ? (
                  <p className="text-sm text-slate-500">Ingen hold godkendt endnu.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {approved.map((entry) => (
                      <EntryRow
                        key={entry.id}
                        entry={entry}
                        edited={edits[entry.id] ?? { team_name: entry.team_name, participants: entry.participants ?? "" }}
                        onFieldChange={(field, value) => handleFieldChange(entry.id, field, value)}
                        onSave={() => handleSave(entry.id)}
                        onDelete={() => handleDelete(entry.id, entry.team_name)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
