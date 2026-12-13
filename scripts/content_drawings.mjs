import { renderDrawing } from "../src/blog/StoryDrawing.mjs";
import { hashJson } from "./content_language_review.mjs";

// A drawing is authored as geometry. It is never evaluated as JavaScript.
// Source rows are pinned before review and verified when rendering a candidate or validating publication.
export const drawingGuidance = "תכננו את האיור לפי השאלה של הקורא. כתבו בתיקיית הטיוטה קוד ציור חופשי, לפי docs/story-drawings.md. השתמשו בשמות המוכרים מהסיפור, כתבו את המסקנה בכותרת והצמידו לכל ערך את שמו ואת יחידת המידה. בהשוואה השתמשו באותו קנה מידה. אם צריך להסביר מה מסמל ציור, פשטו אותו או ותרו עליו.";

export function drawingSources(article,spec) {
  const {refs}=spec.drawing;
  if (!Array.isArray(refs)||!refs.length||refs.length>600||new Set(refs).size!==refs.length)
    throw Error('A drawing needs distinct source rows');
  return refs.map(ref=>{
    const [table,key,...fields]=ref.split('/');
    let value;
    if(table==='teams'&&['home','away'].includes(key)&&fields.length) value=article.teams[key];
    else if(table==='shots') value=article.shots.find(s=>s.eventId===key);
    else if(table==='timelineEvents') value=article.timelineEvents.find(s=>s.id===key);
    else if(table==='players') value=article.players.find(s=>s.playerId===key);
    else if(table==='evidence' && !key.startsWith('drawing.')) value=article.evidence.find(s=>s.id===key);
    for(const field of fields){
      if(value==null||!Object.hasOwn(value,field)) throw Error('Missing field '+ref);
      value=value[field];
    }
    if(value==null) throw Error('Unavailable source '+ref);
    if (table === "shots" && !fields.length) {
      // The finalized article already contains the joined player ID.
      const playerId = article._workbench?.rawShots?.find(row => row.event_id === key)?.player_id;
      if (playerId != null) value = { ...value, playerId };
    }
    return {ref,value};
  });
}

export function prepareDrawing(article, spec) {
  if (spec.type !== "drawing") throw Error("Expected a drawing");
  renderDrawing(spec, () => null);
  const sourceHash = hashJson(drawingSources(article,spec));
  return {...spec, drawing:{...spec.drawing,sourceHash}};
}

export function checkDrawings(article, authored = article) {
  const drawings = authored.analysisPlan?.graphics?.filter(g=>g.type==="drawing") ?? [];
  if (!drawings.length) return;
  if (article.kind !== "match_review") throw Error("Drawing outside a match review");
  const ids = new Set();
  for (const spec of drawings) {
    const {drawing} = prepareDrawing(article,spec);
    if (drawing.sourceHash !== spec.drawing.sourceHash) throw Error("Drawing data changed: "+spec.id);
    if (ids.has(spec.id)) throw Error("Repeated drawing ID: "+spec.id);
    ids.add(spec.id);
    const section = authored.editorial.sections.find(s=>s.insightIds.includes(spec.placementInsightId));
    const cites = new Set(section?.paragraphs.flatMap(p=>p.evidenceIds));
    if (!spec.evidenceIds.some(id=>cites.has(id))) throw Error("Drawing unrelated to section: "+spec.id);
  }
}
