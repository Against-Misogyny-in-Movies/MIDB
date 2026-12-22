# Landing refactor

Status: proposal. Nothing is built, and `docs/phases/STATUS.md` gets its rows once the open decisions are settled. The mockups are the "MIDB landing proposals" canvas: A (centred stage), B (film shelf), C (score list).

## Goal

The landing opens on a real title. A reader picks one of two lists, the title's TMDB backdrop fills the top of the page with one button to its title page, and the scores MIDB shows for it sit underneath. Search stays in the first screen.

## Hero behaviour

- Two lists behind a two-option toggle, six titles each. The titles rotate, and the active title's control fills as the timer.
- Rotation stops on hover, on focus and on Pause, and never starts under `prefers-reduced-motion` (the behaviour of `landing/filmSentences.svelte`).
- Selecting a title swaps the backdrop, title, button and scores in place. Every slot has a reserved size, so nothing below moves.
- Four scores: content safety, representation, Bechdel Test, Unconsenting Media. A missing one says so ("No rating", "No entry", "Not enough data"); it is never hidden.
- The two verdicts come from `scoreSafety` and `scoreRepresentation` with the inputs the title page uses, Does the Dog Die included. A landing verdict from fewer sources could read "Safer to watch" where the title page reads "Harmful content".
- A series has no Bechdel Test cell value; it reads "Films only".
- The hero sentence and its highlighted clauses go: the scores carry the same facts.

## Title lists

- **Popular:** the highest `titles.popularity`.
- **Independent:** no major studio among the title's TMDB production companies, from a studio list kept in code, then by popularity. TMDB's "independent film" keyword is not usable alone: of Sorry, Baby, Aftersun, Moonlight and Portrait of a Lady on Fire, only the first carries it. The studio list has to cover large studios outside the United States too.
- **Entry rule (open).** On 22/12/2026 Dune: Part Three and Avengers: Doomsday had no Bechdel rating and no Unconsenting Media entry, and The Hunger Games: Sunrise on the Reaping had only a Bechdel rating. A list of new releases mostly shows missing scores.

## Data

- The daily source sync picks both lists and stores them in a new additive table (list, position, title, backdrop path), so a page view never waits on TMDB to choose titles. The sync already has the TMDB token.
- The landing load reads the lists and composes the scores from D1, the cached TMDB details and Does the Dog Die, and keeps the result in the server cache. With fixed lists instead of a random draw, the page can move from `PUBLIC_NO_STORE` to an edge-cached policy.
- `mapMediaDetail` gains `backdropPath` and production companies; the TMDB cache keys are bumped.
- `/img/tmdb` gains backdrop sizes (`TMDB_IMAGE_SIZES`), so a reader's browser still contacts only MIDB.
- The first backdrop is server-rendered with `fetchpriority="high"`; the others load after it.

## Page below the hero (from the supplied design)

- One statement of what MIDB collects, without the disks and the card around it.
- Sources: a two-by-two grid, the count as the largest text in each card.
- Verdicts: two cards with the tiers as badges, replacing the lilac plate.
- The closing line, then the site footer once.

## Where the supplied design meets the rules

The mockups follow the rules. Each line below changes only if the user says so.

| Supplied design                           | Rule                                       | In the mockups              |
| ----------------------------------------- | ------------------------------------------ | --------------------------- |
| "Check what's inside. Then press play."   | Copy standards: no slogans, third person   | The title of the film shown |
| Serif headline                            | `DESIGN.md`, Type: Inter Tight             | Inter Tight                 |
| "SPOTLIGHT" above a heading               | Style standards: no kicker, no uppercase   | Removed                     |
| Arrows in "Search" and the source links   | Style standards: no arrow glyphs           | Removed                     |
| Raspberry, copper and teal source colours | Style standards: violet shades for sources | The violet shades           |

`DESIGN.md` changes with the build in any case: a backdrop identifies the title shown, A and B need a scrim (a gradient, now banned) over it, and the hero in A and B stays dark in the light theme. C needs neither exception.

## Phases

1. **Data:** the table and its migration, the list picker in the daily sync, the TMDB mapper fields, the image sizes, and their specs.
2. **Hero:** the toggle, the rotation, the backdrop, the button and the scores, with component and e2e specs.
3. **Page and docs:** the sections below the hero, copy, `DESIGN.md`, `docs/architecture.md`, `PRODUCT.md`.

The baseline runs at the end of each phase. `reviewer`, `ux` and `copy-judge` run once on the whole diff.

## Open decisions

- The layout: A, B or C.
- The two list names. Popular / Independent is proposed, because each name says what the code selects.
- The entry rule for a title with missing scores.
- Whether any row of the rules table goes the way of the supplied design.
