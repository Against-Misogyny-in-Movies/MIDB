<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';
	import { formatDate } from '#lib/media/utils/format.ts';

	interface Props {
		/** The row's id. A link to it (`#ddd`) opens the row. */
		id: string;
		/** What the source says ("6 sexual violence concerns"). */
		title: string;
		/** Who says it ("Unconsenting Media"). */
		source: string;
		/** The source's Remixicon glyph and its shade, drawn as a disk. */
		icon: string;
		hue: string;
		/** What the evidence holds, at a glance: drawn beside the finding, under it on phones. */
		preview?: Snippet;
		/** What arrives after the first paint and could make the row taller on phones: a preview, or
		 *  a finding of two lines. Its place is kept. */
		late?: 'preview' | 'finding';
		/** The finding is still loading. */
		busy?: boolean;
		/** The source's site, linked under the evidence. */
		sourceLabel?: string;
		sourceHref?: string;
		/** ISO time of the source's last successful sync, shown beside the source link. */
		updatedAt?: string | null;
		/** Start expanded. Read once: the reader's own toggle is never overwritten by a re-render. */
		open?: boolean;
		/** The evidence. A row without any is plain text, with nothing to open. */
		children?: Snippet;
	}

	let {
		id,
		title,
		source,
		icon,
		hue,
		preview,
		late,
		busy = false,
		sourceLabel,
		sourceHref,
		updatedAt = null,
		open = false,
		children
	}: Props = $props();

	const startOpen = untrack(() => open);
	let el = $state<HTMLDetailsElement>();

	// Set outside the template: Svelte writes every dynamic attribute of an element together, and a
	// busy change would then rewrite `open` and close a row the reader just opened.
	$effect(() => {
		if (busy) el?.setAttribute('aria-busy', 'true');
		else el?.removeAttribute('aria-busy');
	});

	// The server render never knows the hash, so the row opens on the client. It is set on the
	// element, because a reader may have closed the row since `open` was last set.
	onMount(() => {
		const matches = (hash: string) => hash === `#${id}`;
		const openRow = () => {
			if (el) el.open = true;
		};
		const openForHash = () => {
			if (matches(location.hash)) openRow();
		};
		// A link to the hash the page is already on fires no `hashchange`.
		const openForLink = (event: MouseEvent) => {
			const link = event.target instanceof Element ? event.target.closest('a') : null;
			if (link && link.pathname === location.pathname && matches(link.hash)) openRow();
		};
		openForHash();
		window.addEventListener('hashchange', openForHash);
		document.addEventListener('click', openForLink);
		return () => {
			window.removeEventListener('hashchange', openForHash);
			document.removeEventListener('click', openForLink);
		};
	});
</script>

{#snippet heading()}
	<span class="disk" style="--hue: {hue}" aria-hidden="true"><i class={icon}></i></span>
	<span class="heading">
		<h3>{title}</h3>
		<span class="source">{source}</span>
	</span>
	<!-- Hidden from screen readers: the evidence below says the same in words. -->
	{#if preview || late === 'preview'}
		<span class="preview" class:preview--late={late === 'preview'} aria-hidden="true">
			{@render preview?.()}
		</span>
	{/if}
{/snippet}

{#if children}
	<details bind:this={el} {id} class="source-row" open={startOpen}>
		<summary class:late-finding={late === 'finding'} class:late-preview={late === 'preview'}>
			{@render heading()}
			<i class="chevron ri-arrow-down-s-line" aria-hidden="true"></i>
		</summary>

		<div class="body">
			{@render children()}
			{#if sourceHref && sourceLabel}
				<p class="site">
					<a class="link" href={sourceHref} target="_blank" rel="noopener noreferrer">
						Source: {sourceLabel}
					</a>
					{#if updatedAt}
						<time class="tabular-nums" datetime={updatedAt}>Updated {formatDate(updatedAt)}</time>
					{/if}
				</p>
			{/if}
		</div>
	</details>
{:else}
	<div {id} class="source-row">
		<div class="static">{@render heading()}</div>
	</div>
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	.source-row {
		scroll-margin-top: 5rem;
	}

	.source-row:not(:first-child) {
		border-top: 1px solid var(--border);
	}

	summary,
	.static {
		@apply grid items-center;
		grid-template:
			'disk heading chevron' auto
			'. preview preview' auto / auto minmax(0, 1fr) auto;
		column-gap: 12px;
		padding-block: 18px;
	}

	/* The padding, two lines of the finding and the source's name. */
	@media (max-width: 767px) {
		.late-finding {
			align-content: start;
			min-height: calc(36px + 2 * 1.25 * 1.1875rem + 1.5rem);
		}
	}

	summary {
		@apply cursor-pointer select-none;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:focus-visible {
		border-radius: 12px;
	}

	.disk {
		--disk: 2.75rem;
		grid-area: disk;
	}

	.heading {
		@apply flex flex-col min-w-0;
		grid-area: heading;
	}

	.preview {
		@apply min-w-0;
		grid-area: preview;
		margin-top: 10px;
	}

	/* The evidence takes over from it. */
	.source-row[open] .preview {
		display: none;
	}

	/* One line of badges. */
	.preview--late {
		min-height: 1.75rem;
	}

	h3 {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 1.1875rem;
		line-height: 1.25;
		transition: color 0.15s ease;
	}

	summary:hover h3 {
		color: var(--brand);
	}

	.source,
	.site {
		@apply text-ink-muted;
	}

	.chevron {
		@apply text-2xl leading-none text-ink-muted;
		grid-area: chevron;
		transition: transform 0.15s ease;
	}

	.source-row[open] .chevron {
		transform: rotate(180deg);
	}

	.body {
		@apply flex flex-col gap-md;
		padding-block: 4px 28px;
	}

	.site {
		@apply flex flex-wrap gap-x-md;
	}

	/* The loading title fits on one line, as the finding that replaces it. */
	@media (max-width: 23rem) {
		h3 {
			font-size: 1.0625rem;
		}
	}

	/* Narrower still, the finding can take two lines: the padding, the two lines, the source's name
	   and the preview's line with its margin. */
	@media (max-width: 21.2rem) {
		.late-preview {
			align-content: start;
			min-height: calc(36px + 2 * 1.25 * 1.0625rem + 1.5rem + 1.75rem + 10px);
		}
	}

	@media (pointer: coarse) {
		.site {
			@apply items-center;
		}

		.site .link {
			@apply inline-flex items-center;
			min-height: 2.75rem;
		}
	}

	@media (min-width: 768px) {
		summary,
		.static {
			@apply flex;
			column-gap: 20px;
			padding-block: 24px;
		}

		.heading {
			@apply flex-1;
		}

		.disk {
			--disk: 3.25rem;
		}

		.preview {
			flex: 0 1 40%;
			margin-top: 0;
		}

		h3 {
			font-size: 1.375rem;
		}

		/* Under the finding: the disk's width and its gap. */
		.body {
			padding: 8px 0 36px calc(3.25rem + 20px);
		}
	}

	@media (min-width: 976px) {
		.preview {
			flex-basis: min(28rem, 45%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		h3,
		.chevron {
			transition: none;
		}
	}
</style>
