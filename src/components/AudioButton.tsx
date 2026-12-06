import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { speak, stopSpeaking, ttsSupported } from "@/services/speech";

/** Plays Italian text with the browser's speech synthesis. */
export function AudioButton({ text, label = "Listen", size = "sm", rate }: { text: string; label?: string; size?: "sm" | "md"; rate?: number }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => {
    if (playing) stopSpeaking();
  }, [playing]);
  if (!ttsSupported()) return null;
  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    stopSpeaking();
    setPlaying(true);
    await speak(text, { rate });
    setPlaying(false);
  };
  const dim = size === "md" ? "h-10 w-10" : "h-8 w-8";
  return (
    <button type="button" onClick={toggle} className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-full border border-line text-ink-2 transition-colors hover:border-wine hover:text-wine`} aria-label={playing ? "Stop audio" : `${label}: ${text}`} title={playing ? "Stop" : label}>
      {playing ? <Square className="h-3.5 w-3.5" /> : <Volume2 className={size === "md" ? "h-5 w-5" : "h-4 w-4"} />}
    </button>
  );
}
