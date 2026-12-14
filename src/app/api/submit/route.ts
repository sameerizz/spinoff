import { NextResponse } from "next/server";
import { addSubmission } from "@/lib/waves";
import { safeUrl } from "@/lib/metadata";
import type { BranchKey, Submission } from "@/lib/types";

export const dynamic = "force-dynamic";

const BRANCH_KEYS: BranchKey[] = ["watch", "play", "vibe", "niche"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const url = typeof body.url === "string" ? body.url : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const twist = typeof body.twist === "string" ? body.twist.trim() : "";
    const branch = BRANCH_KEYS.includes(body.branch as BranchKey) ? (body.branch as BranchKey) : "vibe";

    if (!safeUrl(url) || !name || !twist) {
      return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
    }

    const submission: Submission = {
      id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      url,
      postUrl: typeof body.postUrl === "string" && body.postUrl.trim() ? body.postUrl.trim() : null,
      name: name.slice(0, 60),
      creatorHandle:
        typeof body.creatorHandle === "string" && body.creatorHandle.trim()
          ? body.creatorHandle.trim().replace(/^@/, "").slice(0, 30)
          : null,
      branch,
      twist: twist.slice(0, 140),
      submittedAt: new Date().toISOString(),
      waveSlug: typeof body.waveSlug === "string" ? body.waveSlug : "twostrangers",
      status: "pending",
    };

    const saved = await addSubmission(submission);
    if (!saved) {
      return NextResponse.json({ ok: false, error: "storage_unavailable" }, { status: 503 });
    }
    return NextResponse.json({ ok: true, id: submission.id });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
