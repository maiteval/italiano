import { db, TABLES } from "@/database/db";
import { getSettings, replaceSettings } from "./settings";

const FORMAT = "italiano-backup";
const VERSION = 1;

export interface BackupFile {
  format: typeof FORMAT;
  version: number;
  exportedAt: string;
  settings: ReturnType<typeof getSettings>;
  tables: Record<string, unknown[]>;
}

export async function exportBackup(): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {};
  for (const name of TABLES) tables[name] = await db.table(name).toArray();
  // The AI passphrase is personal; leave it out of backup files.
  const settings = { ...getSettings(), aiToken: "" };
  return { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), settings, tables };
}

export function downloadJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Restores a backup, replacing all current learning data. Throws on an invalid file. */
export async function importBackup(file: unknown): Promise<{ tables: number; rows: number }> {
  const f = file as Partial<BackupFile>;
  if (!f || f.format !== FORMAT || typeof f.version !== "number" || typeof f.tables !== "object" || !f.tables) {
    throw new Error("This file is not an Italiano backup.");
  }
  if (f.version > VERSION) throw new Error("This backup was created by a newer version of the app.");
  let rows = 0;
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const name of TABLES) {
      const data = f.tables![name];
      await db.table(name).clear();
      if (Array.isArray(data) && data.length) {
        await db.table(name).bulkPut(data);
        rows += data.length;
      }
    }
  });
  if (f.settings) replaceSettings({ ...f.settings, aiToken: getSettings().aiToken });
  return { tables: TABLES.length, rows };
}

/** Clears all learning progress. Keeps interface settings. */
export async function resetProgress(opts: { keepCustomContent: boolean }): Promise<void> {
  const keep = opts.keepCustomContent ? ["customWords", "generatedReadings", "generatedLessons", "generatedListening", "profile"] : ["profile"];
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const name of TABLES) if (!keep.includes(name)) await db.table(name).clear();
  });
  await db.profile.update("me", { placement: undefined });
}
