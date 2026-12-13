import test from "node:test";
import assert from "node:assert/strict";
import { identifiedShots, matchGraphicEvidence } from "../scripts/content_match_graphics.mjs";
import { assertStoredStoryGate } from "../scripts/content_story_gate.mjs";
import { reviewedName } from "../scripts/generate_content_article.mjs";

const central = { type: "central_attempts", focusPlayerId: "striker",
  evidenceIds: ["mechanism.chance_creation", "match.shot_map"] };
const sequence = { type: "shot_sequence", evidenceIds: ["mechanism.decisive_window", "match.shot_map"] };
const touchIds = ["starter", "sub", "striker"];
const touch = { type: "touch_return", playerIds: touchIds, evidenceIds: touchIds.map(id => "player.match." + id) };
const graphic = (source, spec) => matchGraphicEvidence(source, [spec])[0].context;

function fixture() {
  const player = (playerId, teamId, minutes, touches, total_shots) => ({
    playerId, teamId, minutes, nameHe: "שם משותף", roleGroup: "Attacker",
    metrics: { touches, total_shots, goals: 0, assists: 0 },
  });
  const players = [player("starter","h",60,15,0), player("sub","h",30,10,0),
    player("header","h",90,41,2), player("striker","a",85,26,2), player("wing","a",90,34,1)];
  const shots = [
    ["striker",1,88,35], ["wing",1,92,55], ["striker",15,94,65],
    ["header",16,96,43], ["header",85,94,55], ["wing",90,87,47],
  ].map(([id,minute,x,y],index) => ({
    eventId: "e" + index, minute, eventTime: minute + "'", x, y, xg: .1, outcome: "Missed",
    teamId: players.find(p => p.playerId === id).teamId, bodyPart: id === "header" ? "Header" : "Right Foot",
  }));
  const rawShots = ["striker","wing","striker","header","header","wing"].map((player_id,i) =>
    ({ event_id: shots[i].eventId, player_id })).reverse();
  const team = (teamId, possession, onTarget) => ({ teamId,
    stats: { team_possession: possession, team_shots_on_target: onTarget, team_total_shots: 4 } });
  const units = shots => Object.fromEntries(["defenders","midfielders","attackers"].map((key, i) =>
    [key, { playerCount: 3, shots: shots[i], keyPasses: i }]));
  const unitMatchups = { home: units([2,2,0]), away: units([0,1,3]) };
  const audit = side => ({ fullMatchCreationByUnit: Object.entries(unitMatchups[side]).map(([unitKey,u]) => ({ unitKey, ...u })) });
  return {
    kind: "match_review", teams: { home: team("h",62,1), away: team("a",38,3) }, players, shots, _workbench: {rawShots},
    mechanismContext: {
      centralPenaltyAreaRule: { minimumX: 88, minimumY: 35, maximumY: 65 }, hasDecisiveWindowSignal: true,
      decisiveWindow: { start: 1, end: 15, home: { shots: 0, xg: 0 }, away: { shots: 3, xg: .3 } },
      teams: { home: audit("home"), away: audit("away") },
    }, unitMatchups, gameStateContext: { rawShotTotalsNeedGameStateContext: false },
    insightCandidates: [
      { id: "q", category: "quality", evidenceIds: [...central.evidenceIds,"team.quality"] },
      { id: "w", category: "flow", evidenceIds: [...sequence.evidenceIds,"flow.shot_windows"] },
      { id: "s", category: "style", evidenceIds: ["player.match.starter"] },
    ],
  };
}

test("the central area includes its boundaries, one player and every opponent, matched by ID", () => {
  const source = fixture();
  const groups = graphic(source, central).groups;
  assert.deepEqual(groups.map(g => g.shots.map(s => s.eventId)), [["e3","e4"],["e0","e2"]]);
  assert.deepEqual(groups.map(g => [g.individual,g.xg]), [[false,.2],[true,.2]]);
  source.shots[3].bodyPart = null;
  assert.throws(() => graphic(source, central), /body part/);
});

test("a sequence keeps every shot in the same minute and reconciles totals", () => {
  const source = fixture();
  assert.deepEqual(graphic(source, sequence).shots.map(s => s.minute), [1,1,15]);
  source.mechanismContext.decisiveWindow.away.xg = .2;
  assert.throws(() => graphic(source, sequence), /inconsistent/);
});

test("a real graphic cannot be attached to a section about something else", () => {
  const sections = [{ insightIds: ["w"], paragraphs: [{ evidenceIds: ["team.volume"] }] }];
  assert.throws(() => matchGraphicEvidence(fixture(), [{...sequence, placementInsightId:"w"}], {sections}), /adjacent text/);
});

test("missing, duplicate and misattributed shots cannot become evidence", () => {
  for (const id of [null, "e0"]) {
    const source = fixture();
    source.shots[1].eventId = id;
    assert.throws(() => graphic(source, sequence), /missing or duplicate/);
  }
  const source = fixture();
  source._workbench.rawShots.find(s => s.event_id === "e0").player_id = "starter";
  assert.throws(() => graphic(source, sequence), /shooter/);
});

test("zero is a recorded result, a missing statistic or player citation blocks the comparison", () => {
  const source = fixture();
  assert.deepEqual(graphic(source, touch).rows.map(r => [r.totals.touches,r.totals.total_shots]), [[25,0],[26,2]]);
  assert.throws(() => graphic(source, {...touch, evidenceIds: touch.evidenceIds.slice(1)}), /must cite/);
  assert.throws(() => graphic(source, {...touch, playerIds: ["starter","starter"]}), /different players/);
  delete source.players[0].metrics.total_shots;
  assert.throws(() => graphic(source, touch), /missing player/);
});

test("team contrast and unit totals must be available and consistent", () => {
  const source = fixture();
  const unit = { type: "unit_distribution", evidenceIds: ["mechanism.chance_creation"] };
  assert.equal(graphic(source, unit).rows[0].home.shots, 2);
  source.unitMatchups.home.defenders.shots++;
  assert.throws(() => graphic(source, unit), /incomplete unit/);
  assert.throws(() => graphic(source, { type: "team_contrast", metricCodes: ["team_possession","unknown"] }), /unavailable/);
  assert.throws(() => graphic(source, { type: "fabricated" }), /unknown type/);
});


test("Hebrew names require the player's own reviewed evidence", () => {
  const cards = [{ playerId: "p", nameHe: "דני", evidenceIds: ["player.match.p"] }];
  assert.equal(reviewedName("p", "Danny", cards), "דני");
  assert.equal(reviewedName("q", "Danny", cards), "Danny");
  cards[0].evidenceIds = ["player.match.q"];
  assert.equal(reviewedName("p", "Danny", cards), "Danny");
});


test("stored graphics are re-derived from the finalized article and protected against edits", () => {
  const source = fixture(), graphics = [central, sequence, touch];
  const article = { ...source, shots: identifiedShots(source), analysisPlan: {graphics}, evidence: matchGraphicEvidence(source, graphics) };
  delete article._workbench;
  assert.doesNotThrow(() => assertStoredStoryGate(article));
  article.players[0].metrics.touches++;
  assert.throws(() => assertStoredStoryGate(article), /differs/);
});
