import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

/** A client that sends an `x-edit-token` header, for RLS policies that authorize writes by matching a row's own owner token (e.g. live_tournaments). */
export function createEditTokenClient(editToken: string) {
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: { "x-edit-token": editToken } },
  });
}
