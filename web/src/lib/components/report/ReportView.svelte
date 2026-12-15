<script lang="ts">
import { TODAY_ISO } from '#lib/domain/dates.ts';
import {
	REPORT_CALENDAR,
	REPORT_PERIOD_START,
	REPORT_SERIES,
	type ReportCalendarCell
} from '#lib/domain/fixtures.ts';
import { formatNum } from '#lib/domain/meals.ts';
import {
	buildPeriodCalendar,
	buildReportInsights,
	type CalendarLayer,
	classifyKcalPoint,
	formatGoalDiffCompact,
	mealsFrom,
	summarizeReport
} from '#lib/domain/reports.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import MacroBalanceCard from './MacroBalanceCard.svelte';
import MealPatternCard from './MealPatternCard.svelte';
import PeriodToggle from './PeriodToggle.svelte';
import ReportPage from './ReportPage.svelte';
import ReportSummaryInsights from './ReportSummaryInsights.svelte';
import ReportTrendCard from './ReportTrendCard.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const seriesKey = $derived(store.role === 'trainer' ? store.activeMember : 'pjh');
const fixtureDataset = $derived(REPORT_SERIES[seriesKey] ?? REPORT_SERIES.pjh);
// 박지훈(오늘 식단의 주인)은 오늘 끼니 태그를 식단 상태에서 가져와 상세에서 지운 태그가 바로 반영된다
const dataset = $derived.by(() => {
	if (!fixtureDataset || seriesKey !== 'pjh') {
		return fixtureDataset;
	}
	const todayTags = store.todayFoodTags();
	return {
		...fixtureDataset,
		taggedMeals: fixtureDataset.taggedMeals.map((meal) => {
			const tags = meal.iso === TODAY_ISO ? todayTags.get(meal.slot) : undefined;
			return tags ? { ...meal, foodTags: tags } : meal;
		})
	};
});
const points = $derived(
	dataset ? (store.reportPeriod === 'week' ? dataset.week : dataset.month) : []
);
const goalKcal = $derived(
	store.role === 'trainer' ? store.activeMemberObj().goal : store.targets.kcal
);
const goalCarb = $derived(
	store.role === 'trainer' ? Math.round((goalKcal * 0.44) / 4) : store.targets.carb
);
const goalProtein = $derived(
	store.role === 'trainer' ? Math.round((goalKcal * 0.26) / 4) : store.targets.protein
);
const goalFat = $derived(
	store.role === 'trainer' ? Math.round((goalKcal * 0.3) / 9) : store.targets.fat
);
const summary = $derived(
	dataset
		? summarizeReport(points, goalKcal)
		: {
				avgKcal: 0,
				avgProtein: 0,
				avgCarb: 0,
				avgFat: 0,
				minKcal: 0,
				maxKcal: 0,
				bandLow: 1700,
				bandHigh: 2100,
				kcalHitCount: 0,
				loggedDaysCount: 0
			}
);
let selectedCalIso = $state('2026-12-01');

const activeCalCell = $derived<ReportCalendarCell | undefined>(
	REPORT_CALENDAR.find((c) => c.iso === selectedCalIso) ?? REPORT_CALENDAR[15]
);
const variant = $derived(store.sel.report);
const patternMeals = $derived(
	mealsFrom(dataset?.taggedMeals ?? [], REPORT_PERIOD_START[store.reportPeriod])
);
// L0 에는 기간 달력이 없으므로 K3 은 자체 달력을 그리고 아래 고정 식사 캘린더 카드를 대신한다
const patternCalendar = $derived(
	store.sel.pattern2 === 'K3'
		? buildPeriodCalendar(
				dataset?.days ?? [],
				REPORT_PERIOD_START[store.reportPeriod],
				TODAY_ISO,
				goalKcal,
				store.reportPeriod
			)
		: null
);
let patternLayer = $state<CalendarLayer>({ kind: 'kcal' });
// L0 인사이트: 카드에 보이는 숫자(summary)와 같은 값으로 문장을 만든다
const insightVariant = $derived(store.sel.insight);
const insightSet = $derived(
	buildReportInsights({
		variant: insightVariant,
		period: store.reportPeriod,
		goalKcal,
		goalProtein,
		trendSummary: summary,
		macroSummary: summary,
		patternMeals,
		hidePattern: store.sel.pattern2 === 'K4',
		// K3 이 고정 캘린더 카드를 대신하면 그 카드 문장도 없다
		calendar: patternCalendar
			? null
			: {
					scope: '최근 3주',
					dayKcals: REPORT_CALENDAR.filter((cell) => !cell.future).map((cell) =>
						cell.cnt > 0 ? cell.kcal : 0
					)
				}
	})
);
const cardLead = $derived(insightSet.lead);
const summaryTitle = $derived(store.reportPeriod === 'week' ? '최근 7일 요약' : '최근 4주 요약');
const periodLabel = $derived(store.reportPeriod === 'week' ? '11.26 ~ 12.02' : '11.10 ~ 12.02');
const macroTargets = $derived([
	{ label: '단백질', avg: summary.avgProtein, goal: goalProtein, color: 'var(--macro-prot)' },
	{ label: '탄수화물', avg: summary.avgCarb, goal: goalCarb, color: 'var(--macro-carb)' },
	{ label: '지방', avg: summary.avgFat, goal: goalFat, color: 'var(--macro-fat)' }
]);

function inspectBadgeText(kcal: number, isToday?: boolean): string {
	if (isToday && kcal > 0 && kcal < goalKcal) {
		return `잔여 ${formatNum(goalKcal - kcal)}`;
	}
	return formatGoalDiffCompact(kcal, goalKcal);
}

const DIFF_COLOR = {
	ok: 'text-accent',
	over: 'text-ink-1',
	low: 'text-ink-3',
	empty: 'text-ink-3'
} as const;
const CAL_BG = {
	'is-empty': '',
	'is-hit': 'bg-heat-2-bg',
	'is-low': 'bg-tile',
	'is-over': 'bg-tile'
} as const;
const CAL_INK = {
	'is-empty': '',
	'is-hit': 'text-heat-2-ink',
	'is-low': 'text-ink-2',
	'is-over': 'text-ink-1'
} as const;
const legendItem = 'inline-flex items-center gap-1 whitespace-nowrap';

function calCellToneClass(cell: ReportCalendarCell): keyof typeof CAL_BG {
	if (cell.future || cell.cnt === 0) {
		return 'is-empty';
	}
	const tone = classifyKcalPoint(cell.kcal, goalKcal);
	if (tone === 'ok') {
		return 'is-hit';
	}
	if (tone === 'over') {
		return 'is-over';
	}
	return 'is-low';
}

function calDayClass(cell: ReportCalendarCell, tone: keyof typeof CAL_BG): string {
	const hover = cell.future ? '' : 'group-hover:brightness-95';
	if (selectedCalIso === cell.iso) {
		return `bg-day-active-bg text-day-active-fg ${hover}`;
	}
	if (cell.isToday) {
		return `${CAL_BG[tone]} text-accent shadow-[inset_0_0_0_0.09375rem_var(--accent)] ${hover}`;
	}
	return `${CAL_BG[tone]} ${CAL_INK[tone]} ${hover}`;
}
</script>

<div class="grid grid-cols-[minmax(0,1fr)] gap-3" data-proto-target>
	{#if store.role === 'trainer'}
		<section class="w-card report-card gap-2.5! px-4! py-3.5!" data-fb="트레이너 · 회원 선택 및 목표">
			<div class="flex min-w-0 items-center justify-between gap-2">
				<div class="flex min-w-0 flex-auto gap-1.5 overflow-x-auto">
					{#each store.members as member (member.id)}
						<button
							type="button"
							class="t-mini-btn max-w-full min-w-0 {store.activeMember === member.id ? 'soft' : ''}"
							onclick={() => {
								store.activeMember = member.id;
							}}
						>
							<span class="trunc" title={member.name}>{member.name}</span>
						</button>
					{/each}
				</div>
				<button
					type="button"
					class="t-mini-btn soft shrink-0"
					onclick={() => {
						store.sheet = 'targets';
					}}
				>
					목표 수정
				</button>
			</div>
			<div class="card-sub trunc tnum text-xs!">
				목표 {formatNum(goalKcal)} kcal · 탄 {goalCarb} · 단 {goalProtein} · 지 {goalFat}g
			</div>
		</section>
	{/if}

	{#if store.sel.reportPage === 'L0'}
	{#if insightVariant === 'I1' || insightVariant === 'I3'}
		<ReportSummaryInsights variant={insightVariant} insights={insightSet.summary} title={summaryTitle} />
	{/if}
	<ReportTrendCard {store} {points} {goalKcal} {variant}>
		{#snippet head()}
			<div class="report-card-head">
				<span class="card-title tnum">{periodLabel}</span>
				<PeriodToggle {store} />
			</div>
			{#if cardLead.trend}<p class="card-lead">{cardLead.trend}</p>{/if}
		{/snippet}
	</ReportTrendCard>

	<MacroBalanceCard {macroTargets} lead={cardLead.macro} />

	<MealPatternCard
		meals={patternMeals}
		period={store.reportPeriod}
		variant={store.sel.pattern2}
		layer={patternLayer}
		onLayerChange={(next) => (patternLayer = next)}
		calendarCells={patternCalendar}
		lead={cardLead.pattern}
	/>

	{#if !patternCalendar}
	<section class="w-card report-card" data-fb="리포트 · 최근 3주 달성 캘린더">
		<div class="report-card-head">
			<h2 class="card-title whitespace-nowrap">식사 캘린더</h2>
			<span class="tnum inline-flex min-w-0 flex-wrap items-center justify-end gap-x-2.5 text-xs text-ink-3">
				<span class={legendItem}><span class="inline-block size-2.5 rounded-full bg-heat-2-bg" aria-hidden="true"></span>적정</span>
				<span class={legendItem}><span class="inline-block size-[0.3125rem] rounded-full bg-ink-1" aria-hidden="true"></span>초과</span>
				<span class={legendItem}><span class="inline-block size-2.5 rounded-full bg-tile inset-ring inset-ring-hairline" aria-hidden="true"></span>일부</span>
			</span>
		</div>
		{#if cardLead.calendar}<p class="card-lead">{cardLead.calendar}</p>{/if}
		<div class="grid grid-cols-7 gap-1 text-center text-xs font-bold text-ink-3" aria-hidden="true">
			<span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span><span>일</span>
		</div>
		<div class="tnum grid grid-cols-7 gap-1">
			{#each REPORT_CALENDAR as cell (cell.iso)}
				{@const cellTone = calCellToneClass(cell)}
				<button
					type="button"
					class="group grid min-h-[2.875rem] w-full grid-cols-[minmax(0,1fr)] min-w-0 cursor-pointer content-center justify-items-center gap-[0.1875rem] rounded-tile bg-transparent py-0.5 text-ink-2 disabled:cursor-default disabled:opacity-32"
					disabled={cell.future}
					aria-pressed={selectedCalIso === cell.iso}
					aria-label="{cell.label} · {cell.kcal > 0 ? `${formatNum(cell.kcal)} kcal` : '기록 없음'}"
					onclick={() => {
						if (!cell.future) {
							selectedCalIso = cell.iso;
						}
					}}
				>
					<span class="grid aspect-square w-8 max-w-full place-items-center rounded-full text-caption leading-none font-bold {calDayClass(cell, cellTone)}">{cell.d}</span>
					<span class="grid h-1 place-items-center" aria-hidden="true">
						{#if cellTone === 'is-over'}
							<span class="size-1 rounded-full bg-ink-1"></span>
						{/if}
					</span>
				</button>
			{/each}
		</div>
		{#if activeCalCell}
			{@const calTone = classifyKcalPoint(activeCalCell.kcal, goalKcal)}
			<div class="tnum flex min-w-0 items-center justify-between gap-2.5 border-t border-hairline pt-3">
				<div class="grid min-w-0 flex-auto gap-0.5">
					<div class="inspect-top flex min-w-0 items-center gap-1.5">
						<strong class="trunc text-sm">{activeCalCell.label}</strong>
						<span class="shrink-0 text-xs font-bold whitespace-nowrap {DIFF_COLOR[calTone]}">
							{inspectBadgeText(activeCalCell.kcal, activeCalCell.isToday)}
						</span>
					</div>
					<span class="card-sub trunc text-xs!">
						{activeCalCell.kcal > 0
							? `${formatNum(activeCalCell.kcal)} kcal · ${activeCalCell.cnt}끼`
							: '기록된 식사 없음'}
					</span>
				</div>
				<button
					type="button"
					class="text-btn shrink-0 text-accent!"
					onclick={() => store.jumpToDate(activeCalCell.iso)}
				>
					식단 보기 ›
				</button>
			</div>
		{/if}
	</section>
	{/if}
	{:else}
		<ReportPage {store} {dataset} {goalKcal} macroGoals={{ carb: goalCarb, protein: goalProtein, fat: goalFat }} layout={store.sel.reportPage} {variant} />
	{/if}
</div>

