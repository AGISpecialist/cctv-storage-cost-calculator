// CCTV Storage & Cost Calculator
// Pure calculation functions are kept separate from the DOM code so they
// can be unit-tested with Node (see cctv.test.js).

'use strict';

var HDD_SIZES_GB = [500, 1000, 2000, 3000, 4000, 6000, 8000, 10000, 12000, 16000];
var RECORDER_CHANNELS = [4, 8, 16, 32, 64];
var HEADROOM = 1.10; // recommend an HDD with at least 10% spare capacity

/**
 * Storage needed in gigabytes (decimal GB, as HDDs are sold).
 * bitrate Mbps -> MB/s is /8; seconds recorded = hours * 3600 * days.
 */
function storageNeededGB(cameraCount, bitrateMbps, hoursPerDay, retentionDays, motionPercent) {
  var totalMbps = cameraCount * bitrateMbps;
  var seconds = hoursPerDay * 3600 * retentionDays;
  var megabytes = (totalMbps / 8) * seconds * (motionPercent / 100);
  return megabytes / 1000;
}

/** Smallest common HDD size (GB) that fits the storage with headroom, or null. */
function recommendedHddGB(storageGB) {
  var needed = storageGB * HEADROOM;
  for (var i = 0; i < HDD_SIZES_GB.length; i++) {
    if (HDD_SIZES_GB[i] >= needed) return HDD_SIZES_GB[i];
  }
  return null; // larger than the biggest single common HDD
}

/** Smallest standard recorder channel count that fits, or null if over 64. */
function recommendedChannels(cameraCount) {
  for (var i = 0; i < RECORDER_CHANNELS.length; i++) {
    if (RECORDER_CHANNELS[i] >= cameraCount) return RECORDER_CHANNELS[i];
  }
  return null;
}

/**
 * Full estimate. Input fields:
 * cameraCount, bitrateMbps, hoursPerDay, retentionDays, motionPercent,
 * cableMetres, cameraPrice, cablePricePerMetre, hddPrice, installPricePerCamera
 * Returns totals plus itemised cost lines. Throws Error on invalid input.
 */
function calculateEstimate(input) {
  validateInput(input);

  var totalBitrateMbps = input.cameraCount * input.bitrateMbps;
  var perDayGB = storageNeededGB(
    input.cameraCount, input.bitrateMbps, input.hoursPerDay, 1, input.motionPercent);
  var totalGB = perDayGB * input.retentionDays;
  var hddGB = recommendedHddGB(totalGB);
  var channels = recommendedChannels(input.cameraCount);

  var costLines = [
    { item: 'Cameras', detail: input.cameraCount + ' × ' + formatBDT(input.cameraPrice),
      amount: input.cameraCount * input.cameraPrice },
    { item: 'Cable', detail: input.cableMetres + ' m × ' + formatBDT(input.cablePricePerMetre),
      amount: input.cableMetres * input.cablePricePerMetre },
    { item: 'Hard disk (HDD)', detail: hddGB ? formatStorage(hddGB) : 'over 16 TB — multiple disks',
      amount: input.hddPrice },
    { item: 'Installation', detail: input.cameraCount + ' × ' + formatBDT(input.installPricePerCamera),
      amount: input.cameraCount * input.installPricePerCamera }
  ];
  var totalCost = costLines.reduce(function (sum, line) { return sum + line.amount; }, 0);

  return {
    totalBitrateMbps: totalBitrateMbps,
    storagePerDayGB: perDayGB,
    storageTotalGB: totalGB,
    recommendedHddGB: hddGB,
    recommendedChannels: channels,
    costLines: costLines,
    totalCost: totalCost
  };
}

function validateInput(input) {
  function check(value, label, min, max) {
    if (typeof value !== 'number' || !isFinite(value)) {
      throw new Error(label + ' must be a number.');
    }
    if (value < min || value > max) {
      throw new Error(label + ' must be between ' + min + ' and ' + max + '.');
    }
  }
  check(input.cameraCount, 'Number of cameras', 1, 512);
  if (Math.floor(input.cameraCount) !== input.cameraCount) {
    throw new Error('Number of cameras must be a whole number.');
  }
  check(input.bitrateMbps, 'Bitrate per camera', 0.1, 100);
  check(input.hoursPerDay, 'Recording hours per day', 1, 24);
  check(input.retentionDays, 'Retention days', 1, 365);
  check(input.motionPercent, 'Motion-recording activity', 1, 100);
  check(input.cableMetres, 'Cable metres', 0, 100000);
  check(input.cameraPrice, 'Camera price', 0, 10000000);
  check(input.cablePricePerMetre, 'Cable price per metre', 0, 100000);
  check(input.hddPrice, 'HDD price', 0, 10000000);
  check(input.installPricePerCamera, 'Installation price per camera', 0, 1000000);
}

/** Format a GB amount as GB or TB with sensible precision. */
function formatStorage(gb) {
  if (gb >= 1000) {
    var tb = gb / 1000;
    return (Math.round(tb * 100) / 100).toLocaleString('en-US') + ' TB';
  }
  return (Math.round(gb * 10) / 10).toLocaleString('en-US') + ' GB';
}

/** Format an amount as Bangladeshi taka, e.g. ৳14,000. */
function formatBDT(amount) {
  return '৳' + Math.round(amount).toLocaleString('en-IN');
}

// Export for Node tests; harmless in the browser.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    storageNeededGB: storageNeededGB,
    recommendedHddGB: recommendedHddGB,
    recommendedChannels: recommendedChannels,
    calculateEstimate: calculateEstimate,
    formatStorage: formatStorage,
    formatBDT: formatBDT
  };
}

// ---------------------------------------------------------------------------
// Browser UI wiring (skipped under Node, where `document` is undefined)
// ---------------------------------------------------------------------------
if (typeof document !== 'undefined') {
  (function () {
    var ids = ['cameraCount', 'preset', 'customBitrate', 'hoursPerDay',
      'retentionDays', 'motionPercent', 'cableMetres', 'cameraPrice',
      'cablePrice', 'hddPrice', 'installPrice'];
    var els = {};
    ids.forEach(function (id) { els[id] = document.getElementById(id); });
    var customField = document.getElementById('customBitrateField');
    var errorBox = document.getElementById('errorBox');

    function num(el) { return parseFloat(el.value); }

    function readInput() {
      var bitrate = els.preset.value === 'custom'
        ? num(els.customBitrate)
        : parseFloat(els.preset.value);
      return {
        cameraCount: num(els.cameraCount),
        bitrateMbps: bitrate,
        hoursPerDay: num(els.hoursPerDay),
        retentionDays: num(els.retentionDays),
        motionPercent: num(els.motionPercent),
        cableMetres: num(els.cableMetres),
        cameraPrice: num(els.cameraPrice),
        cablePricePerMetre: num(els.cablePrice),
        hddPrice: num(els.hddPrice),
        installPricePerCamera: num(els.installPrice)
      };
    }

    function setText(id, text) { document.getElementById(id).textContent = text; }

    function render() {
      customField.hidden = els.preset.value !== 'custom';
      var result;
      try {
        result = calculateEstimate(readInput());
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.hidden = false;
        return;
      }
      errorBox.hidden = true;

      setText('resBitrate', result.totalBitrateMbps.toLocaleString('en-US') + ' Mbps');
      setText('resPerDay', formatStorage(result.storagePerDayGB));
      setText('resStorage', formatStorage(result.storageTotalGB) +
        ' (' + Math.round(result.storageTotalGB).toLocaleString('en-US') + ' GB)');
      setText('resHdd', result.recommendedHddGB
        ? formatStorage(result.recommendedHddGB) + ' (includes 10% headroom)'
        : 'Over 16 TB — plan for multiple disks / a larger system');
      setText('resRecorder', result.recommendedChannels
        ? result.recommendedChannels + '-channel NVR/DVR'
        : 'Over 64 channels — multiple recorders needed');

      var tbody = document.getElementById('costBody');
      tbody.innerHTML = '';
      result.costLines.forEach(function (line) {
        var tr = document.createElement('tr');
        [line.item, line.detail, formatBDT(line.amount)].forEach(function (text, i) {
          var td = document.createElement('td');
          if (i === 2) td.className = 'num';
          td.textContent = text;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      setText('costTotal', formatBDT(result.totalCost));
    }

    ids.forEach(function (id) {
      els[id].addEventListener('input', render);
      els[id].addEventListener('change', render);
    });
    render();
  })();
}
