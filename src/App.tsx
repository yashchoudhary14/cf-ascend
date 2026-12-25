import { useEffect, useState } from "react";
import { AccountChip, SignInDialog } from "./components/Account";
import { Icon } from "./components/Icon";
import { Palette } from "./components/Palette";
import { BadgeWatcher, TimerDock } from "./components/trainer";
import { BrandMark, Dialog, SyncLine, Toasts } from "./components/ui";
import { useRoute } from "./lib/router";
import { useStore } from "./lib/store";
import { recentUpsolves } from "./lib/trainer";
import { CsesView, Dsa } from "./pages/Dsa";
import { Contests } from "./pages/Contests";
import { Dashboard } from "./pages/Dashboard";
import { Insights } from "./pages/Insights";
import { Learn } from "./pages/Learn";
import { PathView } from "./pages/PathView";
import { Plan } from "./pages/Plan";
import { Practice } from "./pages/Practice";
import { Revise } from "./pages/Revise";
import { Roadmap } from "./pages/Roadmap";
import { Settings } from "./pages/Settings";
import { SheetView } from "./pages/SheetView";
import { Sheets } from "./pages/Sheets";
import { Templates } from "./pages/Templates";

interface NavItem {
  path: string;
  label: string;
  icon: string;
}
// what to solve, then what to look at, then what to look up
const NAV: NavItem[][] = [
  [
    { path: "", label: "Home", icon: "home" },
    { path: "plan", label: "Plan", icon: "plan" },
    { path: "roadmap", label: "Roadmap", icon: "map" },
    { path: "sheets", label: "Sheets", icon: "sheets" },
    { path: "dsa", label: "Interview DSA", icon: "tree" },
    { path: "practice", label: "Practice", icon: "target" },
    { path: "revise", label: "Revise", icon: "star" },
  ],
  [
    { path: "contests", label: "Contests", icon: "calendar" },
    { path: "insights", label: "Insights", icon: "chart" },
  ],
  [
    { path: "learn", label: "Learn", icon: "book" },
    { path: "templates", label: "Templates", icon: "code" },
  ],
];
const SETTINGS: NavItem = { path: "settings", label: "Settings", icon: "settings" };
const ALL = [...NAV.flat(), SETTINGS];
const TABS = ["", "plan", "sheets", "revise"]; // the phone tab bar; everything else is in its menu
const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

export function App() {
  const route = useRoute();
  const st = useStore();
  const top = route[0] ?? "";
  const active = top === "sheet" || top === "cses" ? "sheets" : top === "path" ? "roadmap" : top;
  const due = Object.values(st.starred).filter((t) => t <= Date.now()).length;
  const upsolve = recentUpsolves(st.sync).length; // tried in the last 30 days, not accepted yet
  const waiting = due + upsolve;
  const [finding, setFinding] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMenu(false);
        setFinding((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // the tab says where you are, and the browser's own bars match the theme
  const here = ALL.find((n) => n.path === active)?.label;
  useEffect(() => {
    document.title = here && active ? `${here} · YC` : "YC · CP and DSA trainer";
  }, [here, active]);
  const theme = st.settings.theme;
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#141518" : "#f6f6f7");
  }, [theme]);

  let page;
  switch (top) {
    case "sheets":
      page = <Sheets />;
      break;
    case "sheet":
      page = <SheetView id={route[1] ?? ""} />;
      break;
    case "plan":
      page = <Plan />;
      break;
    case "dsa":
      page = <Dsa id={route[1]} />;
      break;
    case "cses":
      page = <CsesView id={route[1] ?? ""} />;
      break;
    case "practice":
      page = <Practice />;
      break;
    case "revise":
      page = <Revise />;
      break;
    case "roadmap":
      page = <Roadmap />;
      break;
    case "path":
      page = <PathView pathKey={route[1] ?? ""} mode={route[2]} problem={route[3]} />;
      break;
    case "learn":
      page = <Learn id={route[1]} />;
      break;
    case "contests":
      page = <Contests />;
      break;
    case "insights":
      page = <Insights />;
      break;
    case "templates":
      page = <Templates id={route[1]} />;
      break;
    case "settings":
      page = <Settings />;
      break;
    default:
      page = <Dashboard />;
  }

  const themeBtn = (
    <button
      className="act"
      onClick={() => st.setSettings({ theme: theme === "dark" ? "light" : "dark" })}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Light theme" : "Dark theme"}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
    </button>
  );
  const count = waiting > 0 && (
    <span className="count" title={`${due} due for revision, ${upsolve} to upsolve`}>
      {waiting}
    </span>
  );
  const link = (n: NavItem, onClick?: () => void) => (
    <a key={n.path} href={`#/${n.path}`} aria-current={active === n.path ? "page" : undefined} onClick={onClick}>
      <Icon name={n.icon} size={17} />
      {n.label}
      {n.path === "revise" && count}
    </a>
  );
  const inMenu = !TABS.includes(active);

  return (
    <div className="shell">
      {/* a button, not an #anchor: the hash is the router */}
      <button className="btn primary skip" onClick={() => document.querySelector<HTMLElement>("main")?.focus()}>
        Skip to content
      </button>
      <aside className="rail">
        <div className="rail-top">
          <a className="brand" href="#/" aria-label="YC, home">
            <BrandMark size={30} />
          </a>
          {themeBtn}
        </div>
        <button className="find" onClick={() => setFinding(true)}>
          <Icon name="search" size={15} />
          Search
          <span className="find-keys" aria-hidden="true">
            {MOD} K
          </span>
        </button>
        <nav className="nav" aria-label="Main">
          {NAV.map((g, i) => (
            <div className="nav-group" key={i}>
              {g.map((n) => link(n))}
            </div>
          ))}
        </nav>
        <div className="rail-foot">
          <div className="nav">{link(SETTINGS)}</div>
          <AccountChip />
          <SyncLine />
        </div>
      </aside>

      <header className="topbar">
        <a className="brand" href="#/" aria-label="YC, home">
          <BrandMark size={28} />
        </a>
        <button className="act" onClick={() => setFinding(true)} aria-label="Search">
          <Icon name="search" size={19} />
        </button>
        {st.handle && (
          <button className={`act ${st.syncing ? "spin" : ""}`} onClick={() => st.runSync().then((ok) => ok && st.toast("Synced with Codeforces"))} aria-label="Sync with Codeforces">
            <Icon name="sync" size={18} />
          </button>
        )}
      </header>

      <main className="main" tabIndex={-1}>
        {page}
      </main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => link(ALL.find((n) => n.path === t)!))}
        <button aria-haspopup="dialog" aria-expanded={menu} className={inMenu ? "on" : ""} onClick={() => setMenu(true)}>
          <Icon name="menu" size={17} />
          Menu
        </button>
      </nav>

      <Dialog open={menu} onClose={() => setMenu(false)} label="Menu" className="sheetup">
        <div className="sheetup-head">
          <h2>Menu</h2>
          {themeBtn}
          <button className="act" onClick={() => setMenu(false)} aria-label="Close menu">
            <Icon name="x" size={18} />
          </button>
        </div>
        <nav className="nav" aria-label="More pages">
          {ALL.filter((n) => !TABS.includes(n.path)).map((n) => link(n, () => setMenu(false)))}
        </nav>
        <AccountChip onUse={() => setMenu(false)} />
        <SyncLine />
      </Dialog>

      <TimerDock />
      <BadgeWatcher />
      <SignInDialog />
      <Palette open={finding} onClose={() => setFinding(false)} />
      <Toasts />
    </div>
  );
}
