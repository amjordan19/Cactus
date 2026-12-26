"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/backend";
import { getPass, refreshProfile } from "@/lib/session";
import { homePath, keepInvite } from "@/lib/waiting";

/** Checks your account, then opens the page you were after, your club while you wait, or sign-in. */
export function OpenApp() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    void (async () => {
      const asked = new URLSearchParams(location.search).get("to") ?? "";
      const to = /^\/(?![/\\])/.test(asked) && !asked.startsWith("/open") ? asked : "/individual";
      const { data } = await supabase().auth.getSession();
      if (!data.session) {
        keepInvite(to);
        return location.replace("/login");
      }
      const pass = await getPass();
      if (pass === "open") return location.replace(to);
      if (pass === "offline") return setOffline(true);
      await refreshProfile();
      // Signed in but not let in: waiting, or this sign-in no longer works.
      location.replace(homePath() === "/waiting" ? "/waiting" : "/login");
    })();
  }, []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[#03031c] px-6 text-center text-white">
      {offline && (
        <>
          <p className="text-lg font-semibold">Can’t reach Cactus. Check your connection.</p>
          <button type="button" onClick={() => location.reload()} className="h-12 rounded-full bg-[#0af97a] px-7 font-semibold text-[#03031c]">
            Try again
          </button>
        </>
      )}
    </main>
  );
}
