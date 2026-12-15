<script lang="ts">
import { parseIsoParts } from '#lib/domain/dates.ts';
import { formatNum } from '#lib/domain/meals.ts';
import {
	chunkWeeks,
	type PeriodDayCell,
	summarizeAlcohol,
	summarizeCalendarRow,
	summarizePlaces
} from '#lib/domain/reports.ts';
import type { ReportPoint, TaggedMeal } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import CalendarLegend from './CalendarLegend.svelte';
import DayMealDetail from './DayMealDetail.svelte';
import MergedCalendar from './MergedCalendar.svelte';

interface Props {
	store: DietStore;
	cells: PeriodDayCell[];
	days: ReportPoint[];
	meals: TaggedMeal[];
	marks: Map<string, number> | null;
	marksLabel: string;
	glyphs: Map<string, string[]> | null;
	goalKcal: number;
	selectedIso: string;
	onPick: (iso: string) => void;
}

let { store, cells, days, meals, marks, marksLabel, glyphs, goalKcal, selectedIso, onPick }: Props =
	$props();

const rows = $derived(
	chunkWeeks(cells).map((row) => {
		const inPeriod = row.filter((cell) => cell.inPeriod);
		const isos = new Set(inPeriod.map((cell) => cell.iso));
		const rowMeals = meals.filter((meal) => isos.has(meal.iso));
		return {
			key: row[0]?.iso ?? '',
			cells: row,
			range: rangeLabel(inPeriod),
			summary: summarizeCalendarRow(row),
			topPlace: [...summarizePlaces(rowMeals).shares].sort((a, b) => b.count - a.count)[0],
			alcoholCount: summarizeAlcohol(rowMeals).count,
			photoCount: rowMeals.length,
			hasSelected: isos.has(selectedIso)
		};
	})
);

function rangeLabel(inPeriod: PeriodDayCell[]): string {
	const first = inPeriod[0];
	const last = inPeriod[inPeriod.length - 1];
	if (!first || !last) {
		return '';
	}
	const [, m1, d1] = parseIsoParts(first.iso);
	const [, m2, d2] = parseIsoParts(last.iso);
	return `${m1}.${d1} ~ ${m2}.${d2}`;
}
</script>

<section class="w-card report-card" data-fb="리포트 · L4 주 단위 타임라인">
	<div class="report-card-head">
		<h2 class="card-title whitespace-nowrap">주별 기록</h2>
		<span class="card-sub whitespace-nowrap">{rows.length}주</span>
	</div>
	<CalendarLegend marksLabel={marks ? marksLabel : null} withGlyphs={glyphs !== null} />
	<ol class="m-0 grid list-none gap-0 p-0">
		{#each rows as row (row.key)}
			<li class="grid min-w-0 gap-2 border-t border-hairline py-3.5 first:border-t-0 first:pt-0.5 last:pb-0">
				<div class="tnum flex min-w-0 flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5">
					<strong class="text-sm whitespace-nowrap text-ink-1">{row.range}</strong>
					<span class="text-xs font-semibold whitespace-nowrap text-ink-2">
						적정 {row.summary.hitDays}/{row.summary.loggedDays}일 · 평균 {formatNum(row.summary.avgKcal)} kcal
					</span>
				</div>
				<p class="tnum -mt-1! text-xs break-keep text-ink-3 [overflow-wrap:anywhere]">
					사진 {row.photoCount}끼{#if row.topPlace && row.topPlace.count > 0}<span class="whitespace-nowrap">{' · '}주로 {row.topPlace.place}</span>{/if}<span class="whitespace-nowrap">{' · '}음주 {row.alcoholCount}회</span>
				</p>
				<MergedCalendar
					cells={row.cells}
					mode="strip"
					{marks}
					{marksLabel}
					{glyphs}
					{selectedIso}
					{onPick}
				/>
				{#if row.hasSelected}
					<DayMealDetail
						{store}
						day={days.find((day) => day.iso === selectedIso)}
						{meals}
						{goalKcal}
						emphasis={null}
					/>
				{/if}
			</li>
		{/each}
	</ol>
</section>

