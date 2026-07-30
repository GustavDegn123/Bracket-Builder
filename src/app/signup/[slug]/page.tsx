"use client";

import { useParams } from "next/navigation";
import SignupForm from "@/components/SignupForm";

export default function SignupSlugPage() {
  const params = useParams<{ slug: string }>();

  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="border-b border-slate-100 px-6 py-6 sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Tilmelding</h1>
      </header>

      <main className="flex-1 px-6 py-8 sm:px-10">
        <SignupForm fixedSlug={params.slug} />
      </main>
    </div>
  );
}
