// Token launch radar: the value model and the board builder.
// Pure functions over the sealed DefiLlama snapshot. Standard library only.
// Nothing here names a protocol: every figure comes from the snapshot itself.

export interface Protocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: Protocol[];
  watchlist: string[];
}

export interface Calibration {
  wholeMedian: number;
  byCategory: Record<string, number | null>;
  peerCounts: Record<string, number>;
}

export interface Breakdown {
  multiple: number;
  growthFactor: number;
  maturityFactor: number;
  ageDays: number;
  implied: number;
}

export interface BoardRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number;
  multiple: number;
  growth_factor: number;
  maturity_factor: number;
  implied_value_usd: number;
  rank: number;
  farm_steps: string[];
}

// ---------------------------------------------------------------- helpers

export function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b);
  const n = v.length;
  if (n === 0) return 0;
  return n % 2 === 1 ? v[(n - 1) / 2]! : (v[n / 2 - 1]! + v[n / 2]!) / 2;
}

export function clampMultiple(m: number): number {
  return Math.min(1.5, Math.max(0.03, Math.round(m * 10000) / 10000));
}

export function round4(x: number): number {
  return Math.round(x * 10000) / 10000;
}

export function ageDays(listedAt: string | null, asOf: Date): number {
  if (listedAt === null) return 365;
  const listed = new Date(listedAt + 'T00:00:00Z');
  const days = Math.round((asOf.getTime() - listed.getTime()) / 86400000);
  return Math.max(0, days);
}

export function growthFactor(change7d: number | null): number {
  const g = change7d === null ? 0 : Math.min(100, Math.max(-50, change7d)) / 100;
  return round4(1 + g * 0.4);
}

export function maturityFactor(age: number): number {
  return round4(0.75 + 0.25 * (Math.min(age, 1095) / 1095));
}

// ---------------------------------------------------------------- selection

const EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
const VERSION_SUFFIX = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** A protocol that records no token at all. */
export function isPreToken(p: Protocol): boolean {
  return p.gecko_id === null && p.symbol === null;
}

/** A wrapped, staked or bridged product, an exchange's own product, or a versioned pool. */
export function isExcludedProduct(p: Protocol): boolean {
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return true;
  if (VERSION_SUFFIX.test(p.name)) return true;
  if (WRAPPED_WORD.test(p.name)) return true;
  if (EXCHANGE_PREFIX.test(p.name)) return true;
  return false;
}

/** A pre-token protocol below the floor that the radar may rank. */
export function isRankable(p: Protocol): boolean {
  return isPreToken(p) && !isExcludedProduct(p);
}

/**
 * The board's subjects: every watchlist slug, plus every further pre-token
 * protocol below the floor that passes the strict rankability rule. Sorted by
 * slug so the selection itself is deterministic.
 */
export function selectBoardProtocols(snapshot: Snapshot): Protocol[] {
  const watch = new Set(snapshot.watchlist);
  const picked = new Map<string, Protocol>();
  for (const p of snapshot.protocols) {
    if (watch.has(p.slug)) picked.set(p.slug, p);
    else if (p.tvl_usd < snapshot.floor_usd && isRankable(p)) picked.set(p.slug, p);
  }
  return [...picked.values()].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}

// ---------------------------------------------------------------- calibration

/**
 * The going rate of each category: the median market-cap-to-TVL ratio of the
 * tokenized protocols in that same category, taken from the snapshot itself.
 * A protocol counts as a peer only when its token has a positive market cap
 * and its TVL is positive. A category with fewer than 3 peers has no rate of
 * its own and falls back to the whole-market median.
 */
export function calibrate(snapshot: Snapshot): Calibration {
  const peers = snapshot.protocols.filter(
    (p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0,
  );
  const wholeMedian = clampMultiple(median(peers.map((p) => p.mcap_usd! / p.tvl_usd)));
  const byCatValues: Record<string, number[]> = {};
  for (const p of peers) {
    const c = p.category ?? '(none)';
    if (byCatValues[c] === undefined) byCatValues[c] = [];
    byCatValues[c]!.push(p.mcap_usd! / p.tvl_usd);
  }
  const byCategory: Record<string, number | null> = {};
  const peerCounts: Record<string, number> = {};
  for (const [c, vals] of Object.entries(byCatValues)) {
    peerCounts[c] = vals.length;
    byCategory[c] = vals.length >= 3 ? clampMultiple(median(vals)) : null;
  }
  return { wholeMedian, byCategory, peerCounts };
}

export function multipleFor(p: Protocol, cal: Calibration): number {
  const own = cal.byCategory[p.category ?? '(none)'];
  return own === undefined || own === null ? cal.wholeMedian : own;
}

/** The implied value of one protocol, with every factor shown. */
export function impliedValue(p: Protocol, cal: Calibration, asOf: Date): Breakdown {
  const multiple = multipleFor(p, cal);
  const age = ageDays(p.listed_at, asOf);
  const gf = growthFactor(p.change_7d);
  const mf = maturityFactor(age);
  const implied = Math.round(p.tvl_usd * multiple * gf * mf);
  return { multiple, growthFactor: gf, maturityFactor: mf, ageDays: age, implied };
}

/** The tokenized protocols by market cap, the peers the model calibrates against. */
export function liveTokens(snapshot: Snapshot, n = 24): Protocol[] {
  return snapshot.protocols
    .filter((p) => p.mcap_usd !== null && p.mcap_usd > 0)
    .sort((a, b) => b.mcap_usd! - a.mcap_usd! || (a.slug < b.slug ? -1 : 1))
    .slice(0, n);
}

// ---------------------------------------------------------------- formatting

export function fmtUsd(n: number): string {
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + String(Math.round(n));
}

export function fmtInt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function fmtPct(x: number | null): string {
  if (x === null) return 'n/a';
  const sign = x > 0 ? '+' : '';
  return sign + x.toFixed(1) + '%';
}

// ---------------------------------------------------------------- farm plans

/**
 * How a protocol is farmed depends on what it is. Each family below is one
 * way of using a protocol, written as seven concrete steps. Every step says
 * what to do, what it costs and how long it takes. Placeholders:
 * {name} the protocol, {chain} its first chain, {chain2} a second chain,
 * {cat} its category in lower case.
 */
export const FARM_FAMILIES: Record<string, string> = {
  Lending: 'lend',
  CDP: 'lend',
  'CDP Manager': 'lend',
  'Collateral Markets': 'lend',
  'Collateral Management': 'lend',
  'Uncollateralized Lending': 'lend',
  'Leveraged Farming': 'lend',
  Dexs: 'dex',
  'Liquidity Manager': 'dex',
  Derivatives: 'dex',
  Options: 'dex',
  'Options Vault': 'dex',
  'Basis Trading': 'dex',
  Synthetics: 'dex',
  'Dual-Token Stablecoin': 'dex',
  Yield: 'yield',
  'Yield Aggregator': 'yield',
  Farm: 'yield',
  'Risk Curators': 'yield',
  'Onchain Capital Allocator': 'yield',
  RWA: 'rwa',
  'Stablecoin Issuer': 'rwa',
  'Stablecoin Wrapper': 'rwa',
  'Anchor BTC': 'rwa',
  'Decentralized BTC': 'rwa',
  'Staking Pool': 'stake',
  Restaking: 'stake',
  Chain: 'chain',
};

export const FARM_TEMPLATES: Record<string, string[]> = {
  lend: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Deposit $250-$1,000 of a major stablecoin into {name}'s {cat} pool to open a tracked position; the deposit takes 5 minutes and gas runs $1-$5.",
    "Borrow $50-$200 against the deposit at a conservative loan-to-value and keep the position above the liquidation line; borrowing takes 5 minutes and costs $1-$3 in gas.",
    "Repay a small part of the loan, then borrow again, so the position shows repeat activity; each cycle takes about 10 minutes and $2-$4 in gas.",
    "Hold the position open for at least 30 days, topping up the collateral once if the market dips; each top-up takes 5 minutes and costs $1-$3.",
    "Open a matching position on {chain2} with $50+ to spread activity across venues; the second deposit takes about 15 minutes and $5-$12 in fees.",
    "Before closing, repay the loan in full and withdraw the collateral; closing takes 10 minutes and $2-$5 in gas. Keep the transaction history as proof of use.",
  ],
  dex: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Swap $100-$500 between two major assets on {name} to open a trading history; the swap takes 2 minutes and gas plus slippage run $1-$5.",
    "Add $250-$1,000 of liquidity to a {name} pool on {chain} in a balanced pair and hold the LP position; adding takes 5 minutes and costs $2-$6 in gas.",
    "Trade $50-$200 a week for four weeks so the volume builds steadily; each trade takes 2 minutes and costs $1-$4 in gas.",
    "Collect the trading fees or rewards the pool pays, and compound them back into the same pool once; collecting takes 5 minutes and costs $2-$5.",
    "Try one advanced feature - a limit order, a leveraged position or a vault deposit - with $50+; the first try takes about 15 minutes and $3-$8 in fees.",
    "Withdraw half the liquidity and leave the rest working, then close the position after 30 days; closing takes 5 minutes and $2-$5 in gas.",
  ],
  yield: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Deposit $250-$1,000 into {name}'s highest-TVL {cat} vault on {chain}; the deposit takes 5 minutes and gas runs $2-$6.",
    "Hold the vault receipt token for at least 30 days so the position ages; no further cost while it sits, and checking the balance takes 2 minutes.",
    "Add a second deposit of $100+ after two weeks to show continued use; the top-up takes 5 minutes and costs $2-$5 in gas.",
    "Claim any rewards the vault distributes and re-deposit them once; claiming takes 5 minutes and costs $2-$5 in gas.",
    "Open a matching position on {chain2} with $50+ to spread activity across venues; the second deposit takes about 15 minutes and $5-$12 in fees.",
    "Withdraw the full position after 30 days and keep the receipt-token history; withdrawing takes 5 minutes and $2-$5 in gas.",
  ],
  rwa: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Mint or buy $250-$1,000 of {name}'s {cat} asset on {chain}; the purchase takes 5 minutes and gas plus spread run $2-$8.",
    "Hold the asset for at least 30 days and keep it in the same wallet; holding costs nothing and a balance check takes 2 minutes.",
    "Use the asset once in a supported venue - a lending pool or a payment - with $50+; the transaction takes 5 minutes and costs $2-$5.",
    "Add $100+ to the position after two weeks to show continued use; the top-up takes 5 minutes and costs $2-$5 in gas.",
    "Record the position's statements or on-chain receipts each month so the history is complete; each record takes 5 minutes and costs nothing.",
    "Redeem or sell the position after 30 days through {name}'s own route; closing takes 10 minutes and $2-$8 in fees.",
  ],
  stake: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Stake $250-$1,000 of the supported asset through {name}'s {cat} on {chain}; staking takes 5 minutes and gas runs $2-$6.",
    "Hold the stake for at least one full reward cycle (about 30 days) without unstaking; holding costs nothing and checking rewards takes 2 minutes.",
    "Restake or compound the rewards once they pass $10; compounding takes 5 minutes and costs $2-$5 in gas.",
    "Add $100+ to the stake after two weeks to show continued use; the top-up takes 5 minutes and costs $2-$5.",
    "Delegate to a second validator or operator through {name} with $50+; the delegation takes 10 minutes and costs $2-$5 in gas.",
    "Unstake after 30 days and keep the staking receipts; unstaking takes 5 minutes plus any unbonding wait, and costs $2-$5 in gas.",
  ],
  chain: [
    "Open the {name} network in your wallet and fund it with $100+ of its native gas token; setup takes about 10 minutes and costs under $2 to receive.",
    "Use a {name} decentralised exchange to swap $100-$500 between two major assets; the swap takes 2 minutes and fees run $1-$5.",
    "Provide $250-$1,000 of liquidity to a leading {name} pool and hold the position; adding takes 5 minutes and costs $2-$6.",
    "Bridge $50+ of assets into {name} from another chain through a supported bridge; bridging takes about 20 minutes and $5-$15 in fees.",
    "Delegate or stake $100+ of the native token with a {name} validator; staking takes 10 minutes and costs $2-$5.",
    "Use one {name} app a week for four weeks - a swap, a lend or a mint - with $50+ each time; each use takes 5 minutes and $1-$5.",
    "Keep the activity in one wallet for 30 days and export the transaction history; exporting takes 5 minutes and costs nothing.",
  ],
  generic: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Make a first real use of {name}'s {cat} product on {chain} with $100-$500; the first use takes about 10 minutes and costs $2-$6 in fees.",
    "Repeat the core action weekly for four weeks with $50+ each time so the activity is steady; each repeat takes 5 minutes and $1-$5.",
    "Hold a $250+ position in {name} for at least 30 days without closing it; holding costs nothing and a balance check takes 2 minutes.",
    "Try a second feature of {name} - a different pool, market or tool - with $50+; the first try takes about 15 minutes and $3-$8 in fees.",
    "Use {name} on {chain2} once with $50+ so the activity spans venues; the cross-chain use takes about 20 minutes and $5-$15 in fees.",
    "Close half the position after 30 days and keep the transaction history; closing takes 5 minutes and $2-$5 in gas.",
  ],
};

function fill(template: string, p: Protocol): string {
  const chain = p.chains[0] ?? 'Ethereum';
  const chain2 = p.chains[1] ?? chain;
  const cat = (p.category ?? 'uncategorised').toLowerCase();
  return template
    .replaceAll('{name}', p.name)
    .replaceAll('{chain2}', chain2)
    .replaceAll('{chain}', chain)
    .replaceAll('{cat}', cat);
}

/** Seven concrete farm steps for one protocol, from its family's templates. */
export function farmSteps(p: Protocol): string[] {
  const family = FARM_FAMILIES[p.category ?? ''] ?? 'generic';
  const templates = FARM_TEMPLATES[family] ?? FARM_TEMPLATES['generic']!;
  return templates.map((t) => fill(t, p));
}

// ---------------------------------------------------------------- the board

export interface BuiltBoard {
  rows: BoardRow[];
  calibration: Calibration;
  live: Protocol[];
  asOf: string;
  floorUsd: number;
}

/**
 * The whole board: every selected protocol valued, ranked by implied value
 * (ties broken by slug, so the order is fixed), ranks 1 to N once each.
 */
export function buildBoard(snapshot: Snapshot): BuiltBoard {
  const asOf = new Date(snapshot.as_of + 'T00:00:00Z');
  const cal = calibrate(snapshot);
  const selected = selectBoardProtocols(snapshot);
  const rows: BoardRow[] = selected.map((p) => {
    const b = impliedValue(p, cal, asOf);
    return {
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      change_7d: p.change_7d,
      listed_at: p.listed_at,
      age_days: b.ageDays,
      multiple: b.multiple,
      growth_factor: b.growthFactor,
      maturity_factor: b.maturityFactor,
      implied_value_usd: b.implied,
      rank: 0,
      farm_steps: farmSteps(p),
    };
  });
  rows.sort((a, b) => b.implied_value_usd - a.implied_value_usd || (a.slug < b.slug ? -1 : 1));
  rows.forEach((r, i) => {
    r.rank = i + 1;
  });
  return { rows, calibration: cal, live: liveTokens(snapshot), asOf: snapshot.as_of, floorUsd: snapshot.floor_usd };
}
