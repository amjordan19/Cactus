import { supabase } from "./backend";
import { mergeDismissed, setRedeemedAt } from "./local-store";

/**
 * Brings server facts into the device data after sign-in. More moves here as
 * each part of the app goes to the server (feed, clubs, chat, votes).
 */
export async function syncFromServer(uid: string) {
  const sb = supabase();
  const [{ data }, { data: auth }] = await Promise.all([
    sb.from("redemptions").select("redeemed_at").eq("user_id", uid).maybeSingle(),
    sb.auth.getUser(),
  ]);
  setRedeemedAt(data?.redeemed_at ? Date.parse(data.redeemed_at) : undefined);
  const dismissed = auth.user?.user_metadata?.dismissedJoins;
  if (Array.isArray(dismissed)) mergeDismissed(dismissed.filter((x): x is string => typeof x === "string"));
}

/** Keeps dismissed join requests on the account, so other devices hide them too. */
export async function saveDismissed(ids: string[]) {
  await supabase().auth.updateUser({ data: { dismissedJoins: ids } });
}
