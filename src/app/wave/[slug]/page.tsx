import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { WaveClient } from "@/components/wave/WaveClient";
import { getAllWaves } from "@/lib/waves";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === slug);
  if (!wave) return { title: "Wave not found" };
  const title = `${wave.title} - ${site.name}`;
  const ogUrl = `${site.url}/api/og?wave=${wave.slug}`;
  return {
    title,
    description: wave.blurb,
    openGraph: { title, description: wave.blurb, images: [{ url: ogUrl, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description: wave.blurb, images: [ogUrl] },
  };
}

export default async function WavePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === slug);
  if (!wave) notFound();
  return (
    <WaveClient
      wave={wave}
      waves={waves.map((item) => ({ slug: item.slug, number: item.number, subject: item.subject }))}
    />
  );
}
