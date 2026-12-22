<script lang="ts">
	import Badge from '#lib/components/ui/badge.svelte';
	import { verdictBadgeTone } from '#lib/media/utils/tones.ts';
	import { REP_META, SAFETY_META } from '#lib/media/utils/verdict.ts';

	const groups = [
		{ axis: 'Content safety', tiers: Object.values(SAFETY_META) },
		{ axis: 'Representation', tiers: Object.values(REP_META) }
	];
</script>

<div class="legend">
	{#each groups as group (group.axis)}
		<div class="group">
			<p class="axis">{group.axis}</p>
			<div class="tiers">
				{#each group.tiers as tier (tier.label)}
					<Badge tone={verdictBadgeTone(tier.tone)} size="md">{tier.label}</Badge>
				{/each}
				<Badge size="md">Not enough data</Badge>
			</div>
		</div>
	{/each}
</div>

<style lang="postcss">
	@reference "../../../app.css";

	.legend {
		@apply flex flex-col gap-md;
		padding: 16px;
		border-radius: 12px;
		background-color: var(--brand-wash);
	}

	.axis {
		@apply text-xs font-medium text-ink-muted;
		margin-bottom: 6px;
	}

	.tiers {
		@apply flex flex-wrap;
		gap: 6px;
	}
</style>
