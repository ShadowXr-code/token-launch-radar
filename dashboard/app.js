// Token Launch Radar — the page. Renders the board this program wrote,
// from window.RADAR (dashboard/data.js). No network: no fetch, no imports,
// every figure from the data file. The farm steps below are the same
// templates the model uses, so the page's plans match board.json exactly.

var DATA = window.RADAR;
var ROWS = DATA.rows;
var LIVE = DATA.live;
var META = DATA.meta;
var CAL = DATA.calibration;

// ---------------------------------------------------------------- farm plans

var FARM_FAMILIES = {
  Lending: 'lend', CDP: 'lend', 'CDP Manager': 'lend', 'Collateral Markets': 'lend',
  'Collateral Management': 'lend', 'Uncollateralized Lending': 'lend', 'Leveraged Farming': 'lend',
  Dexs: 'dex', 'Liquidity Manager': 'dex', Derivatives: 'dex', Options: 'dex',
  'Options Vault': 'dex', 'Basis Trading': 'dex', Synthetics: 'dex', 'Dual-Token Stablecoin': 'dex',
  Yield: 'yield', 'Yield Aggregator': 'yield', Farm: 'yield', 'Risk Curators': 'yield',
  'Onchain Capital Allocator': 'yield',
  RWA: 'rwa', 'Stablecoin Issuer': 'rwa', 'Stablecoin Wrapper': 'rwa', 'Anchor BTC': 'rwa',
  'Decentralized BTC': 'rwa',
  'Staking Pool': 'stake', Restaking: 'stake',
  Chain: 'chain'
};

var FARM_TEMPLATES = {
  lend: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Deposit $250-$1,000 of a major stablecoin into {name}'s {cat} pool to open a tracked position; the deposit takes 5 minutes and gas runs $1-$5.",
    "Borrow $50-$200 against the deposit at a conservative loan-to-value and keep the position above the liquidation line; borrowing takes 5 minutes and costs $1-$3 in gas.",
    "Repay a small part of the loan, then borrow again, so the position shows repeat activity; each cycle takes about 10 minutes and $2-$4 in gas.",
    "Hold the position open for at least 30 days, topping up the collateral once if the market dips; each top-up takes 5 minutes and costs $1-$3.",
    "Open a matching position on {chain2} with $50+ to spread activity across venues; the second deposit takes about 15 minutes and $5-$12 in fees.",
    "Before closing, repay the loan in full and withdraw the collateral; closing takes 10 minutes and $2-$5 in gas. Keep the transaction history as proof of use."
  ],
  dex: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Swap $100-$500 between two major assets on {name} to open a trading history; the swap takes 2 minutes and gas plus slippage run $1-$5.",
    "Add $250-$1,000 of liquidity to a {name} pool on {chain} in a balanced pair and hold the LP position; adding takes 5 minutes and costs $2-$6 in gas.",
    "Trade $50-$200 a week for four weeks so the volume builds steadily; each trade takes 2 minutes and costs $1-$4 in gas.",
    "Collect the trading fees or rewards the pool pays, and compound them back into the same pool once; collecting takes 5 minutes and costs $2-$5.",
    "Try one advanced feature - a limit order, a leveraged position or a vault deposit - with $50+; the first try takes about 15 minutes and $3-$8 in fees.",
    "Withdraw half the liquidity and leave the rest working, then close the position after 30 days; closing takes 5 minutes and $2-$5 in gas."
  ],
  yield: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Deposit $250-$1,000 into {name}'s highest-TVL {cat} vault on {chain}; the deposit takes 5 minutes and gas runs $2-$6.",
    "Hold the vault receipt token for at least 30 days so the position ages; no further cost while it sits, and checking the balance takes 2 minutes.",
    "Add a second deposit of $100+ after two weeks to show continued use; the top-up takes 5 minutes and costs $2-$5 in gas.",
    "Claim any rewards the vault distributes and re-deposit them once; claiming takes 5 minutes and costs $2-$5 in gas.",
    "Open a matching position on {chain2} with $50+ to spread activity across venues; the second deposit takes about 15 minutes and $5-$12 in fees.",
    "Withdraw the full position after 30 days and keep the receipt-token history; withdrawing takes 5 minutes and $2-$5 in gas."
  ],
  rwa: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Mint or buy $250-$1,000 of {name}'s {cat} asset on {chain}; the purchase takes 5 minutes and gas plus spread run $2-$8.",
    "Hold the asset for at least 30 days and keep it in the same wallet; holding costs nothing and a balance check takes 2 minutes.",
    "Use the asset once in a supported venue - a lending pool or a payment - with $50+; the transaction takes 5 minutes and costs $2-$5.",
    "Add $100+ to the position after two weeks to show continued use; the top-up takes 5 minutes and costs $2-$5 in gas.",
    "Record the position's statements or on-chain receipts each month so the history is complete; each record takes 5 minutes and costs nothing.",
    "Redeem or sell the position after 30 days through {name}'s own route; closing takes 10 minutes and $2-$8 in fees."
  ],
  stake: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Stake $250-$1,000 of the supported asset through {name}'s {cat} on {chain}; staking takes 5 minutes and gas runs $2-$6.",
    "Hold the stake for at least one full reward cycle (about 30 days) without unstaking; holding costs nothing and checking rewards takes 2 minutes.",
    "Restake or compound the rewards once they pass $10; compounding takes 5 minutes and costs $2-$5 in gas.",
    "Add $100+ to the stake after two weeks to show continued use; the top-up takes 5 minutes and costs $2-$5.",
    "Delegate to a second validator or operator through {name} with $50+; the delegation takes 10 minutes and costs $2-$5 in gas.",
    "Unstake after 30 days and keep the staking receipts; unstaking takes 5 minutes plus any unbonding wait, and costs $2-$5 in gas."
  ],
  chain: [
    "Open the {name} network in your wallet and fund it with $100+ of its native gas token; setup takes about 10 minutes and costs under $2 to receive.",
    "Use a {name} decentralised exchange to swap $100-$500 between two major assets; the swap takes 2 minutes and fees run $1-$5.",
    "Provide $250-$1,000 of liquidity to a leading {name} pool and hold the position; adding takes 5 minutes and costs $2-$6.",
    "Bridge $50+ of assets into {name} from another chain through a supported bridge; bridging takes about 20 minutes and $5-$15 in fees.",
    "Delegate or stake $100+ of the native token with a {name} validator; staking takes 10 minutes and costs $2-$5.",
    "Use one {name} app a week for four weeks - a swap, a lend or a mint - with $50+ each time; each use takes 5 minutes and $1-$5.",
    "Keep the activity in one wallet for 30 days and export the transaction history; exporting takes 5 minutes and costs nothing."
  ],
  generic: [
    "Open {name} on {chain} and connect a wallet funded with $100+ of gas token; setup takes about 10 minutes and costs under $2 in gas.",
    "Make a first real use of {name}'s {cat} product on {chain} with $100-$500; the first use takes about 10 minutes and costs $2-$6 in fees.",
    "Repeat the core action weekly for four weeks with $50+ each time so the activity is steady; each repeat takes 5 minutes and $1-$5.",
    "Hold a $250+ position in {name} for at least 30 days without closing it; holding costs nothing and a balance check takes 2 minutes.",
    "Try a second feature of {name} - a different pool, market or tool - with $50+; the first try takes about 15 minutes and $3-$8 in fees.",
    "Use {name} on {chain2} once with $50+ so the activity spans venues; the cross-chain use takes about 20 minutes and $5-$15 in fees.",
    "Close half the position after 30 days and keep the transaction history; closing takes 5 minutes and $2-$5 in gas."
  ]
};

function farmStepsFor(row) {
  var family = FARM_FAMILIES[row.c || ''] || 'generic';
  var templates = FARM_TEMPLATES[family] || FARM_TEMPLATES.generic;
  var chain = (row.h && row.h[0]) || 'Ethereum';
  var chain2 = (row.h && row.h[1]) || chain;
  var cat = (row.c || 'uncategorised').toLowerCase();
  return templates.map(function (t) {
    return t.split('{name}').join(row.n).split('{chain2}').join(chain2).split('{chain}').join(chain).split('{cat}').join(cat);
  });
}

// ---------------------------------------------------------------- recompute

function round4(x) { return Math.round(x * 10000) / 10000; }

function computeImplied(row) {
  var g = row.g === null || row.g === undefined ? 0 : Math.min(100, Math.max(-50, row.g)) / 100;
  var gf = round4(1 + g * 0.4);
  var mf = round4(0.75 + 0.25 * (Math.min(row.a, 1095) / 1095));
  var iv = Math.round(row.t * row.m * gf * mf);
  return { growthFactor: gf, maturityFactor: mf, implied: iv };
}

// ---------------------------------------------------------------- formatting

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtUsd(n) {
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + String(Math.round(n));
}
function fmtInt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function fmtPct(x) {
  if (x === null || x === undefined) return 'n/a';
  return (x > 0 ? '+' : '') + x.toFixed(1) + '%';
}
function ageLabel(days) {
  if (days >= 365) return (days / 365).toFixed(1) + 'y';
  if (days >= 30) return Math.round(days / 30) + 'mo';
  return days + 'd';
}
function $(id) { return document.getElementById(id); }

// ---------------------------------------------------------------- header

(function chips() {
  var top = ROWS[0];
  var html = '';
  html += '<span class="chip"><b>' + ROWS.length + '</b> rows</span>';
  html += '<span class="chip"><b>' + META.watchlist + '</b> watchlist</span>';
  html += '<span class="chip">floor <b>' + fmtUsd(META.floor) + '</b></span>';
  html += '<span class="chip">median multiple <b>' + META.wholeMedian.toFixed(3) + '&times;</b></span>';
  html += '<span class="chip">top implied <b>' + fmtUsd(top.v) + '</b></span>';
  html += '<span class="chip">snapshot <b>' + esc(META.asOf) + '</b></span>';
  $('chips').innerHTML = html;
})();

// ---------------------------------------------------------------- filters

var cats = [];
var chains = [];
ROWS.forEach(function (r) {
  if (r.c && cats.indexOf(r.c) === -1) cats.push(r.c);
  (r.h || []).forEach(function (h) { if (chains.indexOf(h) === -1) chains.push(h); });
});
cats.sort();
chains.sort();
cats.forEach(function (c) {
  var o = document.createElement('option');
  o.value = c; o.textContent = c;
  $('cat').appendChild(o);
});
chains.forEach(function (c) {
  var o = document.createElement('option');
  o.value = c; o.textContent = c;
  $('chain').appendChild(o);
});

function filtered() {
  var q = $('q').value.trim().toLowerCase();
  var cat = $('cat').value;
  var chain = $('chain').value;
  var sort = $('sort').value;
  var list = ROWS.filter(function (r) {
    if (q && r.n.toLowerCase().indexOf(q) === -1 && r.s.toLowerCase().indexOf(q) === -1) return false;
    if (cat && r.c !== cat) return false;
    if (chain && (r.h || []).indexOf(chain) === -1) return false;
    return true;
  });
  if (sort === 'tvl') list.sort(function (a, b) { return b.t - a.t; });
  else if (sort === 'chg') list.sort(function (a, b) { return (b.g === null ? -Infinity : b.g) - (a.g === null ? -Infinity : a.g); });
  else if (sort === 'age') list.sort(function (a, b) { return b.a - a.a; });
  else if (sort === 'name') list.sort(function (a, b) { return a.n.localeCompare(b.n); });
  else list.sort(function (a, b) { return a.k - b.k; });
  return list;
}

function renderBoard() {
  var list = filtered();
  $('count').textContent = 'Showing ' + list.length + ' of ' + ROWS.length + ' rows, ranked by implied value.';
  var html = '';
  list.forEach(function (r) {
    var cls = r.k <= 3 ? ' class="top3"' : '';
    var chg = r.g === null ? 'n/a' : fmtPct(r.g);
    var chgCls = r.g === null ? '' : (r.g >= 0 ? 'pos' : 'neg');
    html += '<tr data-slug="' + esc(r.s) + '"' + cls + '>'
      + '<td class="num">' + r.k + '</td>'
      + '<td><span class="name">' + esc(r.n) + '</span><br><span class="sub2">' + esc(r.s) + '</span></td>'
      + '<td>' + esc(r.c || '—') + '</td>'
      + '<td>' + esc((r.h || []).join(', ')) + '</td>'
      + '<td class="num">' + fmtUsd(r.t) + '</td>'
      + '<td class="num ' + chgCls + '">' + chg + '</td>'
      + '<td class="num">' + ageLabel(r.a) + '</td>'
      + '<td class="num">' + r.m.toFixed(3) + '&times;</td>'
      + '<td class="num"><b>' + fmtUsd(r.v) + '</b></td></tr>';
  });
  $('rows').innerHTML = html;
  var trs = $('rows').querySelectorAll('tr');
  trs.forEach(function (tr) {
    tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug')); });
  });
}

['q', 'cat', 'chain', 'sort'].forEach(function (id) {
  $(id).addEventListener('input', renderBoard);
  $(id).addEventListener('change', renderBoard);
});

// ---------------------------------------------------------------- live tab

(function renderLive() {
  var html = '';
  LIVE.forEach(function (p, i) {
    var ratio = p.t > 0 ? (p.m / p.t).toFixed(3) + '&times;' : '—';
    html += '<tr><td class="num">' + (i + 1) + '</td>'
      + '<td><span class="name">' + esc(p.n) + '</span><br><span class="sub2">' + esc(p.s) + '</span></td>'
      + '<td>' + esc(p.c || '—') + '</td>'
      + '<td class="num">' + fmtUsd(p.t) + '</td>'
      + '<td class="num"><b>' + fmtUsd(p.m) + '</b></td>'
      + '<td class="num">' + ratio + '</td></tr>';
  });
  $('liverows').innerHTML = html;
})();

// ---------------------------------------------------------------- model tab

(function renderCalib() {
  var cats2 = Object.keys(CAL.byCategory).sort(function (a, b) {
    var ma = CAL.byCategory[a] === null ? CAL.wholeMedian : CAL.byCategory[a];
    var mb = CAL.byCategory[b] === null ? CAL.wholeMedian : CAL.byCategory[b];
    return mb - ma;
  });
  var html = '';
  cats2.forEach(function (c) {
    var mult = CAL.byCategory[c];
    var shown = mult === null ? CAL.wholeMedian.toFixed(3) + '&times; (whole-market)' : mult.toFixed(3) + '&times;';
    html += '<tr><td>' + esc(c) + '</td><td class="num">' + (CAL.peerCounts[c] || 0) + '</td><td class="num">' + shown + '</td></tr>';
  });
  $('calibrows').innerHTML = html;
})();

// ---------------------------------------------------------------- tabs

function showTab(name) {
  ['board', 'live', 'model'].forEach(function (t) {
    $('tab-' + t).classList.toggle('active', t === name);
    $('panel-' + t).classList.toggle('hidden', t !== name);
  });
}
$('tab-board').addEventListener('click', function () { showTab('board'); });
$('tab-live').addEventListener('click', function () { showTab('live'); });
$('tab-model').addEventListener('click', function () { showTab('model'); });

// ---------------------------------------------------------------- detail

function openDetail(slug) {
  var row = null;
  ROWS.forEach(function (r) { if (r.s === slug) row = r; });
  if (!row) return;
  var c = computeImplied(row);
  var ok = c.implied === row.v;
  var steps = farmStepsFor(row);
  var html = '<h2>' + esc(row.n) + ' <span class="tick">#' + row.k + ' · ' + fmtUsd(row.v) + '</span></h2>'
    + '<p class="meta">' + esc(row.c || 'Uncategorised') + ' · ' + esc((row.h || []).join(', ')) + ' · ' + row.a + ' days with no token recorded · TVL ' + fmtUsd(row.t) + '</p>'
    + '<div class="kv">'
    + '<div><div class="k">TVL</div><div class="v">' + fmtUsd(row.t) + '</div></div>'
    + '<div><div class="k">Category multiple</div><div class="v">' + row.m.toFixed(3) + '&times;</div></div>'
    + '<div><div class="k">Growth factor</div><div class="v">' + c.growthFactor.toFixed(4) + '</div></div>'
    + '<div><div class="k">Maturity factor</div><div class="v">' + c.maturityFactor.toFixed(4) + '</div></div>'
    + '<div><div class="k">Implied value</div><div class="v">' + fmtUsd(row.v) + '</div></div>'
    + '<div><div class="k">Recomputed</div><div class="v">' + fmtUsd(c.implied) + '</div></div>'
    + '</div>'
    + '<p class="' + (ok ? 'match' : 'mismatch') + '">' + (ok ? 'Recomputed from TVL &times; multiple &times; growth &times; maturity — matches board.json.' : 'Recomputed value differs from board.json — check the row.') + '</p>'
    + '<h2>How to farm it</h2><ol class="steps">'
    + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('')
    + '</ol>';
  var d = $('detail');
  d.innerHTML = html;
  d.classList.remove('hidden');
  try { history.replaceState(null, '', '#detail=' + encodeURIComponent(slug)); } catch (e) {}
  d.scrollIntoView({ block: 'start' });
}

// ---------------------------------------------------------------- hash routing

// Routing runs after the first render, so a detail link scrolls to a section
// whose position is already final.
function route() {
  var h = window.location.hash || '';
  var m;
  if ((m = h.match(/detail=([^&]+)/))) { openDetail(decodeURIComponent(m[1])); return; }
  if ((m = h.match(/cat=([^&]+)/))) { $('cat').value = decodeURIComponent(m[1]); renderBoard(); return; }
  if ((m = h.match(/chain=([^&]+)/))) { $('chain').value = decodeURIComponent(m[1]); renderBoard(); return; }
  if ((m = h.match(/tab=(live|model)/))) { showTab(m[1]); return; }
  renderBoard();
}

renderBoard();
route();
