import { useState, type CSSProperties } from "react";
import type { ArticleShot, MatchArticleGraphicSpec, MatchReviewArticle } from "../content/types";

type Side = "home" | "away";
type Props = { article: MatchReviewArticle; spec: MatchArticleGraphicSpec; colors: Record<Side, string> };
type Attempts = { side: Side; individual: boolean; shots: ArticleShot[]; xg: number };
type Rule = { minimumX: number; minimumY: number; maximumY: number };
type Sequence = { start: number; end: number; shots: ArticleShot[] };
type UnitCounts = { keyPasses: number; shots: number };
type UnitRow = { key: "defenders" | "midfielders" | "attackers" } & Record<Side, UnitCounts>;
type Metric = { label: string; code: string } & Record<Side, number>;
type Output = { touches: number; total_shots: number; goals: number; assists: number };
type TouchRow = { side: Side; totals: Output; members: (Output & { minutes: number; playerId: string })[] };
const sides = ["home", "away"] as const;
const outcomes: Record<string, string> = {
  Goal: "שער", Missed: "החוצה", Blocked: "נחסמה", Saved: "נהדפה", Woodwork: "לקורה",
};
const bodyParts: Record<string, string> = {
  header: "נגיחה", "right foot": "רגל ימין", "left foot": "רגל שמאל", other: "אחר",
};

function shooter(article: MatchReviewArticle, shot: ArticleShot) {
  return article.playerRecaps?.find(row => row.playerId === shot.playerId)?.nameHe ?? shot.playerNameHe;
}

// Both the full shot map and the close-up use metres. Only the SVG viewport changes.
export function ShotPitch({ depth, rule }: { depth: number; rule?: Rule }) {
  return (
    <g aria-hidden="true">
      {Array.from({ length: Math.ceil(depth / 5.25) }, (_, index) => (
        <rect key={index} y={index * 5.25} width="68" height={Math.min(5.25, depth - index * 5.25)}
          fill={index % 2 ? "#234c3e" : "#1d4537"} />
      ))}
      {rule && <rect x={rule.minimumY * .68} y="0" width={(rule.maximumY - rule.minimumY) * .68}
        height={(100 - rule.minimumX) * 1.05} fill="#477b66" fillOpacity=".85" stroke="#94bda8" strokeWidth=".1" strokeDasharray=".45 .4" />}
      <g className="article-pitch-lines">
        <rect width="68" height={depth} />
        <path d="M13.84 0 V16.5 H54.16 V0 M24.84 0 V5.5 H43.16 V0" />
        <path d="M26.69 16.5 A9.15 9.15 0 0 0 41.31 16.5" />
        <path d="M0 52.5 H68 M24.85 52.5 A9.15 9.15 0 0 1 43.15 52.5" />
        <path d="M30.34 0 V-2.44 H37.66 V0" className="article-pitch-goal" />
      </g>
      <circle cx="34" cy="11" r="0.25" fill="#b0c2b7" />
      <circle cx="34" cy="52.5" r="0.25" fill="#b0c2b7" />
    </g>
  );
}

function AttemptsPanel({ article, group, rule, color }: {
  article: MatchReviewArticle; group: Attempts; rule: Rule; color: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const team = article.teams[group.side];
  const name = group.individual ? shooter(article, group.shots[0]) : team.nameHe;
  return (
    <section className="attempts-panel" style={{ "--line-color": color } as CSSProperties}>
      <header>
        <div><span>{group.individual ? team.nameHe : "כל הקבוצה"}</span><strong>{name}</strong></div>
        <b dir="ltr">{group.xg.toFixed(2)} <small>xG</small></b>
      </header>
      <svg viewBox="12 -3 44 22" role="img" aria-label={`מיקומי הבעיטות של ${name} ממרכז הרחבה`}>
        <ShotPitch depth={52.5} rule={rule} />
        {group.shots.map((shot, index) => ({ shot, index }))
          .sort((a, b) => Number(a.shot.eventId === active) - Number(b.shot.eventId === active))
          .map(({ shot, index }) => (
          <g key={shot.eventId} className={active && active !== shot.eventId ? "muted-attempt" : ""}
            transform={`translate(${shot.y * .68},${(100 - shot.x) * 1.05})`}>
            <title>{`${shot.eventTime} ${shooter(article, shot)} · ${outcomes[shot.outcome] ?? shot.outcome}`}</title>
            {shot.outcome === "Goal" && <circle r="1.42" stroke="#f6cc63" strokeWidth=".19" fill="none" />}
            <circle r="1.04" stroke="#11241b" strokeWidth=".14" fill={shot.outcome === "Goal" ? "#f6cc63" : "#fff"} />
            <text textAnchor="middle" y=".42" fontSize="1.3" fontWeight="900" fill="#10201c">{index + 1}</text>
          </g>
        ))}
      </svg>
      <div className="attempts-list">
        {group.shots.map((shot, index) => (
          <button type="button" key={shot.eventId} className={shot.outcome === "Goal" ? "scored" : ""}
            aria-pressed={active === shot.eventId}
            onClick={() => setActive(active === shot.eventId ? null : shot.eventId)}>
            <b>{index + 1}</b>
            <time dir="ltr">{shot.eventTime}</time>
            <span>{!group.individual && <strong>{shooter(article, shot)}</strong>}
              {bodyParts[shot.bodyPart?.toLowerCase() ?? ""] ?? "אחר"}</span>
            <strong>{outcomes[shot.outcome] ?? shot.outcome}</strong>
            <bdi dir="ltr">{shot.xg.toFixed(2)}</bdi>
          </button>
        ))}
      </div>
    </section>
  );
}

function ShotSequence({ article, colors, data }: Props & { data: Sequence }) {
  const byTime = new Map<string, ArticleShot[]>();
  for (const shot of data.shots) {
    const cluster = byTime.get(shot.eventTime) ?? [];
    cluster.push(shot);
    byTime.set(shot.eventTime, cluster);
  }
  return (
    <div className="shot-run">
      <div className="run-summary">
        <strong>דקות <bdi dir="ltr">{data.start}–{data.end}</bdi></strong>
        {sides.map(side => <span key={side}><i style={{ background: colors[side] }} />{article.teams[side].nameHe}
          <b>{data.shots.filter(shot => shot.teamId === article.teams[side].teamId).length}</b></span>)}
      </div>
      <ol>
        {[...byTime].map(([time, shots]) => (
          <li key={time}>
            <time dir="ltr">{time}</time>
            <div>{shots.map(shot => {
              const side = shot.teamId === article.teams.home.teamId ? "home" : "away";
              return <div key={shot.eventId} className={shot.outcome === "Goal" ? "scored" : ""}>
                <i style={{ background: colors[side] }} aria-label={article.teams[side].nameHe} role="img" />
                <strong>{shooter(article, shot)}</strong>
                <span>{outcomes[shot.outcome] ?? shot.outcome} · <bdi dir="ltr">{shot.xg.toFixed(2)} xG</bdi></span>
              </div>;
            })}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const unitNames = { defenders: "הגנה", midfielders: "קישור", attackers: "התקפה" };
function Comparisons({ article, colors, rows }: Props & { rows: Metric[] }) {
  return (
    <div className="story-comparison">
      <div className="comparison-clubs">
        {sides.map(side => <strong key={side}><i style={{ background: colors[side] }} />{article.teams[side].nameHe}</strong>)}
      </div>
      {rows.map(row => {
        const percent = row.code === "team_possession";
        const max = percent ? 100 : Math.max(1, row.home, row.away);
        return (
          <div className="comparison-line" key={row.code}>
            <span>{row.label}</span>
            {sides.map(side => (
              <div key={side} className={side}>
                <b dir="ltr" aria-label={`${article.teams[side].nameHe} ${row[side]}`}>{row[side]}{percent && "%"}</b>
                <i><span style={{ width: `${100 * row[side] / max}%`, background: colors[side] }} /></i>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function UnitDistribution({ rows, ...props }: Props & { rows: UnitRow[] }) {
  return (
    <div className="unit-comparison">
      {(["keyPasses", "shots"] as const).map(metric => {
        const max = Math.max(1, ...rows.flatMap(row => sides.map(side => row[side][metric])));
        return <section key={metric}>
          <h3>{metric === "shots" ? "בעיטות" : "מסירות מפתח"}</h3>
          {sides.map(side => <div key={side}>
            <strong><i style={{ background: props.colors[side] }} />{props.article.teams[side].nameHe}</strong>
            {rows.map(row => {
              const count = row[side][metric];
              return <div className="unit-line" key={row.key}>
                <span>{unitNames[row.key]}</span>
                <div aria-hidden="true">{Array.from({ length: max }, (_, i) =>
                  <i key={i} style={{ background: i < count ? props.colors[side] : undefined }} />)}</div>
                <b>{count}</b>
              </div>;
            })}
          </div>)}
        </section>;
      })}
    </div>
  );
}

function TouchReturn({ article, colors, rows }: Props & { rows: TouchRow[] }) {
  const max = Math.max(1, ...rows.map(row => row.totals.touches));
  return (
    <div className="touch-return">
      {rows.map(({ side, members, totals }) => (
        <section key={side}>
          <header><strong>{article.teams[side].nameHe}</strong>
            <span><b>{totals.touches}</b> נגיעות</span>
          </header>
          <div className="touch-stripe" aria-hidden="true">
            {members.map((p, index) => (
              <i key={p.playerId} style={{ width: `${100 * p.touches / max}%`, backgroundColor: colors[side] }}
                className={index % 2 ? "patterned" : ""} />
            ))}
          </div>
          <div className="touch-players">
            {members.map((p, index) => (
              <div key={p.playerId}>
                <i style={{ backgroundColor: colors[side] }} className={index % 2 ? "patterned" : ""} />
                {article.playerRecaps?.find(r => r.playerId === p.playerId)?.nameHe}
                <small>{p.touches} נגיעות · {p.minutes} דקות</small>
              </div>
            ))}
          </div>
          <div className="touch-finish">
            <span><b>{totals.total_shots}</b> בעיטות</span>
            <span><b>{totals.goals}</b> שערים</span>
            <span><b>{totals.assists}</b> בישולים</span>
          </div>
        </section>
      ))}
    </div>
  );
}

export function MatchStoryGraphic(props: Props) {
  const { article, spec, colors } = props;
  const data = article.evidence.find(item => item.id === `graphic.${spec.type}`)?.context;
  if (!data) return null;
  return (
    <figure className={`story-graphic story-detail detail-${spec.type}`}>
      <figcaption><div><strong>{spec.titleHe}</strong><small>{spec.subtitleHe}</small></div></figcaption>
      {spec.type === "central_attempts" && <>
        <div className="attempts-pair">
          {(data.groups as Attempts[]).map(group =>
            <AttemptsPanel key={group.side} article={article} group={group} color={colors[group.side]} rule={data.rule as Rule} />)}
        </div>
        <p className="attempts-note">בחרו בעיטה כדי להדגיש את מיקומה במגרש. טבעת זהובה מסמנת שער. ליד כל ניסיון מופיע הסיכוי לכיבוש לפי xG.</p>
      </>}
      {spec.type === "shot_sequence" && <ShotSequence {...props} data={data as Sequence} />}
      {spec.type === "unit_distribution" && <UnitDistribution {...props} rows={data.rows as UnitRow[]} />}
      {spec.type === "touch_return" && <TouchReturn {...props} rows={data.rows as TouchRow[]} />}
      {spec.type === "team_contrast" && <Comparisons {...props} rows={data.rows as Metric[]} />}
    </figure>
  );
}
