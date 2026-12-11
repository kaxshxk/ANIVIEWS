import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { DarkModeSpidersCanvas } from "@/components/DarkModeSpidersCanvas";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { CustomerSupportButton } from "@/components/CustomerSupportButton";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AniViews — Modern Social Anime Tracking & Diary",
  description:
    "An elevated social anime tracking platform. Visual timeline, half-star logs, episode micro-reviews, threaded discussions, and custom collections.",
  keywords: ["anime", "diary", "letterboxd", "anilist", "reviews", "aniviews"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark h-full antialiased selection:bg-[#00E054] selection:text-black ${montserrat.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('aniviews-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${montserrat.className} min-h-full flex flex-col bg-[#14181C] text-[#FFFFFF] pb-16 md:pb-0 relative transition-colors duration-300`}>
        {/* Procedural 35mm Film Grain & Screen Tone Texture Overlay */}
        {/* Light Mode: Small Birds Flying in a Circle */}
        <div aria-hidden="true" className="koma-birds-layer pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none">
          {[
            { top: "18%", left: "16%", radius: "65px", duration: "16s", delay: "0s" },
            { top: "18%", left: "16%", radius: "95px", duration: "22s", delay: "-6s" },
            { top: "28%", left: "78%", radius: "75px", duration: "19s", delay: "-3s" },
            { top: "28%", left: "78%", radius: "110px", duration: "25s", delay: "-11s" },
            { top: "68%", left: "26%", radius: "60px", duration: "17s", delay: "-8s" },
            { top: "64%", left: "72%", radius: "85px", duration: "21s", delay: "-14s" },
          ].map((bird, i) => (
            <div
              key={i}
              className="absolute"
              style={{ top: bird.top, left: bird.left }}
            >
              <svg
                viewBox="0 0 24 12"
                fill="none"
                className="w-4 h-2.5 text-[#14181C]/40 animate-koma-orbit"
                style={{
                  ["--orbit-radius" as string]: bird.radius,
                  ["--orbit-duration" as string]: bird.duration,
                  animationDelay: bird.delay,
                }}
              >
                <path
                  d="M1 8C4.5 3 8.5 3 12 7.5C15.5 3 19.5 3 23 8"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          ))}
        </div>

        {/* Dark Mode: Interactive Spider Constellation Canvas */}
        <DarkModeSpidersCanvas />

        <Navbar />
        <main className="flex-1 relative z-10">{children}</main>

        {/* Editorial Archival Footer */}
        <footer className="aniviews-footer py-8 px-4 text-xs text-[#9AB0C2] relative z-10">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <div className="flex items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/main-logo.png" alt="ANIVIEWS Logo" className="h-24 w-auto object-contain" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/text.png" alt="ANIVIEWS" className="h-12 w-auto object-contain -ml-2.5" />
                <span className="ml-2.5 text-[10px] font-mono text-[#9AB0C2]">ARCHIVE</span>
              </div>
              <span className="text-[#677B8C]">•</span>
              <span className="text-[#9AB0C2]">Visual Anime Diary & Editorial Ledger</span>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-mono text-[#9AB0C2]">
              <span>DATA: ANILIST GRAPHQL</span>
              <span>•</span>
              <a
                href="https://anilist.co"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#00E054] transition-colors"
              >
                PUBLIC API
              </a>
              <span>•</span>
              <CustomerSupportButton />
            </div>
          </div>
        </footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
