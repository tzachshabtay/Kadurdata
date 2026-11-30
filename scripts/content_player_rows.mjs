// PostgREST can cap a response below the requested limit. Fetch bounded,
// deterministically ordered pages and verify the server's exact total.
export async function fetchMatchPlayerRows(client, matchId) {
  const pageSize = 500;
  const rows = [];
  const keys = new Set();
  let expectedCount;
  for (;;) {
    const { data, error, count } = await client.from("api_match_player_stats")
      .select("*", { count: "exact" })
      .eq("match_id", matchId)
      .order("team_id").order("player_id").order("metric_code")
      .range(rows.length, rows.length + pageSize - 1);
    if (error) throw new Error(`Match player stats failed for ${matchId}: ${error.message}`);
    if (!Number.isSafeInteger(count) || count < 0 || !Array.isArray(data)) {
      throw new Error(`Match player stats completeness unavailable for ${matchId}`);
    }
    expectedCount ??= count;
    if (count !== expectedCount) {
      throw new Error(`Match player stats changed during pagination for ${matchId}; retry preparation`);
    }
    for (const row of data) {
      const key = JSON.stringify([row.team_id, row.player_id, row.metric_code]);
      if (keys.has(key)) throw new Error(`Duplicate match player metric during pagination for ${matchId}`);
      keys.add(key);
      rows.push(row);
    }
    if (rows.length === expectedCount) return rows;
    if (!data.length || rows.length > expectedCount) {
      throw new Error(`Incomplete match player stats for ${matchId}: ${rows.length}/${expectedCount} rows`);
    }
  }
}
