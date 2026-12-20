#!/usr/bin/env node
'use strict';
// Amazon FBA unit economics (skill unit-economics-amazon). All money in USD per unit.
//   node scripts/amazon-unit-economics.js --price 34.99 --cost 6.2 --freight 1.1 --duty 1.5 --fba 5.8
//        [--referral 0.15] [--storage 0.25] [--ppc 5] [--returns 0.05] [--other 0.3] [--moq 500] [--json]
const a = process.argv.slice(2);
const f = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? parseFloat(a[i + 1]) : d; };
const price = f('price'), cost = f('cost'), freight = f('freight', 0), duty = f('duty', 0), fba = f('fba');
if (!(price > 0) || !(cost >= 0) || !(fba >= 0)) {
  console.error('usage: --price <p> --cost <c> --fba <fee> [--freight] [--duty] [--referral 0.15] [--storage] [--ppc] [--returns 0.05] [--other] [--moq] [--json]');
  process.exit(2);
}
const referral = f('referral', 0.15), storage = f('storage', 0), ppc = f('ppc', 0), returns = f('returns', 0), other = f('other', 0), moq = f('moq', 0);
function calc(p, opt = {}) {
  const fr = freight * (opt.freightX || 1), pp = ppc * (opt.ppcX || 1);
  const landed = cost + fr + duty + other;
  const amazonFees = p * referral + fba + storage;
  const returnCost = p * returns; // simplification: refund lost on a share of units
  const beforeAds = p - landed - amazonFees - returnCost;
  const afterAds = beforeAds - pp;
  return { price: p, landed, amazonFees, returnCost, beforeAds, afterAds, margin: afterAds / p, roi: afterAds / landed, breakevenAcos: beforeAds / p, breakevenRoas: beforeAds > 0 ? p / beforeAds : Infinity };
}
const base = calc(price);
const sens = { 'price -10%': calc(price * 0.9), 'PPC x2': calc(price, { ppcX: 2 }), 'freight x1.5': calc(price, { freightX: 1.5 }) };
const cash = moq ? moq * base.landed : null;
if (a.includes('--json')) { console.log(JSON.stringify({ inputs: { price, cost, freight, duty, fba, referral, storage, ppc, returns, other, moq }, base, sensitivity: sens, cashFirstOrder: cash }, null, 2)); process.exit(0); }
const $ = x => (x < 0 ? '-$' : '$') + Math.abs(x).toFixed(2), pct = x => (x * 100).toFixed(1) + '%';
console.log(`Price ${$(price)} | landed ${$(base.landed)} | Amazon fees ${$(base.amazonFees)} (referral ${pct(referral)} + FBA ${$(fba)} + storage ${$(storage)}) | returns ${$(base.returnCost)}`);
console.log(`Profit before ads ${$(base.beforeAds)} -> breakeven ACoS ${pct(base.breakevenAcos)} (ROAS ${base.breakevenRoas.toFixed(2)})`);
console.log(`Profit after PPC ${$(ppc)}: ${$(base.afterAds)} | margin ${pct(base.margin)} | ROI on landed ${pct(base.roi)}`);
if (cash) console.log(`Cash for first order (${moq} units x landed): ${$(cash)}`);
console.log('Sensitivity:'); for (const [k, v] of Object.entries(sens)) console.log(`  ${k.padEnd(13)} profit ${$(v.afterAds)}  margin ${pct(v.margin)}`);
console.log('All fees/rates are inputs: verify current Amazon fees and tariffs before deciding.');
