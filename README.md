# CCTV Storage & Cost Calculator

A small web tool that estimates CCTV recording storage, the recommended
hard-disk and recorder size, and an itemised installation cost in
Bangladeshi taka (BDT). It draws on 5 years of hands-on CCTV setup
experience — the questions customers ask before buying: *"How many days
of recording will I get, and what will it cost?"*

## Features

- **Inputs**
  - Number of cameras
  - Resolution/bitrate preset (720p ≈ 2 Mbps, 1080p ≈ 4 Mbps,
    4MP ≈ 6 Mbps, 4K/8MP ≈ 12 Mbps) or a custom bitrate per camera
  - Recording hours per day and retention days
  - Motion-recording activity percentage (100% = continuous)
  - Total cable metres
  - BDT unit prices: per camera, cable per metre, HDD, installation
    per camera (prefilled values are editable examples, not quotations)
- **Outputs**
  - Total bitrate (Mbps)
  - Storage per day and total storage needed (GB/TB)
  - Recommended HDD size from common sizes (500 GB – 16 TB) with
    10% headroom
  - Recommended NVR/DVR channel count (4/8/16/32/64)
  - Itemised estimated cost with a grand total, formatted in ৳
- Live recalculation as you type, with clear validation messages
- Fully responsive; works offline as a local file

> **Disclaimer:** Storage and cost figures are estimates only. Actual
> bitrate varies with scene activity, compression (H.264/H.265), frame
> rate and recorder settings, and market prices change. Always confirm
> with your installer before buying equipment.

## How the storage math works

```
storage (GB) = cameras × bitrate (Mbps) ÷ 8 × hours/day × 3600
               × retention days × motion % ÷ 1000
```

Example: 4 cameras at 4 Mbps, recording 24 hours a day for 30 days,
need 5,184 GB (≈ 5.18 TB), so a 6 TB HDD is recommended.

## Tech stack

- HTML5, CSS3, vanilla JavaScript — no frameworks, no build step
- Calculation logic is separated from the DOM code so it can be
  unit-tested under Node

## How to run

Open `index.html` in any modern browser. To run the unit tests
(requires Node.js):

```bash
node cctv.test.js
```

## Project structure

```
cctv-storage-cost-calculator/
├── index.html     # form and results layout
├── styles.css     # responsive styling
├── script.js      # calculation functions + browser UI wiring
└── cctv.test.js   # Node unit tests for the calculations
```

## Status

Working tool, calculations covered by unit tests. Possible future
improvements: H.264 vs H.265 bitrate guidance and multi-disk RAID
suggestions for large systems.

## Author

Mohammad Abu Jafar — [github.com/AGISpecialist](https://github.com/AGISpecialist)
