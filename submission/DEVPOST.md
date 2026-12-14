# Devpost fields: New Neighbors (Syntax Hacks 2026)

**Title:** New Neighbors

**Tagline:** A seating chart for every week of the unit, planned so each student sits with as many different classmates as possible, while keeping apart the pairs you name.

**Built with:** typescript, react, vite, vitest, github-pages, playwright, ffmpeg, kokoro-tts, claude-code

**Links:** https://aayush10shah-tech.github.io/new-neighbors/ · https://github.com/aayush10shah-tech/new-neighbors

**Video:** https://youtu.be/kCsT25HDkBg

**Screenshots:** submission/screenshots/01-setup.png … 06-phone.png (raw.githubusercontent.com/aayush10shah-tech/new-neighbors/main/submission/screenshots/…)

## Description (Markdown)

## Inspiration
Teachers reshuffle seats so students work with new people. But a random shuffle repeats: in a class of 24 at tables of four, six weekly shuffles put the same kids together again and again, while some pairs never meet. A shuffle also doesn't know who must be kept apart, or who needs the front row.

## What it does
- Type the class list, seats per table, tables per row and the number of weeks.
- Add rules: pairs to **keep apart**, and students who need a **front-row** table.
- Get one seating chart per week. A score line shows how many different tablemate pairings the plan reaches, the most those weeks allow, and what a plain weekly shuffle gets.
- Click a student to see their tablemates every week and who they haven't sat with yet. A grid shows every pair in the class (dark: once, red: twice or more). "again" marks a repeated tablemate.
- Print a week, copy it as text, or download every week as CSV.

On the sample class (24 students, tables of 4, 6 weeks, two keep-apart pairs, two front-row students) the plan reaches 212 of the 216 pairings those weeks allow with no rule breaks; a plain weekly shuffle reaches about 152.

## How we built it
- Each week starts from a balanced random deal and is improved by simulated annealing over seat swaps. A swap only changes two tables, so only those two are rescored.
- Costs: a keep-apart pair 10,000; a front-row student off the front row 5,000; an unbalanced table 400; a pair who already sat together h times 10·h². Rule breaks always come out first.
- A second annealing pass swaps seats in any week and scores the whole term, so an early week can make room for a later one.
- Seeded PRNG: the same inputs give the same plan; "Draw a different plan" changes the seed.
- React + TypeScript + Vite, static on GitHub Pages, strict Content-Security-Policy. Vitest tests check that everyone is seated each week, rules hold, results come within a few pairs of the best possible, and the plan beats plain shuffling.

## Challenges we ran into
Planning week by week gets stuck in the last weeks: the early weeks use up the easy pairings. Adding the whole-term pass cut repeats from about 10 to 3–5 on the sample class.

## Accomplishments that we're proud of
It runs in a fraction of a second in the browser, with nothing uploaded and no account.

## What we learned
This is the "social golfer problem": a perfect schedule is hard to find even when one exists, so the app reports how close it gets instead of promising perfection.

## What's next
Seat-level neighbors (not just tablemates), room shapes, and "keep together" pairs for students who need a buddy.

## Built during the event; what we did not write
All code, design and content were written during Syntax Hacks (from Dec 14, 2026). Reused from earlier projects: the MIT LICENSE text, the GitHub Pages workflow, tsconfig.json, and the demo-video capture and narration scripts. Libraries: React, Vite, Vitest. Demo narration: Kokoro TTS (local). Names in the sample class are fictional.

## AI statement
This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI.
