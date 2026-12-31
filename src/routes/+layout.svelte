<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import 'remixicon/fonts/remixicon.css';
	import '../app.css';
	import Navbar from '#lib/components/layout/navbar.svelte';
	import Footer from '#lib/components/layout/footer.svelte';
	import NavProgress from '#lib/components/layout/navProgress.svelte';
	import Toaster from '#lib/components/layout/toaster.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	/** The pages that open on a backdrop running the full width, under the header. */
	const HERO_ROUTES: (string | null)[] = ['/', '/movie/[movieId]', '/tv/[seriesId]'];
	const overHero = $derived(HERO_ROUTES.includes(page.route.id) && !page.error);

	/**
	 * A button whose action is running (`.btn[aria-busy='true']`) stays enabled so it keeps the
	 * keyboard focus, and this ignores a second press of it, a form's submit included.
	 */
	function holdBusyButtons(event: MouseEvent) {
		if (!(event.target instanceof Element)) return;
		if (!event.target.closest(".btn[aria-busy='true']")) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	}
</script>

<svelte:document onclickcapture={holdBusyButtons} />

<NavProgress />

<div class="shell">
	<header class:over-hero={overHero} class:on-dark={overHero}>
		<Navbar />
	</header>

	<main class:full-width={overHero}>
		{@render children()}
	</main>

	<Footer />
</div>

<Toaster />

<style lang="postcss">
	@reference "../app.css";

	.shell {
		@apply flex flex-col min-h-screen;
	}

	/* Sticky bar: the page scrolls under it. Anchored sections use scroll-margin-top: 5rem. */
	header {
		@apply sticky top-0 border-b border-border;
		z-index: 40;
		background-color: var(--surface-raised);
		box-shadow: var(--shadow-subtle);
	}

	/* Over a hero the bar is transparent, dark like the hero in both themes
	   (`on-dark`, app.css), and scrolls away with it. */
	header.over-hero {
		@apply absolute inset-x-0;
		/* The muted ink does not reach 4.5:1 over a bright backdrop. */
		--ink-muted: color-mix(in oklab, var(--ink) 88%, var(--surface));
		border-color: transparent;
		background: none;
		box-shadow: none;
	}

	main {
		@apply flex-1 max-w-5xl w-full mx-auto px-md;
	}

	main.full-width {
		@apply max-w-none px-0;
	}
</style>
