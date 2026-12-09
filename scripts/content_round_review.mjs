import { hashJson } from "./content_language_review.mjs";

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

// A round recap uses completed scorelines and sourced player records. It has
// different denominators from an analysis of per-appearance role statistics.
export function deriveRoundReview(snapshot) {
  const { fixtures, pending, seasonName, clubs, records } = snapshot;
  const clubNames = Object.keys(clubs);
  const roundCount = clubNames.length - 1;
  requireValue(seasonName && roundCount > 0 && fixtures.length, "Missing round review fixtures.");
  const totals = new Map(clubNames.map(name => [name, { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 }]));
  const pairs = new Set();
  const roundSides = new Set();
  for (const match of [...fixtures, ...pending]) {
    const { home, away, round, date, source } = match;
    const pair = [home, away].sort().join("|");
    requireValue(totals.has(home) && totals.has(away) && home !== away && !pairs.has(pair), "Invalid or repeated first-round pairing.");
    requireValue(Number.isInteger(round) && round >= 1 && round <= roundCount && Number.isFinite(Date.parse(date)) && source, "Invalid calendar entry.");
    for (const team of [home, away]) {
      const key = round + "|" + team;
      requireValue(!roundSides.has(key), "Team appears twice in a matchday.");
      roundSides.add(key);
    }
    pairs.add(pair);
  }
  requireValue(pairs.size === roundCount * clubNames.length / 2, "Incomplete first-round calendar.");
  for (const { home, away, homeGoals, awayGoals } of fixtures) {
    requireValue([homeGoals, awayGoals].every(n => Number.isInteger(n) && n >= 0), "Missing final score.");
    for (const [team, gf, ga] of [[home, homeGoals, awayGoals], [away, awayGoals, homeGoals]]) {
      const t = totals.get(team);
      t.played++;
      t.goalsFor += gf;
      t.goalsAgainst += ga;
      t[gf > ga ? "wins" : gf < ga ? "losses" : "draws"]++;
    }
  }
  const dates = fixtures.map(f => f.date).sort();
  const period = { start: dates[0], end: dates.at(-1), seasonName, competitionNameHe: "ליגת העל" };
  const summary = { matches: fixtures.length, teams: clubNames.length, rounds: [...new Set(fixtures.map(f => f.round))].sort((a,b) => a-b) };
  const evidence = [{ id: "scope", label: "משחקי הסיבוב", sourceView: "fixtures", sourceRows: pairs.size, values: [fixtures.length, pairs.size, pending.length, ...summary.rounds, Number(dates.at(-1).slice(8)), ...pending.map(f => Number(f.date.slice(8)))], context: { period, pending } }];
  for (const [name, t] of totals) {
    const club = clubs[name];
    const points = t.wins * 3 + t.draws + (club.adjustment ?? 0);
    const results = fixtures.filter(f => f.home === name || f.away === name);
    const scores = results.flatMap(f => [f.homeGoals, f.awayGoals]);
    evidence.push({
      id: club.id, label: name, sourceView: "fixtures", sourceRows: t.played,
      values: [...new Set([...Object.values(t), points, t.wins * 3 + t.draws, Math.abs(club.adjustment ?? 0), ...scores])],
      context: { ...t, points, adjustment: club.adjustment ?? 0, ...(club.coach ? { coach: club.coach } : {}), results },
    });
  }
  for (const r of records) {
    requireValue(r.id && r.label && r.sources?.length && r.fact && r.values?.every(Number.isFinite), "Unsourced round review record.");
    evidence.push({ id: r.id, label: r.label, sourceView: "round records", sourceRows: r.sources.length, values: r.values, context: r });
  }
  let lineupRatings;
  if (snapshot.playerRatings) {
    lineupRatings = {};
    for (const { playerId, games } of snapshot.playerRatings) {
      const player = records.find(record => record.playerId === playerId);
      requireValue(playerId && player?.teamHe && Array.isArray(games) && !Object.hasOwn(lineupRatings, player.id), "Unknown or repeated player in rating data.");
      const seen = new Set();
      let tenths = 0;
      for (const game of games) {
        const fixture = fixtures.find(f => f.round === game.round && f.date === game.date
          && f.home === game.home && f.away === game.away);
        requireValue(fixture && [fixture.home, fixture.away].includes(player.teamHe) && !seen.has(game.round), "Rating outside the player's completed first-round fixtures, or duplicate fixture.");
        requireValue(typeof game.source === "string" && game.source.trim() && Number.isFinite(game.rating) && game.rating > 0 && game.rating <= 10
          && Number.isInteger(game.rating * 10), "Invalid or unsourced 365Scores match rating.");
        seen.add(game.round);
        tenths += Math.round(game.rating * 10);
      }
      const count = games.length;
      const average = count ? Math.round(tenths * 10 / count) / 100 : null;
      lineupRatings[player.id] = { average, count };
      evidence.push({ id: `rating.${player.id}`, label: player.nameHe, sourceView: "rating_365", sourceRows: count,
        values: average === null ? [count] : [average, count], context: { playerId, games } });
    }
  }
  requireValue(new Set(evidence.map(r => r.id)).size === evidence.length, "Duplicate round evidence ID.");
  return { period, summary, groups: [], evidence, ...(lineupRatings && { lineupRatings }) };
}

export function validateRoundLineups(graphics, evidence, insights) {
  requireValue(graphics.length === 2, "Choose a first and second eleven.");
  const picked = new Set();
  for (const graphic of graphics) {
    requireValue(graphic.type === "league_lineup" && graphic.titleHe && graphic.subtitleHe && insights.has(graphic.placementInsightId), "Missing lineup header or placement.");
    const formation = graphic.formation?.split("-").map(Number) ?? [];
    requireValue(formation.length >= 3 && formation.every(n => Number.isInteger(n) && n > 0) && formation.reduce((sum, n) => sum + n, 0) === 10, "Invalid formation.");
    requireValue(graphic.lineup?.length === 11, "An eleven must include eleven players.");
    for (const row of graphic.lineup) {
      const record = evidence.get(row.evidenceId)?.context;
      requireValue(record?.nameHe === row.nameHe && record?.teamHe === row.teamHe && row.roleHe && row.reasonHe && graphic.evidenceIds.includes(row.evidenceId), "Lineup player or citation mismatch.");
      requireValue(!picked.has(row.nameHe) && !picked.has(row.evidenceId), "Player selected twice.");
      picked.add(row.nameHe);
      picked.add(row.evidenceId);
      for (const token of row.reasonHe.match(/\d+(?:\.\d+)?/g) ?? []) requireValue(record.values.includes(Number(token)), "Unverified number in lineup.");
    }
    requireValue(graphic.lineup[0].roleHe === "שוער" && graphic.lineup.slice(1).every(r => r.roleHe !== "שוער"), "Select a single goalkeeper.");
  }
}

export function verifyRoundSnapshot(article) {
  const data = deriveRoundReview(article.snapshot);
  for (const key of ["period", "summary", "groups", "evidence"]) {
    requireValue(hashJson(article[key]) === hashJson(data[key]), "Round review differs from snapshot: " + key);
  }
  requireValue(JSON.stringify(article.lineupRatings) === JSON.stringify(data.lineupRatings), "Round rating averages differ from match observations.");
  return data;
}
