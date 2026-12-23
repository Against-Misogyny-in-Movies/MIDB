<script lang="ts">
	import type { VerdictCardView } from '#lib/media/utils/verdictCard.ts';
	import VerdictCard from './verdictCard.svelte';

	interface Props {
		safety: VerdictCardView;
		representation: VerdictCardView;
	}

	let { safety, representation }: Props = $props();
</script>

<section class="verdict-panel" aria-label="Verdict">
	<VerdictCard card={safety} />
	<VerdictCard card={representation} />
</section>

<style lang="postcss">
	@reference "../../../../app.css";

	.verdict-panel {
		@apply grid gap-sm;
		grid-template-columns: minmax(0, 1fr);
	}

	@media (min-width: 640px) {
		.verdict-panel {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
	}
</style>
