Title: New Neighbors
Tagline: A seating chart for every week of the unit, planned so each student sits with as many different classmates as possible, while keeping apart the pairs you name.
Built with: typescript, react, vite, vitest, github-pages, playwright, ffmpeg, kokoro-tts, claude-code
Links: https://aayush10shah-tech.github.io/new-neighbors/ , https://github.com/aayush10shah-tech/new-neighbors
Video: https://youtu.be/kCsT25HDkBg
---
**Suggested tracks:** App/Software Development · Support and Empower

## The educational problem

Group work only helps students meet and learn from many classmates if the groups actually change. Teachers often reshuffle seats for this reason, but a random shuffle repeats itself: in a class of 24 at tables of four, six weekly shuffles put some students together again and again while other pairs never sit together at all. A shuffle also can't keep apart two students who shouldn't share a table, or keep a student who needs the front row at the front. Doing all of that by hand for a whole unit takes a long time.

## Inspiration

A reshuffle is meant to mix the class, but chance keeps undoing it: the more weeks you shuffle, the more the same pairs meet again. Planning the whole unit at once, instead of one random week at a time, fixes that.

## The solution

- Type the class list, the seats per table, the tables per row and the number of weeks.
- Add rules: pairs to **keep apart**, and students who need a **front-row** table.
- Get one seating chart per week. A score line shows how many different tablemate pairings the plan reaches, the most those weeks allow, and what a plain weekly shuffle gets.
- Click a student to see their tablemates every week and who they haven't sat with yet. A grid shows every pair in the class (dark: once, red: twice or more), and "again" marks a repeated tablemate.
- Print a week, copy it as text, or download every week as CSV.
- Nothing is uploaded and there is no account: the class list stays in the teacher's browser.

## How I made it

- Each week starts from a balanced random deal and is improved by simulated annealing over seat swaps. A swap only changes two tables, so only those two are rescored.
- Costs: a keep-apart pair 10,000; a front-row student off the front row 5,000; an unbalanced table 400; a pair who already sat together h times 10·h². Rule breaks always come out first.
- A second pass swaps seats in any week and scores the whole unit, so an early week can make room for a later one.
- A seeded random generator means the same inputs give the same plan; "Draw a different plan" changes the seed.
- React + TypeScript + Vite, static on GitHub Pages, with a strict Content-Security-Policy.

## Evaluation

What I have measured:

- **9 automated tests pass.** They check that everyone is seated every week, that keep-apart and front-row rules hold, that results come within a few pairs of the best possible, and that the plan beats plain shuffling.
- **Sample class** (24 students, tables of 4, 6 weeks, two keep-apart pairs, two front-row students): the plan reaches **212 of the 216** tablemate pairings those weeks allow, with no rule broken. A plain weekly shuffle reaches about **152**.
- **Speed.** A plan takes a fraction of a second in the browser.

What I have **not** measured: real use. New Neighbors has been tried only on made-up classes. It has not been used by a teacher with real students.

**Planned learning evaluation.** Use it with one class for a unit. Count how many different classmates each student worked with, compared with the previous unit's seating, and ask students at the end how many classmates they could now work with comfortably. Ask the teacher how long planning seats took, before and with the tool.

## Challenges

Planning week by week gets stuck in the last weeks, because the early weeks use up the easy pairings. Adding the whole-unit pass cut repeated tablemates on the sample class from about 10 to 3–5.

## Limits

- It plans tablemates, not who sits next to whom within a table.
- A perfect schedule (nobody ever repeats) often does not exist for a given class size and number of weeks. The app reports how close it gets instead of promising perfection.
- It does not know students' needs beyond the rules the teacher types.

## Future plans

Seat-level neighbors, room shapes, and "keep together" pairs for students who need a buddy.

## Links

- Live: https://aayush10shah-tech.github.io/new-neighbors/
- Code: https://github.com/aayush10shah-tech/new-neighbors
- Video: https://youtu.be/kCsT25HDkBg

**Also entered in Syntax Hacks 2026 (Devpost), where it was built from Dec 14, 2026, and in ConstructEd 2026 and GenHacks (Devpost, December 2026).** Both of those accept projects made before their submission period. Reused from earlier projects: the MIT LICENSE text, the GitHub Pages workflow, tsconfig.json, and the demo-video capture and narration scripts. Names in the sample class are fictional.

## Sources

- The scheduling problem behind it is the "social golfer problem": CSPLib problem 010, https://www.csplib.org/Problems/prob010/

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. The video narration is a synthetic voice (Kokoro text-to-speech).
