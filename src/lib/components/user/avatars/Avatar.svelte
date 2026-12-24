<script lang="ts">
	import { AVATAR_IMAGES } from './avatars';

	interface Props {
		avatarKey?: string | null;
		size?: number;
	}

	let { avatarKey = null, size = 40 }: Props = $props();

	const image = $derived(avatarKey ? (AVATAR_IMAGES[avatarKey] ?? null) : null);
</script>

{#if image}
	<img
		src={image.src}
		srcset={image.srcset}
		sizes="{size}px"
		width={size}
		height={size}
		alt=""
		decoding="async"
	/>
{:else}
	<svg
		width={size}
		height={size}
		viewBox="0 0 40 40"
		fill="none"
		xmlns="http://www.w3.org/2000/svg"
		aria-hidden="true"
	>
		<circle
			cx="20"
			cy="20"
			r="20"
			fill="var(--surface-raised)"
			stroke="var(--border)"
			stroke-width="2"
		/>
		<ellipse cx="20" cy="16" rx="5" ry="6" fill="var(--ink-muted)" opacity="0.4" />
		<path d="M10 34c0-5.523 4.477-10 10-10s10 4.477 10 10" fill="var(--ink-muted)" opacity="0.3" />
	</svg>
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	img,
	svg {
		@apply shrink-0;
	}

	/* The plate colour holds the circle until the file arrives. The outline closes it where white
	   clothing meets a white card (an inset shadow would paint under the picture). */
	img {
		@apply rounded-full;
		background-color: var(--avatar-plate);
		outline: 1px solid color-mix(in oklab, var(--ink) 16%, transparent);
		outline-offset: -1px;
	}
</style>
