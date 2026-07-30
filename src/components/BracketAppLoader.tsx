"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";

const BracketApp = dynamic(() => import("@/components/BracketApp"), { ssr: false });

export default function BracketAppLoader() {
  return (
    <Suspense fallback={null}>
      <BracketApp />
    </Suspense>
  );
}
