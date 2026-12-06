import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Upload, RotateCcw, Volume2, Activity } from "lucide-react";
import { useProfile } from "@/hooks/useData";
import { saveProfile, DEFAULT_SCHEDULE, defaultTopicGoals } from "@/services/profile";
import { updateSettings, useSettings } from "@/services/settings";
import { checkHealth, getAIUsageToday, aiBaseUrl } from "@/services/ai";
import { italianVoices, loadVoices, speak, ttsSupported } from "@/services/speech";
import { downloadJSON, exportBackup, importBackup, resetProgress } from "@/services/backup";
import { TOPICS } from "@/data/topics";
import { SKILL_LABELS } from "@/components/charts";
import { Field, LevelTag, Modal, Notice, PageHeader, Section, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import { CEFR_LEVELS, SKILLS, type CEFR, type Profile } from "@/types";
import { dayKey } from "@/utils/date";

export function SettingsPage() {
  useTitle("Settings");
  return (
    <div>
      <PageHeader number="—" eyebrow="Impostazioni" title="Settings" subtitle="Your profile, study plan, AI connection, audio and data. Everything is stored in this browser." />
      <ProfileSection />
      <ScheduleSection />
      <AISection />
      <AppearanceAudioSection />
      <DataSection />
    </div>
  );
}

function useDraft<T>(source: T): [T, (v: T) => void, boolean] {
  const [draft, setDraft] = useState(source);
  const [dirty, setDirty] = useState(false);
  const srcKey = JSON.stringify(source);
  useEffect(() => {
    if (!dirty) setDraft(source);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcKey]);
  return [draft, (v) => (setDraft(v), setDirty(true)), dirty];
}

function SaveBar({ dirty, onSave, saved }: { dirty: boolean; onSave: () => void; saved: boolean }) {
  return (
    <div className="mt-6 flex items-center gap-3">
      <button className="btn" onClick={onSave} disabled={!dirty}>
        Save
      </button>
      {saved && <span className="text-sm text-olive">Saved.</span>}
    </div>
  );
}

function ProfileSection() {
  const profile = useProfile();
  const base = { name: profile.name, level: profile.level, targetLevel: profile.targetLevel, goals: profile.goals, dailyMinutes: profile.dailyMinutes };
  const [d, setD, dirty] = useDraft(base);
  const [saved, setSaved] = useState(false);
  return (
    <Section title="Profilo" eyebrow="Profile">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Name">
          <input className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="Optional" />
        </Field>
        <Field label="Daily study goal (minutes)">
          <input className="input" type="number" min={5} max={300} value={d.dailyMinutes} onChange={(e) => setD({ ...d, dailyMinutes: clamp(+e.target.value, 5, 300) })} />
        </Field>
        <Field label="Current level" hint="Controls the difficulty of AI-generated content and recommendations.">
          <select className="input" value={d.level} onChange={(e) => setD({ ...d, level: e.target.value as CEFR })}>
            {CEFR_LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </Field>
        <Field label="Target level">
          <select className="input" value={d.targetLevel} onChange={(e) => setD({ ...d, targetLevel: e.target.value as CEFR })}>
            {CEFR_LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </Field>
        <div className="md:col-span-2">
          <Field label="Learning goals">
            <textarea className="input min-h-20" value={d.goals} onChange={(e) => setD({ ...d, goals: e.target.value })} />
          </Field>
        </div>
      </div>
      <p className="mt-4 text-sm text-ink-3">
        {profile.placement ? (
          <>
            Placement test on {new Date(profile.placement.date).toLocaleDateString()}: <LevelTag level={profile.placement.level} /> ·{" "}
          </>
        ) : null}
        <Link className="link" to="/placement">
          {profile.placement ? "Retake the placement test" : "Take the optional placement test"}
        </Link>
      </p>
      <SaveBar
        dirty={dirty}
        saved={saved && !dirty}
        onSave={async () => {
          await saveProfile(d);
          setSaved(true);
          setD(d);
          setTimeout(() => setSaved(false), 2500);
        }}
      />
    </Section>
  );
}

function clamp(n: number, lo: number, hi: number): number {
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : lo;
}

function ScheduleSection() {
  const profile = useProfile();
  const base: Pick<Profile, "schedule" | "topicGoals" | "maxReviewsPerDay" | "vocabPreferences"> = {
    schedule: profile.schedule,
    topicGoals: profile.topicGoals,
    maxReviewsPerDay: profile.maxReviewsPerDay,
    vocabPreferences: profile.vocabPreferences,
  };
  const [d, setD, dirty] = useDraft(base);
  const [saved, setSaved] = useState(false);
  const scheduleTotal = SKILLS.reduce((a, s) => a + (d.schedule[s] ?? 0), 0);
  const newPerDay = Object.values(d.topicGoals).reduce((a, b) => a + b, 0);

  return (
    <div id="schedule">
      <Section title="Piano di studio" eyebrow="Study plan">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 font-serif text-lg">Minutes per day by skill</h3>
            <p className="mb-4 text-sm text-ink-3">Used by the daily plan on the dashboard. 0 = skip this skill.</p>
            <ul className="space-y-2">
              {SKILLS.map((s) => (
                <li key={s} className="flex items-center gap-3">
                  <span className="flex-1 text-sm">{SKILL_LABELS[s]}</span>
                  <input className="input !w-24 text-right" type="number" min={0} max={180} value={d.schedule[s] ?? 0} onChange={(e) => setD({ ...d, schedule: { ...d.schedule, [s]: clamp(+e.target.value, 0, 180) } })} aria-label={`${SKILL_LABELS[s]} minutes`} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-ink-2">
              Total: {scheduleTotal} min/day {scheduleTotal !== profile.dailyMinutes && <span className="text-ink-3">(daily goal: {profile.dailyMinutes})</span>}
            </p>
            <button className="btn-ghost btn-sm mt-3" onClick={() => setD({ ...d, schedule: { ...DEFAULT_SCHEDULE } })}>
              Restore defaults
            </button>

            <h3 className="mb-3 mt-10 font-serif text-lg">Flashcards</h3>
            <Field label="Maximum reviews per day" hint="When due reviews approach this limit, fewer new words are introduced so the workload stays manageable.">
              <input className="input" type="number" min={10} max={1000} value={d.maxReviewsPerDay} onChange={(e) => setD({ ...d, maxReviewsPerDay: clamp(+e.target.value, 10, 1000) })} />
            </Field>
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={d.vocabPreferences.showExampleFirst} onChange={(e) => setD({ ...d, vocabPreferences: { ...d.vocabPreferences, showExampleFirst: e.target.checked } })} />
              Show the example sentence on the front of the card
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={d.vocabPreferences.autoPlayAudio} onChange={(e) => setD({ ...d, vocabPreferences: { ...d.vocabPreferences, autoPlayAudio: e.target.checked } })} />
              Play pronunciation automatically when a card appears
            </label>
          </div>
          <div>
            <h3 className="mb-3 font-serif text-lg">New words per day by topic</h3>
            <p className="mb-4 text-sm text-ink-3">Total: {newPerDay} new words/day. Topics at 0 are paused (their learned words are still reviewed).</p>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {TOPICS.map((t) => (
                <li key={t.id} className="flex items-center gap-3">
                  <span className="flex-1 truncate text-sm" title={t.nameIt}>
                    {t.name}
                  </span>
                  <input className="input !w-20 text-right" type="number" min={0} max={50} value={d.topicGoals[t.id] ?? 0} onChange={(e) => setD({ ...d, topicGoals: { ...d.topicGoals, [t.id]: clamp(+e.target.value, 0, 50) } })} aria-label={`${t.name} new words per day`} />
                </li>
              ))}
            </ul>
            <button className="btn-ghost btn-sm mt-3" onClick={() => setD({ ...d, topicGoals: defaultTopicGoals() })}>
              Restore defaults
            </button>
          </div>
        </div>
        <SaveBar
          dirty={dirty}
          saved={saved && !dirty}
          onSave={async () => {
            await saveProfile(d);
            setSaved(true);
            setD(d);
            setTimeout(() => setSaved(false), 2500);
          }}
        />
      </Section>
    </div>
  );
}

function AISection() {
  const s = useSettings();
  const [health, setHealth] = useState<Awaited<ReturnType<typeof checkHealth>> | null>(null);
  const [checking, setChecking] = useState(false);
  const usage = getAIUsageToday();

  async function test() {
    setChecking(true);
    setHealth(await checkHealth());
    setChecking(false);
  }

  return (
    <Section title="Tutor IA" eyebrow="AI connection">
      <p className="mb-5 max-w-3xl text-sm text-ink-2">
        AI features call your own Cloudflare Worker, which holds the Anthropic API key as a server-side secret. The browser never sees that key. The optional access passphrase below is a separate value you choose (<code>APP_ACCESS_TOKEN</code> on the Worker) so that strangers cannot use your Worker.
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={s.aiEnabled} onChange={(e) => updateSettings({ aiEnabled: e.target.checked })} />
          Enable AI features
        </label>
        <Field label="Worker URL" hint={`Leave empty to use ${import.meta.env.VITE_AI_ENDPOINT ? "the build default" : "the same origin (/api, proxied in development)"}. Currently: ${aiBaseUrl() || "(same origin)"}`}>
          <input className="input" value={s.aiEndpoint} onChange={(e) => updateSettings({ aiEndpoint: e.target.value.trim() })} placeholder="https://italiano-ai.<you>.workers.dev" spellCheck={false} />
        </Field>
        <Field label="Access passphrase" hint="Stored only in this browser and never included in backups. Not your Anthropic key.">
          <input className="input" type="password" value={s.aiToken} onChange={(e) => updateSettings({ aiToken: e.target.value })} autoComplete="off" />
        </Field>
        <Field label="Daily request limit (this browser)" hint={`Used today: ${usage}. The Worker also enforces its own limit.`}>
          <input className="input" type="number" min={1} max={1000} value={s.aiDailyLimit} onChange={(e) => updateSettings({ aiDailyLimit: clamp(+e.target.value, 1, 1000) })} />
        </Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" checked={s.showTranslationsInChat} onChange={(e) => updateSettings({ showTranslationsInChat: e.target.checked })} />
          Show Spanish translations in conversations by default
        </label>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button className="btn-ghost" onClick={test} disabled={checking}>
          {checking ? <Spinner /> : <Activity className="h-4 w-4" />} Test connection
        </button>
        {health &&
          (health.ok && health.aiConfigured ? (
            <span className="text-sm text-olive">
              Connected · model {health.model}
              {health.tokenRequired ? " · passphrase required" : ""}
            </span>
          ) : (
            <span className="text-sm text-wine">{health.message ?? (health.ok ? "The Worker is running but no API key is configured." : "Not reachable.")}</span>
          ))}
      </div>
    </Section>
  );
}

function AppearanceAudioSection() {
  const s = useSettings();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    void loadVoices().then(() => setVoices(italianVoices()));
  }, []);

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <Section title="Aspetto" eyebrow="Appearance">
        <div className="space-y-5">
          <Field label="Theme">
            <select className="input" value={s.theme} onChange={(e) => updateSettings({ theme: e.target.value as typeof s.theme })}>
              <option value="system">Follow system</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </Field>
          <Field label={`Reading text size: ${s.readingSize.toFixed(2)} rem`}>
            <input type="range" min={1} max={1.75} step={0.05} value={s.readingSize} onChange={(e) => updateSettings({ readingSize: +e.target.value })} className="w-full accent-[var(--c-wine)]" />
          </Field>
          <p className="prose-it" style={{ fontSize: `${s.readingSize}rem` }}>
            La mattina, Giulia beve un caffè al bar sotto casa.
          </p>
        </div>
      </Section>
      <Section title="Audio" eyebrow="Speech">
        {!ttsSupported() ? (
          <Notice tone="error">This browser does not support speech synthesis.</Notice>
        ) : (
          <div className="space-y-5">
            <Field label="Italian voice" hint={voices.length ? `${voices.length} Italian voice(s) on this device.` : "No Italian voice found — the browser default will be used. Install an Italian voice in your operating system for better pronunciation."}>
              <select className="input" value={s.voiceURI} onChange={(e) => updateSettings({ voiceURI: e.target.value })}>
                <option value="">Automatic</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} {v.localService ? "" : "(online)"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Default speed: ${s.ttsRate.toFixed(2)}×`}>
              <input type="range" min={0.5} max={1.5} step={0.05} value={s.ttsRate} onChange={(e) => updateSettings({ ttsRate: +e.target.value })} className="w-full accent-[var(--c-wine)]" />
            </Field>
            <button className="btn-ghost btn-sm" onClick={() => void speak("Ciao! Questa è la voce che userai per ascoltare l'italiano.")}>
              <Volume2 className="h-3.5 w-3.5" /> Test voice
            </button>
          </div>
        )}
      </Section>
    </div>
  );
}

function DataSection() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [keepCustom, setKeepCustom] = useState(true);
  const [confirmText, setConfirmText] = useState("");
  const [pendingImport, setPendingImport] = useState<unknown>(null);

  async function doExport() {
    setBusy(true);
    try {
      downloadJSON(await exportBackup(), `italiano-backup-${dayKey(Date.now())}.json`);
      setMsg({ tone: "success", text: "Backup downloaded." });
    } catch (e) {
      setMsg({ tone: "error", text: `Export failed: ${(e as Error).message}` });
    } finally {
      setBusy(false);
    }
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    try {
      setPendingImport(JSON.parse(await f.text()));
    } catch {
      setMsg({ tone: "error", text: "That file is not valid JSON." });
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  async function confirmImport() {
    setBusy(true);
    try {
      const r = await importBackup(pendingImport);
      setMsg({ tone: "success", text: `Backup restored: ${r.rows} records.` });
    } catch (e) {
      setMsg({ tone: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
      setPendingImport(null);
    }
  }

  return (
    <Section title="Dati" eyebrow="Backup and data">
      <p className="mb-5 max-w-3xl text-sm text-ink-2">
        Your progress lives in this browser's storage (IndexedDB). Clearing site data or switching browsers loses it, so download a backup now and then. Backups contain your progress, words, texts and settings, but never the AI passphrase.
      </p>
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={doExport} disabled={busy}>
          <Download className="h-4 w-4" /> Download backup
        </button>
        <button className="btn-ghost" onClick={() => fileRef.current?.click()} disabled={busy}>
          <Upload className="h-4 w-4" /> Restore from backup
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <button className="btn-ghost !text-wine" onClick={() => setResetOpen(true)}>
          <RotateCcw className="h-4 w-4" /> Reset progress
        </button>
      </div>
      {msg && (
        <div className="mt-5">
          <Notice tone={msg.tone} onClose={() => setMsg(null)}>
            {msg.text}
          </Notice>
        </div>
      )}

      <Modal open={pendingImport != null} onClose={() => setPendingImport(null)} title="Restore backup?">
        <p className="text-sm text-ink-2">Restoring replaces all current progress, words and history in this browser with the contents of the file. This cannot be undone — download a backup of the current state first if you might need it.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => setPendingImport(null)}>
            Cancel
          </button>
          <button className="btn" onClick={confirmImport} disabled={busy}>
            Replace and restore
          </button>
        </div>
      </Modal>

      <Modal
        open={resetOpen}
        onClose={() => {
          setResetOpen(false);
          setConfirmText("");
        }}
        title="Reset progress"
      >
        <p className="text-sm text-ink-2">This permanently deletes your flashcard progress, quiz results, writing, conversations, notes and study history from this browser. Your profile and settings are kept.</p>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={keepCustom} onChange={(e) => setKeepCustom(e.target.checked)} />
          Keep my own words and AI-generated texts, lessons and dialogues
        </label>
        <Field label='Type "reset" to confirm'>
          <input className="input mt-1" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
        </Field>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => setResetOpen(false)}>
            Cancel
          </button>
          <button
            className="btn !bg-wine"
            disabled={confirmText.trim().toLowerCase() !== "reset" || busy}
            onClick={async () => {
              setBusy(true);
              await resetProgress({ keepCustomContent: keepCustom });
              setBusy(false);
              setResetOpen(false);
              setConfirmText("");
              setMsg({ tone: "success", text: "Progress has been reset." });
            }}
          >
            Delete progress
          </button>
        </div>
      </Modal>
    </Section>
  );
}
