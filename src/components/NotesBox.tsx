import { useEffect, useRef, useState } from "react";
import { db } from "@/database/db";

/** Personal notes stored in IndexedDB, auto-saved while typing. */
export function NotesBox({ noteKey, placeholder = "Write your own notes, mnemonics, examples…" }: { noteKey: string; placeholder?: string }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    loaded.current = false;
    void db.notes.get(noteKey).then((n) => {
      setText(n?.text ?? "");
      loaded.current = true;
    });
  }, [noteKey]);

  function onChange(v: string) {
    setText(v);
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await db.notes.put({ key: noteKey, text: v, updatedAt: Date.now() });
      setStatus("saved");
    }, 500);
  }

  return (
    <div>
      <textarea className="input min-h-[120px] font-serif" value={text} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label="Personal notes" />
      <div className="mt-1 h-4 text-right text-[11px] text-ink-3">{status === "saving" ? "Saving…" : status === "saved" ? "Saved" : ""}</div>
    </div>
  );
}
