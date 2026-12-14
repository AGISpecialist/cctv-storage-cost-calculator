// Unit tests for the calculator logic. Run with: node cctv.test.js
'use strict';

const assert = require('node:assert');
const {
  storageNeededGB,
  recommendedHddGB,
  recommendedChannels,
  calculateEstimate,
  formatStorage,
  formatBDT
} = require('./script.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('ok - ' + name);
}

check('storage: 4 cameras, 4 Mbps, 24h, 30 days, continuous = 5184 GB', () => {
  assert.strictEqual(storageNeededGB(4, 4, 24, 30, 100), 5184);
});

check('storage: 50% motion activity halves the storage', () => {
  assert.strictEqual(storageNeededGB(4, 4, 24, 30, 50), 2592);
});

check('storage: 1 camera, 2 Mbps, 12h, 7 days', () => {
  // 2 Mbps / 8 = 0.25 MB/s; 12*3600*7 = 302400 s; 75600 MB = 75.6 GB
  assert.ok(Math.abs(storageNeededGB(1, 2, 12, 7, 100) - 75.6) < 1e-9);
});

check('recommended HDD includes 10% headroom', () => {
  assert.strictEqual(recommendedHddGB(5184), 6000); // 5184*1.1 = 5702.4 -> 6 TB
  assert.strictEqual(recommendedHddGB(900), 1000);  // 900*1.1 = 990 -> 1 TB
  assert.strictEqual(recommendedHddGB(950), 2000);  // 950*1.1 = 1045 -> 2 TB
  assert.strictEqual(recommendedHddGB(20000), null);
});

check('recommended recorder channels round up to standard sizes', () => {
  assert.strictEqual(recommendedChannels(1), 4);
  assert.strictEqual(recommendedChannels(4), 4);
  assert.strictEqual(recommendedChannels(5), 8);
  assert.strictEqual(recommendedChannels(16), 16);
  assert.strictEqual(recommendedChannels(17), 32);
  assert.strictEqual(recommendedChannels(64), 64);
  assert.strictEqual(recommendedChannels(65), null);
});

check('full estimate: totals and itemised cost', () => {
  const r = calculateEstimate({
    cameraCount: 4, bitrateMbps: 4, hoursPerDay: 24, retentionDays: 30,
    motionPercent: 100, cableMetres: 100, cameraPrice: 3500,
    cablePricePerMetre: 40, hddPrice: 6500, installPricePerCamera: 500
  });
  assert.strictEqual(r.totalBitrateMbps, 16);
  assert.strictEqual(r.storageTotalGB, 5184);
  assert.strictEqual(r.recommendedHddGB, 6000);
  assert.strictEqual(r.recommendedChannels, 4);
  // 4*3500 + 100*40 + 6500 + 4*500 = 14000 + 4000 + 6500 + 2000
  assert.strictEqual(r.totalCost, 26500);
  assert.strictEqual(r.costLines.length, 4);
});

check('invalid input is rejected with a clear message', () => {
  const base = {
    cameraCount: 4, bitrateMbps: 4, hoursPerDay: 24, retentionDays: 30,
    motionPercent: 100, cableMetres: 100, cameraPrice: 3500,
    cablePricePerMetre: 40, hddPrice: 6500, installPricePerCamera: 500
  };
  assert.throws(() => calculateEstimate({ ...base, cameraCount: 0 }), /cameras/);
  assert.throws(() => calculateEstimate({ ...base, cameraCount: 2.5 }), /whole number/);
  assert.throws(() => calculateEstimate({ ...base, hoursPerDay: 25 }), /hours/);
  assert.throws(() => calculateEstimate({ ...base, motionPercent: 0 }), /Motion/);
  assert.throws(() => calculateEstimate({ ...base, cameraPrice: NaN }), /number/);
});

check('formatting helpers', () => {
  assert.strictEqual(formatStorage(500), '500 GB');
  assert.strictEqual(formatStorage(5184), '5.18 TB');
  assert.strictEqual(formatBDT(26500), '৳26,500');
});

console.log('\nAll ' + passed + ' tests passed.');
