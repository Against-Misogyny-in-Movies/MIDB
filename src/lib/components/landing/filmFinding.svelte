<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import type { LandingLists } from '#lib/media/types/landing.ts';
	import FilmReel from './filmReel.svelte';
	import { FilmReelState } from './filmReel.svelte.js';
	import LandingHero from './landingHero.svelte';

	interface Props {
		lists: LandingLists;
		/** The `?list=` parameter: the list to open. */
		list?: string | null;
	}

	let { lists, list = null }: Props = $props();

	const reel = new FilmReelState(
		() => lists,
		() => list
	);
	const rotating = $derived(
		reel.rotating && reel.films.length > 1 && !prefersReducedMotion.current
	);
</script>

<LandingHero {reel} {rotating} />
{#if reel.film}
	<FilmReel {reel} {rotating} reducedMotion={prefersReducedMotion.current} />
{/if}
