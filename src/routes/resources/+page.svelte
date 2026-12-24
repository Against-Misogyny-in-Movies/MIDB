<script lang="ts">
	import OnThisPageLayout from '#lib/components/resources/onThisPageLayout.svelte';
	import MetricArticle from '#lib/components/resources/metricArticle.svelte';
	import SubBlock from '#lib/components/resources/subBlock.svelte';
	import AvatarCredits from '#lib/components/resources/avatarCredits.svelte';
	import BechdelLadderExample from '#lib/components/resources/bechdelLadderExample.svelte';
	import UmFlagsExample from '#lib/components/resources/umFlagsExample.svelte';
	import VerdictTierExample from '#lib/components/resources/verdictTierExample.svelte';
	import {
		BURST_COUNT,
		BURST_WINDOW_HOURS,
		CONCERN_FLAGS,
		NEW_ACCOUNT_DAYS,
		NEW_ACCOUNT_REPORT_MAX,
		OBJECTIFICATION_LEVEL_LABELS,
		COMMUNITY_REPORT_MIN,
		REPORT_ACCOUNT_MIN_AGE_DAYS,
		REPORT_CATEGORIES,
		REPORT_LEVEL_LABELS,
		SEXUAL_LEVEL_LABELS
	} from '#lib/media/utils/communityReports.ts';
	import {
		MODERATION_RULE_LABELS,
		MODERATION_RULE_MEANINGS,
		REPORT_THRESHOLD,
		moderationRule
	} from '#lib/media/utils/comments.ts';
	import { STAFF_ROLES } from '#lib/media/utils/staff.ts';

	const category = (key: (typeof REPORT_CATEGORIES)[number]['key']) =>
		REPORT_CATEGORIES.find((c) => c.key === key)?.label ?? key;

	const staffNames = STAFF_ROLES.map((role) => `${role}s`).join(' and ');

	const navItems = [
		{ id: 'verdict', label: 'Verdicts' },
		{ id: 'bechdel', label: 'Bechdel Test' },
		{ id: 'unconsenting', label: 'Unconsenting Media' },
		{ id: 'community-reports', label: 'MIDB community reports' },
		{ id: 'ddd', label: 'Does the Dog Die' },
		{ id: 'letterboxd', label: 'Letterboxd' },
		{ id: 'moderation', label: 'Moderation' },
		{ id: 'comment-rules', label: 'Comment rules' },
		{ id: 'avatars', label: 'Avatars' }
	];
</script>

<svelte:head>
	<title>Methodology · MIDB</title>
	<meta
		name="description"
		content="MIDB scoring rules for content safety and representation, what the Bechdel Test, Unconsenting Media and Does the Dog Die measure, and how comments are moderated."
	/>
</svelte:head>

<div class="resources">
	<header class="page-head">
		<h1 class="display">Methodology</h1>
		<p class="lede">
			Each title page shows two verdicts, content safety and representation, built from the sources
			below. Comments are checked automatically before they appear.
		</p>
	</header>

	<OnThisPageLayout items={navItems} columnWidth="42rem" breakpoint="md">
		<div class="content">
			<MetricArticle id="verdict" title="Verdicts" icon="ri-scales-3-fill" hue="var(--brand)">
				<p>
					Each verdict has three tiers, or Not enough data. The lines under a verdict are its
					reasons. Content safety also names a source with no data. It reads Checking while Does the
					Dog Die is loading and Unconsenting Media raises no concern. Representation gives the
					number of signals used when some are missing. Verdicts are calculated from the data on the
					page and are not stored.
				</p>
				<VerdictTierExample />

				<SubBlock label="Content safety">
					<p>
						Uses the Unconsenting Media flags and the Does the Dog Die warnings, and takes the more
						severe result.
					</p>
					<p>
						<strong>Harmful content:</strong> Unconsenting Media flags rape on screen, rape off screen,
						attempted rape, child sexual abuse or incest, or a Does the Dog Die warning about rape, sexual
						assault, sexual abuse, molestation or incest has more yes votes than no votes.
					</p>
					<p>
						<strong>Watch with caution:</strong> no harmful flag, but Unconsenting Media flags on-screen
						sexual harassment, sexual content between an adult and a teenager, or rape that is mentioned
						or implied.
					</p>
					<p><strong>Safer to watch:</strong> neither source flags sexual violence.</p>
					<p>
						On a series, Does the Dog Die counts through its series-wide warnings and those of the
						season or episode picked on the page. A sexual violence warning on another episode is
						named under the verdict and does not change it.
					</p>
					<p>
						The verdicts on the landing page's films use the Unconsenting Media flags only, so a
						film's own page can show a more severe one.
					</p>
				</SubBlock>

				<SubBlock label="Representation">
					<p>
						Uses up to four signals: the share of women in the cast, in the top five billed, and in
						the key crew departments (directing, writing, production, editing and camera), plus the
						Bechdel Test rating for films.
					</p>
					<p>
						A share of 70% or more scores 2, 40% or more scores 1, lower scores 0. The Bechdel Test
						scores 2 for 3/3, 1 for 2/3 and 0 below. The scores are averaged: 1.75 or more is
						Strong, 1.0 or more is Mixed, lower is Poor. With fewer than two signals the verdict is
						Not enough data.
					</p>
				</SubBlock>
			</MetricArticle>

			<MetricArticle
				id="bechdel"
				title="Bechdel Test"
				icon="ri-chat-3-fill"
				hue="var(--src-bechdel)"
				sourceLabel="bechdeltest.com"
				sourceHref="https://bechdeltest.com"
			>
				<p>
					Whether a film has two named women who talk to each other about something other than a
					man. One point per step, from 0 to 3. Films only.
				</p>
				<BechdelLadderExample />
				<p>
					Ratings come from BechdelTest.com, a community site, and are used as published under the
					<a
						class="link"
						href="https://creativecommons.org/licenses/by-nc/3.0/"
						target="_blank"
						rel="noopener noreferrer">CC BY-NC 3.0</a
					> licence. New ratings and the last three years are copied daily, and every year weekly. When
					a film has a rating, its page shows the date of the last full copy beside the source link. The
					rating counts toward the representation verdict.
				</p>
			</MetricArticle>

			<MetricArticle
				id="unconsenting"
				title="Unconsenting Media"
				icon="ri-flag-2-fill"
				hue="var(--src-um)"
				sourceLabel="unconsentingmedia.org"
				sourceHref="https://www.unconsentingmedia.org"
			>
				<p>
					Nine flags for sexual violence on screen, from the Unconsenting Media community database.
					Eight mark a concern. The ninth, No rape or sexual assault, marks the absence of one and
					is not counted.
				</p>
				<UmFlagsExample />
				<p>
					Entries are copied daily. A title page with an entry shows the date of the last copy
					beside the source link. They are matched to titles by name and year. When several entries
					could match, the title page lists them. The choice applies to that page view only and is
					not saved.
				</p>
			</MetricArticle>

			<MetricArticle
				id="community-reports"
				title="MIDB community reports"
				icon="ri-survey-fill"
				hue="var(--brand)"
			>
				<p>
					Readers who watched a film or series report what it shows about violence against women and
					sexual objectification. Reports cover women and girls, trans women included. They appear
					as counts under Sources on a title's page and never change a verdict.
				</p>

				<SubBlock label="Questions">
					<p>
						<strong>{category('sexual')}:</strong>
						{SEXUAL_LEVEL_LABELS.none}, {SEXUAL_LEVEL_LABELS.present} or Not sure. Present opens the {CONCERN_FLAGS.length}
						Unconsenting Media concern flags, each Yes, No or Not sure, so the counts line up with that
						source's entry. No level is derived from the flags.
					</p>
					<p>
						<strong
							>{category('partner')}, {category('physical').toLowerCase()} and {category(
								'stalking'
							).toLowerCase()}:</strong
						>
						{REPORT_LEVEL_LABELS.none}, {REPORT_LEVEL_LABELS.mentioned}, {REPORT_LEVEL_LABELS.on_screen}
						or Not sure.
					</p>
					<p>
						<strong>{category('objectification')}:</strong>
						{OBJECTIFICATION_LEVEL_LABELS.none}, {OBJECTIFICATION_LEVEL_LABELS.some_scenes},
						{OBJECTIFICATION_LEVEL_LABELS.throughout} or Not sure. It means the camera dwelling on women's
						bodies, or women written only as sexual objects. It is not an Unconsenting Media flag.
					</p>
					<p>
						An optional question on how the title treats the violence is asked when sexual violence
						is Present, or when another violence category is answered {REPORT_LEVEL_LABELS.mentioned}
						or {REPORT_LEVEL_LABELS.on_screen}. Its counts cover the reports that answered it.
					</p>
				</SubBlock>

				<SubBlock label="Who reports and what counts">
					<p>
						A signed-in account that is not muted or banned can report a film or series once, after
						confirming it watched the title, and can edit or delete the report. Not sure answers are
						counted and shown as such. The concern flag counts cover the reports that answered
						Present.
					</p>
					<p>
						A report counts once its account is {REPORT_ACCOUNT_MIN_AGE_DAYS} days old; reports from {staffNames}
						count at once and are never held. A title shows counts once {COMMUNITY_REPORT_MIN} reports
						count; below that the page shows the number of reports only. Counts are cached briefly, so
						a new report or a lapsed wait can take a short time to show. A muted or banned account's reports
						are not counted while the mute or ban lasts, and a report a moderator rejected is not counted
						unless a moderator counts it later.
					</p>
				</SubBlock>

				<SubBlock label="Held for review">
					<p>
						Three rules hold a report for a moderator instead of counting it. They run on every
						save, an edit included, and the first that applies is recorded. The author sees the
						report as waiting for review.
					</p>
					<p>
						<strong>Contradicts Unconsenting Media:</strong> the title has an Unconsenting Media entry
						with at least one concern flag, and the report answers Not shown for sexual violence or No
						to a flag that entry marks. Not sure never contradicts.
					</p>
					<p>
						<strong>Burst:</strong>
						{BURST_COUNT} or more reports on one title, this one included, fall within {BURST_WINDOW_HOURS}
						hours. A report made before that window counts only the reports inside it.
					</p>
					<p>
						<strong>Busy new account:</strong> the account is under {NEW_ACCOUNT_DAYS} days old and has
						more than {NEW_ACCOUNT_REPORT_MAX} reports, this one included.
					</p>
					<p>
						A moderator counts a held or rejected report, or rejects a held or counted one, and can
						reject every report from an account. An edit does not reinstate a rejected report.
					</p>
				</SubBlock>

				<SubBlock label="Counts look wrong">
					<p>
						A signed-in account that is not muted can mark a title's counts with Counts look wrong,
						with an optional note. An account has one per title; sending it again replaces the note
						and reopens it. Moderators see these titles with every report on the title. They can
						reject or count a report, reject all reports from an account, or mute or ban the
						account, then resolve or dismiss each Counts look wrong. Resolving one does not change
						the counts.
					</p>
				</SubBlock>
			</MetricArticle>

			<MetricArticle
				id="ddd"
				title="Does the Dog Die"
				icon="ri-alarm-warning-fill"
				hue="var(--src-ddd)"
				sourceLabel="doesthedogdie.com"
				sourceHref="https://www.doesthedogdie.com"
			>
				<p>
					Community trigger warnings on hundreds of topics, such as animal death, self-harm, blood
					and sexual content. Visitors vote yes or no on each topic for a title.
				</p>
				<p>
					A warning is shown when it has at least one yes vote and at least as many yes votes as no
					votes. The data is fetched from Does the Dog Die for title pages and for the films on the
					landing page (films by IMDb id, series by title) and cached for one hour.
				</p>
			</MetricArticle>

			<MetricArticle
				id="letterboxd"
				title="Letterboxd"
				icon="ri-star-fill"
				hue="var(--src-letterboxd)"
				sourceLabel="letterboxd.com"
				sourceHref="https://letterboxd.com"
			>
				<p>
					Film pages show the average rating from Letterboxd, out of 5, with a link to the film
					there. It does not affect either verdict. The rating is fetched when a film page opens and
					cached. Series have none. A film that Letterboxd has no rating for shows no data, and a
					failed lookup shows not available.
				</p>
			</MetricArticle>

			<MetricArticle
				id="moderation"
				title="Comments and moderation"
				icon="ri-shield-check-fill"
				hue="var(--brand)"
				sourceLabel="src/lib/server/moderation"
				sourceHref="https://github.com/Against-Misogyny-in-Movies/MIDB/tree/main/src/lib/server/moderation"
			>
				<p>
					Every new or edited comment is checked automatically before it can appear. The check, its
					policy and the blocklist are public in the site's source code.
				</p>

				<SubBlock label="Automatic check">
					<p>
						A short blocklist of words and phrases runs first. A match rejects the comment with no
						further check. The site also keeps a private list that extends it.
					</p>
					<p>
						Otherwise Claude Haiku 5.5, a model from Anthropic, reads the comment. Describing,
						quoting, analysing and criticising misogyny, sexual violence or other harm in a film or
						series is allowed, including a reader's own experience of it, and so are disagreement,
						harsh criticism of a film and strong language. Endorsing or celebrating misogyny or
						sexual violence, mocking or doubting survivors, attacking, insulting or harassing a
						person or a group, slurs, threats, sexual content involving minors, explicit sexual
						content, glorifying or calling for violence, demeaning a person or a group without a
						slur, bad-faith bait meant to provoke, sharing personal information, and spam,
						advertising or links with no relation to the title are not. The model answers with a
						decision, the categories that apply, a severity from 0 to 3 and a reason.
					</p>
					<p>
						Anthropic receives the comment text, the title's name and, for a reply, the comment it
						answers. It never receives the author's email or account.
					</p>
				</SubBlock>

				<SubBlock label="Outcomes">
					<p>
						<strong>Published:</strong> the model allows the comment with severity 0 and no category.
						It appears at once.
					</p>
					<p>
						<strong>Awaiting review:</strong> the model asks for a person to look, allows the comment
						but notes a category or a severity above 0, or finds a clear break below severity 2. The same
						applies when the check gives no verdict, or when the site has no key for it. Only the author
						and moderators see the comment until a moderator decides.
					</p>
					<p>
						<strong>Rejected:</strong> the blocklist matches, or the model finds a clear break of severity
						2 or 3. The author sees the comment with the reason.
					</p>
				</SubBlock>

				<SubBlock label="Reviewed by people">
					<p>
						Moderators approve, hide or reject comments from a queue. Reports from {REPORT_THRESHOLD}
						different accounts send a published comment back to review. Only reports from staff, or from
						accounts at least {REPORT_ACCOUNT_MIN_AGE_DAYS} days old, count, and none from a muted or
						banned account; the others are kept for moderators. Votes follow the same age rule. A moderator
						can also mute or ban an account, and a ban hides the account's published and pending comments
						and removes its votes.
					</p>
					<p>
						An administrator can delete a comment for good. The comment and every reply below it are
						removed, with no placeholder, and cannot be restored.
					</p>
					<p>
						A moderator can end a mute that a moderator set, and an administrator can end any mute.
						Only an administrator can lift a ban. Lifting it lets the account sign in again and puts
						its community reports back in the counts. The comments it hid stay hidden until a
						moderator restores them, and its removed votes stay removed.
					</p>
				</SubBlock>
			</MetricArticle>

			<MetricArticle
				id="comment-rules"
				title="Comment rules"
				icon="ri-file-list-3-fill"
				hue="var(--brand)"
				sourceLabel="src/lib/media/utils/comments.ts"
				sourceHref="https://github.com/Against-Misogyny-in-Movies/MIDB/blob/main/src/lib/media/utils/comments.ts"
			>
				<p>
					A moderator names one rule when hiding or rejecting a comment, and when muting or banning
					an account. The author sees the rule, and the moderator's note when there is one, with a
					rejected or hidden comment in their own comment lists. The rule of a mute or a ban stays
					in the moderation log. The automatic check gives its own reason and names no rule.
				</p>
				<dl class="rules">
					{#each moderationRule as rule (rule)}
						<div>
							<dt>{MODERATION_RULE_LABELS[rule]}</dt>
							<dd>{MODERATION_RULE_MEANINGS[rule]}</dd>
						</div>
					{/each}
				</dl>
			</MetricArticle>

			<MetricArticle
				id="avatars"
				title="Avatars"
				icon="ri-account-circle-fill"
				hue="var(--brand)"
				sourceLabel="THIRD_PARTY_NOTICES.md"
				sourceHref="https://github.com/Against-Misogyny-in-Movies/MIDB/blob/main/THIRD_PARTY_NOTICES.md#avatar-portraits"
			>
				<p>
					The avatars are cut-paper style illustrations of real people, generated with AI from a
					photograph or painting of each. Where the source picture is black and white, the skin tone
					is an estimate, except Katherine Johnson's, which is taken from a 2015 colour photograph.
				</p>
				<p>
					The source pictures below need a credit. Wikimedia Commons lists the others as CC0 or
					public domain, in some cases only in the United States.
				</p>
				<AvatarCredits />
			</MetricArticle>
		</div>
	</OnThisPageLayout>
</div>

<style lang="postcss">
	@reference "../../app.css";

	/* Smooth-scroll the in-page anchors on this route only: the rule mounts and unmounts with
	   the page. */
	:global(html:has(.resources)) {
		scroll-behavior: smooth;
	}

	@media (prefers-reduced-motion: reduce) {
		:global(html:has(.resources)) {
			scroll-behavior: auto;
		}
	}

	.resources {
		@apply flex flex-col;
		gap: var(--spacing-xl);
		padding-top: clamp(2.5rem, 7vw, 4rem);
	}

	.page-head {
		max-width: 42rem;
	}

	h1 {
		font-size: clamp(2.25rem, 6vw, 3.75rem);
		line-height: 1;
		letter-spacing: -0.011em;
	}

	.lede {
		@apply text-lg text-ink-muted;
		margin-top: var(--spacing-md);
	}

	.content {
		@apply flex flex-col min-w-0;
		gap: 16px;
	}

	.rules {
		@apply flex flex-col;
		gap: var(--spacing-xs);
	}

	.rules div {
		@apply flex flex-col;
	}

	.rules dt {
		@apply font-semibold text-ink;
	}

	.rules dd {
		@apply text-ink-muted;
	}
</style>
