import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { addStudySeconds } from "@/services/tracking";
import type { Skill } from "@/types";

const IDLE_MS = 3 * 60_000;

function skillFromPath(path: string): Skill | null {
  const seg = path.split("/")[1];
  const map: Record<string, Skill> = { vocabulary: "vocabulary", reading: "reading", grammar: "grammar", listening: "listening", writing: "writing", speaking: "speaking" };
  return map[seg] ?? null;
}

/**
 * Measures active study time per skill: counts seconds only while the tab is visible and
 * the learner interacted within the last 3 minutes. Flushes to IndexedDB every 30 s and on route change.
 */
export function useStudyTimer(): void {
  const { pathname } = useLocation();
  const lastInput = useRef(Date.now());
  const pending = useRef(0);

  useEffect(() => {
    const mark = () => (lastInput.current = Date.now());
    const evs = ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"];
    evs.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, mark));
  }, []);

  useEffect(() => {
    const skill = skillFromPath(pathname);
    if (!skill) return;
    lastInput.current = Date.now();
    const tick = setInterval(() => {
      const active = document.visibilityState === "visible" && Date.now() - lastInput.current < IDLE_MS;
      // Audio playback counts as active listening even without input.
      const speaking = typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis.speaking;
      if (active || speaking) pending.current += 1;
      if (pending.current >= 30) {
        void addStudySeconds(skill, pending.current);
        pending.current = 0;
      }
    }, 1000);
    return () => {
      clearInterval(tick);
      if (pending.current > 0) void addStudySeconds(skill, pending.current);
      pending.current = 0;
    };
  }, [pathname]);
}
