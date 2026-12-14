import { WaveClient } from "@/components/wave/WaveClient";
import { getAllWaves } from "@/lib/waves";
import { site } from "@/config/site";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${site.name} - ${site.tagline}`,
  description: site.description,
};

export default async function HomePage() {
  const waves = await getAllWaves();
  const wave = waves[0];
  if (!wave) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <h1 className="text-[20px] font-extrabold tracking-[-0.03em]">No waves yet</h1>
          <p className="mt-2 text-[13px] text-stone">Start one from the admin page.</p>
          <a href="/admin" className="mt-4 inline-block rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white">
            Open admin
          </a>
        </div>
      </main>
    );
  }
  return (
    <WaveClient
      wave={wave}
      waves={waves.map((item) => ({ slug: item.slug, number: item.number, subject: item.subject }))}
    />
  );
}
