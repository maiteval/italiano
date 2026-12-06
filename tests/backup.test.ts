import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/database/db";
import { exportBackup, importBackup, resetProgress } from "@/services/backup";
import { ensureProfile } from "@/services/profile";
import { getSettings, updateSettings } from "@/services/settings";
import { newCard } from "@/services/srs";

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe("backup", () => {
  it("round-trips learning data and never exports the AI passphrase", async () => {
    await ensureProfile();
    await db.cards.put(newCard("food-pane", Date.now()));
    await db.notes.put({ key: "lesson:x", text: "ciao", updatedAt: 1 });
    updateSettings({ aiToken: "my-secret", ttsRate: 0.8 });

    const file = await exportBackup();
    expect(JSON.stringify(file)).not.toContain("my-secret");
    expect(file.tables.cards).toHaveLength(1);

    await db.cards.clear();
    await db.notes.clear();
    const res = await importBackup(JSON.parse(JSON.stringify(file)));
    expect(res.rows).toBeGreaterThanOrEqual(3);
    expect(await db.cards.count()).toBe(1);
    expect((await db.notes.get("lesson:x"))?.text).toBe("ciao");
    // Importing keeps the passphrase already set in this browser.
    expect(getSettings().aiToken).toBe("my-secret");
  });

  it("rejects files that are not backups", async () => {
    await expect(importBackup({ hello: 1 })).rejects.toThrow(/not an Italiano backup/);
    await expect(importBackup({ format: "italiano-backup", version: 99, tables: {} })).rejects.toThrow(/newer version/);
  });

  it("reset clears progress but can keep custom words", async () => {
    await ensureProfile();
    await db.cards.put(newCard("w", Date.now()));
    await db.customWords.put({ id: "c1", it: "gatto", es: "gato", pos: "noun", topic: "nature", level: "A1", gender: "m", example: { it: "", es: "" }, custom: true });
    await resetProgress({ keepCustomContent: true });
    expect(await db.cards.count()).toBe(0);
    expect(await db.customWords.count()).toBe(1);
    expect(await db.profile.count()).toBe(1);
  });
});
