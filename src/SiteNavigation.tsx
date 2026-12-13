import { BookOpen, CalendarDays, Globe2, LayoutDashboard, RefreshCcw, Shield, Users } from "lucide-react";
import { textByLanguage, type Language } from "./lib/i18n";

export type View = "overview" | "matches" | "clubs" | "players" | "legionnaires" | "blog";

export const navItems: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "matches", label: "Matches", icon: CalendarDays },
  { id: "clubs", label: "Clubs", icon: Shield },
  { id: "players", label: "Players", icon: Users },
  { id: "legionnaires", label: "Legionnaires", icon: Globe2 },
  { id: "blog", label: "Stories", icon: BookOpen },
];

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span className="brand-centerline" />
      <span className="brand-center-circle" />
      <span className="brand-step step-a" />
      <span className="brand-step step-b" />
      <span className="brand-step step-c" />
      <span className="brand-rise rise-a" />
      <span className="brand-rise rise-b" />
      <span className="brand-terminal" />
    </span>
  );
}

type SiteNavigationProps = {
  language: Language;
  view: View;
  onNavigate: (view: View) => void;
  onLanguageChange: (language: Language) => void;
  onRefresh: () => void;
};

export function SiteNavigation({ language, view, onNavigate, onLanguageChange, onRefresh }: SiteNavigationProps) {
  const text = textByLanguage[language];
  return (
    <div className="header-main">
      <button className="brand" type="button" onClick={() => onNavigate("overview")}>
        <BrandMark />
        <span><strong>KADUR<span className="brand-data">DATA</span></strong><small>{text.brandTagline}</small></span>
      </button>

      <nav className="primary-nav" aria-label={text.primaryNavigation}>
        {navItems.filter((item) => item.id !== "blog" || language === "he").map((item) => {
          const Icon = item.icon;
          return (
            <button className={view === item.id ? "active" : ""} key={item.id} type="button" onClick={() => onNavigate(item.id)}>
              <Icon size={17} aria-hidden="true" />
              <span>{text[item.id]}</span>
            </button>
          );
        })}
      </nav>

      <div className="header-actions">
        <div className="language-toggle" aria-label={text.language}>
          <button className={language === "he" ? "active" : ""} type="button" onClick={() => onLanguageChange("he")} aria-label={text.hebrew}>עב</button>
          <button className={language === "en" ? "active" : ""} type="button" onClick={() => onLanguageChange("en")} aria-label={text.english}>EN</button>
        </div>
        <button className="icon-button" type="button" onClick={onRefresh} title={text.refreshData} aria-label={text.refreshData}>
          <RefreshCcw size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
