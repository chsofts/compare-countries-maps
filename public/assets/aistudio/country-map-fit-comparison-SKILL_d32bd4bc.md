# country-map-fit-comparison

## Description

Make a vertical map video that answers "Does country X fit inside country Y?"
by pouring X into Y's outline, with a rising percentage counter, a verdict,
and the leftover quantified as a familiar third country. Music only, no
narration — the text and the maps carry the whole story.

Use it when the user shares a "Does X fit inside Y?" map video, or asks to
compare two countries' sizes this way.

## Reference video (verified by watching it frame by frame)

- TikTok, creator **@threetothink** — "Does India fit inside Argentina?"
- **24 seconds**, 576x1024 vertical (deliver new videos at 1080x1920, 30fps).
- No voiceover, no captions for speech. Music only. The story is told by
  on-screen text and the moving maps.

## The concept

1. **Hook question** at the top: "Does India fit inside Argentina?"
2. The **source** country (India — the bigger one) sits on the right, filled
   with its flag colours. The **target** country (Argentina — the smaller
   one) sits on the left as an empty outline.
3. India is poured into Argentina piece by piece, region by region. As each
   piece lands, the target fills with the source's flag colours and the
   counter rises. The source map empties in step.
4. At **100% FULL** Argentina is full — but a piece of India is still left
   over. Verdict: **"FULL. INDIA DOESN'T FIT."**
5. Punchline: the leftover is circled and quantified as a country everyone
   knows: **"LEFT OUT: ABOUT ONE SPAIN."**
6. Creator end card (TikTok logo + search bar with the creator's handle).

## Verified math (reference example — re-check at build time)

Source: CIA World Factbook / Wikipedia list of countries by total area.

| Country | Total area |
|---|---|
| India (source) | 3,287,263 km² |
| Argentina (target) | 2,780,400 km² |
| Spain (leftover comparison) | 505,992 km² |

- Leftover = 3,287,263 − 2,780,400 = **506,863 km² ≈ one Spain** (505,992 km²).
  That is why the punchline lands — always pick a leftover comparison whose
  area is within a few percent of the real difference, and say "ABOUT".
- Counter = (area poured so far ÷ target area) × 100, capped at 100.
  The reference counter runs: 3, 8, 13, 17, 23, 26, 32, 36, 42, 47, 54, 65,
  70, 80, 84, 87, 89, 92, 94, 96, 99, 100.

## Exact visual template

- **Background:** very dark navy (near-black), faint square grid across the
  whole frame.
- **Top text, centred, top to bottom:**
  1. Question, white, bold, two lines: "Does India fit / inside Argentina?"
  2. Target name, gold, all caps, smaller: "ARGENTINA"
  3. Counter, huge, gold, extra-bold: "47% FULL"
  4. Sub-label, light grey, all caps, smaller: "+ NORTH" (the region being
     poured right now).
- **Left — target (Argentina):** outline only, glowing cyan border, dark
  interior with a fine dot pattern. Fills from the bottom up in horizontal
  bands of the source flag: saffron band, white band (with small blue dots),
  green band, repeating as more pieces arrive. A flat coloured slice visibly
  slides across from the source map into the target on each beat.
- **Right — source (India):** full map in its flag colours (saffron top,
  white middle with the blue Ashoka Chakra, green bottom), thin glowing
  white outline. It empties region by region, in the same order as the
  sub-labels, turning dark as each region is poured out.
- **Region order (sub-labels, one at a time):** + NORTHEAST → + EAST →
  + CENTRAL → + NORTH → + SOUTH → + WEST. At 87% a gold-outlined box
  replaces the sub-label: "ONE LEFT".
- **End cards, centred, gold-outlined box:** first "FULL. INDIA DOESN'T
  FIT.", then "LEFT OUT: ABOUT ONE SPAIN" while a thin gold circle highlights
  the leftover region on the source map (western India in the reference).
- **Watermark:** small creator handle on the maps (TikTok logo + @handle,
  bottom corner, moves with the platform UI).
- **End screen:** black, TikTok logo, search bar with "@ threetothink" —
  replace with the user's own handle.

## Coverage order (beats)

1. Hook question + empty target outline + full source map (0:00–0:01).
2. Pour, region by region, counter rising, sub-label naming each region
   (0:01–0:16).
3. "ONE LEFT" beat at ~87% — pause the pour for a beat so the tension lands.
4. 100% FULL (0:17).
5. Verdict card: "FULL. INDIA DOESN'T FIT." (0:17–0:18).
6. Leftover card + gold circle: "LEFT OUT: ABOUT ONE SPAIN" (0:18–0:20).
7. Creator end card (0:20–end).

## Audio

Music only — a trending instrumental/beat. No voiceover, no lyrics needed.
The text is the narration. Keep the music low enough that nothing competes
with the counter, but driving enough that the pour feels like a race.

## How to adapt it to any two countries

1. **Pick source and target.** The source must be BIGGER than the target.
   If the source is smaller, the video flips: it fits, and the verdict
   becomes "X FITS — WITH ROOM FOR [third country]".
2. **Get real areas** from Wikipedia's "List of countries and territories
   by total area" or the CIA World Factbook. Use TOTAL area for both
   countries — never mix total area for one and land area for the other
   (land area excludes inland water and gives different numbers).
3. **Compute the leftover** (source − target) and find a well-known country
   within a few percent of that number. That country is the punchline.
   Examples: leftover ~500k km² → Spain; ~1.5M km² → Mongolia; ~300k km² →
   Italy; ~100k km² → South Korea.
4. **Split the source into 5–7 regions** (real regions: northeast, east,
   central, north, south, west — or states/provinces). Their areas should
   roughly match the counter steps; the last region is the leftover.
5. **Fill colours = the source country's flag**, in horizontal bands.
   Target outline glow: cyan in the reference — keep one accent glow colour
   per video, and keep the counter gold.
6. **Maps must be real outlines.** Use Natural Earth / GeoJSON country
   shapes, simplified for video. Never hand-draw a country — a wrong shape
   is the first thing viewers will call out. Use the standard outline and
   do not editorialise disputed borders.

## Production notes

- Resolution 1080x1920, 30fps, 20–30 seconds (the reference is 24s).
- One sub-label and one counter value on screen at a time. Never let the
  fill or a sliding slice cover the counter or the question.
- The pour must read as movement: each region slides/pours across, it does
  not just fade in. Hold the "ONE LEFT" beat and the verdict card long
  enough to read (about 1 second each).
- The circled leftover region must be the ACTUAL leftover geography, not a
  random spot — viewers check this.
- Deliver the video plus a one-line fact sheet: source area, target area,
  leftover area, leftover comparison country, and the area source used.

## Inputs

- Two country names (source = bigger, target = smaller).
- Optional: music mood, creator handle for the end card.

## Outputs

- One vertical video (1080x1920, 30fps, ~20–30s, music only).
- One-line fact sheet with the verified areas.
