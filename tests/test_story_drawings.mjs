import { test } from "node:test";
import assert from "node:assert/strict";
import { checkDrawings, prepareDrawing } from "../scripts/content_drawings.mjs";
import { renderDrawing } from "../src/blog/StoryDrawing.mjs";
import { buildReviewPacket, visibleSentenceEntries } from "../scripts/content_language_review.mjs";
import { postprocessVisibleCopy } from "../scripts/postprocess_content_article.mjs";
import { readFileSync } from "node:fs";
import { validateReader } from "../scripts/content_reader.mjs";

test("the published match retains both reviewed drawings without internal reporting", () => {
  const file = "juventus-at-hapoel-be-er-sheva-2026-12-10.json";
  const json = readFileSync(new URL("../src/content/reader/" + file, import.meta.url), "utf8");
  assert.doesNotMatch(json, /reportingContext|sentenceReviews|context\.reporting|evidenceIds|\/root\//);
  const article = JSON.parse(json);
  validateReader(article, file);
  assert.deepEqual(article.analysisPlan.graphics.map(g => g.id), ["finishing-chances", "strikers"]);
  assert.equal(article.playerRecaps.length, 32);
  article.analysisPlan.graphics[0].drawing.marks.pop();
  assert.throws(() => validateReader(article, file), /changed after export/);
});

function setup(){
  const data = {kind:"match_review", shots:[{eventId:"s", xg:0.12}],analysisPlan:{graphics:[]},
    editorial:{headline:"כותרת",dek:"פתיח",conclusion:"סיום",takeaways:[],sections:[
      {heading:"שאלה",insightIds:["a"],paragraphs:[{text:"החלוץ בעט.", evidenceIds:["match.shot_map"]}]}]}};
  const spec = {type:"drawing",id:"my-idea",titleHe:"מצב טוב",subtitleHe:"מה קרה",
    placementInsightId:"a",evidenceIds:["match.shot_map"],focusPlayerId:"",metricCodes:[],
    drawing:{refs:["shots/s"], width:320, height:220,altHe:"נגיחה",marks:[
      ["circle",{cx:100, cy:65, r:7, fill:"#abc"}],["text",{x:36,y:133},"הבעיטה"]]}};
  data.analysisPlan.graphics.push(prepareDrawing(data,spec));
  return data;
}
test("two different drawings can explain the same section",()=>{
  const a=setup();
  const second=structuredClone(a.analysisPlan.graphics[0]);
  second.id="another-idea";
  second.drawing.marks=[["path",{d:"M0 1L32 52",stroke:"#334455"}]];
  a.analysisPlan.graphics.push(prepareDrawing(a,second));
  assert.doesNotThrow(()=>checkDrawings(a));
  assert(visibleSentenceEntries(a.editorial,a.analysisPlan).some(e=>e.text==="הבעיטה"));
  second.id="my-idea";
  a.analysisPlan.graphics[1]=second;
  assert.throws(()=>checkDrawings(a),/Repeated/);
});
test("the review covers drawing geometry, plain-language explanations and percentages", () => {
  const a = setup();
  a.reportingContext = { presentation: "internal" };
  a.draftEditorial = structuredClone(a.editorial);
  const art = a.analysisPlan.graphics[0].drawing;
  art.expandHe = "איך קוראים את האחוזים?";
  art.detailsHe = ["באר שבע — 10%"];
  const normalized = postprocessVisibleCopy(a);
  const packet = buildReviewPacket(normalized);
  assert(packet.sentences.some(s => s.text === "באר שבע - 10%"));
  assert(packet.numberlessCopy.some(s => s.text === "באר שבע - [מספר]"));
  normalized.analysisPlan.graphics[0].drawing.marks[0][1].r++;
  assert.notEqual(buildReviewPacket(normalized).finalHash, packet.finalHash);
});
test("a valid comparison still needs evidence from the paragraph beside it", () => {
  const a = setup();
  a.editorial.sections[0].paragraphs[0].evidenceIds = ["match.result"];
  assert.throws(() => checkDrawings(a), /unrelated/);
});
test("the shot ID join must survive finalization with the same player", () => {
  const a = setup();
  a._workbench = { rawShots: [{event_id:"s", player_id:"p"}] };
  a.analysisPlan.graphics = [prepareDrawing(a, a.analysisPlan.graphics[0])];
  delete a._workbench;
  a.shots[0].playerId = "p";
  assert.doesNotThrow(() => checkDrawings(a));
  a.shots[0].playerId = "q";
  assert.throws(() => checkDrawings(a), /changed/);
});
test("changing a referenced row invalidates the drawing",()=>{
  const a=setup();
  a.shots[0].xg=0.13;
  assert.throws(()=>checkDrawings(a),/changed/);
  a.shots=[];
  assert.throws(()=>checkDrawings(a),/Unavailable/);
});
test("arbitrary scripts, external loads and event handlers are rejected",()=>{
  for(const mark of [["script",{}],["image",{href:"external"}],["rect",{onClick:"run"}],
    ["circle",{fill:"url(external)"}],["text",{dangerouslySetInnerHTML:{}},"x"]]){
    const spec=setup().analysisPlan.graphics[0];
    spec.drawing.marks=[mark];
    assert.throws(()=>renderDrawing(spec,()=>null),/Invalid/);
  }
});
