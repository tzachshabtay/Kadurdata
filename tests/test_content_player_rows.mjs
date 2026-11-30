import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchMatchPlayerRows } from '../scripts/content_player_rows.mjs';

function cappedClient(rows, respond = (result) => result) {
  const requests = [];
  const client = { from(view) {
    assert.equal(view, 'api_match_player_stats');
    const request = { orders: [] };
    const query = {
      select(columns, options) { assert.equal(columns, '*'); assert.equal(options.count, 'exact'); return query; },
      eq(column, value) { assert.equal(column, 'match_id'); assert.equal(value, 'match'); return query; },
      order(column) { request.orders.push(column); return query; },
      async range(start, end) {
        requests.push({ ...request, start, end });
        return respond({ data: rows.slice(start, Math.min(end + 1, start + 1000)), count: rows.length, error: null }, requests.length);
      },
    };
    return query;
  } };
  return { client, requests };
}
const metricRows = (count) => Array.from({ length: count }, (_, i) => ({
  team_id: 'team', player_id: `player-${String(Math.floor(i / 40)).padStart(4, '0')}`,
  metric_code: `metric-${String(i % 40).padStart(2, '0')}`, value_numeric: i,
}));

test('retains late players, ratings and metrics beyond the server cap and former requested limit', async () => {
  for (const count of [0, 500, 1000, 1092, 1151, 3101]) {
    const rows = metricRows(count);
    const { client, requests } = cappedClient(rows);
    assert.deepEqual(await fetchMatchPlayerRows(client, 'match'), rows);
    assert.equal(requests.length, Math.max(1, Math.ceil(count / 500)));
    for (const request of requests) assert.deepEqual(request.orders, ['team_id', 'player_id', 'metric_code']);
  }
});

test('advances by returned rows if the server uses a smaller cap', async () => {
  const rows = metricRows(1092);
  const { client } = cappedClient(rows, result => ({ ...result, data: result.data.slice(0, 200) }));
  assert.deepEqual(await fetchMatchPlayerRows(client, 'match'), rows);
});

test('fails closed on errors, missing totals, interrupted pages, changing totals or overlapping metrics', async () => {
  const rows = metricRows(1092);
  const cases = [
    [() => ({ error: { message: 'timeout' } }), /timeout/],
    [result => ({ ...result, count: null }), /completeness unavailable/],
    [(result, page) => page === 2 ? { ...result, data: [] } : result, /Incomplete/],
    [(result, page) => ({ ...result, count: result.count + (page > 1 ? 1 : 0) }), /changed during pagination/],
    [(result, page) => page === 2 ? { ...result, data: [rows[0]] } : result, /Duplicate/],
  ];
  for (const [respond, expected] of cases) {
    await assert.rejects(fetchMatchPlayerRows(cappedClient(rows, respond).client, 'match'), expected);
  }
});
