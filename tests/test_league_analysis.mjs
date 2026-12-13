import test from "node:test";
import assert from "node:assert/strict";
import { prepareLeagueSource, finalizeLeagueArticle, assertLeagueData, assertLeagueCopy, addLeagueClubComparison, LEAGUE_METRICS } from "../scripts/content_league_analysis.mjs";
import { buildReviewPacket } from "../scripts/content_language_review.mjs";
import { deriveRoundReview, validateRoundLineups } from "../scripts/content_round_review.mjs";
import { validateArticle } from "../scripts/validate_content_articles.mjs";
import { storyEvidenceHash } from "../scripts/content_story_gate.mjs";

function fixture() {
  const match={match_id:"fixture-match",competition_id:"league",competition_name:"Israeli Premier League",season_id:"season",season_name:"2026/2027",scheduled_at:"2026-09-01T16:00:00Z",status:"Ended",round_number:1,home_team_id:"home",away_team_id:"away"};
  const players=[['back','Left Back','home',86,1],['forward','Centre Forward','away',90,2],['wing','Left Forward','home',90,3]].flatMap(([id,role,team,minutes,keypasses])=>LEAGUE_METRICS.map(code=>({appearance_id:id,player_id:id,match_id:match.match_id,team_id:team,formation_position:role,minutes_played:minutes,metric_code:code,value_numeric:code==='key_passes'?keypasses:code==='total_shots'?2:5})));
  return {matches:[match],players};
}

// Synthetic reviews are test fixtures only. Production authorship comes from real roles.
function authored(source) {
  const claim={text:"המגנים תרמו במסירה.",evidenceIds:["position.fullbacks"]};
  const editorial={headline:"המגנים והמסירה",headlineEvidenceIds:claim.evidenceIds,dek:"המגנים השתתפו בהתקפה.",dekEvidenceIds:claim.evidenceIds,sections:["creation","shooting","progression"].map(id=>({heading:`השוואת תפקידים ${id}`,insightIds:[id],paragraphs:[claim]})),takeaways:[claim,claim,claim],conclusion:"תרומתם ניכרה במסירה.",conclusionEvidenceIds:claim.evidenceIds};
  const graphics=["creation","progression"].map(id=>({id,type:"league_role_comparison",layout:"grouped",groups:["fullbacks","centre_forwards"],metrics:["key_passes"],unit:"per90",titleHe:"המגנים והחלוצים במסירה",subtitleHe:"לפי דקות המשחק בעמדה",placementInsightId:id,evidenceIds:["position.fullbacks","position.centre_forwards"]}));
  const a={schemaVersion:2,kind:"league_analysis",model:"gpt-6-astra",authorship:{analystAgentId:"fixture:analyst",writerAgentId:"fixture:writer",editorAgentId:"fixture:editor",reviewerAgentId:"fixture:reviewer"},aiDisclosure:"הכתבה נכתבה בעזרת בינה מלאכותית.",draftEditorial:{...editorial,headline:"נוסח טיוטה"},editorial,analysisPlan:{thesis:"תפקידים שונים במסירה",rankedInsights:["creation","shooting","progression"].map(id=>({id,evidenceIds:claim.evidenceIds})),graphics}};
  // Contract fixtures do not substitute for real judgments about narrative value.
  a.analysisPlan.storyBrief={status:"ready",questionHe:"מה מראה ההשוואה?",answerHe:"תפקידי המסירה שונים.",tensionHe:"הבדל בין תפקידי המשחק.",whyItMattersHe:"הקשר לתרומה בהתקפה.",evidenceIds:claim.evidenceIds};
  const p=buildReviewPacket(a),sentenceReviews=p.sentences.map(s=>({...s,verdict:"passed",noteHe:"Synthetic test fixture"}));
  const checks=Object.fromEntries(["naturalHebrew","footballHebrew","numericClarity","cohesiveNarrative","storyValue","numberDiscipline","highVolumeComparisonsOnly","evidenceFaithfulness","gameStateContext","graphicRelevance","explanatoryDepth","playerRoleAttribution","historicalAuditComplete"].map(k=>[k,true]));
  a.editorialReview={mode:"codex_skill_editor",model:a.model,status:"passed",writerAgentId:a.authorship.writerAgentId,editorAgentId:a.authorship.editorAgentId,draftHash:p.draftHash,finalHash:p.finalHash,sentenceReviews,checks,changes:[1,2,3].map(i=>({location:`fixture.${i}`,original:"נוסח טיוטה",revised:"נוסח סופי",reasonHe:"Synthetic test fixture"}))};
  a.qualityReview={mode:"codex_skill_quality_gate",model:a.model,status:"passed",reviewerAgentId:a.authorship.reviewerAgentId,reviewedHash:p.finalHash,numberlessHash:p.numberlessHash,sentenceReviews:structuredClone(sentenceReviews),checks,issues:[],attempt:1,numberlessReview:{status:"passed",articleStillCoherent:true,summaryHe:"Synthetic test fixture",issues:[]}};
  a.qualityReview.storyReview={status:"passed",briefHash:p.storyBriefHash,summaryHe:"סיכום סינתטי לצורך בדיקת החוזה בלבד.",explanationHe:"הסבר סינתטי לצורך בדיקת החוזה בלבד.",readerValueHe:"ערך סינתטי לצורך בדיקת החוזה בלבד.",sectionProgression:editorial.sections.map((s,sectionIndex)=>({sectionIndex,addsHe:"תרומה סינתטית לצורך הבדיקה."})),issues:[]};
  a.qualityReview.storyReview.reviewedContentHash=p.storyContentHash;
  a.qualityReview.storyReview.evidenceHash=storyEvidenceHash(a.analysisPlan.storyBrief,source.evidence);
  return a;
}

test("rates use each appearance's minutes once and avoid double rounding",()=>{
  const source=prepareLeagueSource(fixture(),{slug:"fixture-league"});
  const metric=source.groups.find(g=>g.id==='fullbacks').metrics.key_passes;
  assert.equal(metric.per90,1.05);assert.equal(metric.per90OneDecimal,1.0);
  assert.equal(source.summary.appearances,3);assert.equal(source.groups.find(g=>g.id==='wing_forwards').metrics.key_passes.per90,3);
});
test("reject duplicate, missing and foreign-window inputs instead of zero filling",()=>{
  let raw=fixture();raw.players.push(raw.players[0]);assert.throws(()=>prepareLeagueSource(raw,{slug:"fixture"}),/Duplicate/);
  raw=fixture();raw.players.splice(0,1);assert.throws(()=>prepareLeagueSource(raw,{slug:"fixture"}),/Incomplete/);
  raw=fixture();raw.matches[0].status="Live";assert.throws(()=>prepareLeagueSource(raw,{slug:"fixture"}),/Nonterminal/);
  raw=fixture();raw.players[0].team_id="outside";assert.throws(()=>prepareLeagueSource(raw,{slug:"fixture"}),/identity/);
});
test("tampered derived rates and snapshots fail recomputation",()=>{
  const source=prepareLeagueSource(fixture(),{slug:"fixture"});source.groups[0].metrics.key_passes.per90=99;assert.throws(()=>assertLeagueData(source),/differs/);
  const changed=prepareLeagueSource(fixture(),{slug:"fixture"});changed.snapshot.appearances[0].minutes=90;assert.throws(()=>assertLeagueData(changed),/hash changed/);
});
test("finalization is pending and publication validation accepts reviewed league schema",()=>{
  const source=prepareLeagueSource(fixture(),{slug:"fixture"}),a=authored(source),candidate=finalizeLeagueArticle(source,a);
  assert.equal(candidate.status,"draft");assert.equal(candidate.approval.status,"pending");assert.equal(candidate.publishedAt,null);
  const promoted={...candidate,status:"published",publishedAt:new Date().toISOString(),generation:{...candidate.generation,mode:"codex_skill"},approval:{status:"approved",approvedAt:new Date().toISOString(),note:"Synthetic test fixture"}};
  assert.deepEqual(validateArticle(promoted,"fixture.json"),[]);
});
for (const model of ["gpt-6.1-sol", "gpt-6.3-astra"]) test(`${model} finalizes with matching recorded roles and retains review gates`,()=>{
  const source=prepareLeagueSource(fixture(),{slug:"fixture"}),a=authored(source);
  a.model=a.editorialReview.model=a.qualityReview.model=model;
  const candidate=finalizeLeagueArticle(source,a);
  for(const role of ["model","analystModel","writerModel","editorModel","qualityModel"])
    assert.equal(candidate.generation[role],model);
  assert.equal(candidate.approval.status,"pending");
  a.qualityReview.model="gpt-6-astra";
  assert.throws(()=>finalizeLeagueArticle(source,a),/matching recorded/);
  a.qualityReview.model=model;
  a.qualityReview.checks.storyValue=false;
  assert.throws(()=>finalizeLeagueArticle(source,a),/incomplete/);
});
test("league finalization requires the story contract even when all old review checks pass",()=>{
  const source=prepareLeagueSource(fixture(),{slug:"fixture"}),a=authored(source);
  delete a.analysisPlan.storyBrief;
  assert.throws(()=>finalizeLeagueArticle(source,a),/pre-draft story brief/);
});
test("review hashes bind chart metrics and disclosure as well as prose",()=>{
  const source=prepareLeagueSource(fixture(),{slug:"fixture"});
  for(const mutate of [a=>a.analysisPlan.graphics[0].metrics.push("total_shots"),a=>a.aiDisclosure+=" טקסט נוסף.",a=>a.editorial.headline+=" תיקון"]){const a=authored(source);mutate(a);assert.throws(()=>assertLeagueCopy(source,a),/changed|exact/);}
});
test("reject omitted reviews, duplicate coverage and incorrect numeric claims",()=>{
  const source=prepareLeagueSource(fixture(),{slug:"fixture"});let a=authored(source);a.qualityReview.checks.storyValue=false;assert.throws(()=>finalizeLeagueArticle(source,a),/incomplete/);
  a=authored(source);a.qualityReview.sentenceReviews[1]=a.qualityReview.sentenceReviews[0];assert.throws(()=>finalizeLeagueArticle(source,a),/every exact/);
  a=authored(source);a.editorial.sections[0].paragraphs=[{text:"המגנים רשמו 99 מסירות.",evidenceIds:["position.fullbacks"]}];assert.throws(()=>finalizeLeagueArticle(source,a),/Unsupported number/);
});

test("club comparisons exclude the focal club and use all roles in share denominators", () => {
  const original = prepareLeagueSource(fixture(), {slug:"fixture"});
  const source = addLeagueClubComparison(original, {home:"בית",away:"חוץ"}, {back:"מגן"});
  assert.equal(original.clubComparison, undefined);
  assert.equal(source.snapshotHash, original.snapshotHash);
  const home = source.clubComparison.clubs.find(c => c.teamId === "home");
  const back = home.groups.find(g => g.id === "left_back");
  assert.equal(back.metrics.key_passes.per90, 1.05);
  assert.equal(back.metrics.key_passes.teamShare, 25); // 1 of all 4 team key passes.
  assert.equal(home.rest.groups.find(g => g.id === "centre_forwards").metrics.key_passes.per90, 2);
  assert.equal(home.groups.find(g => g.id === "centre_forwards").metrics.key_passes.per90, null);
  assert.equal(home.byMatch[0].groups.find(g => g.id === "left_back").minutes, 86);
  assert.equal(source.evidence.find(e => e.id === "league.player.back").context.minutes, 86);
  assert.doesNotThrow(() => assertLeagueData(source));
});

test("club comparison tampering cannot survive source validation", () => {
  const source = addLeagueClubComparison(prepareLeagueSource(fixture(), {slug:"fixture"}), {home:"בית",away:"חוץ"});
  for (const mutate of [s => s.clubComparison.clubs[0].rest.groups[0].metrics.key_passes.per90 = 88, s => s.evidence.at(-1).values.push(99)]) {
    const changed = structuredClone(source); mutate(changed);
    assert.throws(() => assertLeagueData(changed), /differs/);
  }
  assert.throws(() => addLeagueClubComparison(prepareLeagueSource(fixture(), {slug:"fixture"}), {home:"בית"}), /every club/);
});

test("club graphics require their own evidence, a single rest baseline and nonoverlapping roles", () => {
  const source = addLeagueClubComparison(prepareLeagueSource(fixture(), {slug:"fixture"}), {home:"בית",away:"חוץ"});
  const make = () => {
    const a = authored(source);
    a.analysisPlan.graphics[0] = {...a.analysisPlan.graphics[0],type:"league_club_comparison",layout:"matrix",unit:"team_share",clubs:["home"],groups:["fullbacks","wing_forwards"],evidenceIds:["club.home.position.fullbacks","club.home.position.wing_forwards"]};
    return a;
  };
  let a=make();a.analysisPlan.graphics[0].clubs=["unknown"];
  assert.throws(()=>assertLeagueCopy(source,a),/graphic club/);
  a=make();a.analysisPlan.graphics[0].includeRest=true;
  assert.throws(()=>assertLeagueCopy(source,a),/rest evidence/);
  a=make();a.analysisPlan.graphics[0].groups=["fullbacks","left_back"];
  assert.throws(()=>assertLeagueCopy(source,a),/not overlap/);
});

test("round summaries count played games, retain pending fixtures and apply point deductions", () => {
  const game = (round, home, away) => ({ round, home, away, date: "2026-12-06", source: "match report" });
  const snapshot = {
    seasonName: "2026/27",
    clubs: { A: { id: "a", adjustment: -1 }, B: { id: "b" }, C: { id: "c" }, D: { id: "d" } },
    fixtures: [{ ...game(1, "A", "B"), homeGoals: 2, awayGoals: 1 }],
    pending: [game(1, "C", "D"), game(2, "A", "C"), game(2, "D", "B"), game(3, "D", "A"), game(3, "B", "C")],
    records: [],
  };
  const result = deriveRoundReview(snapshot);
  assert.equal(result.summary.matches, 1);
  assert.equal(result.evidence.find(r => r.id === "a").context.points, 2);
  assert.equal(result.evidence.find(r => r.id === "c").context.played, 0);
  assert.throws(() => deriveRoundReview({ ...snapshot, pending: snapshot.pending.slice(1) }), /Incomplete/);
  assert.throws(() => deriveRoundReview({ ...snapshot, pending: [...snapshot.pending, game(3, "B", "A")] }), /repeated/);
});

test("a round lineup cannot reuse the same player in the second eleven", () => {
  const lineup = n => Array.from({ length: 11 }, (_, i) => ({
    evidenceId: "player-" + n + "-" + i, nameHe: "שחקן " + n + "-" + i, teamHe: "מועדון",
    roleHe: i === 0 ? "שוער" : "שחקן שדה", reasonHe: "הצטיין בתפקידו.",
  }));
  const graphics = [1, 2].map(n => {
    const rows = lineup(n);
    return { type: "league_lineup", formation: "4-3-3", titleHe: "ההרכב", subtitleHe: "הבחירות שלנו",
      placementInsightId: "selection", lineup: rows, evidenceIds: rows.map(r => r.evidenceId) };
  });
  const evidence = new Map(graphics.flatMap(g => g.lineup.map(row => [row.evidenceId, { context: { ...row, values: [] } }])));
  const insights = new Set(["selection"]);
  assert.doesNotThrow(() => validateRoundLineups(graphics, evidence, insights));
  graphics[1].lineup[0] = graphics[0].lineup[0];
  graphics[1].evidenceIds[0] = graphics[0].evidenceIds[0];
  assert.throws(() => validateRoundLineups(graphics, evidence, insights), /selected twice/);
});

test("round ratings average each scored appearance once and exclude pending and unrelated fixtures", () => {
  const games = [
    [1,"A","B"], [1,"C","D"], [2,"C","A"], [2,"D","B"], [3,"A","D"], [3,"B","C"],
  ].map(([round, home, away]) => ({ round, home, away, date: `2026-10-0${round}`, source: "fixture", homeGoals: 1, awayGoals: 1 }));
  const snapshot = {
    seasonName: "2026/27", clubs: Object.fromEntries(["A","B","C","D"].map(team => [team,{ id: team }])),
    fixtures: games.slice(0,4), pending: games.slice(4),
    records: [{ id: "player", playerId: "uuid", nameHe: "A", teamHe: "A", label: "A", fact: "a", sources: ["source"], values: [] }],
  };
  const derive = (observations) => deriveRoundReview({ ...snapshot, playerRatings: [{ playerId: "uuid", games: observations }] });
  const first = { ...games[0], rating: 8.1 };
  const second = { ...games[2], rating: 6.4 };
  assert.deepEqual(derive([first, second]).lineupRatings.player, { average: 7.25, count: 2 });
  assert.deepEqual(derive([]).lineupRatings.player, { average: null, count: 0 });
  assert.throws(() => derive([first, first]), /duplicate fixture/);
  assert.throws(() => derive([{ ...games[4], rating: 7 }]), /completed first-round/);
  assert.throws(() => derive([{ ...games[1], rating: 7 }]), /completed first-round/);
  assert.throws(() => derive([{ ...first, rating: null }]), /Invalid or unsourced/);
});
