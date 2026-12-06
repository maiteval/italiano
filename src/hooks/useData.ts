import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/database/db";
import { computeStats, type Stats } from "@/services/analytics";
import { defaultProfile } from "@/services/profile";
import type { Profile } from "@/types";

/** Live profile (re-renders when it changes in IndexedDB). */
export function useProfile(): Profile {
  return useLiveQuery(() => db.profile.get("me"), []) ?? defaultProfile();
}

/** Live learning statistics. Recomputed whenever any tracked table changes. */
export function useStats(): Stats | undefined {
  return useLiveQuery(async () => computeStats(await db.profile.get("me")), []);
}
