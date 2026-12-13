// Both editorial review and the reader see the same slice of the events.
// Names are joined by ID only, after the Hebrew player cards are reviewed.
export const matchGraphicTypes = [
  "drawing",
  "match_flow", "shot_map", "team_history", "tactical_heatmap", "player_focus",
  "shot_sequence", "central_attempts", "unit_distribution", "team_contrast", "touch_return",
];
export const matchStoryGuidance = "בחרו שאלה שהתוצאה לבדה משאירה פתוחה. התחילו במהלך, בהחלטה או בפער מפתיע. בדקו גם הסבר מתחרה ואת מצב התוצאה באותו רגע. כל חלק צריך לשנות משהו בהבנה של הקורא, והסיום צריך לענות על השאלה. בחרו גרפיקה לפי מה שאפשר לראות בה מעבר לטקסט. אם ההמחשה מסובכת יותר מהמשפט שהיא מלווה, השאירו את המשפט לבדו.";
const sides = ["home", "away"];
const units = ["defenders", "midfielders", "attackers"];
const metricLabels = {
  team_possession: "החזקה בכדור",
  team_total_shots: "בעיטות",
  team_shots_on_target: "בעיטות למסגרת",
  team_shots_inside_the_box: "בעיטות מתוך הרחבה",
  team_big_chances_created: "מצבים גדולים",
  team_passes_completed: "מסירות מדויקות",
  team_passes_into_final_third: "מסירות לשליש האחרון",
  team_key_passes: "מסירות מפתח",
  team_crosses_completed: "הגבהות מדויקות",
  team_goalkeeper_saves: "הצלות",
  team_possession_lost: "איבודי כדור",
  team_interceptions: "חטיפות",
};

export function identifiedShots(source) {
  if (!source._workbench) return source.shots;
  const byEvent = new Map(source._workbench.rawShots.map(row => [row.event_id, row.player_id]));
  return source.shots.map(shot => ({ ...shot, playerId: byEvent.get(shot.eventId) ?? null }));
}

function centralShots(source) {
  const rule = source.mechanismContext.centralPenaltyAreaRule;
  return identifiedShots(source).filter(({ x, y }) =>
    Number.isFinite(x) && Number.isFinite(y) && x >= rule.minimumX && x <= 100 && y >= rule.minimumY && y <= rule.maximumY);
}

const sumXg = shots => Number(shots.reduce((sum, shot) => sum + shot.xg, 0).toFixed(2));
const isCount = n => Number.isInteger(n) && n >= 0;
const check = (ok, detail) => { if (!ok) throw new Error(`Match graphic: ${detail}`); };

function checkedRows(source, shots, requireBodyPart = false) {
  const players = new Map(source.players.map(player => [player.playerId, player]));
  check(shots.length && shots.every(s => s.eventId) && new Set(shots.map(s => s.eventId)).size === shots.length, "missing or duplicate attempts");
  for (const shot of shots) {
    const player = players.get(shot.playerId);
    check(player?.minutes > 0 && player.teamId === shot.teamId && sides.some(s => source.teams[s].teamId === shot.teamId), "shooter and team must agree");
    check(shot.eventTime && Number.isFinite(shot.minute) && shot.outcome
      && Number.isFinite(shot.xg) && shot.xg >= 0 && shot.xg <= 1, "incomplete attempt");
    if (requireBodyPart) check(shot.bodyPart, "body part unavailable");
  }
  return shots.sort((a, b) => a.minute - b.minute);
}

function graphicContext(source, spec) {
  const { teams, mechanismContext, unitMatchups } = source;
  const { type, metricCodes, focusPlayerId, evidenceIds } = spec;
  const cite = id => check(evidenceIds.includes(id), `${type} must cite ${id}`);
  if (type === "touch_return") {
    const ids = spec.playerIds;
    check(Array.isArray(ids) && ids.length >= 2 && ids.length <= 4 && new Set(ids).size === ids.length, "select two to four different players");
    const keys = ["touches", "total_shots", "goals", "assists"];
    const players = ids.map(playerId => {
      const player = source.players.find(p => p.playerId === playerId);
      check(player?.minutes > 0 && sides.some(s => teams[s].teamId === player.teamId)
        && keys.every(key => isCount(player.metrics?.[key])), "missing player or touch comparison statistics");
      cite(`player.match.${playerId}`);
      return { playerId, teamId: player.teamId, minutes: player.minutes,
        ...Object.fromEntries(keys.map(key => [key, player.metrics[key]])) };
    });
    const rows = sides.map(side => {
      const members = players.filter(p => p.teamId === teams[side].teamId);
      check(members.length, "touch comparison needs both teams");
      return { side, members, totals: Object.fromEntries(keys.map(key =>
        [key, members.reduce((sum, player) => sum + player[key], 0)])) };
    });
    return { rows };
  }
  if (type === "central_attempts") {
    cite("mechanism.chance_creation");
    cite("match.shot_map");
    const focus = source.players.find(p => p.playerId === focusPlayerId && p.minutes > 0);
    check(focus && sides.some(s => teams[s].teamId === focus.teamId), "invalid central shooter");
    const central = centralShots(source);
    const groups = sides.map(side => {
      const teamId = teams[side].teamId;
      const individual = teamId === focus.teamId;
      const shots = checkedRows(source, central.filter(s => s.teamId === teamId
        && (!individual || s.playerId === focusPlayerId)), true);
      return { side, individual, shots, xg: sumXg(shots) };
    });
    return { rule: mechanismContext.centralPenaltyAreaRule, groups };
  }
  if (type === "shot_sequence") {
    cite("mechanism.decisive_window");
    cite("match.shot_map");
    const window = mechanismContext.decisiveWindow;
    check(window && window.start <= window.end, "no decisive window");
    const { start, end } = window;
    const shots = checkedRows(source, identifiedShots(source).filter(s => s.minute >= start && s.minute <= end));
    for (const side of sides) {
      const attempts = shots.filter(s => s.teamId === teams[side].teamId);
      check(attempts.length === window[side].shots && sumXg(attempts) === window[side].xg,
        "attempts or xG inconsistent with the decisive window");
    }
    return { start, end, shots };
  }
  if (type === "unit_distribution") {
    cite("mechanism.chance_creation");
    const rows = units.map(key => {
      const row = { key };
      for (const side of sides) {
        const unit = unitMatchups[side][key];
        const audited = mechanismContext.teams[side].fullMatchCreationByUnit.find(u => u.unitKey === key);
        check(unit?.playerCount > 0 && isCount(unit.shots) && isCount(unit.keyPasses)
          && audited?.shots === unit.shots && audited.keyPasses === unit.keyPasses, "incomplete unit statistics");
        row[side] = { keyPasses: unit.keyPasses, shots: unit.shots };
      }
      return row;
    });
    return { rows };
  }
  if (type === "team_contrast") {
    check(Array.isArray(metricCodes) && metricCodes.length >= 2 && metricCodes.length <= 4 && new Set(metricCodes).size === metricCodes.length,
      "select two to four different metrics");
    const rows = metricCodes.map(code => {
      const home = teams.home.stats[code], away = teams.away.stats[code];
      check(Object.hasOwn(metricLabels, code) && isCount(home) && isCount(away), `unavailable metric ${code}`);
      return { code, label: metricLabels[code], home, away };
    });
    return { rows };
  }
  return null;
}

export function matchGraphicEvidence(source, graphics, editorial) {
  if (source.kind !== "match_review") return [];
  return (graphics ?? []).flatMap(spec => {
    check(matchGraphicTypes.includes(spec.type), `unknown type ${spec.type}`);
    if (spec.type === "drawing") return [];
    const context = graphicContext(source, spec);
    if (!context) return [];
    if (editorial) {
      const section = editorial.sections.find(s => s.insightIds.includes(spec.placementInsightId));
      const cited = new Set(section?.paragraphs.flatMap(p => p.evidenceIds));
      check(spec.evidenceIds.some(id => cited.has(id)), `${spec.type} does not support its adjacent text`);
    }
    const shots = context.shots ?? context.groups?.flatMap(group => group.shots);
    const values = spec.type === "touch_return"
      ? context.rows.flatMap(row => Object.values(row.totals))
      : shots
      ? [...shots.flatMap(s => [s.minute, s.xg]), ...(context.groups ?? []).flatMap(g => [g.shots.length, g.xg])]
      : context.rows.flatMap(r => sides.flatMap(side => typeof r[side] === "number" ? [r[side]] : Object.values(r[side])));
    return [{
      id: `graphic.${spec.type}`, label: spec.titleHe,
      sourceView: shots ? "api_match_shots" : spec.type === "team_contrast" ? "api_match_team_stats" : "api_match_player_stats",
      sourceRows: shots?.length ?? context.rows.length, values: [...new Set(values)], context,
    }];
  });
}
