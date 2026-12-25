import { AccountChip, SignInDialog } from "./components/Account";
import { Icon } from "./components/Icon";
import { BadgeWatcher, TimerDock } from "./components/trainer";
import { BrandMark, SyncPill, Toasts } from "./components/ui";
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

export const NAV = [
  { path: "", label: "Home", icon: "home" },
  { path: "plan", label: "Plan", icon: "check" },
  { path: "sheets", label: "Sheets", icon: "sheets" },
  { path: "dsa", label: "Interview DSA", icon: "tree" },
  { path: "practice", label: "Practice", icon: "target" },
  { path: "revise", label: "Revise", icon: "star" },
  { path: "roadmap", label: "Roadmap", icon: "map" },
  { path: "learn", label: "Learn", icon: "book" },
  { path: "contests", label: "Contests", icon: "calendar" },
  { path: "insights", label: "Insights", icon: "chart" },
  { path: "templates", label: "Templates", icon: "code" },
  { path: "settings", label: "Settings", icon: "settings" },
];
const TABS = ["", "sheets", "practice", "revise", "settings"];
const MORE = ["plan", "dsa", "roadmap", "learn", "contests", "insights", "templates", "settings"];

export function App() {
  const route = useRoute();
  const st = useStore();
  const top = route[0] ?? "";
  const active = top === "sheet" || top === "cses" ? "sheets" : top === "path" ? "roadmap" : top;
  const due = Object.values(st.starred).filter((t) => t <= Date.now()).length;
  const upsolve = recentUpsolves(st.sync).length; // tried in the last 30 days, not accepted yet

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
      page = <Templates />;
      break;
    case "settings":
      page = <Settings />;
      break;
    default:
      page = <Dashboard />;
  }

  const themeBtn = (
    <button
      className="btn sm ghost icon-only"
      onClick={() => st.setSettings({ theme: st.settings.theme === "dark" ? "light" : "dark" })}
      aria-label={st.settings.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={st.settings.theme === "dark" ? "Light theme" : "Dark theme"}
    >
      <Icon name={st.settings.theme === "dark" ? "sun" : "moon"} size={17} />
    </button>
  );

  return (
    <div className="shell">
      {/* a button, not an #anchor: the hash is the router */}
      <button className="btn primary skip" onClick={() => document.querySelector<HTMLElement>("main")?.focus()}>
        Skip to content
      </button>
      <aside className="rail">
        <a className="brand" href="#/">
          <BrandMark size={44} />
          <span className="brand-text">
            <span className="brand-name">YC</span>
            <span className="brand-sub">CP and DSA trainer</span>
          </span>
        </a>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <div key={n.path} style={{ display: "contents" }}>
              {n.path === "contests" && <div className="nav-sep" />}
              <a href={`#/${n.path}`} aria-current={active === n.path ? "page" : undefined}>
                <span className="nav-ico">
                  <Icon name={n.icon} size={18} />
                </span>
                {n.label}
                {n.path === "revise" && due + upsolve > 0 && (
                  <span className="count" title={`${due} due for revision, ${upsolve} to upsolve`}>
                    {due + upsolve}
                  </span>
                )}
              </a>
            </div>
          ))}
        </nav>
        <div className="rail-foot">
          <AccountChip />
          <SyncPill />
          <div className="row-flex" style={{ justifyContent: "space-between", padding: "0 4px" }}>
            <span className="tiny faint">
              Free forever. Every sheet open.
            </span>
            {themeBtn}
          </div>
        </div>
      </aside>

      <header className="topbar">
        <a className="brand" href="#/">
          <BrandMark size={34} />
          <span className="brand-name">YC</span>
        </a>
        <div className="row-flex">
          {st.handle && (
            <button
              className={`btn sm icon-only ghost ${st.syncing ? "spin" : ""}`}
              onClick={() => st.runSync().then((ok) => ok && st.toast("Synced with Codeforces"))}
              aria-label="Sync with Codeforces"
            >
              <Icon name="sync" size={17} />
            </button>
          )}
          {themeBtn}
        </div>
      </header>

      <main className="main" tabIndex={-1}>
        {page}
      </main>

      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => TABS.includes(n.path)).map((n) => {
          const isMore = n.path === "settings";
          const cur = isMore ? MORE.includes(active) : active === n.path;
          return (
            <a key={n.path} href={`#/${n.path}`} aria-current={cur ? "page" : undefined}>
              <span className="nav-ico">
                <Icon name={isMore ? "menu" : n.icon} size={19} />
              </span>
              {isMore ? "More" : n.label}
              {n.path === "revise" && due + upsolve > 0 && <span className="count">{due + upsolve}</span>}
            </a>
          );
        })}
      </nav>
      <TimerDock />
      <BadgeWatcher />
      <SignInDialog />
      <Toasts />
    </div>
  );
}
