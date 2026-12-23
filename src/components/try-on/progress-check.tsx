"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { checkTryOn } from "@/lib/try-on/actions";

const INTERVAL = 3_000;

/** Asks for news until the picture is finished, then loads the page anew. */
export function ProgressCheck({ sessionId }: { sessionId: string }) {
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const check = async () => {
      // A lost connection counts as "no news yet".
      const finished = await checkTryOn(sessionId).catch(() => false);
      if (stopped) return;
      if (finished) router.refresh();
      else timer = setTimeout(check, INTERVAL);
    };
    timer = setTimeout(check, INTERVAL);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [router, sessionId]);

  return null;
}
