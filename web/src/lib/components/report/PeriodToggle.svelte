<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<div class="inline-grid shrink-0 grid-cols-2 gap-0.5 rounded-tile bg-tile p-[0.1875rem]" role="group" aria-label="기간 선택">
	<button
		type="button"
		class="relative h-7 min-w-11 cursor-pointer rounded-lg bg-transparent px-2.5 text-xs font-bold whitespace-nowrap text-ink-2 after:absolute after:inset-[-0.5rem_-0.125rem] after:content-[''] aria-pressed:bg-card aria-pressed:text-ink-1 aria-pressed:shadow-[0_0.0625rem_0.125rem_rgb(0_0_0/0.12)]"
		aria-pressed={store.reportPeriod === 'week'}
		onclick={() => {
			store.reportPeriod = 'week';
		}}
	>
		주간
	</button>
	<button
		type="button"
		class="relative h-7 min-w-11 cursor-pointer rounded-lg bg-transparent px-2.5 text-xs font-bold whitespace-nowrap text-ink-2 after:absolute after:inset-[-0.5rem_-0.125rem] after:content-[''] aria-pressed:bg-card aria-pressed:text-ink-1 aria-pressed:shadow-[0_0.0625rem_0.125rem_rgb(0_0_0/0.12)]"
		aria-pressed={store.reportPeriod === 'month'}
		onclick={() => {
			store.reportPeriod = 'month';
		}}
	>
		월간
	</button>
</div>

