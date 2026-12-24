<script lang="ts">
	import Avatar from '#lib/components/user/avatars/Avatar.svelte';
	import { AVATAR_CREDITS } from '#lib/media/utils/avatarCredits.ts';
	import { AVATAR_DEFS } from '#lib/media/utils/avatars.ts';

	const nameOf = (key: string) => AVATAR_DEFS.find((a) => a.key === key)?.name ?? key;
</script>

<ul>
	{#each AVATAR_CREDITS as credit (credit.key)}
		<li>
			<Avatar avatarKey={credit.key} size={48} />
			<p>
				<strong>{nameOf(credit.key)}</strong>
				<span>
					<a
						class="link"
						href={credit.href}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="Source picture of {nameOf(credit.key)}">Source picture</a
					>
					by {credit.author},
					<a class="link" href={credit.licenceHref} target="_blank" rel="noopener noreferrer"
						>{credit.licence}</a
					>{#if credit.shareAlike}. The avatar has the same licence{/if}.
				</span>
			</p>
		</li>
	{/each}
</ul>

<style lang="postcss">
	@reference "../../../app.css";

	ul {
		@apply flex flex-col gap-md list-none m-0 p-0;
	}

	li {
		@apply flex items-center gap-md;
	}

	p {
		@apply flex flex-col min-w-0;
	}
</style>
