# Kadurdata

Israeli soccer data pipeline and schema exploration.

[Visit the Kadurdata website](https://tzachshabtay.github.io/Kadurdata/).

## Current Pieces

- React + TypeScript frontend: `src/`
- 365Scores domestic, UEFA club, and Israel national-team ingestion: `scripts/ingest_365scores.py`
- FotMob historical Ligat Ha'Al ingestion: `scripts/ingest_fotmob.py`
- FotMob/SciSports player valuation ingestion: `scripts/ingest_fotmob_valuations.py`
- Supabase/Postgres migration runner: `scripts/apply_migrations.py`
- Supabase loader: `scripts/load_365scores_to_supabase.py`
- Database schema and public API views: `db/migrations/`
- Scheduled GitHub Action: `.github/workflows/seed-supabase.yml`
- GitHub Pages deploy action: `.github/workflows/deploy-pages.yml`

## Supabase Setup

Create a Supabase project, then add this GitHub repository secret:

- `SUPABASE_DB_URL`
- `SUPABASE_ANON_KEY`

Use the Supabase Postgres connection string for `SUPABASE_DB_URL`. The seed GitHub Action uses it to:

1. apply migrations
2. discover domestic competitions plus Israel-related UEFA and national-team competitions
3. keep UEFA/international fixtures involving an Israeli club or Israel national side
4. fetch every match-bearing source season and load match, team, and player stats

Scheduled match refreshes run every two hours with a recent rolling window
across every competition. Legionnaire census discovery, rosters, loans, and
Hebrew-name maintenance run daily. Manual runs use 2010/11 as the lower bound
and load every result page and current fixture season still exposed by
365Scores. Older winner/standings-only history is not loaded from 365Scores
because it has no match payloads. The separate
`Seed FotMob History` workflow fills Ligat Ha'Al seasons from 2010/11 through
2024/25 with fixtures and results, plus player-match stats wherever FotMob's
historical match pages expose them.

Use the public Supabase anon key for `SUPABASE_ANON_KEY`. The GitHub Pages frontend uses it to query read-only public views:

- `public.api_overview`
- `public.api_players`
- `public.api_metrics`
- `public.api_season_players_for_season(season)`
- `public.api_player_leaderboard(season, metric)`
- `public.api_player_match_stats`
- `public.api_team_match_stats`
- `public.api_player_valuations`

## Run Locally

```bash
python3 -m pip install -r requirements.txt
export SUPABASE_DB_URL="postgresql://..."
python3 scripts/apply_migrations.py
python3 scripts/ingest_365scores.py --all-israeli-competitions --israel-related-competitions --start-date 2010-07-01
python3 scripts/load_365scores_to_supabase.py
```

For historical Ligat Ha'Al seasons:

```bash
python3 scripts/ingest_fotmob.py --fixtures-only
python3 scripts/load_fotmob_to_supabase.py

# Refresh recent players' SciSports ETV history exposed through FotMob.
python3 scripts/ingest_fotmob_valuations.py --lookback-years 3 --allow-fetch-failures
python3 scripts/load_fotmob_valuations_to_supabase.py
```

Omit `--fixtures-only` to also request historical match pages and import the
player metrics available for those matches. The FotMob loader uses a separate
source identity and maps rows into the same canonical competition and seasons.

For a quick catalog refresh without player and team payloads:

```bash
python3 scripts/ingest_365scores.py --all-israeli-competitions --israel-related-competitions --fixtures-only
python3 scripts/load_365scores_to_supabase.py
```

Generated data under `data/` is ignored by git.

External competitions are discovered through a curated set of UEFA/FIFA
competition IDs and Israeli participant IDs. Only matches containing an Israeli
club or Israel national side are retained, which keeps the database small while
preserving player and team detail for every relevant match the source exposes.

## Frontend

```bash
npm install
cp .env.example .env
# add VITE_SUPABASE_ANON_KEY to .env for live Supabase data
npm run dev
```

Without `VITE_SUPABASE_ANON_KEY`, the local frontend renders a demo data state so the UI remains testable.

## Hebrew Content Skill

The Hebrew-only `בלוג` tab reads fact-checked article packages from
`src/content/generated/`. Match reviews are authored through the repository skill at
`.agents/skills/kadurdata-match-review/`:

1. Select a completed Ligat Ha'Al match with team, player, shot, event-timeline, and heatmap data.
2. Compare both teams with up to five preceding matches, and detect player changes only in high-volume metrics with at least three comparable appearances.
3. Derive time-window flow, spatial-team profiles, unit matchups, and game-state splits around red cards and late score states; flag when similar cumulative totals conceal a materially different match.
4. Rank candidate insights and prepare an ignored local workbench containing the evidence package and authoring contract.
5. Let a native Codex analyst choose one thesis and explicitly omit weak angles, then hand the plan to a fresh-context writer without calling a paid model API.
6. Send the draft through a separate Hebrew editor and a blind reviewer. Both must cover every visible sentence; the blind reviewer also reads a numberless copy to ensure that the prose carries a story rather than merely listing statistics.
7. Finalize through deterministic checks for distinct role IDs, exact-copy hashes, sentence coverage, recorded edits, game-state context, plan adherence, graphic relevance, numeric density, score/event consistency, and evidence support; any failure blocks publication.
8. Publish the JSON package—including its analysis and graphic plans—with Hebrew team, player, and `סיכום משחק` tags; Vite renders only the selected code-native graphics and adds the article to the filterable blog archive.

Prepare an evidence workbench for the latest eligible match:

```bash
npm run content:prepare
```

Use GPT-6.3 Astra with high reasoning effort for all four editorial roles by default.
The preparation and story checks return `authoringDefaults` for the coordinator.
Keep the actual model record separate from those instructions.
For match reports illustrated entirely with original drawings, publication validates
the complete article and keeps its audit under `.content-workbench/published/`.
Commit the reported `src/content/reader/` file. Check both this folder and
`src/content/generated/` for existing coverage. CI checks the exported text,
graphics and review receipt. Local validation also compares them to the private audit.
Match preparation writes story guidance to `story-options.json`. Start with a question the score
leaves open. Let the evidence determine whether a paragraph benefits from a visual.
Draw original graphics for that story in the workbench using [the drawing contract](docs/story-drawings.md).
Put plain-language labels directly beside each value. Check that a reader can understand
each comparison without decoding a legend or reading the surrounding paragraphs.

Invoke `$kadurdata-match-review` in Codex to create `authored.json`. Run the story check
after the analyst's plan and again on the draft. Changed graphics need fresh review.

```bash
npm run content:check:story -- --source <source.json> --authored <authored.json>
npm run content:review-packet -- --authored <authored.json>
npm run content:finalize -- --source <source.json> --authored <authored.json>
npm run content:preview -- --candidate <candidate.json> --html-out <preview.html>
npm run content:validate
npm run build
```

No `OPENAI_API_KEY` is used. The former paid GitHub Actions generator has been removed;
the local Codex scheduled task invokes the skill with ChatGPT-plan usage. Keep the computer
on and the ChatGPT desktop app running when the schedule is due. `npm run content:check:fixture`
checks deterministic preparation without writing or publishing an article.
