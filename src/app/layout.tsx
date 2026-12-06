import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Silkscreen } from "next/font/google";
import "./globals.css";

const silkscreen = Silkscreen({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-pixel",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: "Bare Metal · the daily teardown",
  description: "7 prompts a day. Rarer answers sink deeper.",
  openGraph: {
    title: "Bare Metal · the daily teardown",
    description: "7 prompts a day. Rarer answers sink deeper.",
    images: [
      {
        url: "/assets/share-card.svg",
        width: 1200,
        height: 630,
        alt: "Bare Metal share card",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#050a14",
};

const CRITICAL_TITLE_CSS = `
html,body{background:#050a14;color:#e8f4ff;margin:0;min-height:100%;}
.bm-hero-sky{background:linear-gradient(to bottom,#bfe3ff 0%,#96c8f3 60%,#7fb3e6 100%);}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${silkscreen.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <style
          id="bm-critical-css"
          dangerouslySetInnerHTML={{ __html: CRITICAL_TITLE_CSS }}
        />
      </head>
      <body className="bg-bm-bg text-bm-white antialiased selection:bg-bm-cyan selection:text-bm-bg">
        {children}
      </body>
    </html>
  );
}
