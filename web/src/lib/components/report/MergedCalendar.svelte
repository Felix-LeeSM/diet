<script lang="ts">
import { parseIsoParts } from '#lib/domain/dates.ts';
import { formatNum } from '#lib/domain/meals.ts';
import {
	ALCOHOL_GLYPH,
	type PeriodDayCell,
	PLACE_GLYPHS,
	WEEKDAY_LABELS
} from '#lib/domain/reports.ts';

interface Props {
	cells: PeriodDayCell[];
	mode: 'strip' | 'grid';
	marks: Map<string, number> | null;
	marksLabel: string;
	glyphs: Map<string, string[]> | null;
	selectedIso: string;
	onPick: (iso: string) => void;
}

let { cells, mode, marks, marksLabel, glyphs, selectedIso, onPick }: Props = $props();

const TONE_WORDS = { ok: '적정', over: '초과', low: '일부', empty: '기록 없음' } as const;
const GLYPH_WORDS = new Map<string, string>([
	...[...PLACE_GLYPHS].map(([place, glyph]): [string, string] => [glyph, place]),
	[ALCOHOL_GLYPH, '음주']
]);

function cellLabel(cell: PeriodDayCell): string {
	const [, m, d] = parseIsoParts(cell.iso);
	const base = `${m}월 ${d}일 ${WEEKDAY_LABELS[cell.weekdayIdx]}요일${cell.isToday ? '(오늘)' : ''}`;
	const kcal =
		cell.kcal > 0 ? `${formatNum(cell.kcal)} kcal ${TONE_WORDS[cell.tone]}` : '기록 없음';
	const mark = marks ? ` · ${marksLabel} ${marks.get(cell.iso) ?? 0}끼` : '';
	const words = (glyphs?.get(cell.iso) ?? []).map((glyph) => GLYPH_WORDS.get(glyph) ?? glyph);
	return `${base} · ${kcal}${mark}${words.length > 0 ? ` · ${words.join(', ')}` : ''}`;
}

const CELL =
	'mc-cell grid min-h-[2.875rem] grid-cols-[minmax(0,1fr)] min-w-0 content-start justify-items-center gap-[0.1875rem] rounded-tile bg-transparent py-0.5 text-ink-2';
const DAY =
	'grid aspect-square w-8 max-w-full place-items-center rounded-full text-caption leading-none font-bold';
const MARK = 'flex h-3 max-w-full min-w-0 items-center justify-center gap-0.5 overflow-hidden';
const PIP = 'size-1 rounded-full bg-ink-1';
const WEEKDAY = 'text-micro leading-[1.2] font-bold whitespace-nowrap';
// 열량 층: 적정 = 채움, 일부 = 점선 테두리, 초과 = 아래 점
const TONE_DAY = {
	ok: 'bg-heat-2-bg text-heat-2-ink',
	over: 'bg-tile text-ink-1',
	low: 'bg-tile outline-[0.09375rem] -outline-offset-[0.09375rem] outline-ink-3 outline-dashed',
	empty: 'text-ink-3'
} as const;

function dayFill(cell: PeriodDayCell, count: number): string {
	if (selectedIso === cell.iso) {
		return 'bg-day-active-bg text-day-active-fg';
	}
	if (marks) {
		return count > 0 ? 'bg-heat-2-bg text-heat-2-ink inset-ring-2 inset-ring-accent' : 'text-ink-3';
	}
	return TONE_DAY[cell.tone];
}
</script>

<div class="grid min-w-0 gap-1">
	{#if mode === 'grid'}
		<div class="grid grid-cols-7 gap-0.5" aria-hidden="true">
			{#each WEEKDAY_LABELS as day, idx (day)}
				<span class="text-center text-xs font-bold {idx >= 5 ? 'text-ink-1' : 'text-ink-3'}">{day}</span>
			{/each}
		</div>
	{/if}
	<div class="tnum grid grid-cols-7 gap-x-0.5 gap-y-1">
		{#each cells as cell (cell.iso)}
			{@const count = marks?.get(cell.iso) ?? 0}
			{@const dayGlyphs = glyphs?.get(cell.iso) ?? []}
			{#if cell.inPeriod}
				<button
					type="button"
					class="{CELL} group cursor-pointer {marks && count > 0 ? 'is-marked' : ''}"
					aria-pressed={selectedIso === cell.iso}
					aria-label={cellLabel(cell)}
					onclick={() => onPick(cell.iso)}
				>
					{#if mode === 'strip'}
						<span class="{WEEKDAY} {cell.weekdayIdx >= 5 || cell.isToday ? 'text-ink-1' : 'text-ink-3'}" aria-hidden="true">
							{cell.isToday ? '오늘' : WEEKDAY_LABELS[cell.weekdayIdx]}
						</span>
					{/if}
					<span
						class="{DAY} {dayFill(cell, count)} {cell.isToday ? 'underline decoration-2 underline-offset-3' : ''} group-hover:brightness-95"
						aria-hidden="true">{cell.day}</span
					>
					<span class={MARK} aria-hidden="true">
						{#if marks}
							{#each Array.from({ length: Math.min(count, 3) }, (_, i) => i) as i (i)}
								<span class={PIP}></span>
							{/each}
						{:else}
							{#if cell.tone === 'over'}
								<span class={PIP}></span>
							{/if}
							{#if dayGlyphs.length > 0}
								<span class="text-[0.625rem] leading-none font-bold whitespace-nowrap text-ink-2">{dayGlyphs.slice(0, 2).join('')}{dayGlyphs.length > 2 ? '+' : ''}</span>
							{/if}
						{/if}
					</span>
				</button>
			{:else}
				<span class="{CELL} cursor-default opacity-35" aria-hidden="true">
					{#if mode === 'strip'}
						<span class="{WEEKDAY} text-ink-3">{WEEKDAY_LABELS[cell.weekdayIdx]}</span>
					{/if}
					<span class="{DAY} text-ink-3">{cell.day}</span>
					<span class={MARK}></span>
				</span>
			{/if}
		{/each}
	</div>
</div>

