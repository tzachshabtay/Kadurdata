import { createElement, useEffect, useRef, useState, type CSSProperties } from "react";
import { renderDrawing } from "./StoryDrawing.mjs";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Database,
  ScanSearch,
  Sparkles,
} from "lucide-react";
import { articles } from "../content/articles";
import { MatchStoryGraphic, ShotPitch } from "./MatchStoryGraphics";
import { LeagueSummaryCard, LeagueRoleGraphic, LeagueClubGraphic, LeaguePlayerGraphic, LeagueLineupGraphic } from "./LeagueAnalysis";
import {
  isMatchReviewArticle,
  type ArticleGraphicSpec,
  type ArticleShot,
  type ArticleTag,
  type ContentArticle,
  type LegionnaireArticleGraphicSpec,
  type LegionnaireWeeklyPlayer,
  type LegionnaireWeeklyArticle,
  type MatchArticleGraphicSpec,
  type MatchReviewArticle,
} from "../content/types";
import { renderSeasonHeatmap } from "../lib/seasonHeatmap";

type BlogViewProps = {
  previewArticle?: ContentArticle;
  onOpenMatch: (article: MatchReviewArticle) => void;
};

const hebrewDate = new Intl.DateTimeFormat("he-IL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Jerusalem",
});

function numeric(value: number | null | undefined, digits = 0) {
  if (value === null || value === undefined) return "-";
  return new Intl.NumberFormat("he-IL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function weeklyRating(value: number) {
  return new Intl.NumberFormat("he-IL", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(value);
}

function rgbFromHex(value: string | null | undefined) {
  const normalized = value?.trim().replace(/^#/, "") ?? "";
  const expanded = normalized.length === 3
    ? normalized.split("").map((character) => character.repeat(2)).join("")
    : normalized;
  if (!/^[0-9a-f]{6}$/i.test(expanded)) return null;
  return {
    red: Number.parseInt(expanded.slice(0, 2), 16),
    green: Number.parseInt(expanded.slice(2, 4), 16),
    blue: Number.parseInt(expanded.slice(4, 6), 16),
  };
}

function colorDistance(left: string, right: string) {
  const leftRgb = rgbFromHex(left);
  const rightRgb = rgbFromHex(right);
  if (!leftRgb || !rightRgb) return Number.POSITIVE_INFINITY;
  return Math.hypot(
    leftRgb.red - rightRgb.red,
    leftRgb.green - rightRgb.green,
    leftRgb.blue - rightRgb.blue,
  );
}

function graphicTeamColors(article: MatchReviewArticle) {
  const home = article.teams.home.color || "#e9435d";
  const requestedAway = article.teams.away.color || "#2bbf9b";
  if (colorDistance(home, requestedAway) >= 100) return { home, away: requestedAway };
  const contrastOptions = ["#2bbf9b", "#3b82f6", "#f4b942", "#a78bfa"];
  const away = contrastOptions.sort((left, right) => colorDistance(home, right) - colorDistance(home, left))[0];
  return { home, away };
}

function goalLabel(shot: ArticleShot) {
  return `${shot.eventTime} · ${shot.playerNameHe}`;
}

function ScoreCrest({ team }: { team: MatchReviewArticle["teams"]["home"] }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (team.logoUrl && team.logoUrl !== failedUrl) {
    return <img className="score-card-logo" src={team.logoUrl} alt="" onError={() => setFailedUrl(team.logoUrl)} />;
  }
  const words = team.nameHe.trim().split(/\s+/);
  const initials = words.length > 1 ? words.slice(0, 3).map(word => word[0]).join("") : words[0].slice(0, 2);
  return <span className="score-card-crest" style={{ borderColor: team.color || undefined }} aria-hidden="true">{initials}</span>;
}

function StoryScoreCard({ article }: { article: MatchReviewArticle }) {
  const { home, away } = article.teams;
  return (
    <div className="story-score-card" aria-label={`${home.nameHe} ${home.score}, ${away.nameHe} ${away.score}`}>
      <span className="score-card-label">שריקת הסיום</span>
      <div className="score-card-teams">
        <div>
          <ScoreCrest team={home} />
          <strong>{home.nameHe}</strong>
        </div>
        <div className="score-card-result"><strong>{home.score}</strong><i>:</i><strong>{away.score}</strong></div>
        <div>
          <ScoreCrest team={away} />
          <strong>{away.nameHe}</strong>
        </div>
      </div>
      <div className="score-card-insight">
        <span><small>בעיטות</small><strong>{home.stats.team_total_shots}–{away.stats.team_total_shots}</strong></span>
        <span><small>xG</small><strong>{numeric(home.stats.team_expected_goals, 2)}–{numeric(away.stats.team_expected_goals, 2)}</strong></span>
        <span><small>מצבים גדולים</small><strong>{home.stats.team_big_chances_created}–{away.stats.team_big_chances_created}</strong></span>
      </div>
    </div>
  );
}

function MatchFlowGraphic({ article, spec }: { article: MatchReviewArticle; spec: MatchArticleGraphicSpec }) {
  const { home, away } = article.teams;
  const colors = graphicTeamColors(article);
  const maxXg = Math.max(0.1, ...article.flowWindows.flatMap((window) => [window.home.xg, window.away.xg]));
  const eventTypeHe: Record<string, string> = {
    Goal: "שער",
    Substitution: "חילוף",
    "Red Card": "אדום",
    "Yellow Card": "צהוב",
    Woodwork: "קורה",
  };
  return (
    <figure className="story-graphic match-flow-graphic">
      <figcaption>
        <div><strong>{spec.titleHe}</strong><small>{spec.subtitleHe}</small></div>
      </figcaption>
      <div className="flow-legend">
        <span><i style={{ background: colors.home }} />{home.nameHe}</span>
        <span><i style={{ background: colors.away }} />{away.nameHe}</span>
      </div>
      <div className="flow-windows" dir="ltr">
        {article.flowWindows.map((window) => {
          const events = article.timelineEvents.filter((event) => event.minute >= window.start && event.minute <= window.end);
          const substitutions = events.filter((event) => event.type === "Substitution").length;
          const highlighted = events.filter((event) => ["Goal", "Red Card", "Woodwork"].includes(event.type));
          return (
            <section className="flow-window" key={window.start}>
              <strong>{window.start}–{window.end}׳</strong>
              <div className="flow-bars">
                <span style={{ height: `${Math.max(3, window.home.xg / maxXg * 100)}%`, background: colors.home }}><b>{numeric(window.home.xg, 2)}</b></span>
                <span style={{ height: `${Math.max(3, window.away.xg / maxXg * 100)}%`, background: colors.away }}><b>{numeric(window.away.xg, 2)}</b></span>
              </div>
              <small>{window.home.shots}–{window.away.shots} בעיטות</small>
              <div className="flow-event-list" dir="rtl">
                {highlighted.map((event) => <i className={event.type === "Red Card" ? "red" : ""} key={event.id}>{event.eventTime} {event.ownGoal ? "שער עצמי" : eventTypeHe[event.type]}</i>)}
                {substitutions > 0 && <i>{substitutions} חילופים</i>}
              </div>
            </section>
          );
        })}
      </div>
      {article.actualPlayTime && (
        <div className="flow-playing-time">
          <span>זמן משחק נטו</span>
          <strong>{article.actualPlayTime.actual?.replace("Actual ", "") ?? "-"}</strong>
          <small>מתוך {article.actualPlayTime.total?.replace("Total ", "") ?? "-"} זמן כולל</small>
        </div>
      )}
    </figure>
  );
}

function HistoricalComparisonGraphic({ article, spec }: { article: MatchReviewArticle; spec: MatchArticleGraphicSpec }) {
  const colors = graphicTeamColors(article);
  const teams = [
    { team: article.teams.home, history: article.historicalContext.teams.home, color: colors.home },
    { team: article.teams.away, history: article.historicalContext.teams.away, color: colors.away },
  ];
  const metricCatalog: Record<string, { label: string; suffix: string; digits: number }> = {
    team_possession: { label: "החזקה", suffix: "%", digits: 1 },
    team_total_shots: { label: "בעיטות", suffix: "", digits: 1 },
    team_shots_on_target: { label: "למסגרת", suffix: "", digits: 1 },
    team_expected_goals: { label: "xG", suffix: "", digits: 2 },
    team_expected_goals_on_target: { label: "xGOT", suffix: "", digits: 2 },
    team_big_chances_created: { label: "מצבים גדולים", suffix: "", digits: 1 },
    team_key_passes: { label: "מסירות מפתח", suffix: "", digits: 1 },
    team_crosses_completed: { label: "הגבהות מדויקות", suffix: "", digits: 1 },
    team_passes_into_final_third: { label: "מסירות לשליש האחרון", suffix: "", digits: 1 },
    team_interceptions: { label: "חטיפות", suffix: "", digits: 1 },
    team_possession_lost: { label: "איבודי כדור", suffix: "", digits: 1 },
    team_backward_passes: { label: "מסירות לאחור", suffix: "", digits: 1 },
  };
  const metrics = spec.metricCodes
    .map((code) => ({ code, ...metricCatalog[code] }))
    .filter((metric): metric is { code: string; label: string; suffix: string; digits: number } => Boolean(metric.label));
  if (!metrics.length) return null;
  return (
    <figure className="story-graphic history-comparison-graphic">
      <figcaption>
        <div><strong>{spec.titleHe}</strong><small>{spec.subtitleHe}</small></div>
      </figcaption>
      <div className="history-comparison-grid">
        {teams.map(({ team, history, color }) => (
          <section key={team.teamId} style={{ "--history-color": color } as CSSProperties}>
            <header>
              {team.logoUrl && <img src={team.logoUrl} alt="" />}
              <div><strong>{team.nameHe}</strong><small>ממוצע {history.matchCount} משחקים קודמים</small></div>
            </header>
            {metrics.map((metric) => {
              const comparison = history.metrics[metric.code];
              if (!comparison) return null;
              const scale = Math.max(1, Number(comparison.current ?? 0), comparison.average);
              return (
                <div className="history-metric-row" key={metric.code}>
                  <div><span>{metric.label}</span><small>כעת <b>{numeric(comparison.current, metric.digits)}{metric.suffix}</b></small><small>קודם <b>{numeric(comparison.average, metric.digits)}{metric.suffix}</b></small></div>
                  <div className="history-metric-bars" dir="ltr">
                    <i className="baseline" style={{ width: `${comparison.average / scale * 100}%` }} />
                    <i className="current" style={{ width: `${Number(comparison.current ?? 0) / scale * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </figure>
  );
}

function PlayerSpotlight({ article, spec }: { article: MatchReviewArticle; spec: MatchArticleGraphicSpec }) {
  const player = article.players.find((item) => item.playerId === spec.focusPlayerId);
  if (!player) return null;
  const team = player.teamId === article.teams.home.teamId ? article.teams.home : article.teams.away;
  const teamGoals = Math.max(1, team.score);
  const share = Math.round((Number(player.metrics.goals ?? 0) / teamGoals) * 100);
  return (
    <aside className="player-spotlight">
      <div className="spotlight-ring" style={{ "--goal-share": `${share * 3.6}deg` } as CSSProperties}>
        <span><strong>{share}%</strong><small>משערי {team.nameHe}</small></span>
      </div>
      <div className="spotlight-copy">
        <span className="spotlight-kicker">{spec.titleHe}</span>
        <h3>{player.nameHe}</h3>
        <p>{spec.subtitleHe}</p>
        <div className="spotlight-stats">
          <span><strong>{player.metrics.goals}</strong><small>שערים במשחק</small></span>
          <span><strong>{player.metrics.total_shots}</strong><small>בעיטות</small></span>
          <span><strong>{numeric(player.metrics.expected_goals, 2)}</strong><small>xG במשחק</small></span>
          <span><strong>{numeric(player.metrics.rating_365, 1)}</strong><small>ציון</small></span>
        </div>
      </div>
    </aside>
  );
}

function ShotMap({ article, spec }: { article: MatchReviewArticle; spec: MatchArticleGraphicSpec }) {
  const outcomeHe: Record<string, string> = { Goal: "שער", Saved: "נעצרה", Missed: "החטאה", Blocked: "נחסמה" };
  const colors = graphicTeamColors(article);
  // Project normalized event coordinates onto a 105 × 68 m pitch. Extend the
  // attacking half for unusually long shots instead of pinning them to an edge.
  const depth = Math.max(52.5, ...article.shots.map((shot) => (100 - shot.x) * 1.05 + 1.5));
  return (
    <figure className="story-graphic shot-map-graphic">
      <figcaption>
        <div><strong>{spec.titleHe}</strong><small>{spec.subtitleHe}</small></div>
      </figcaption>
      <div className="article-shot-layout">
        <svg className="article-shot-pitch" viewBox={`-2 -3 72 ${depth + 5}`} aria-label="מפת בעיטות" role="group">
          <ShotPitch depth={depth} />
          {article.shots.map((shot) => {
            const radius = 0.55 + Math.sqrt(Math.max(0, shot.xg ?? 0)) * 1.25;
            const isHome = shot.teamId === article.teams.home.teamId;
            return (
              <circle
                aria-label={`${goalLabel(shot)}, ${outcomeHe[shot.outcome] ?? shot.outcome}, xG ${shot.xg}`}
                className={`article-shot ${shot.outcome === "Goal" ? "goal" : ""}`}
                key={shot.eventId}
                role="img"
                cx={shot.y * 0.68}
                cy={(100 - shot.x) * 1.05}
                r={radius}
                style={{ "--shot-color": isHome ? colors.home : colors.away } as CSSProperties}
                tabIndex={0}
              >
                <title>{`${goalLabel(shot)} · ${outcomeHe[shot.outcome] ?? shot.outcome} · xG ${shot.xg}`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="shot-map-legend">
          <span><i style={{ background: colors.home }} />{article.teams.home.nameHe}<strong>{article.teams.home.shotSummary.count}</strong></span>
          <span><i style={{ background: colors.away }} />{article.teams.away.nameHe}<strong>{article.teams.away.shotSummary.count}</strong></span>
          <small>עיגול גדול יותר = xG גבוה יותר · טבעת = שער</small>
        </div>
      </div>
    </figure>
  );
}

function TacticalHeatmapGraphic({ article, spec }: { article: MatchReviewArticle; spec: MatchArticleGraphicSpec }) {
  const homeCanvas = useRef<HTMLCanvasElement>(null);
  const awayCanvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const starterIds = new Set(article.players.filter((player) => /start/i.test(player.lineupStatus ?? "")).map((player) => player.playerId));
    const homeRows = article.heatmaps.filter((row) => row.team_id === article.teams.home.teamId && starterIds.has(row.player_id));
    const awayRows = article.heatmaps.filter((row) => row.team_id === article.teams.away.teamId && starterIds.has(row.player_id));
    if (!homeCanvas.current || !awayCanvas.current) return () => controller.abort();
    setLoaded(false);
    Promise.all([
      renderSeasonHeatmap(homeCanvas.current, homeRows, controller.signal),
      renderSeasonHeatmap(awayCanvas.current, awayRows, controller.signal),
    ]).then(() => setLoaded(true)).catch(() => setLoaded(false));
    return () => controller.abort();
  }, [article]);

  return (
    <figure className="story-graphic tactical-heatmap-graphic">
      <figcaption>
        <div><strong>{spec.titleHe}</strong><small>{spec.subtitleHe}</small></div>
      </figcaption>
      <div className={`tactical-heatmap-grid${loaded ? " loaded" : ""}`} dir="ltr">
        <div><strong>{article.teams.home.nameHe}</strong><canvas ref={homeCanvas} /></div>
        <div><strong>{article.teams.away.nameHe}</strong><canvas ref={awayCanvas} /></div>
      </div>
    </figure>
  );
}

const legionnaireMetricLabels: Record<string, string> = {
  minutes: "דקות",
  touches: "נגיעות בכדור",
  passes_into_final_third: "מסירות לשליש האחרון",
  key_passes: "מסירות מפתח",
  total_shots: "בעיטות",
  expected_goals: "xG",
  expected_assists: "xA",
  ground_duels_won: "מאבקי קרקע מוצלחים",
  tackles_won: "תיקולים מוצלחים",
  ball_recovery: "חילוצי כדור",
};

function WeeklySummaryCard({ article }: { article: LegionnaireWeeklyArticle }) {
  return (
    <div className="story-score-card weekly-summary-card" aria-label="סיכום שבוע הלגיונרים">
      <span className="score-card-label">השבוע במספרים</span>
      <strong className="weekly-summary-title">{article.summary.playersWithMinutes} לגיונרים שיחקו</strong>
      <div className="score-card-insight">
        <span><small>הופעות</small><strong>{article.summary.appearances}</strong></span>
        <span><small>פתחו בהרכב</small><strong>{article.summary.starts}</strong></span>
        <span><small>דקות</small><strong>{numeric(article.summary.minutes)}</strong></span>
      </div>
    </div>
  );
}

type WeeklyPlayerStat = { label: string; value: string };

const weeklyPositionLabels: Record<string, string> = {
  Goalkeeper: "שוער",
  "Centre Back": "בלם",
  "Left Back": "מגן שמאלי",
  "Right Back": "מגן ימני",
  "Defensive Midfield": "קשר אחורי",
  "Central Midfield": "קשר מרכזי",
  "Attacking Midfield": "קשר התקפי",
  "Left Midfield": "קשר שמאלי",
  "Right Midfield": "קשר ימני",
  "Centre Forward": "חלוץ",
  "Left Forward": "קיצוני שמאלי",
  "Right Forward": "קיצוני ימני",
};

const weeklyStatLabels: Record<string, string> = {
  appearances: "הופעות",
  starts: "בהרכב",
  match_result: "תוצאה",
  pass_completion: "דיוק במסירה",
  goals: "שערים",
  assists: "בישולים",
  touches: "נגיעות בכדור",
  passes_completed: "מסירות מדויקות",
  passes_into_final_third: "לשליש האחרון",
  key_passes: "מסירות מפתח",
  total_shots: "בעיטות",
  shots_on_target: "למסגרת",
  big_chances_missed: "מצבים גדולים שהוחמצו",
  expected_goals: "xG",
  expected_assists: "xA",
  successful_dribbles: "דריבלים מוצלחים",
  was_fouled: "עבירות שסחט",
  ground_duels_won: "מאבקי קרקע",
  ground_duels_attempted: "סך מאבקי הקרקע",
  aerial_duels_won: "מאבקי אוויר",
  aerial_duels_attempted: "סך מאבקי האוויר",
  tackles_won: "תיקולים",
  ball_recovery: "חילוצי כדור",
  interceptions: "חטיפות",
  clearances: "הרחקות",
  goalkeeper_saves: "הצלות",
  goals_conceded: "ספיגות",
  expected_goals_prevented: "מניעת שערים",
};

function weeklyPlayerStats(player: LegionnaireWeeklyPlayer, statCodes: string[]): WeeklyPlayerStat[] {
  const metric = (code: string) => Number.isFinite(Number(player.metrics[code])) ? Number(player.metrics[code]) : null;
  const ratioValue = (wonCode: string, attemptedCode: string) => {
    const won = metric(wonCode);
    const attempted = metric(attemptedCode);
    return won !== null && attempted !== null ? `${numeric(won)}/${numeric(attempted)}` : won !== null ? numeric(won) : null;
  };
  return statCodes.flatMap((code) => {
    if (code === "appearances") return [{ label: weeklyStatLabels[code] ?? code, value: numeric(player.appearances) }];
    if (code === "starts") return [{ label: weeklyStatLabels[code] ?? code, value: numeric(player.starts) }];
    if (code === "match_result") {
      const match = player.matches.length === 1 ? player.matches[0] : null;
      return match && match.scoreFor !== null && match.scoreAgainst !== null
        ? [{ label: weeklyStatLabels[code] ?? code, value: `${match.scoreFor}:${match.scoreAgainst}` }]
        : [];
    }
    if (code === "pass_completion") {
      const attempted = metric("passes_attempted");
      const completed = metric("passes_completed");
      return attempted && completed !== null
        ? [{ label: weeklyStatLabels[code] ?? code, value: `${numeric(completed / attempted * 100)}%` }]
        : [];
    }
    const ratio = code === "ground_duels_won"
      ? ratioValue(code, "ground_duels_attempted")
      : code === "aerial_duels_won"
        ? ratioValue(code, "aerial_duels_attempted")
        : code === "tackles_won"
          ? ratioValue(code, "tackles_attempted")
          : null;
    if (ratio !== null) return [{ label: weeklyStatLabels[code] ?? code, value: ratio }];
    const value = metric(code);
    if (value === null) return [];
    const digits = code.startsWith("expected_") ? 2 : 0;
    return [{ label: weeklyStatLabels[code] ?? code, value: numeric(value, digits) }];
  }).slice(0, 4);
}

function weeklyPlayerProfileHref(player: LegionnaireWeeklyPlayer) {
  const params = new URLSearchParams({
    lang: "he",
    player: player.playerId,
    playerTournaments: "all",
  });
  const latestMatch = player.matches.reduce<LegionnaireWeeklyPlayer["matches"][number] | undefined>(
    (latest, match) => !latest || match.scheduledAt > latest.scheduledAt ? match : latest,
    undefined,
  );
  if (latestMatch?.competitionId) params.set("competition", latestMatch.competitionId);
  if (latestMatch?.seasonId) params.set("season", latestMatch.seasonId);
  return `${import.meta.env.BASE_URL}?${params.toString()}#players`;
}

function WeeklyPlayerRecaps({ article }: { article: LegionnaireWeeklyArticle }) {
  const recapsByPlayerId = new Map(article.playerRecaps.map((recap) => [recap.playerId, recap]));
  const players = [...article.summary.players].sort((left, right) => {
    const leftRating = Number(left.metrics.rating_365);
    const rightRating = Number(right.metrics.rating_365);
    const leftHasRating = Number.isFinite(leftRating);
    const rightHasRating = Number.isFinite(rightRating);
    if (leftHasRating !== rightHasRating) return rightHasRating ? 1 : -1;
    if (leftHasRating && rightHasRating && rightRating !== leftRating) return rightRating - leftRating;
    return right.minutes - left.minutes || left.nameHe.localeCompare(right.nameHe, "he");
  });
  return (
    <section className="weekly-player-recaps" aria-labelledby="weekly-player-recaps-title">
      <header className="weekly-player-recaps-heading">
        <span>כל מי ששיחק</span>
        <h2 id="weekly-player-recaps-title">השבוע של כל אחד מהלגיונרים</h2>
        <p>הסדר נקבע לפי הציון השבועי. שחקנים שלא קיבלו ציון מופיעים לאחר מכן.</p>
      </header>
      <div className="weekly-player-recap-list">
        {players.map((player) => {
          const recap = recapsByPlayerId.get(player.playerId);
          if (!recap) return null;
          const rating = Number(player.metrics.rating_365);
          const hasRating = Number.isFinite(rating);
          const stats = weeklyPlayerStats(player, recap.statCodes);
          return (
            <article className="weekly-player-recap" key={player.playerId}>
              <header>
                <div>
                  <h3><a className="weekly-player-profile-link" href={weeklyPlayerProfileHref(player)}>{player.nameHe}</a></h3>
                  <p>{[player.teamName, player.competitionNameHe, player.position ? weeklyPositionLabels[player.position] ?? player.position : null].filter(Boolean).join(" · ")}</p>
                </div>
                <span className={hasRating ? "weekly-player-rating" : "weekly-player-rating unavailable"}>
                  <small>ציון שבועי</small><strong>{hasRating ? weeklyRating(rating) : "לא זמין"}</strong>
                </span>
              </header>
              <div className="weekly-player-stat-grid">
                <span><small>דקות</small><strong>{numeric(player.minutes)}</strong></span>
                {stats.map((stat) => <span key={stat.label}><small>{stat.label}</small><strong>{stat.value}</strong></span>)}
              </div>
              <p className="weekly-player-recap-copy">{recap.text}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function MatchPlayerRatings({ article }: { article: MatchReviewArticle }) {
  if (!article.playerRecaps?.length) return null;
  const recaps = new Map(article.playerRecaps.map((recap) => [recap.playerId, recap]));
  const colors = graphicTeamColors(article);
  const roles: Record<string, string> = { Goalkeeper: "שוער", Defender: "הגנה", Midfielder: "קישור", Attacker: "התקפה" };
  const sourceRating = (value: number | null | undefined) => typeof value === "number" && Number.isFinite(value) ? value : null;
  return (
    <section className="match-player-ratings" aria-labelledby="match-player-ratings-title">
      <header className="match-player-ratings-heading">
        <span>המשחק של כל אחד</span>
        <h2 id="match-player-ratings-title">הציונים והסיפור שמאחוריהם</h2>
        <p>ציוני 365Scores ומשפט מהנתונים לכל מי ששיחק, מהציון הגבוה לנמוך בכל קבוצה.</p>
      </header>
      <div className="match-player-team-grid">
        {(["home", "away"] as const).map((side) => {
          const team = article.teams[side];
          const players = article.players.filter((player) => player.teamId === team.teamId && (player.minutes ?? 0) > 0)
            .sort((left, right) => {
              const leftRating = sourceRating(left.metrics.rating_365) ?? -1;
              const rightRating = sourceRating(right.metrics.rating_365) ?? -1;
              return rightRating - leftRating || (right.minutes ?? 0) - (left.minutes ?? 0) || left.nameHe.localeCompare(right.nameHe, "he");
            });
          return (
            <section className="match-player-team" key={team.teamId} style={{ "--team-accent": colors[side] } as CSSProperties} aria-label={team.nameHe}>
              <header>
                {team.logoUrl && <img src={team.logoUrl} alt="" loading="lazy" />}
                <div><h3>{team.nameHe}</h3><span>{players.length} שחקנים על המגרש</span></div>
              </header>
              <ol className="match-player-cards">
                {players.map((player) => {
                  const recap = recaps.get(player.playerId);
                  if (!recap) return null;
                  const rating = sourceRating(player.metrics.rating_365);
                  const hasRating = rating !== null;
                  const tone = !hasRating ? "unavailable" : rating >= 8 ? "excellent" : rating >= 7 ? "good" : rating >= 6 ? "average" : "low";
                  return (
                    <li className={`match-player-card ${tone}`} key={player.playerId}>
                      <div className="match-player-card-heading">
                        <div>
                          <h4>{recap.nameHe}</h4>
                          <span>{roles[player.roleGroup] ?? player.positionName} · {numeric(player.minutes)} דקות · {player.lineupStatus === "Starting" ? "הרכב" : "מחליף"}</span>
                        </div>
                        <div className="match-player-score" aria-label={hasRating ? `ציון ${numeric(rating, 1)}` : "ללא ציון במקור"}>
                          <strong>{hasRating ? numeric(rating, 1) : "ללא ציון"}</strong>
                          {hasRating && <span className="match-player-score-track" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(10, rating)) * 10}%` }} /></span>}
                        </div>
                      </div>
                      <p>{recap.text}</p>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
      <p className="match-player-ratings-note">ללא ציון: הספק לא העניק ציון להופעה. דקות המשחק מוצגות לפי נתוני הספק.</p>
    </section>
  );
}

function LegionnaireGraphic({ article, spec }: { article: LegionnaireWeeklyArticle; spec: LegionnaireArticleGraphicSpec }) {
  const players = spec.playerIds
    .map((playerId) => article.summary.players.find((player) => player.playerId === playerId))
    .filter((player): player is LegionnaireWeeklyArticle["summary"]["players"][number] => Boolean(player));
  if (!players.length) return null;
  const metricLabel = legionnaireMetricLabels[spec.metricCode] ?? spec.metricCode;

  if (spec.type === "legionnaire_trend") {
    return (
      <figure className="story-graphic legionnaire-trend-graphic">
        <figcaption><div><strong>{spec.titleHe}</strong><small>{spec.subtitleHe}</small></div></figcaption>
        <div className="legionnaire-trend-grid">
          {players.map((player) => {
            const current = Number(player.per90[spec.metricCode] ?? 0);
            const baseline = Number(player.baseline.per90[spec.metricCode] ?? 0);
            const scale = Math.max(1, current, baseline);
            return (
              <section key={player.playerId}>
                <header><strong>{player.nameHe}</strong><small>{player.teamName} · לכל 90 דקות</small></header>
                <div className="legionnaire-trend-row"><span>השבוע</span><i><b style={{ width: `${current / scale * 100}%` }} /></i><strong>{numeric(current, 1)}</strong></div>
                <div className="legionnaire-trend-row baseline"><span>{player.baseline.matchCount} משחקים קודמים</span><i><b style={{ width: `${baseline / scale * 100}%` }} /></i><strong>{numeric(baseline, 1)}</strong></div>
              </section>
            );
          })}
        </div>
      </figure>
    );
  }

  const values = players.map((player) => spec.type === "legionnaire_workload"
    ? player.minutes
    : Number(player.metrics[spec.metricCode] ?? 0));
  const scale = Math.max(1, ...values);
  return (
    <figure className="story-graphic legionnaire-bars-graphic">
      <figcaption><div><strong>{spec.titleHe}</strong><small>{spec.subtitleHe}</small></div></figcaption>
      <div className="legionnaire-bars">
        {players.map((player, index) => (
          <section key={player.playerId}>
            <div><strong>{player.nameHe}</strong><small>{player.teamName}</small></div>
            <i><b style={{ width: `${values[index] / scale * 100}%` }} /></i>
            <span><strong>{numeric(values[index], spec.metricCode.startsWith("expected_") ? 2 : 0)}</strong><small>{spec.type === "legionnaire_workload" ? "דקות" : metricLabel}</small></span>
          </section>
        ))}
      </div>
    </figure>
  );
}

function PlannedGraphic({ article, spec }: { article: ContentArticle; spec: ArticleGraphicSpec }) {
  if (article.kind === "league_analysis") return spec.type === "league_lineup" ? <LeagueLineupGraphic spec={spec} ratings={article.lineupRatings} /> : spec.type === "league_role_comparison" ? <LeagueRoleGraphic article={article} spec={spec} /> : spec.type === "league_club_comparison" ? <LeagueClubGraphic article={article} spec={spec} /> : spec.type === "league_player_comparison" ? <LeaguePlayerGraphic article={article} spec={spec} /> : null;
  if (article.kind === "legionnaire_weekly") {
    if (spec.type === "legionnaire_workload" || spec.type === "legionnaire_metric" || spec.type === "legionnaire_trend") {
      return <LegionnaireGraphic article={article} spec={spec} />;
    }
    return null;
  }
  if (spec.type === "drawing") return renderDrawing(spec, createElement);
  if (spec.type === "match_flow") return <MatchFlowGraphic article={article} spec={spec} />;
  if (spec.type === "shot_map") return <ShotMap article={article} spec={spec} />;
  if (spec.type === "team_history") return <HistoricalComparisonGraphic article={article} spec={spec} />;
  if (spec.type === "tactical_heatmap") return <TacticalHeatmapGraphic article={article} spec={spec} />;
  if (spec.type === "player_focus") return <PlayerSpotlight article={article} spec={spec} />;
  if (spec.type === "central_attempts" || spec.type === "shot_sequence" || spec.type === "unit_distribution" || spec.type === "team_contrast" || spec.type === "touch_return") {
    return <MatchStoryGraphic article={article} spec={spec} colors={graphicTeamColors(article)} />;
  }
  return null;
}

function FactCheckPanel({ article }: { article: ContentArticle }) {
  const visibleCheckIds = article.kind === "match_review"
    ? ["score-vs-events", "analysis-plan", "game-state-story", "number-discipline", "graphic-plan", "editorial-review", "numeric-claims"]
    : article.kind === "league_analysis" ? ["league-window", "season-results", "lineup-selection", "lineup-ratings", "metric-coverage", "normalization", "graphic-plan", "editorial-review", "numberless-story", "numeric-claims"]
    : ["weekly-window", "deduplication", "analysis-plan", "sample-discipline", "player-coverage", "player-cards", "editorial-review", "numeric-claims"];
  const visibleChecks = visibleCheckIds
    .map((id) => article.factCheck.checks.find((check) => check.id === id))
    .filter((check): check is ContentArticle["factCheck"]["checks"][number] => Boolean(check));
  return (
    <section className="fact-check-panel">
      <div className="fact-check-heading">
        <span className="fact-check-seal"><Check size={26} aria-hidden="true" /></span>
        <div><span>בדיקת כדורדאטה</span><h2>הכתבה עברה את כל {article.factCheck.checks.length} הבדיקות</h2><p>כל מספר בטקסט מקושר לשורת ראיות. סתירה אחת עוצרת את הפרסום.</p></div>
      </div>
      <div className="fact-check-list">
        {visibleChecks.map((check) => (
          <span key={check.id}><CheckCircle2 size={16} aria-hidden="true" /><strong>{check.label}</strong><small>{isMatchReviewArticle(article) && article.reportingContext?.presentation === "internal" && check.id === "editorial-review" ? "הנוסח נבדק בעברית, בעובדות וברצף הסיפור." : check.detail}</small></span>
        ))}
      </div>
      <div className="fact-check-meta">
        <span><Database size={15} aria-hidden="true" /> {article.factCheck.evidenceCount} חבילות ראיות</span>
        <span><ScanSearch size={15} aria-hidden="true" /> {article.factCheck.claimCount} טענות נבדקו</span>
        <span>נבדק: {hebrewDate.format(new Date(article.factCheck.checkedAt))}</span>
      </div>
    </section>
  );
}

export function BlogView({ onOpenMatch, previewArticle }: BlogViewProps) {
  const reviewTarget = previewArticle?.slug ?? (import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get("review")
    : null);
  const reviewMode = Boolean(reviewTarget);
  const [reviewCandidates, setReviewCandidates] = useState<ContentArticle[] | null>(previewArticle ? [previewArticle] : reviewMode ? null : []);
  useEffect(() => {
    if (!reviewMode || previewArticle) return;
    const controller = new AbortController();
    fetch("/__content-review", { cache: "no-store", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Review candidates failed to load: ${response.status}`);
        return response.json() as Promise<ContentArticle[]>;
      })
      .then((candidates) => setReviewCandidates(candidates
        .filter((candidate) => (
          candidate.language === "he"
          && candidate.status === "draft"
          && candidate.approval?.status === "pending"
          && candidate.generation.mode === "codex_skill_candidate"
          && ["match-review-v23", "legionnaire-weekly-v2", "league-analysis-v1"].includes(candidate.generation.pipelineVersion)
          && candidate.factCheck.status === "passed"
          && candidate.qualityReview.status === "passed"
        ))
        .sort((left, right) => Date.parse(
          right.kind === "match_review" ? right.match.scheduledAt : right.period.end,
        ) - Date.parse(left.kind === "match_review" ? left.match.scheduledAt : left.period.end))))
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setReviewCandidates([]);
      });
    return () => controller.abort();
  }, [reviewMode, previewArticle]);
  const reviewArticles = reviewCandidates ?? [];
  const articleSource = reviewTarget === "all"
    ? reviewArticles
    : reviewTarget
      ? reviewArticles.filter((item) => item.slug === reviewTarget)
      : articles;
  const [selectedSlug, setSelectedSlug] = useState(() => {
    const linkedSlug = !reviewMode && typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("article")
      : null;
    return linkedSlug ?? articleSource[0]?.slug ?? "";
  });
  const [activeTagId, setActiveTagId] = useState("");
  const filteredArticles = activeTagId
    ? articleSource.filter((item) => item.tags?.some((tag) => tag.id === activeTagId))
    : articleSource;
  const selectedArticle = articleSource.find((item) => item.slug === selectedSlug) ?? articleSource[0];
  const article = activeTagId && !selectedArticle?.tags?.some((tag) => tag.id === activeTagId)
    ? filteredArticles[0]
    : selectedArticle;
  useEffect(() => {
    if (!reviewMode || !article) return;
    const previousTitle = document.title;
    document.title = `${article.editorial.headline} | כדורדאטה`;
    return () => { document.title = previousTitle; };
  }, [reviewMode, article?.editorial.headline]);
  useEffect(() => {
    if (reviewMode || !article) return;
    const url = new URL(window.location.href);
    url.searchParams.set("article", article.slug);
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new CustomEvent('arcade:feature',{detail:{label:'Read article',article:article.slug}}));
  }, [reviewMode, article?.slug]);
  if (!article) return <div className="story-empty">{reviewMode && reviewCandidates === null ? "טוען טיוטות לבדיקה…" : reviewMode ? "אין טיוטות מאושרות לבדיקה מקומית." : "אין עדיין כתבות שעמדו בבדיקות הפרסום."}</div>;
  const { editorial } = article;
  const articleDate = article.kind === "match_review" ? article.match.scheduledAt : article.period.end;
  const archiveMeta = (item: ContentArticle) => item.kind === "match_review"
    ? `${item.match.competitionNameHe} · ${hebrewDate.format(new Date(item.match.scheduledAt))}`
    : `${item.kind === "league_analysis" ? "ניתוח ליגה" : "לגיונרים"} · ${hebrewDate.format(new Date(item.period.end))}`;
  const graphicsBySection = editorial.sections.map((section, index) => article.analysisPlan.graphics.filter((graphic) => (
    section.insightIds.includes(graphic.placementInsightId)
    && editorial.sections.findIndex((candidate) => candidate.insightIds.includes(graphic.placementInsightId)) === index
  )));
  const activeTag = articleSource.flatMap((item) => item.tags ?? []).find((tag) => tag.id === activeTagId);
  const filterByTag = (tag: ArticleTag) => {
    const nextTagId = activeTagId === tag.id ? "" : tag.id;
    setActiveTagId(nextTagId);
    if (nextTagId) {
      const firstMatch = articleSource.find((item) => item.tags?.some((itemTag) => itemTag.id === nextTagId));
      if (firstMatch) setSelectedSlug(firstMatch.slug);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="story-blog" dir="rtl">
      {reviewMode && (
        <div className="story-filter-status" role="status">
          <span><strong>תצוגה מקומית לאישור</strong> · הכתבות האלו עדיין לא פורסמו</span>
        </div>
      )}
      {activeTag && (
        <div className="story-filter-status" role="status">
          <span>מסנן לפי תגית: <strong>{activeTag.label}</strong> · {filteredArticles.length} כתבות</span>
          <button type="button" onClick={() => setActiveTagId("")}>הצג הכל</button>
        </div>
      )}
      <article className="story-page">
      <header className="story-hero">
        <div className="story-hero-copy">
          <div className="story-kicker"><Sparkles size={15} aria-hidden="true" /> {article.kind === "match_review" ? "הסיפור של המשחק" : article.kind === "league_analysis" ? "מבט על הליגה" : "השבוע של הלגיונרים"}</div>
          <p className="story-meta">
            {article.kind === "match_review"
              ? `${article.match.competitionNameHe === "Europa League" ? "הליגה האירופית" : article.match.competitionNameHe}${article.match.roundNumber !== null && article.match.roundNumber !== undefined ? ` · מחזור ${article.match.roundNumber}` : ""} · ${hebrewDate.format(new Date(articleDate))}`
              : article.kind === "league_analysis" ? `${article.period.competitionNameHe} · ${hebrewDate.format(new Date(article.period.start))} עד ${hebrewDate.format(new Date(article.period.end))} · עונת ${article.period.seasonName}` : `${article.period.labelHe} · עונת ${article.period.seasonName}`}
          </p>
          <h1>{editorial.headline}</h1>
          <p className="story-dek">{editorial.dek}</p>
          <div className="story-tags" aria-label="תגיות הכתבה">
            {article.tags.map((tag) => (
              <button aria-pressed={activeTagId === tag.id} key={tag.id} onClick={() => filterByTag(tag)} type="button">{tag.label}</button>
            ))}
          </div>
          <div className="story-byline">
            <span className="story-author-mark">KD</span>
            <span><strong>מערכת כדורדאטה</strong><small>{article.kind === "match_review" ? "נוצר מנתוני המשחק" : article.kind === "league_analysis" ? "נוצר מנתוני הליגה" : "נוצר מנתוני השבוע"} · נבדק לפני פרסום</small></span>
          </div>
        </div>
        {isMatchReviewArticle(article) ? <StoryScoreCard article={article} /> : article.kind === "league_analysis" ? <LeagueSummaryCard article={article} /> : <WeeklySummaryCard article={article} />}
      </header>

      <div className="story-trust-strip">
        <span><CheckCircle2 size={16} aria-hidden="true" /> {article.factCheck.checks.length} בדיקות עובדתיות עברו</span>
        <span><Database size={16} aria-hidden="true" /> {article.kind === "league_analysis" && article.snapshot?.format === "round_review" ? "נתוני כדורדאטה ותוצאות הליגה" : "365Scores דרך מאגר כדורדאטה"}</span>
        {isMatchReviewArticle(article) && <button type="button" onClick={() => onOpenMatch(article)}>לכל נתוני המשחק <ArrowLeft size={15} aria-hidden="true" /></button>}
      </div>

      <aside className="ai-disclaimer">
        <Sparkles size={17} aria-hidden="true" />
        <p><strong>גילוי נאות:</strong> {article.aiDisclosure.replace(/^גילוי נאות:\s*/, "")}</p>
      </aside>

      <div className="story-body">
        <aside className="story-rail" aria-label="תקציר הכתבה">
          <span>ב־30 שניות</span>
          <ol>{editorial.takeaways.map((takeaway) => <li key={takeaway.text}>{takeaway.text}</li>)}</ol>
        </aside>

        <div className="story-main-copy">
          {editorial.sections.map((section, index) => (
            <div className="story-section-group" key={section.heading}>
              <section className="story-copy-section">
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => <p key={paragraph.text}>{paragraph.text}</p>)}
              </section>
              {graphicsBySection[index].map((graphic) => <PlannedGraphic article={article} key={graphic.type === "drawing" || graphic.type === "league_lineup" ? graphic.id : `${graphic.type}:${graphic.placementInsightId}`} spec={graphic} />)}
            </div>
          ))}

          {article.kind === "legionnaire_weekly" && <WeeklyPlayerRecaps article={article} />}

          <blockquote className="story-conclusion">{editorial.conclusion}</blockquote>
          {isMatchReviewArticle(article) && <MatchPlayerRatings article={article} />}
          <FactCheckPanel article={article} />

          {isMatchReviewArticle(article) && (
            <footer className="story-footer-cta">
              <div><span>רוצים לבדוק אותנו?</span><strong>כל שורת נתונים שמאחורי הכתבה מחכה בעמוד המשחק.</strong></div>
              <button type="button" onClick={() => onOpenMatch(article)}>פתחו את {article.teams.home.nameHe}–{article.teams.away.nameHe} <ArrowLeft size={17} aria-hidden="true" /></button>
            </footer>
          )}

          {filteredArticles.length > 1 && (
            <section className="story-archive">
              <span>עוד בכדורדאטה</span>
              <h2>{activeTag ? `עוד תחת התגית ${activeTag.label}` : "כתבות אחרונות"}</h2>
              <div>{filteredArticles.filter((item) => item.slug !== article.slug).map((item) => (
                <button key={item.slug} type="button" onClick={() => { setSelectedSlug(item.slug); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                  <small>{archiveMeta(item)}</small>
                  <strong>{item.editorial.headline}</strong>
                  <i>לקריאה <ArrowLeft size={14} aria-hidden="true" /></i>
                </button>
              ))}</div>
            </section>
          )}
        </div>
      </div>
      </article>
    </div>
  );
}
