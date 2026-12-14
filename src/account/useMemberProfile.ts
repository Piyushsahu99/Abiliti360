import { useEffect, useState } from "react";
import type { Profile } from "../auth/profile";

type Member =
  | "loading"
  | "guest"
  | "unavailable"
  | { profile: Profile | null; groups: string[] };

// Keep account details out of the persistent, device-wide preferences store.
export function useMemberProfile(active: boolean) {
  const [member, setMember] = useState<Member>("loading");
  useEffect(() => {
    if (!active) return;
    let disposed = false;
    async function load() {
      try {
        const auth = await import("../auth/client");
        const user = auth.enabled ? await auth.current() : null;
        if (!disposed)
          setMember(
            user ? { profile: user.profile, groups: user.groups } : "guest",
          );
      } catch {
        if (!disposed) setMember("unavailable");
      }
    }
    function resume(event: PageTransitionEvent) {
      if (event.persisted) location.reload();
    }
    window.addEventListener("pageshow", resume);
    void load();
    return () => {
      disposed = true;
      window.removeEventListener("pageshow", resume);
    };
  }, [active]);
  return active ? member : "guest";
}
