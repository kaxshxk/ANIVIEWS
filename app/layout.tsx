import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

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

        {/* Dark Mode: Shooting Stars (Grok-style) */}
        <div aria-hidden="true" className="koma-stars-layer pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none">
          {[
            { top: "8%", left: "78%", duration: "5.5s", delay: "0s" },
            { top: "14%", left: "42%", duration: "7s", delay: "2.2s" },
            { top: "26%", left: "92%", duration: "6.2s", delay: "4.1s" },
            { top: "42%", left: "65%", duration: "8s", delay: "1.3s" },
            { top: "12%", left: "22%", duration: "6.8s", delay: "5.4s" },
            { top: "55%", left: "88%", duration: "7.5s", delay: "3.3s" },
          ].map((star, i) => (
            <div
              key={i}
              className="absolute w-28 h-[1.5px] bg-gradient-to-r from-white via-[#ABE0FD]/70 to-transparent opacity-0 animate-koma-shooting-star"
              style={{
                top: star.top,
                left: star.left,
                ["--star-duration" as string]: star.duration,
                animationDelay: star.delay,
              }}
            />
          ))}
        </div>

        <Navbar />
        <main className="flex-1">{children}</main>

        {/* Editorial Archival Footer */}
        <footer className="border-t border-[#2C3640] bg-[#101418] py-12 px-4 text-xs text-[#9AB0C2] relative z-10">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-[#00E054] shadow-[0_0_8px_#00E054]" />
              <div className="flex items-baseline gap-1.5">
                <span className="font-black tracking-widest text-white uppercase text-sm">ANIVIEWS</span>
                <span className="text-[10px] font-mono text-[#9AB0C2]">ARCHIVE</span>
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
              <span className="text-[#00E054] font-semibold">[ ONLINE ]</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
