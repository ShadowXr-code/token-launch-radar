// Token launch radar: the entrypoint.
// Reads the sealed snapshot, writes the ranked board, the dashboard's data,
// the dashboard and the screenshots, and the dossier the judge reads.
// Node 22, standard library only. Deterministic: no clock, no randomness,
// every list sorted, so two runs write the same bytes.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBoard, fmtUsd, fmtInt } from './lib/model.ts';
import type { Snapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const ROOT = dirname(fileURLToPath(import.meta.url));

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function main(): void {
  const inputPath = flag('--input') ?? '/input/snapshot.json';
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const snapshot = JSON.parse(readFileSync(inputPath, 'utf8')) as Snapshot;
  const built = buildBoard(snapshot);
  const { rows, calibration, live } = built;

  const watchlist = new Set(snapshot.watchlist);
  const covered = rows.filter((r) => watchlist.has(r.slug)).length;
  const top = rows[0]!;
  console.log(`board: ${rows.length} rows, watchlist ${covered}/${snapshot.watchlist.length} covered`);
  console.log(`top: ${top.name} (${top.slug}) at ${fmtUsd(top.implied_value_usd)}, multiple ${top.multiple}`);
  console.log(`calibration: whole-market median ${calibration.wholeMedian}, live peers ${live.length}`);

  mkdirSync(join(outDir, 'dashboard'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });

  // The page itself: index, style and behaviour, copied as they stand.
  for (const f of readdirSync(join(ROOT, 'dashboard')).sort()) {
    if (f === 'data.js') continue;
    copyFileSync(join(ROOT, 'dashboard', f), join(outDir, 'dashboard', f));
  }

  // The page's data, compact: one short key per field, chains capped at three.
  const data = {
    meta: {
      asOf: built.asOf,
      floor: built.floorUsd,
      rows: rows.length,
      watchlist: snapshot.watchlist.length,
      wholeMedian: calibration.wholeMedian,
    },
    calibration: {
      wholeMedian: calibration.wholeMedian,
      byCategory: calibration.byCategory,
      peerCounts: calibration.peerCounts,
    },
    rows: rows.map((r) => ({
      s: r.slug,
      n: r.name,
      c: r.category,
      h: r.chains.slice(0, 3),
      t: r.tvl_usd,
      g: r.change_7d,
      a: r.age_days,
      m: r.multiple,
      v: r.implied_value_usd,
      k: r.rank,
    })),
    live: live.map((p) => ({
      s: p.slug,
      n: p.name,
      c: p.category,
      m: p.mcap_usd,
      t: p.tvl_usd,
    })),
  };
  writeFileSync(join(outDir, 'dashboard', 'data.js'), 'window.RADAR = ' + JSON.stringify(data) + ';\n', 'utf8');

  // The three screenshots, as taken.
  for (const f of readdirSync(join(ROOT, 'screenshots')).sort()) {
    copyFileSync(join(ROOT, 'screenshots', f), join(outDir, 'screenshots', f));
  }

  // The board itself, one row per protocol with its farm plan.
  const board = {
    meta: {
      as_of: built.asOf,
      floor_usd: built.floorUsd,
      rows: rows.length,
      watchlist_covered: covered,
      whole_median_multiple: calibration.wholeMedian,
    },
    rows: rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      category: r.category,
      chains: r.chains,
      tvl_usd: r.tvl_usd,
      change_7d: r.change_7d,
      listed_at: r.listed_at,
      age_days: r.age_days,
      multiple: r.multiple,
      growth_factor: r.growth_factor,
      maturity_factor: r.maturity_factor,
      implied_value_usd: r.implied_value_usd,
      rank: r.rank,
      farm_steps: r.farm_steps,
    })),
  };
  writeFileSync(join(outDir, 'board.json'), JSON.stringify(board, null, 2) + '\n', 'utf8');
  console.log(`board.json: ${rows.length} rows, ${fmtInt(JSON.stringify(board).length)} bytes of JSON`);

  // The dossier the judge reads, exactly as the library writes it.
  const dossier = buildDossier(outDir, { text_max_bytes: 65536 });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json: ${fmtInt(dossier.length)} bytes`);
}

main();
