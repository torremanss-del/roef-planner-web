"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { runClock } from "@/lib/player.ts";
import { store } from "@/lib/store.ts";
import { usePlayer } from "./hooks";
import { Icon } from "./Icon";
import { Player } from "./Player";
import { SoundButtons } from "./SoundButtons";

const PAGES = [["/", "Today"], ["/poses/", "Poses"], ["/build/", "Build"], ["/plan/", "Plan"], ["/progress/", "Progress"]];

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  store.set({ theme });
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { status, small } = usePlayer();
  const covered = status !== "idle" && !small;

  useEffect(runClock, []);

  return (
    <>
      <div className="app" inert={covered}>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link className="brand" href="/">Yoga Planner</Link>
          <nav className="tabs" aria-label="Pages">
            {PAGES.map(([href, label]) => {
              const here = href === "/" ? path === "/" : path.startsWith(href.slice(0, -1));
              return <Link key={href} href={href} aria-current={here ? "page" : undefined}>{label}</Link>;
            })}
          </nav>
          <div className="tools">
            <SoundButtons />
            <button className="round" onClick={toggleTheme} title="Light or dark">
              <Icon name="sun" /><span className="sr">Switch between light and dark</span>
            </button>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="foot">
          <p>General guidance, not medical advice. Stop if something hurts, and ask a professional about injuries or pregnancy.</p>
          <p>Your data stays in this browser.</p>
        </footer>
      </div>
      <Player />
    </>
  );
}
