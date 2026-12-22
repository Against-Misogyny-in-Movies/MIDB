# Landing refactor

The landing opens on what the sources found on a real film, over that film's picture, so its purpose reads at once and it does not look like a streaming service. A reader changes the film with a reel of two lists. The rows are L1 to L3 in `docs/phases/STATUS.md`.

## Settled

- **First screen:** the finding and the film reel, as `DESIGN.md`, Pages, Landing describes them. The title is the link to the film's page; there is no button.
- **Lists:** Popular and Independent, filled by the daily sync (`docs/architecture.md`, Source sync). A film needs a Bechdel Test rating or an Unconsenting Media entry.
- **Verdicts:** a film's verdict on the landing is the one on its own page, Does the Dog Die included.

## Phases

1. **L1, data:** the `landing_films` table, the list picker in the daily sync, the backdrop image size, and `getLandingFilms`.
2. **L2, finding and reel:** `landing/filmFinding` and its parts, the header over the hero, and search in the header.
3. **L3, sections below:** one statement, Sources as one two-by-two card, a card for each verdict, and the About sentence, as `DESIGN.md`, Pages, Landing describes them.
