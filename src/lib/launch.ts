import { supabase } from "./backend";

/** Moderators only: the waiting room's lock (supabase/migrations/0023_open_the_doors.sql). */
export type Launch = { locked: boolean; opens_at: string | null; waiting: number; full_access: { handle: string; name: string; moderator: boolean }[] };

export async function loadLaunch(): Promise<Launch | null> {
  const { data, error } = await supabase().rpc("mod_launch");
  return error ? null : (data as Launch);
}

const change = async (fn: string, args: Record<string, unknown>) => {
  const { error } = await supabase().rpc(fn, args);
  return error ? (error.code === "P0001" ? error.message : "That didn't save. Try again.") : null;
};
/** On: everyone waits until `opensAt` (null = no date yet). */
export const lock = (opensAt: Date | null) => change("mod_set_launch", { locked: true, opens_at: opensAt?.toISOString() ?? null });
export const openTrading = () => change("mod_set_launch", { locked: false, opens_at: new Date().toISOString() });
export const setFullAccess = (handle: string, allow: boolean) => change("mod_full_access", { handle, allow });
