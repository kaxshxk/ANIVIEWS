import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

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
    <html lang="en" className="dark h-full antialiased selection:bg-[#00E054] selection:text-black" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('aniviews-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#14181C] text-[#FFFFFF] pb-16 md:pb-0 relative transition-colors duration-300">
        {/* Procedural 35mm Film Grain & Screen Tone Texture Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 opacity-[0.025] mix-blend-screen bg-repeat select-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Ambient Top Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-48 bg-gradient-to-b from-[#00E054]/5 via-transparent to-transparent blur-3xl -z-10"
        />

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
