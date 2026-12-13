import { SiteNavigation, type View } from "../src/SiteNavigation";
import { BlogView } from "../src/blog/BlogView";
import type { ContentArticle } from "../src/content/types";
import type { Language } from "../src/lib/i18n";

function openSite(view: View, language: Language = "he", params: Record<string, string> = {}) {
  const url = new URL("https://tzachshabtay.github.io/Kadurdata/");
  url.search = new URLSearchParams({ lang: language, ...params }).toString();
  url.hash = view;
  window.location.assign(url.href);
}

export function ContentPreviewPage({ article }: { article: ContentArticle }) {
  return (
    <div className="site-shell">
      <header className="site-header">
        <SiteNavigation
          language="he"
          view="blog"
          onNavigate={(view) => view === "blog" ? window.scrollTo({ top: 0 }) : openSite(view)}
          onLanguageChange={(language) => { if (language === "en") openSite("overview", language); }}
          onRefresh={() => window.location.reload()}
        />
      </header>
      <main className="page-shell">
        <BlogView previewArticle={article} onOpenMatch={({ match }) => {
          openSite("matches", "he", { competition: match.competitionId, season: match.seasonId, match: match.matchId, ...(match.roundId ? { round: match.roundId } : {}) });
        }} />
      </main>
    </div>
  );
}
