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
	<span class="heading">
		<h3>{title}</h3>
		<span class="source">{source}</span>
	</span>
{/snippet}

{#if children}
	<details bind:this={el} {id} class="source-row" open={startOpen}>
		<summary>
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
						<span aria-hidden="true">·</span>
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
		@apply flex items-center;
		gap: 12px;
		padding: 12px 16px;
	}

	summary {
		@apply cursor-pointer select-none;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:focus-visible {
		outline-offset: -2px;
		border-radius: 12px;
	}

	.heading {
		@apply flex flex-col flex-1 min-w-0;
	}

	h3 {
		@apply font-semibold;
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
		@apply text-xl text-ink-muted shrink-0;
		transition: transform 0.15s ease;
	}

	.source-row[open] .chevron {
		transform: rotate(180deg);
	}

	.body {
		@apply flex flex-col gap-md;
		padding: 4px 16px 24px;
	}

	.site {
		@apply flex flex-wrap gap-x-sm;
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
			padding-inline: 24px;
		}

		.body {
			padding-inline: 24px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		h3,
		.chevron {
			transition: none;
		}
	}
</style>
