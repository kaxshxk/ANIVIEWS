"use client";

import React, { useEffect, useState } from "react";

const THEME_STORAGE_KEY = "aniviews-theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  const applyTheme = (nextTheme: "dark" | "light") => {
    const root = document.documentElement;
    if (nextTheme === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
      root.style.colorScheme = "light";
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    }
  };

  useEffect(() => {
    const isLightActive = document.documentElement.classList.contains("light");
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const initialTheme: "dark" | "light" =
      isLightActive || saved === "light" ? "light" : "dark";

    applyTheme(initialTheme);
    const id = requestAnimationFrame(() => {
      setMounted(true);
      setTheme(initialTheme);
    });

    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
        setTheme(e.newValue);
        applyTheme(e.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  };

  const isLight = mounted ? theme === "light" : false;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
      title={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
      onClick={toggleTheme}
      className={`relative inline-flex items-center w-[66px] h-[32px] rounded-full p-[3px] overflow-hidden cursor-pointer shrink-0 transition-all duration-500 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E054] ${
        isLight
          ? "bg-gradient-to-r from-[#4BA3E3] via-[#3A94D8] to-[#2B82C9] border border-[#2472B3]/40 shadow-[inset_0_2px_5px_rgba(0,0,0,0.2)]"
          : "bg-gradient-to-r from-[#0B111A] via-[#131C29] to-[#222B38] border border-white/15 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]"
      }`}
    >
      {/* Day Mode Concentric Sky Rays & Fluffy Clouds */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none transition-all duration-500 ease-in-out ${
          isLight ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        {/* Concentric translucent sky arcs */}
        <svg
          viewBox="0 0 66 32"
          className="absolute inset-0 w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="16" cy="16" r="16" fill="white" fillOpacity="0.14" />
          <circle cx="16" cy="16" r="24" fill="white" fillOpacity="0.1" />
          <circle cx="16" cy="16" r="32" fill="white" fillOpacity="0.07" />
          {/* Soft back cloud layer */}
          <path
            d="M18 32C18 27.5 21.8 24 26.2 24C27.5 24 28.7 24.3 29.8 24.8C31.3 21.8 34.5 19.8 38.2 19.8C41.2 19.8 43.9 21.1 45.7 23.2C47.2 21.5 49.4 20.4 51.9 20.4C56.4 20.4 60 23.9 60 28.3V32H18Z"
            fill="white"
            fillOpacity="0.45"
          />
          {/* Crisp front cloud layer */}
          <path
            d="M22 32C22 28.8 24.7 26.2 28 26.2C29.1 26.2 30.1 26.5 31 27C32.4 24.4 35.1 22.6 38.3 22.6C41.2 22.6 43.7 24.1 45.2 26.3C46.8 23.2 50 21 53.8 21C59.2 21 63.6 25.3 63.6 30.6V32H22Z"
            fill="#F4F8FB"
          />
        </svg>
      </div>

      {/* Night Mode Concentric Arcs & Sparkle Stars */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none transition-all duration-500 ease-in-out ${
          isLight ? "opacity-0 -translate-y-2" : "opacity-100 translate-y-0"
        }`}
      >
        <svg
          viewBox="0 0 66 32"
          className="absolute inset-0 w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="50" cy="16" r="16" fill="white" fillOpacity="0.09" />
          <circle cx="50" cy="16" r="24" fill="white" fillOpacity="0.06" />
          <circle cx="50" cy="16" r="32" fill="white" fillOpacity="0.04" />
          {/* 4-point sparkle stars */}
          <path
            d="M12 7L12.9 9.6L15.5 10.5L12.9 11.4L12 14L11.1 11.4L8.5 10.5L11.1 9.6L12 7Z"
            fill="#E2E8F0"
          />
          <path
            d="M23 13L23.5 14.5L25 15L23.5 15.5L23 17L22.5 15.5L21 15L22.5 14.5L23 13Z"
            fill="#CBD5E1"
          />
          <path
            d="M15 21L15.6 22.6L17.2 23.2L15.6 23.8L15 25.4L14.4 23.8L12.8 23.2L14.4 22.6L15 21Z"
            fill="#94A3B8"
          />
          <path
            d="M31 7.5L31.5 9L33 9.5L31.5 10L31 11.5L30.5 10L29 9.5L30.5 9L31 7.5Z"
            fill="#E2E8F0"
          />
          <circle cx="26" cy="24" r="0.9" fill="#94A3B8" />
        </svg>
      </div>

      {/* Sliding Sun / Moon Thumb */}
      <span
        className={`relative z-10 flex items-center justify-center w-[26px] h-[26px] rounded-full transition-transform duration-500 ease-in-out ${
          isLight
            ? "translate-x-0 bg-gradient-to-br from-[#FFE44D] via-[#FFD000] to-[#F5B000] shadow-[0_2px_6px_rgba(0,0,0,0.3),inset_0_1.5px_2px_rgba(255,255,255,0.65)]"
            : "translate-x-[34px] bg-gradient-to-br from-[#C4C9D0] via-[#A3AAB3] to-[#7D8590] shadow-[0_2px_6px_rgba(0,0,0,0.55),inset_0_1.5px_2px_rgba(255,255,255,0.45)]"
        }`}
      >
        {/* Moon Craters (visible in Dark Mode) */}
        <span
          className={`absolute inset-0 transition-opacity duration-300 ${
            isLight ? "opacity-0" : "opacity-100"
          }`}
        >
          <span className="absolute top-[5px] right-[6px] w-[6px] h-[6px] rounded-full bg-[#68707A] shadow-[inset_0_1px_1px_rgba(0,0,0,0.35)]" />
          <span className="absolute bottom-[5px] left-[6px] w-[5px] h-[5px] rounded-full bg-[#68707A] shadow-[inset_0_1px_1px_rgba(0,0,0,0.35)]" />
          <span className="absolute top-[11px] left-[5px] w-[3px] h-[3px] rounded-full bg-[#5D646E]" />
        </span>
      </span>
    </button>
  );
}
