"use client";

import { useParams } from "next/navigation";
import LiveBracketView from "@/components/LiveBracketView";

export default function LivePage() {
  const params = useParams<{ slug: string }>();

  return <LiveBracketView slug={params.slug} />;
}
