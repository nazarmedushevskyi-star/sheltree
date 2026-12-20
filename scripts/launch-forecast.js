#!/usr/bin/env node
// Pre-launch sales forecast for a Meta ads test (owner, 2026-12-18). Used by meta_ads, skill `launch-forecast`.
//
//   node scripts/launch-forecast.js --price 49.99 --cog 14 [--budgets 20,30,50] [--days 5]
//        [--score-file workspace/products/<slug>/scorecard.json | --score 0-100]
//        [--cpm 12,18,28] [--ctr 0.8,1.3,2.2] [--cvr 0.5,1.1,2.0] [--json] [--out file.md]
//   node scripts/launch-forecast.js history add <product> <spend> <impressions> <link_clicks> <purchases> [--atc n]
//   node scripts/launch-forecast.js history list
//
// Model: daily purchases ~ Poisson(budget / CPM * 1000 * CTR * CVR). CPM, CTR and CVR are uncertain:
// each is drawn from a triangular (low, base, high) range; CTR and CVR are shifted by the product scorecard.
// When our own past tests exist (history), their medians replace the market defaults as the base.
// It is an ESTIMATE with stated assumptions, never a promise.
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const histFile = path.join(root, 'workspace', 'state', 'ads-history.jsonl');

// Market defaults for a NEW US dropshipping store, cold traffic, one product (2026 public benchmarks:
// Meta ecommerce CPM ~$13-15, link CTR ~1-2.4%, click-to-purchase ~1.5% for established stores; a new
// store with no reviews and no retargeting converts lower, so the base CVR is set below the average).
const DEF = { cpm: [12, 18, 28], ctr: [0.8, 1.3, 2.2], cvr: [0.5, 1.1, 2.0] };

// Scorecard factors, each 0-5, with weights. The manager fills them from evidence (skill `launch-forecast`).
const FACTORS = {
  demand: 1.2,      // Google Trends level and direction, Amazon review volume, search interest in the US now
  proof: 1.5,       // others make money: advertisers in Meta Ads Library, ads running 30+ days, several creatives
  wow: 1.3,         // the result is visible in the first 3 seconds of a video
  problem: 1.2,     // solves a real, felt pain at home
  audience: 1.0,    // a clear buyer we can target (who exactly, where, why now)
  price_fit: 1.0,   // impulse price ($25-70) and perceived value above price
  creative: 1.3,    // quality of the video we have (organic results from smm, hook strength)
  page: 0.8,        // store page: photos, GIFs, reviews, trust, speed
  season: 0.9,      // fits this month and the regions we target
  saturation: 0.8,  // 5 = fresh for US buyers, 0 = everybody has seen it
};

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const flag = name => process.argv.includes('--' + name);
const triple = (s, d) => { if (!s) return d; const v = String(s).split(',').map(Number); return v.length === 3 && v.every(x => x > 0) ? v.sort((a, b) => a - b) : d; };

function readHistory() {
  try { return fs.readFileSync(histFile, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) { return []; }
}
const median = a => { const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---------- history ----------
if (process.argv[2] === 'history') {
  const sub = process.argv[3];
  if (sub === 'add') {
    const [product, spend, impr, clicks, purch] = process.argv.slice(4, 9);
    if (!product || [spend, impr, clicks, purch].some(x => isNaN(Number(x)))) { console.error('history add <product> <spend> <impressions> <link_clicks> <purchases> [--atc n]'); process.exit(1); }
    const r = { ts: new Date().toISOString(), product, spend: +spend, impressions: +impr, clicks: +clicks, purchases: +purch, atc: Number(arg('atc', 0)) };
    fs.mkdirSync(path.dirname(histFile), { recursive: true });
    fs.appendFileSync(histFile, JSON.stringify(r) + '\n');
    console.log('Saved. CPM $' + (r.spend / r.impressions * 1000).toFixed(2) + ', link CTR ' + (r.clicks / r.impressions * 100).toFixed(2) + '%, CVR ' + (r.clicks ? (r.purchases / r.clicks * 100).toFixed(2) : '0') + '%');
  } else {
    const h = readHistory();
    if (!h.length) console.log('No past tests yet.');
    h.forEach(r => console.log(r.ts.slice(0, 10) + '  ' + r.product + '  spend $' + r.spend + '  CPM $' + (r.spend / r.impressions * 1000).toFixed(2) + '  CTR ' + (r.clicks / r.impressions * 100).toFixed(2) + '%  purchases ' + r.purchases));
  }
  process.exit(0);
}

// ---------- inputs ----------
const price = Number(arg('price')), cog = Number(arg('cog'));
if (!(price > 0) || !(cog >= 0)) {
  console.error('Usage: node scripts/launch-forecast.js --price <usd> --cog <usd> [--budgets 20,30,50] [--days 5] [--score-file f | --score 0-100] [--cpm l,b,h] [--ctr l,b,h] [--cvr l,b,h] [--json] [--out file.md]');
  process.exit(1);
}
const budgets = String(arg('budgets', '20,30,50')).split(',').map(Number).filter(x => x > 0);
const days = Math.max(1, Math.min(14, Number(arg('days', 5))));

let score = null, breakdown = [];
const sf = arg('score-file');
if (sf) {
  const card = JSON.parse(fs.readFileSync(sf, 'utf8'));
  let w = 0, s = 0;
  for (const [k, wt] of Object.entries(FACTORS)) {
    const v = card[k] && typeof card[k] === 'object' ? card[k].score : card[k];
    if (typeof v !== 'number' || v < 0 || v > 5) { console.error('Scorecard: "' + k + '" must be a number 0-5 (or {score, why}).'); process.exit(1); }
    w += wt; s += wt * v; breakdown.push([k, v, card[k] && card[k].why ? card[k].why : '']);
  }
  score = Math.round(s / w * 20);
} else if (arg('score') !== undefined) score = Math.max(0, Math.min(100, Number(arg('score'))));

// Base ranges: market defaults, replaced by our own history when it exists.
const hist = readHistory().filter(r => r.impressions > 500);
let source = 'market defaults (no own tests yet)';
let cpmR = DEF.cpm, ctrR = DEF.ctr, cvrR = DEF.cvr;
if (hist.length) {
  const cpm = median(hist.map(r => r.spend / r.impressions * 1000));
  const ctr = median(hist.map(r => r.clicks / r.impressions * 100));
  const clicks = hist.reduce((a, r) => a + r.clicks, 0), purch = hist.reduce((a, r) => a + r.purchases, 0);
  const cvr = clicks ? Math.max(0.3, (purch + 0.5) / (clicks + 50) * 100) : DEF.cvr[1]; // smoothed toward zero-safe
  cpmR = [cpm * 0.7, cpm, cpm * 1.5]; ctrR = [ctr * 0.6, ctr, ctr * 1.6]; cvrR = [cvr * 0.5, cvr, cvr * 1.8];
  source = 'own history: ' + hist.length + ' test(s)';
}
cpmR = triple(arg('cpm'), cpmR); ctrR = triple(arg('ctr'), ctrR); cvrR = triple(arg('cvr'), cvrR);

// Score shifts CTR and CVR together: 0 -> x0.55, 50 -> x1.0, 100 -> x1.6 (split evenly between the two).
const mult = score === null ? 1 : (score <= 50 ? 0.55 + 0.45 * score / 50 : 1 + 0.6 * (score - 50) / 50);
const half = Math.sqrt(mult);

// ---------- economics (owner formula: price - 7% - $2 - COG) ----------
const gross = price * 0.93 - 2 - cog;          // money left per sale before ads
const beCPA = gross;                            // break-even cost per purchase
const targetCPA = gross - 20;                   // keeps the owner's $20 profit per sale
const beROAS = gross > 0 ? price / gross : Infinity;

// ---------- simulation ----------
let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const tri = ([a, c, b]) => { const u = rnd(), f = (c - a) / (b - a || 1); return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c)); };
const poisson = l => { if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * (rnd() + rnd() + rnd() - 1.5) * 2)); let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; };

const N = 20000;
const results = budgets.map(B => {
  const firstBy = new Array(days).fill(0); let sumSales = 0, profitable = 0, hitTarget = 0, zero = 0; const salesArr = [];
  let sumClicks = 0;
  for (let i = 0; i < N; i++) {
    const cpm = tri(cpmR), ctr = tri(ctrR) * half / 100, cvr = tri(cvrR) * half / 100;
    const clicksDay = B / cpm * 1000 * ctr; sumClicks += clicksDay;
    let total = 0, first = -1;
    for (let d = 0; d < days; d++) { const s = poisson(clicksDay * cvr); total += s; if (s > 0 && first < 0) first = d; }
    if (first >= 0) for (let d = first; d < days; d++) firstBy[d]++;
    else zero++;
    sumSales += total; salesArr.push(total);
    const spend = B * days;
    if (total * gross - spend >= 0) profitable++;
    if (total > 0 && spend / total <= targetCPA) hitTarget++;
  }
  salesArr.sort((a, b) => a - b);
  return {
    budget: B, spend: B * days,
    pFirstSaleByDay: firstBy.map(x => +(x / N * 100).toFixed(1)),
    expectedSales: +(sumSales / N).toFixed(1),
    salesP10: salesArr[Math.floor(N * 0.1)], salesP50: salesArr[Math.floor(N * 0.5)], salesP90: salesArr[Math.floor(N * 0.9)],
    pZeroSales: +(zero / N * 100).toFixed(1),
    pBreakEven: +(profitable / N * 100).toFixed(1),
    pTargetCPA: +(hitTarget / N * 100).toFixed(1),
    clicksPerDay: Math.round(sumClicks / N),
  };
});

const firstDay70 = r => { const i = r.pFirstSaleByDay.findIndex(p => p >= 70); return i < 0 ? null : i + 1; };
const best = results.slice().sort((a, b) => b.pBreakEven - a.pBreakEven || a.budget - b.budget)[0];

const out = {
  inputs: { price, cog, days, budgets, score, scoreMultiplier: +mult.toFixed(2), source, cpm: cpmR.map(x => +x.toFixed(2)), ctrPct: ctrR.map(x => +x.toFixed(2)), cvrPct: cvrR.map(x => +x.toFixed(2)) },
  economics: { grossPerSale: +gross.toFixed(2), breakEvenCPA: +beCPA.toFixed(2), targetCPA: +targetCPA.toFixed(2), breakEvenROAS: +beROAS.toFixed(2) },
  scorecard: breakdown, results,
  killRules: {
    noSale: 'stop the ad set when spend reaches $' + Math.max(1, Math.round(beCPA * 1.5)) + ' (1.5x break-even CPA) with 0 purchases and fewer than 2 add to carts',
    ctr: 'after 1 000 impressions link CTR below ' + (ctrR[0]).toFixed(1) + '% = the creative does not stop the scroll: change the hook, not the audience',
    atcNoBuy: '3+ add to carts and 0 checkouts = a page/price/shipping problem: tell the developer',
    cpa: 'after day 3 a CPA above $' + Math.round(beCPA) + ' = losing money on every sale: cut or change',
  },
};

if (flag('json')) { console.log(JSON.stringify(out, null, 2)); process.exit(0); }

const L = [];
L.push('# Launch forecast: price $' + price + ', COG $' + cog + ', test ' + days + ' days');
L.push('');
L.push('Economics (owner formula): $' + gross.toFixed(2) + ' left per sale before ads. Break-even CPA $' + beCPA.toFixed(2) + ', CPA for $20 profit $' + targetCPA.toFixed(2) + ', break-even ROAS ' + beROAS.toFixed(2) + '.');
if (gross <= 20) L.push('WARNING: less than $20 left per sale before ads; this product cannot make $20 profit per sale with any ad spend.');
L.push('Product score: ' + (score === null ? 'not given (neutral)' : score + '/100 (CTR x CVR multiplier ' + mult.toFixed(2) + ')') + '. Base rates from ' + source + ': CPM $' + cpmR.map(x => x.toFixed(0)).join('/') + ', link CTR ' + ctrR.map(x => x.toFixed(1)).join('/') + '%, CVR ' + cvrR.map(x => x.toFixed(1)).join('/') + '% (low/base/high).');
if (breakdown.length) { L.push(''); L.push('Scorecard: ' + breakdown.map(([k, v]) => k + ' ' + v).join(', ')); }
L.push('');
L.push('| Budget/day | Clicks/day | First sale by day ' + Array.from({ length: days }, (_, i) => i + 1).join(' / ') + ' | 70% chance of a sale by | Sales in test (P10/P50/P90) | No sale at all | Test pays back | CPA <= $' + targetCPA.toFixed(0) + ' |');
L.push('|---|---|---|---|---|---|---|---|');
results.forEach(r => L.push('| $' + r.budget + ' | ' + r.clicksPerDay + ' | ' + r.pFirstSaleByDay.map(p => p + '%').join(' / ') + ' | ' + (firstDay70(r) ? 'day ' + firstDay70(r) : 'not within ' + days + ' days') + ' | ' + r.salesP10 + ' / ' + r.salesP50 + ' / ' + r.salesP90 + ' | ' + r.pZeroSales + '% | ' + r.pBreakEven + '% | ' + r.pTargetCPA + '% |'));
L.push('');
L.push('Best budget by chance to pay back: $' + best.budget + '/day (' + best.pBreakEven + '%).');
L.push('');
L.push('Kill rules:');
Object.values(out.killRules).forEach(k => L.push('- ' + k));
L.push('');
L.push('This is an estimate from the stated assumptions, not a promise. Replace the defaults with real numbers after every test: `node scripts/launch-forecast.js history add ...`.');
const text = L.join('\n');
const o = arg('out'); if (o) { fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, text + '\n'); }
console.log(text);
