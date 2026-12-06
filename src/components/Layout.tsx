import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { BarChart3, BookOpen, Ear, Feather, Home, Languages, Library, Menu, MessageCircle, Mic, Settings, Sparkles, X } from "lucide-react";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { setLastLocation } from "@/services/settings";
import { useProfile } from "@/hooks/useData";
import { TutorDrawer } from "./TutorDrawer";

export const NAV = [
  { to: "/", label: "Home", short: "Home", it: "Inizio", icon: Home, num: "" },
  { to: "/vocabulary", label: "Vocabulary", short: "Words", it: "Lessico", icon: Languages, num: "01" },
  { to: "/reading", label: "Reading", short: "Read", it: "Lettura", icon: Library, num: "02" },
  { to: "/grammar", label: "Grammar", short: "Grammar", it: "Grammatica", icon: BookOpen, num: "03" },
  { to: "/listening", label: "Listening", short: "Listen", it: "Ascolto", icon: Ear, num: "04" },
  { to: "/writing", label: "Writing", short: "Write", it: "Scrittura", icon: Feather, num: "05" },
  { to: "/speaking", label: "Speaking", short: "Speak", it: "Conversazione", icon: Mic, num: "06" },
];

const SECONDARY = [
  { to: "/tutor", label: "AI Tutor", icon: Sparkles },
  { to: "/progress", label: "Progress", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
];

const MODULE_LABEL: Record<string, string> = {
  vocabulary: "Vocabulary",
  reading: "Reading",
  grammar: "Grammar",
  listening: "Listening",
  writing: "Writing",
  speaking: "Speaking",
};

export function Layout() {
  useStudyTimer();
  const location = useLocation();
  const profile = useProfile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const readingMode = location.pathname.startsWith("/reading/") && new URLSearchParams(location.search).has("focus");

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
    const seg = location.pathname.split("/")[1];
    if (MODULE_LABEL[seg] && location.pathname.split("/").length > 2) {
      // Store deep module locations for "Continue where you left off"; the title is set by each page.
      const t = setTimeout(() => setLastLocation({ path: location.pathname + location.search, label: document.title.replace(/ · Italiano$/, ""), ts: Date.now() }), 600);
      return () => clearTimeout(t);
    }
  }, [location.pathname, location.search]);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 px-3 py-2 text-sm transition-colors ${isActive ? "bg-paper-2 text-ink" : "text-ink-2 hover:text-ink"}`;

  if (readingMode) {
    return (
      <div className="min-h-screen bg-paper">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-paper px-5 py-8 lg:flex">
        <NavLink to="/" className="mb-10 block px-3">
          <div className="font-serif text-3xl italic leading-none text-ink">Italiano</div>
          <div className="eyebrow mt-2">Quaderno personale · {profile.level}</div>
        </NavLink>
        <nav className="flex-1 space-y-0.5" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={linkCls}>
              <span className="w-6 font-serif text-xs italic text-ink-3 group-[.active]:text-wine">{n.num}</span>
              <span className="flex-1">{n.label}</span>
              <span className="font-serif text-xs italic text-ink-3">{n.it}</span>
            </NavLink>
          ))}
          <div className="rule !my-5" />
          {SECONDARY.map((n) => (
            <NavLink key={n.to} to={n.to} className={linkCls}>
              <n.icon className="h-4 w-4 text-ink-3" aria-hidden />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <p className="px-3 font-serif text-xs italic leading-relaxed text-ink-3">«Chi va piano va sano e va lontano.»</p>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
        <NavLink to="/" className="font-serif text-2xl italic">
          Italiano
        </NavLink>
        <button onClick={() => setMobileOpen((o) => !o)} className="p-2 text-ink-2" aria-label="Open menu" aria-expanded={mobileOpen}>
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {mobileOpen && (
        <nav className="fixed inset-x-0 top-[53px] z-30 border-b border-line bg-paper px-4 pb-4 shadow-sm lg:hidden" aria-label="Mobile">
          {[...NAV, ...SECONDARY].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={linkCls}>
              <n.icon className="h-4 w-4 text-ink-3" aria-hidden />
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}

      <main className="px-5 pb-28 pt-8 sm:px-8 lg:ml-64 lg:px-14 lg:pb-16 lg:pt-14">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom navigation: the six modules */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-paper/95 backdrop-blur lg:hidden" aria-label="Modules">
        {NAV.slice(1).map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[10px] ${isActive ? "text-wine" : "text-ink-3"}`}>
            <n.icon className="h-5 w-5" aria-hidden />
            {n.short}
          </NavLink>
        ))}
      </nav>

      {/* Tutor, reachable from every module */}
      {location.pathname !== "/tutor" && (
        <button
          onClick={() => setTutorOpen(true)}
          className="fixed bottom-20 right-5 z-30 inline-flex items-center gap-2 rounded-full border border-ink bg-ink px-4 py-2.5 text-sm text-paper shadow-lg transition-transform hover:-translate-y-0.5 lg:bottom-8 lg:right-8"
          aria-label="Ask the AI tutor"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Ask the tutor</span>
        </button>
      )}
      <TutorDrawer open={tutorOpen} onClose={() => setTutorOpen(false)} module={MODULE_LABEL[location.pathname.split("/")[1]]} />
    </div>
  );
}

/** Sets document.title for the page (also used by "continue where you left off"). */
export function useTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Italiano`;
  }, [title]);
}
