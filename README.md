# New Neighbors

**Live:** https://aayush10shah-tech.github.io/new-neighbors/

A seating chart for every week of a unit, planned so each student sits with as many different classmates as possible.

Teachers reshuffle seats to get students working with new people. A plain random shuffle repeats pairs fast: in a class of 24 at tables of four, six weekly shuffles leave students sitting with the same people again and again while others never meet. New Neighbors plans all the weeks together instead.

## What it does

- Type the class list (one name per line), pick seats per table, tables per row and the number of weeks.
- **Keep apart:** pairs who should never share a table ("Leo / Finn").
- **Front row:** students who need a front table (eyesight, hearing, focus).
- You get one seating chart per week. A score line shows how many different tablemate pairings the plan reaches, the most those weeks allow, and what a plain weekly shuffle gets for the same class.
- Click a student to see their tablemates each week and who they have not sat with yet. The grid at the bottom shows every pair: dark for once, red for twice or more.
- "again" marks a tablemate a student already had in an earlier week.
- Print a week, copy it as text, or download every week as CSV.
- Everything stays in the browser (localStorage). Nothing is uploaded; there is no server.

## How it works

`src/seating.ts`. Each week is a list of seats; seat *s* is at table ⌊s / size⌋.

1. **Week by week.** Each week starts from a balanced random deal and is improved by simulated annealing over seat swaps. A swap only changes two tables, so only those two are rescored. Cost per table: a keep-apart pair 10,000; a front-row student off the front row 5,000; a table more than one student off balance 400; and each pair that already sat together *h* times 10·h².
2. **Whole term.** A second annealing pass swaps seats in any week and scores the full history, so an early week can give way to make room for a later one. Repeats cost 10·(h−1)².
3. Same inputs and the same draw number give the same plan (seeded mulberry32 PRNG). "Draw a different plan" changes the seed.

On the sample class (24 students, tables of 4, 6 weeks, two keep-apart pairs, two front-row students) the plan reaches 211–213 of the 216 pairings those weeks allow, with no rule breaks. A plain weekly shuffle of the same class reaches far fewer. The tests check this.

## Limits

- It is a search, not a proof: it gets close to the best possible but does not promise the perfect schedule even when one exists (this is the "social golfer problem").
- Tablemates only. It does not model who sits *next to* whom across neighboring tables, or the room's exact shape.
- Front row means the first row of tables. If more students need the front than it has seats, some miss out and the app says so.
- Names stay in your browser. Use first names or initials if you share a screen.

## Run it

```
npm install
npm test      # vitest
npm run dev
npm run build
```

Vite + React + TypeScript, deployed to GitHub Pages by `.github/workflows/deploy.yml`. Strict Content-Security-Policy in the built page.

## Made for

Syntax Hacks 2026. All code, design and content were written during the event (from Dec 14, 2026). Reused from earlier projects: the MIT LICENSE text, the GitHub Pages workflow, `tsconfig.json`, and the demo-video capture and narration scripts in `submission/build`. Libraries: React, Vite, Vitest. Narration in the demo video: Kokoro TTS (local).

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI.

## License

MIT
