"use client";

import dynamic from "next/dynamic";

const BracketApp = dynamic(() => import("@/components/BracketApp"), { ssr: false });

export default function BracketAppLoader() {
  return <BracketApp />;
}
