import { supabase } from "./backend";
import { setRedeemedAt } from "./local-store";

/**
 * Brings server facts into the device data after sign-in. More moves here as
 * each part of the app goes to the server (feed, clubs, chat, votes).
 */
export async function syncFromServer(uid: string) {
  const { data } = await supabase().from("redemptions").select("redeemed_at").eq("user_id", uid).maybeSingle();
  setRedeemedAt(data?.redeemed_at ? Date.parse(data.redeemed_at) : undefined);
}
