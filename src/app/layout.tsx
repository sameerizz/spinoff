import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { site } from "@/config/site";
import "./globals.css";

// Fonts are linked rather than fetched at build time: a Google Fonts hiccup
// should never be able to fail a deploy.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} - ${site.tagline}`,
    template: `%s - ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: `${site.name} - ${site.tagline}`,
    description: site.subline,
    type: "website",
    url: site.url,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} - ${site.tagline}`,
    description: site.subline,
    creator: site.credit.handle,
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <Toaster
          position="bottom-center"
          gap={8}
          offset={18}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "floating-pill flex items-center gap-2.5 rounded-full px-4 py-2.5 text-[13px] font-medium text-ink",
            },
          }}
        />
      </body>
    </html>
  );
}
