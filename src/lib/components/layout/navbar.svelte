<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import ThemeToggle from '#lib/components/theme/themeToggle.svelte';
	import Avatar from '#lib/components/user/avatars/Avatar.svelte';
	import { profileHref } from '#lib/media/utils/profileHref.ts';
	import { session } from '#lib/media/utils/session.svelte.js';
	import NavbarSearch from './navbarSearch.svelte';
	import NavbarMenu from './navbarMenu.svelte';

	// The navbar lives in the root layout, so this runs once per full page load.
	onMount(() => {
		void session.load();
	});

	// The landing page has no other search field, so there the bar keeps it open.
	const openSearch = $derived(page.url.pathname === '/');
	/** Below 768px the open search field takes the whole bar. */
	let searching = $state(false);
	const canModerate = $derived(
		session.user?.role === 'moderator' || session.user?.role === 'administrator'
	);
</script>

<nav class:searching>
	<a href="/" class="logo">MIDB</a>
	<div class="actions">
		<NavbarSearch prominent={openSearch} bind:expanded={searching} />
		<a href="/resources" class="nav-link wide-only">Methodology</a>
		<ThemeToggle />
		<!-- SSR is user-agnostic (CDN-cached), so this slot renders empty and resolves on the
		     client. Its fixed size means every state fits without moving its siblings. -->
		<div class="auth-slot" aria-busy={session.status === 'pending'}>
			{#if session.status === 'user' && session.user}
				{#if canModerate}
					<a
						href="/user/moderation"
						class="icon-link wide-only"
						aria-label="Moderation"
						title="Moderation"
					>
						<i class="ri-shield-user-line" aria-hidden="true"></i>
					</a>
				{/if}
				<a href={profileHref(session.user.username) ?? '/user/profile'} class="user-link">
					<Avatar avatarKey={session.user.avatarKey} size={24} />
					<span class="username">{session.user.displayName}</span>
				</a>
			{:else if session.status === 'anon' || session.hint === 'anon'}
				<a href="/auth" class="btn btn--ink btn--pill sign-in">Sign in</a>
			{:else if session.hint === 'user'}
				<span class="avatar-placeholder" aria-hidden="true"></span>
			{/if}
		</div>
		<NavbarMenu />
	</div>
</nav>

<style lang="postcss">
	@reference "../../../app.css";

	nav {
		@apply flex items-center justify-between gap-md max-w-5xl mx-auto px-md;
		height: 4rem;
	}

	/* The logo: the wordmark in an ink pill. */
	.logo {
		@apply shrink-0 no-underline;
		padding: 6px 14px;
		border-radius: 9999px;
		background-color: var(--ink);
		color: var(--on-ink);
		font-family: var(--font-display);
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	.actions {
		@apply flex flex-1 items-center justify-end gap-md min-w-0;
	}

	.nav-link {
		@apply text-sm font-medium text-ink-muted no-underline shrink-0 whitespace-nowrap;
		transition: color 0.15s ease;
	}

	.sign-in {
		height: 2rem;
	}

	.nav-link:hover {
		@apply text-ink;
	}

	/* Reserved auth slot at the right edge: one fixed box for pending, signed-out and
	   signed-in, so the client-side session resolving never shifts the bar. The username
	   truncates to fit. Signing out lives on the profile page and in the mobile menu. */
	.auth-slot {
		@apply flex items-center justify-end gap-md shrink-0;
		width: 8rem;
		height: 2rem;
	}

	.user-link {
		@apply flex items-center gap-sm no-underline text-sm text-ink-muted min-w-0;
		transition: color 0.15s ease;
	}

	.user-link:hover {
		@apply text-ink;
	}

	.user-link :global(svg) {
		@apply shrink-0;
	}

	.username {
		@apply truncate;
	}

	.icon-link {
		@apply flex shrink-0 text-ink-muted no-underline leading-none text-lg;
	}

	.icon-link:hover {
		@apply text-ink;
	}

	.avatar-placeholder {
		@apply block shrink-0 rounded-full;
		width: 1.5rem;
		height: 1.5rem;
		background-color: var(--secondary-soft);
	}

	/* Below md the menu carries these links. */
	@media (max-width: 767px) {
		.searching .logo,
		.searching .actions > :global(:not(.search)) {
			display: none;
		}

		.wide-only {
			display: none;
		}

		/* Fits the "Sign in" pill or the avatar alone. */
		.auth-slot {
			width: 5.25rem;
		}

		.username {
			display: none;
		}
	}

	/* A 44px touch target. */
	@media (pointer: coarse) {
		.sign-in,
		.auth-slot {
			height: 2.75rem;
		}
	}
</style>
