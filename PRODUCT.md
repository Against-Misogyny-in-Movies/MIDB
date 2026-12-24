# Product

MIDB shows movies and TV series through a content-safety and representation lens. Each title page combines live TMDB data with the Bechdel Test, Unconsenting Media flags and Does the Dog Die trigger warnings, and summarises them in two verdicts: content safety and representation of women. Readers who watched a title add community reports on violence against women and sexual objectification, which fill gaps the sources leave and are shown as counts beside the verdicts.

## Audience

People deciding whether to watch something, often right before watching, often on a phone. Some are avoiding sexual violence for their own safety; some are choosing films with women on screen and behind the camera. They want the answer quickly and the evidence close by.

## Surfaces

- `/` landing: what the sources found on a film, popular and independent films to choose from, a search field, what MIDB checks. (Persuade, quiet.)
- `/movie/[id]`, `/tv/[id]`: the title reference. (Read / Operate.)
- `/resources`: how each metric works. (Read.)
- MIDB community reports on `/movie/[id]` and `/tv/[id]`: a section after Unconsenting Media shows counts of what readers report, and a signed-in reader adds, edits or deletes their own report and can flag a title's counts as wrong. Reports never change a verdict. (Read / Operate.)
- Comments on `/movie/[id]` and `/tv/[id]`: readers discuss a title. A comment is reviewed before others see it; its author sees its status. (Operate.)
- `/u/[username]`: an account's profile: avatar, name, join date, staff role, four counts (comment score, comments, community reports, films and series), published comments and counted community reports. Names in comments link to it, and each name in moderation has it as a small icon beside the link to the account's moderation page. Its owner sees the same page with Edit profile, Settings, Edit and Delete on their comments, and a Not public tab for their comments awaiting review, rejected, hidden or deleted and their community reports that do not count. (Read / Operate.)
- `/user/settings`: an account's email, sign-in methods, sessions, appearance, a data download, account deletion and Sign out. (Operate.)
- `/user/moderation`: moderators and administrators review pending and reported comments, community reports held for review and titles whose counts readers flagged, mute or ban an account, end a mute (administrators also lift a ban and delete a comment for good) and re-open a closed decision, and read the action log. (Operate.)
- `/user/moderation/accounts/[id]`: staff see one account: its standing, figures, every moderation action on it, staff notes (for an account they may act on, never about themselves), its comments, community reports and the reports against it, with the account's actions. Every account name in moderation links to it. (Operate.)
- `/user/moderation/staff`: administrators see the administrators and moderators, each with the day the moderator role was given when the log has it and otherwise the day the account joined, give an account the moderator role by username and remove it; the administrator role is not given here. (Operate.)
- `/auth`, `/user/*`: account. Readers sign in with a passkey, Google or Discord; there are no passwords. (Operate.)
- Source freshness: a metric section shows when its source last synced ("Updated <date>"). A daily job refreshes the Bechdel Test, Unconsenting Media and TMDB popularity data, and moderators see a warning when a source is stale. (Read.)

## Commitments

- Privacy first: no trackers, analytics or ad pixels.
- Open source, community funded.
- Copy is matter-of-fact, third person, essentials only, no slogans, no em dashes (`.claude/rules/copy-standards.md`).
- Claims are code-backed: copy that describes scoring mirrors `verdict.ts`.
- The brand colour is the existing violet.
