"use client";

import { useEffect, useState } from "react";
import { clubSettingsKey, readSaved } from "@/lib/settings-store";

/**
 * Applies a club's own chat settings to its chat. Today: "Proposals in chat"
 * set to No hides proposal and vote cards in that club's chat only.
 */
export function ChatRules({ slug }: { slug: string }) {
  const [hide, setHide] = useState(false);
  useEffect(() => {
    // Saved settings live in the browser, so read them after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHide(readSaved(clubSettingsKey(slug))["club.chat.proposals"] === "off");
  }, [slug]);
  if (!hide) return null;
  return <style>{`[data-conv="${slug}"] [data-chat-event]{display:none}`}</style>;
}
