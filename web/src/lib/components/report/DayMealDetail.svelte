<script lang="ts">
import { FIXED_START_ISO, TODAY_ISO } from '#lib/domain/dates.ts';
import { formatNum } from '#lib/domain/meals.ts';
import {
	type CalendarLayer,
	classifyKcalPoint,
	effectiveAlcohol,
	effectivePlace,
	formatGoalDiffCompact,
	listDayMeals
} from '#lib/domain/reports.ts';
import type { ReportPoint, TaggedMeal } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import PlaceText from './PlaceText.svelte';

interface Props {
	store: DietStore;
	day: ReportPoint | undefined;
	meals: TaggedMeal[];
	goalKcal: number;
	emphasis: CalendarLayer | null;
}

let { store, day, meals, goalKcal, emphasis }: Props = $props();

const STATE_TEXT = {
	photo: '',
	text: '설명으로 기록 · 태그 없음',
	check: '음식 확인이 필요해요',
	failed: '분석하지 못했어요'
} as const;

const rows = $derived(day ? listDayMeals(day, meals) : []);
const tone = $derived(day ? classifyKcalPoint(day.kcal, goalKcal) : 'empty');
const badge = $derived.by(() => {
	if (!day) {
		return '';
	}
	if (day.iso === TODAY_ISO && day.kcal > 0 && day.kcal < goalKcal) {
		return `잔여 ${formatNum(goalKcal - day.kcal)}`;
	}
	return formatGoalDiffCompact(day.kcal, goalKcal);
});
const BADGE_COLOR = {
	ok: 'text-accent',
	over: 'text-ink-1',
	low: 'text-ink-3',
	empty: 'text-ink-3'
} as const;
const emphasized = 'text-ink-1 underline decoration-accent decoration-2 underline-offset-3';
</script>

{#if day}
	<div class="grid min-w-0 gap-2 border-t border-hairline pt-3" aria-live="polite">
		<div class="flex min-w-0 items-center justify-between gap-2">
			<div class="flex min-w-0 items-center gap-1.5 text-sm text-ink-1">
				<strong class="trunc">{day.fullLabel}</strong>
				<span class="tnum shrink-0 text-xs font-bold whitespace-nowrap {BADGE_COLOR[tone]}">{badge}</span>
			</div>
			{#if day.iso && day.iso >= FIXED_START_ISO}
				<button
					type="button"
					class="text-btn shrink-0 text-accent!"
					onclick={() => {
						if (day.iso) {
							store.jumpToDate(day.iso);
						}
					}}
				>
					식단 보기 ›
				</button>
			{/if}
		</div>
		{#if rows.length === 0}
			<p class="m-0 text-xs text-ink-3">기록된 식사 없음</p>
		{:else}
			<ul class="tnum m-0 grid list-none gap-1.5 p-0">
				{#each rows as row (row.slot)}
					<li class="grid min-w-0 grid-cols-[2.5em_minmax(0,1fr)_auto] items-baseline gap-2 text-caption">
						<span class="font-bold whitespace-nowrap text-ink-1">{row.label}</span>
						{#if row.meal}
							{@const place = effectivePlace(row.meal)}
							{@const drank = effectiveAlcohol(row.meal)}
							<span class="min-w-0 break-keep text-ink-2 [overflow-wrap:anywhere]">
								{#each row.meal.foodTags as tag, idx (tag)}{#if idx > 0}{', '}{/if}{#if emphasis?.kind === 'food' && emphasis.tag === tag}<strong class={emphasized}>{tag}</strong>{:else}<span>{tag}</span>{/if}{/each}{#if row.meal.foodTags.length === 0}<span>기타</span>{/if}
								{#if place.value !== '모름'}
									<span class="mx-[0.1875rem] text-ink-3" aria-hidden="true">·</span>
									<span class={emphasis?.kind === 'place' ? emphasized : ''}><PlaceText {place} /></span>
								{/if}
								{#if drank.value}
									<span class="mx-[0.1875rem] text-ink-3" aria-hidden="true">·</span>
									<span class={emphasis?.kind === 'alcohol' ? emphasized : ''}>{#if drank.source === 'guess'}<span class="underline decoration-ink-3 decoration-dotted decoration-[0.09375rem] underline-offset-3" title="자동으로 추정했어요">음주</span><span class="sr-only"> (자동 추정)</span>{:else}음주<span class="sr-only"> (사용자 입력)</span>{/if}</span>
								{/if}
							</span>
							<span class="text-xs whitespace-nowrap text-ink-3">{formatNum(row.meal.kcal)} kcal</span>
						{:else}
							<span class="min-w-0 break-keep text-xs text-ink-3 [overflow-wrap:anywhere]">{STATE_TEXT[row.state]}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

