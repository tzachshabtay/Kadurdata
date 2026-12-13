import { createHash } from "node:crypto";
import { renderDrawing } from "../src/blog/StoryDrawing.mjs";

// Drawings are self-contained. Send only the fields the article actually renders.
// The complete snapshot must pass validateArticle locally before this projection.
const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const pick = (row, keys) => Object.fromEntries(keys.map(k => [k, row[k]]).filter(([,v]) => v !== undefined));
const textOnly = ({ text }) => ({ text });
const visible = new Set(["score-vs-events", "analysis-plan", "game-state-story", "number-discipline", "graphic-plan", "editorial-review", "numeric-claims"]);
const team = t => ({
  ...pick(t, ["teamId", "nameHe", "score", "color", "logoUrl"]),
  stats: pick(t.stats, ["team_total_shots", "team_expected_goals", "team_big_chances_created"]),
});

export function readerArticle(article, validateArticle) {
  const errors = validateArticle(article, article.slug);
  if (errors.length) throw new Error(errors.join("\n"));
  if (article.kind !== "match_review" || !article.analysisPlan.graphics.every(g => g.type === "drawing")) {
    throw new Error("Reader export requires self-contained match drawings.");
  }
  const { editorial: e, factCheck, editorialReview, qualityReview } = article;
  const data = {
    ...pick(article, ["slug", "kind", "language", "status", "publishedAt", "aiDisclosure"]),
    match: pick(article.match, ["matchId", "seasonId", "roundId", "competitionId", "competitionNameHe", "scheduledAt", "roundNumber"]),
    approval: pick(article.approval, ["status", "approvedAt"]),
    generation: pick(article.generation, ["pipelineVersion", "mode", "model", "reasoningEffort"]),
    authorship: Object.fromEntries(Object.entries(article.authorship).map(([role,id]) => [role,digest([article.slug,id])])),
    editorialReview: pick(editorialReview, ["mode", "status", "finalHash"]),
    qualityReview: pick(qualityReview, ["mode", "status", "checks", "issues", "reviewedHash"]),
    tags: article.tags.map(t => pick(t, ["id", "label", "kind"])),
    editorial: {
      ...pick(e, ["headline", "dek", "conclusion"]),
      sections: e.sections.map(s => ({ heading:s.heading, insightIds:s.insightIds, paragraphs:s.paragraphs.map(textOnly) })),
      takeaways: e.takeaways.map(textOnly),
    },
    teams: { home: team(article.teams.home), away: team(article.teams.away) },
    players: article.players.filter(p => p.minutes > 0).map(p => ({
      ...pick(p, ["playerId", "teamId", "nameHe", "roleGroup", "positionName", "minutes", "lineupStatus"]),
      metrics: { rating_365: p.metrics.rating_365 ?? null },
    })),
    playerRecaps: article.playerRecaps.map(p => pick(p, ["playerId", "nameHe", "text"])),
    analysisPlan: { graphics: article.analysisPlan.graphics.map(g => ({
      ...pick(g, ["type", "id", "titleHe", "subtitleHe", "placementInsightId"]),
      drawing: pick(g.drawing, ["width", "height", "altHe", "marks", "detailsHe", "expandHe"]),
    })) },
    factCheck: {
      ...pick(factCheck, ["status", "checkedAt", "evidenceCount", "claimCount"]),
      checks: factCheck.checks.map(c => visible.has(c.id)
        ? { id:c.id, status:c.status, label:c.label, detail:c.id === "editorial-review"
          ? "הנוסח נבדק בעברית, בעובדות וברצף הסיפור." : c.detail }
        : { id:c.id, status:c.status }),
    },
  };
  const result = { ...data, readerHash: digest(data) };
  validateReader(result, article.slug + ".json");
  return result;
}

// CI checks the exact public output, never a reconstructed private review.
export function validateReader({readerHash, ...data}, filename) {
  const require = (ok, message) => { if (!ok) throw new Error(filename + ": " + message); };
  require(readerHash === digest(data) && filename === data.slug + ".json", "Reader copy changed after export");
  require(data.kind === "match_review" && data.language === "he" && data.status === "published"
    && data.approval.status === "approved" && data.approval.approvedAt && data.publishedAt
    && data.generation.mode === "codex_skill" && data.generation.pipelineVersion === "match-review-v23", "Invalid publication");
  require(data.aiDisclosure && new Set(Object.values(data.authorship)).size === 4
    && data.editorialReview.status === "passed" && data.qualityReview.status === "passed"
    && data.editorialReview.finalHash === data.qualityReview.reviewedHash
    && /^[a-f0-9]{64}$/.test(data.editorialReview.finalHash)
    && !data.qualityReview.issues.length && Object.values(data.qualityReview.checks).every(Boolean)
    && data.factCheck.status === "passed" && data.factCheck.checks.every(c => c.status === "passed")
    && [...visible].every(id => data.factCheck.checks.some(c => c.id === id)), "Missing review or factual checks");
  const recaps = new Set(data.playerRecaps.map(p => p.playerId));
  require(recaps.size === data.players.length && data.players.length === data.playerRecaps.length
    && data.players.every(p => recaps.has(p.playerId) && p.minutes > 0), "Incomplete player cards");
  const graphics = data.analysisPlan.graphics;
  require(graphics.length >= 2 && graphics.length <= 4 && new Set(graphics.map(g => g.id)).size === graphics.length, "Invalid drawing count");
  for (const g of graphics) {
    require(g.type === "drawing" && data.editorial.sections.some(s => s.insightIds.includes(g.placementInsightId)), "Unplaced drawing");
    renderDrawing(g, () => null);
  }
}
