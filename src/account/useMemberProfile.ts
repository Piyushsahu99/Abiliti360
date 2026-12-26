import { useCallback, useEffect, useState } from "react";
import { Hub } from "aws-amplify/utils";
import type { Profile } from "../auth/profile";

type Member =
  | "loading"
  | "guest"
  | "unavailable"
  | { profile: Profile | null; groups: string[]; identity: string };

// Keep account details out of the persistent, device-wide preferences store.
export function useMemberSession(active: boolean) {
  const [member, setMember] = useState<Member>("loading");
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setMember("loading");
    setAttempt((n) => n + 1);
  }, []);
  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let generation = 0;
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      const id = ++generation;
      try {
        const auth = await import("../auth/client");
        const user = auth.enabled ? await auth.current() : null;
        if (!disposed && id === generation)
          setMember(
            user
              ? {
                  profile: user.profile,
                  groups: user.groups,
                  identity: user.email,
                }
              : "guest",
          );
      } catch {
        if (!disposed && id === generation) setMember("unavailable");
      } finally {
        if (id === generation) pending = false;
      }
    }
    const off = Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signedOut") {
        generation++;
        pending = false;
        setMember("guest");
      } else if (payload.event === "signedIn") {
        generation++;
        pending = false;
        setMember("loading");
        void load();
      }
    });
    function resume(event: PageTransitionEvent) {
      if (event.persisted) location.reload();
    }
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", load);
    void load();
    return () => {
      disposed = true;
      off();
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", load);
    };
  }, [active, attempt]);
  return { member: active ? member : ("guest" as const), retry };
}
export function useMemberProfile(active: boolean) {
  return useMemberSession(active).member;
}
