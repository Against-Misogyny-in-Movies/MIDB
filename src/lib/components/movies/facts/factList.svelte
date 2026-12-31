<script lang="ts">
	import type { Fact } from '#lib/media/utils/titleFacts.ts';

	interface Props {
		facts: Fact[];
	}

	let { facts }: Props = $props();
</script>

<dl class="facts">
	{#each facts as fact (fact.label)}
		<div>
			<dt class="label">{fact.label}</dt>
			<dd class="tabular-nums" aria-busy={fact.busy}>
				{#if fact.href}
					<a
						class="link"
						href={fact.href}
						target="_blank"
						rel="noopener noreferrer"
						aria-label={fact.ariaLabel}>{fact.value}</a
					>
				{:else}
					{fact.value}
				{/if}
			</dd>
		</div>
	{/each}
</dl>

<style lang="postcss">
	@reference "../../../../app.css";

	.facts {
		@apply grid gap-md;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	@media (min-width: 768px) {
		.facts {
			grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
		}
	}

	@media (pointer: coarse) {
		dd a {
			@apply inline-block;
			padding-block: 10px;
			margin-block: -10px;
		}
	}

	dd {
		@apply font-semibold;
		overflow-wrap: anywhere;
	}
</style>
