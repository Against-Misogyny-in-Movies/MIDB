<script lang="ts">
	import { tick } from 'svelte';
	import { navigating } from '$app/state';
	import SearchResults from '#lib/components/search/searchResults.svelte';
	import { MovieSearchState } from '#lib/components/search/movieSearch.svelte.js';
	import { SEARCH_QUERY_MAX_LENGTH } from '#lib/media/utils/search.ts';

	interface Props {
		/** From 768px the field is always open (the landing page); below, it folds to the icon. */
		prominent?: boolean;
		/** Whether the reader opened the field; the bar makes room for it below 768px. */
		expanded?: boolean;
	}

	// Non-intrusive by default: show only the search icon until the user opens it.
	let { prominent = false, expanded = $bindable(false) }: Props = $props();

	const search = new MovieSearchState();
	const listboxId = $props.id();

	let root = $state<HTMLElement | null>(null);
	let input = $state<HTMLInputElement | null>(null);
	let trigger = $state<HTMLButtonElement | null>(null);

	$effect(() => search.connect());

	// Selecting a result keeps the field open (with its input spinner) for the
	// duration of the navigation, so the user has feedback while the destination
	// page loads. Track that a result-driven navigation is in flight, then fold the
	// field back to the icon once it lands (MovieSearchState clears `navigatingTo`
	// and the query on completion). Gating on this flag avoids collapsing a freshly
	// opened empty field — only a completed navigation triggers the fold.
	let navigationInFlight = $state(false);
	$effect(() => {
		if (search.navigatingTo) {
			navigationInFlight = true;
		} else if (navigationInFlight && !navigating.to) {
			navigationInFlight = false;
			expanded = false;
		}
	});

	async function open() {
		expanded = true;
		await tick();
		input?.focus();
	}

	function collapse() {
		search.close();
		// Only fold back to the icon when there's nothing typed, so a populated
		// query stays visible (and its results re-show on re-focus).
		if (!search.query.trim()) expanded = false;
	}

	/** Folds the field and gives the focus back to the icon, so it does not fall to the page. */
	async function fold() {
		search.reset();
		expanded = false;
		await tick();
		trigger?.focus();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			// The first Escape closes the panel; an empty field folds too.
			if (expanded && !search.query.trim()) void fold();
			else collapse();
		}
		// Enter with no highlighted row opens the first result.
		if (event.key === 'Enter' && search.activeIndex < 0) search.submit();
		else search.handleKeydown(event);
	}

	/** Tab out of the search closes it. A press on the page has no `relatedTarget`; the window handles it. */
	function onFocusOut(event: FocusEvent) {
		if (event.relatedTarget instanceof Node && !root?.contains(event.relatedTarget)) collapse();
	}

	function onWindowPointerDown(event: PointerEvent) {
		if (root && !root.contains(event.target as Node)) {
			collapse();
		}
	}
</script>

<svelte:window onpointerdown={onWindowPointerDown} />

<div
	class="root search"
	class:is-expanded={expanded}
	class:prominent
	bind:this={root}
	onfocusout={onFocusOut}
>
	{#if expanded || prominent}
		<div class="field">
			<i class="ri-search-line lead" aria-hidden="true"></i>
			<input
				bind:this={input}
				type="text"
				name="query"
				placeholder="Search films and series"
				aria-label="Search films and series"
				maxlength={SEARCH_QUERY_MAX_LENGTH}
				value={search.query}
				oninput={(e) => search.search(e.currentTarget.value)}
				onkeydown={onKeydown}
				onfocus={() => search.reopen()}
				role="combobox"
				aria-autocomplete="list"
				aria-expanded={search.expanded}
				aria-controls={listboxId}
				aria-activedescendant={search.activeId}
				autocomplete="off"
			/>
			{#if search.loading || search.navigatingTo}
				<i class="ri-loader-4-line spinner" aria-hidden="true"></i>
			{/if}
			{#if expanded}
				<button type="button" class="close" onclick={fold} aria-label="Close search">
					<i class="ri-close-line" aria-hidden="true"></i>
				</button>
			{/if}
		</div>

		{#if search.isOpen}
			<SearchResults
				id={listboxId}
				results={search.results}
				activeIndex={search.activeIndex}
				loading={search.loading}
				navigatingTo={search.navigatingTo}
				onhighlight={(i) => search.highlight(i)}
				onselect={(movie) => search.select(movie)}
			/>
		{/if}
	{/if}
	{#if !expanded}
		<button bind:this={trigger} class="trigger" onclick={open} aria-label="Search" title="Search">
			<i class="ri-search-line" aria-hidden="true"></i>
		</button>
	{/if}
</div>

<style lang="postcss">
	@reference "../../../app.css";

	.root {
		@apply relative shrink-0;
	}

	.root.is-expanded {
		@apply flex-1 min-w-0;
		max-width: 22rem;
	}

	.root.is-expanded :global(.panel) {
		width: min(22rem, calc(100vw - 2rem));
		left: auto;
		right: 0;
	}

	/* Below 768px the open field takes the whole bar (`navbar.svelte` hides the rest), and the
	   results run its full width under it. */
	@media (max-width: 767px) {
		.root.is-expanded {
			max-width: none;
		}

		.root.is-expanded :global(.panel) {
			left: 0;
			width: 100%;
		}
	}

	/* From 768px a press outside folds the field, and the bar keeps its other controls. */
	@media (min-width: 768px) {
		.close {
			display: none;
		}
	}

	/* The landing page: below 768px the folded field is only its icon, as on every page. */
	@media (max-width: 767px) {
		.prominent:not(.is-expanded) .field {
			display: none;
		}
	}

	@media (min-width: 768px) {
		.root.prominent {
			@apply flex-1 min-w-0 mx-auto;
			max-width: 23.75rem;
		}

		.root.prominent :global(.panel) {
			width: 100%;
		}

		.prominent .trigger {
			display: none;
		}
	}

	.trigger {
		@apply flex text-ink-muted bg-transparent border-0 p-0 leading-none cursor-pointer text-lg;
		transition: color 0.15s ease;
	}

	.close {
		@apply flex items-center justify-center shrink-0 text-ink-muted bg-transparent border-0 p-0 cursor-pointer text-lg;
		width: 2.25rem;
		height: 100%;
		margin-right: calc(-1 * var(--spacing-sm));
	}

	.close:hover,
	.trigger:hover {
		@apply text-ink;
	}

	.field {
		@apply flex items-center gap-sm px-sm rounded-lg;
		height: 2.25rem;
		border: 1px solid var(--border-strong);
		background-color: var(--surface-raised);
		transition: border-color 0.15s ease;
	}

	.field:focus-within {
		border-color: var(--brand);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--brand) 18%, transparent);
	}

	.lead,
	.spinner {
		@apply text-ink-muted text-sm shrink-0;
	}

	input {
		@apply flex-1 min-w-0 bg-transparent text-sm;
	}

	input::placeholder {
		@apply text-ink-muted;
	}

	input:focus-visible {
		@apply outline-none;
	}

	.spinner {
		animation: spin 0.7s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	/* A 44px touch target; the negative margin keeps the icon where it sits in the bar. */
	@media (pointer: coarse) {
		.trigger {
			@apply items-center justify-center;
			width: 2.75rem;
			height: 2.75rem;
			margin-inline: calc((1.125rem - 2.75rem) / 2);
		}

		.field {
			height: 2.75rem;
		}

		.close {
			width: 2.75rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spinner {
			animation: none;
		}
	}
</style>
