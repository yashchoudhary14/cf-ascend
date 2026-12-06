import { Icon } from "./components/Icon";
import { BrandMark, SyncPill, Toasts } from "./components/ui";
import { useRoute } from "./lib/router";
import { useStore } from "./lib/store";
import { Contests } from "./pages/Contests";
import { Dashboard } from "./pages/Dashboard";
import { Insights } from "./pages/Insights";
import { Practice } from "./pages/Practice";
import { Revise } from "./pages/Revise";
import { Settings } from "./pages/Settings";
import { SheetView } from "./pages/SheetView";
import { Sheets } from "./pages/Sheets";

const NAV = [
  { path: "", label: "Home", icon: "home" },
  { path: "sheets", label: "Sheets", icon: "sheets" },
  { path: "practice", label: "Practice", icon: "target" },
  { path: "revise", label: "Revise", icon: "star" },
  { path: "contests", label: "Contests", icon: "calendar" },
  { path: "insights", label: "Insights", icon: "chart" },
  { path: "settings", label: "Settings", icon: "settings" },
];
const TABS = ["", "sheets", "practice", "revise", "settings"];

export function App() {
  const route = useRoute();
  const st = useStore();
  const top = route[0] ?? "";
  const active = top === "sheet" ? "sheets" : top;
  const due = Object.values(st.starred).filter((t) => t <= Date.now()).length;

  let page;
  switch (top) {
    case "sheets":
      page = <Sheets />;
      break;
    case "sheet":
      page = <SheetView id={route[1] ?? ""} />;
      break;
    case "practice":
      page = <Practice />;
      break;
    case "revise":
      page = <Revise />;
      break;
    case "contests":
      page = <Contests />;
      break;
    case "insights":
      page = <Insights />;
      break;
    case "settings":
      page = <Settings />;
      break;
    default:
      page = <Dashboard />;
  }

  return (
    <div className="shell">
      <aside className="rail">
        <a className="brand" href="#/">
          <BrandMark rating={st.rating} />
          <span className="brand-text">
            <span className="brand-name">YC</span>
            <span className="brand-sub">Codeforces ladder</span>
          </span>
        </a>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.path} href={`#/${n.path}`} aria-current={active === n.path ? "page" : undefined}>
              <Icon name={n.icon} />
              {n.label}
              {n.path === "revise" && due > 0 && <span className="count due">{due}</span>}
            </a>
          ))}
        </nav>
        <div className="rail-foot">
          <SyncPill />
          <button
            className="btn ghost sm"
            style={{ justifyContent: "flex-start" }}
            onClick={() => st.setSettings({ theme: st.settings.theme === "dark" ? "light" : "dark" })}
          >
            <Icon name={st.settings.theme === "dark" ? "sun" : "moon"} size={16} />
            {st.settings.theme === "dark" ? "Light theme" : "Dark theme"}
          </button>
        </div>
      </aside>

      <header className="topbar">
        <a className="brand" href="#/">
          <BrandMark rating={st.rating} size={32} />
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
          <button
            className="btn sm icon-only ghost"
            onClick={() => st.setSettings({ theme: st.settings.theme === "dark" ? "light" : "dark" })}
            aria-label="Switch theme"
          >
            <Icon name={st.settings.theme === "dark" ? "sun" : "moon"} size={17} />
          </button>
        </div>
      </header>

      <main className="main">{page}</main>

      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => TABS.includes(n.path)).map((n) => (
          <a key={n.path} href={`#/${n.path}`} aria-current={active === n.path ? "page" : undefined}>
            <Icon name={n.icon} size={20} />
            {n.path === "settings" ? "More" : n.label}
          </a>
        ))}
      </nav>
      <Toasts />
    </div>
  );
}
