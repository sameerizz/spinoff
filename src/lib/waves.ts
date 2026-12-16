import { seedWaves } from "@/lib/data/wave-01";
import { allVouches, clearVouch, incrementVouch } from "@/lib/counters";
import { readDoc, writeDoc } from "@/lib/store";
import type { AppEntry, Submission, Wave } from "@/lib/types";

const WAVES_KEY = "waves";
const SUBS_KEY = "submissions";

function vouchesKey(slug: string): string {
  return `vouches-${slug}`;
}

/** All waves, with stored edits applied and vouch counts merged in. */
export async function getAllWaves(): Promise<Wave[]> {
  const stored = await readDoc<Wave[]>(WAVES_KEY);
  const base = stored && stored.length > 0 ? stored : seedWaves;
  const waves = await Promise.all(base.map((wave) => withVouches(wave)));
  return waves.sort((a, b) => a.number - b.number);
}

export async function getWave(slug: string): Promise<Wave | null> {
  const waves = await getAllWaves();
  return waves.find((w) => w.slug === slug) ?? null;
}

async function withVouches(wave: Wave): Promise<Wave> {
  // D1 first: one consistent row per app. KV deltas remain as a fallback for
  // environments without the binding.
  const d1 = await allVouches(wave.slug, [wave.original.id, ...wave.apps.map((app) => app.id)]);
  const extra =
    d1 ?? ((await readDoc<Record<string, number>>(vouchesKey(wave.slug))) ?? {});
  const apply = (app: AppEntry): AppEntry =>
    extra[app.id] ? { ...app, vouches: app.vouches + extra[app.id]! } : app;
  return { ...wave, original: apply(wave.original), apps: wave.apps.map(apply) };
}

/** Persist a wave (admin edits, new waves, health updates). */
export async function saveWave(wave: Wave): Promise<boolean> {
  const waves = await getAllWaves();
  const index = waves.findIndex((w) => w.slug === wave.slug);
  if (index >= 0) waves[index] = wave;
  else waves.push(wave);
  return writeDoc(
    WAVES_KEY,
    waves.map((w) => ({ ...w, apps: w.apps })),
  );
}

export async function addVouch(
  slug: string,
  appId: string,
): Promise<{ count: number; persisted: boolean }> {
  const increment = await incrementVouch(slug, appId);
  if (increment !== null) {
    const seedApp = seedWaves
      .find((wave) => wave.slug === slug)
      ?.apps.find((app) => app.id === appId);
    return { count: (seedApp?.vouches ?? 0) + increment, persisted: true };
  }

  const key = vouchesKey(slug);
  const current = (await readDoc<Record<string, number>>(key)) ?? {};
  const next = (current[appId] ?? 0) + 1;
  current[appId] = next;
  const persisted = await writeDoc(key, current);
  return { count: persisted ? next : current[appId] ?? 0, persisted };
}

/**
 * Drop every stored vouch for one app so the seed count comes back. Works on
 * both backends: D1 row deleted, and any legacy KV delta removed.
 */
export async function setVouchDelta(slug: string, appId: string, delta: number): Promise<boolean> {
  const key = vouchesKey(slug);
  const current = (await readDoc<Record<string, number>>(key)) ?? {};
  if (delta <= 0) delete current[appId];
  else current[appId] = delta;
  await writeDoc(key, current);
  if (delta <= 0) await clearVouch(slug, appId);
  return true;
}

export async function getSubmissions(): Promise<Submission[]> {
  return (await readDoc<Submission[]>(SUBS_KEY)) ?? [];
}

export async function saveSubmissions(submissions: Submission[]): Promise<boolean> {
  return writeDoc(SUBS_KEY, submissions);
}

export async function addSubmission(submission: Submission): Promise<boolean> {
  const all = await getSubmissions();
  all.unshift(submission);
  return saveSubmissions(all.slice(0, 500));
}
