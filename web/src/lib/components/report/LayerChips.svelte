<script lang="ts">
import type { CalendarLayer, FoodCount } from '#lib/domain/reports.ts';

interface Props {
	layer: CalendarLayer;
	alcoholCount: number;
	foods: FoodCount[];
	onChange: (layer: CalendarLayer) => void;
}

let { layer, alcoholCount, foods, onChange }: Props = $props();
</script>

<div class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-2" role="group" aria-label="달력에 표시할 기준">
	<button type="button" class="chip group relative inline-flex h-9 cursor-pointer items-center gap-[0.3125rem] rounded-[1.125rem] bg-tile px-3 text-caption font-bold whitespace-nowrap text-ink-2 after:absolute after:inset-[-0.25rem_-0.125rem] after:content-[''] aria-pressed:bg-day-active-bg aria-pressed:text-day-active-fg" aria-pressed={layer.kind === 'kcal'} onclick={() => onChange({ kind: 'kcal' })}>
		열량
	</button>
	<button type="button" class="chip group relative inline-flex h-9 cursor-pointer items-center gap-[0.3125rem] rounded-[1.125rem] bg-tile px-3 text-caption font-bold whitespace-nowrap text-ink-2 after:absolute after:inset-[-0.25rem_-0.125rem] after:content-[''] aria-pressed:bg-day-active-bg aria-pressed:text-day-active-fg" aria-pressed={layer.kind === 'place'} onclick={() => onChange({ kind: 'place' })}>
		장소
	</button>
	<button
		type="button"
		class="chip group relative inline-flex h-9 cursor-pointer items-center gap-[0.3125rem] rounded-[1.125rem] bg-tile px-3 text-caption font-bold whitespace-nowrap text-ink-2 after:absolute after:inset-[-0.25rem_-0.125rem] after:content-[''] aria-pressed:bg-day-active-bg aria-pressed:text-day-active-fg"
		aria-pressed={layer.kind === 'alcohol'}
		aria-label="음주 {alcoholCount}회"
		onclick={() => onChange({ kind: 'alcohol' })}
	>
		<span>음주</span>
		<span class="tnum text-micro text-ink-3 group-aria-pressed:text-inherit group-aria-pressed:opacity-75" aria-hidden="true">{alcoholCount}</span>
	</button>
	{#if foods.length > 0}
		<span class="h-5 w-px bg-hairline shadow-[0_0_0_0.03125rem_var(--hairline)]" aria-hidden="true"></span>
	{/if}
	{#each foods as food (food.tag)}
		<button
			type="button"
			class="chip group relative inline-flex h-9 cursor-pointer items-center gap-[0.3125rem] rounded-[1.125rem] bg-tile px-3 text-caption font-bold whitespace-nowrap text-ink-2 after:absolute after:inset-[-0.25rem_-0.125rem] after:content-[''] aria-pressed:bg-day-active-bg aria-pressed:text-day-active-fg"
			aria-pressed={layer.kind === 'food' && layer.tag === food.tag}
			aria-label="{food.tag} {food.count}끼"
			onclick={() => onChange({ kind: 'food', tag: food.tag })}
		>
			<span>{food.tag}</span>
			<span class="tnum text-micro text-ink-3 group-aria-pressed:text-inherit group-aria-pressed:opacity-75" aria-hidden="true">{food.count}</span>
		</button>
	{/each}
</div>

