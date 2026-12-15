<script lang="ts">
import { TODAY_ISO } from '#lib/domain/dates.ts';
import { REPORT_PERIOD_START } from '#lib/domain/fixtures.ts';
import { formatNum } from '#lib/domain/meals.ts';
import {
	buildPatternInsights,
	buildPeriodCalendar,
	buildReportInsights,
	type CalendarLayer,
	countByDay,
	countBySlot,
	countByWeekday,
	dayGlyphs,
	decorateLayer,
	insightSupportMeals,
	layerMeals,
	mealsFrom,
	type PatternInsight,
	rankFoodTags,
	summarizeAlcohol,
	summarizeReport,
	WEEKDAY_LABELS,
	weeklyAveragePoints
} from '#lib/domain/reports.ts';
import type { MemberReportDataset, ReportPageCode, ReportVariant } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import CalendarLegend from './CalendarLegend.svelte';
import DayMealDetail from './DayMealDetail.svelte';
import LayerChips from './LayerChips.svelte';
import MacroBalanceCard from './MacroBalanceCard.svelte';
import MealPatternBody from './MealPatternBody.svelte';
import MealPatternCard from './MealPatternCard.svelte';
import MergedCalendar from './MergedCalendar.svelte';
import PeriodToggle from './PeriodToggle.svelte';
import ReportSummaryInsights from './ReportSummaryInsights.svelte';
import ReportTrendCard from './ReportTrendCard.svelte';
import WeekTimeline from './WeekTimeline.svelte';

interface Props {
	store: DietStore;
	dataset: MemberReportDataset | undefined;
	goalKcal: number;
	macroGoals: { carb: number; protein: number; fat: number };
	layout: Exclude<ReportPageCode, 'L0'>;
	variant: ReportVariant;
}

let { store, dataset, goalKcal, macroGoals, layout, variant }: Props = $props();

const KCAL_LAYER: CalendarLayer = { kind: 'kcal' };
const GLYPH_NOTE = '날짜 아래 글자: 집 집밥 · 외 외식 · 포 포장 · 배 배달 · 술 음주';

const patternVariant = $derived(store.sel.pattern2);
// K3 이면 패턴 슬롯의 칩이 페이지 달력 레이어를 고르고, 페이지 자체 칩은 숨긴다
const slotDrivesLayer = $derived(patternVariant === 'K3');
// L2 에서 K4 이면 근거 선택 문장 목록이 곧 K4 슬롯이다
const insightsAreSlot = $derived(layout === 'L2' && patternVariant === 'K4');
const pageHasChips = $derived((layout === 'L1' || layout === 'L3') && !slotDrivesLayer);

const period = $derived(store.reportPeriod);
const startIso = $derived(REPORT_PERIOD_START[period]);
const periodWord = $derived(period === 'week' ? '최근 7일' : '최근 4주');
const periodLabel = $derived(period === 'week' ? '11.26 ~ 12.02' : '11.10 ~ 12.02');
const calendarMode = $derived(period === 'week' ? 'strip' : 'grid');

const allDays = $derived(dataset?.days ?? []);
const periodDays = $derived(allDays.filter((day) => (day.iso ?? '') >= startIso));
const points = $derived(period === 'week' ? periodDays : weeklyAveragePoints(periodDays));
const daily = $derived(summarizeReport(periodDays, goalKcal));
const periodMeals = $derived(mealsFrom(dataset?.taggedMeals ?? [], startIso));
const cells = $derived(buildPeriodCalendar(allDays, startIso, TODAY_ISO, goalKcal, period));
const insights = $derived(buildPatternInsights(periodMeals, period));
const chipFoods = $derived(rankFoodTags(periodMeals).slice(0, 4));
const alcoholCount = $derived(summarizeAlcohol(periodMeals).count);
const macroTargets = $derived([
	{ label: '단백질', avg: daily.avgProtein, goal: macroGoals.protein, color: 'var(--macro-prot)' },
	{ label: '탄수화물', avg: daily.avgCarb, goal: macroGoals.carb, color: 'var(--macro-carb)' },
	{ label: '지방', avg: daily.avgFat, goal: macroGoals.fat, color: 'var(--macro-fat)' }
]);

// 인사이트 축(I0~I3)은 L5 에도 붙는다. 열량 문장은 추이 카드(주간 일별·월간 주별 일평균)와 같은 값을 쓴다
const insightVariant = $derived(layout === 'L5' ? store.sel.insight : 'I0');
const insightSet = $derived(
	buildReportInsights({
		variant: insightVariant,
		period,
		goalKcal,
		goalProtein: macroGoals.protein,
		trendSummary: summarizeReport(points, goalKcal),
		macroSummary: daily,
		patternMeals: periodMeals,
		hidePattern: patternVariant === 'K4',
		calendar:
			period === 'month'
				? {
						scope: periodWord,
						dayKcals: cells.filter((cell) => cell.inPeriod).map((cell) => cell.kcal)
					}
				: null
	})
);

let pickedLayer = $state<CalendarLayer>(KCAL_LAYER);
// 칩이 보이지 않는 조합이거나 기간이 바뀌어 고른 음식이 사라지면 열량으로 돌아간다
const layer = $derived.by((): CalendarLayer => {
	if (!slotDrivesLayer && !pageHasChips) {
		return KCAL_LAYER;
	}
	if (pickedLayer.kind === 'food') {
		const tag = pickedLayer.tag;
		return chipFoods.some((row) => row.tag === tag) ? pickedLayer : KCAL_LAYER;
	}
	return pickedLayer;
});
const decoration = $derived(decorateLayer(periodMeals, layer));
// L4·L5 는 열량 레이어에서도 날짜 아래 장소·음주 글자를 기본으로 보여준다
const pageGlyphs = $derived(
	layer.kind === 'kcal' && (layout === 'L4' || layout === 'L5')
		? dayGlyphs(periodMeals)
		: decoration.glyphs
);

let pickedIso = $state<string | null>(null);
const selectedIso = $derived(
	pickedIso && cells.some((cell) => cell.inPeriod && cell.iso === pickedIso) ? pickedIso : TODAY_ISO
);
const selectedDay = $derived(periodDays.find((day) => day.iso === selectedIso));

let pickedInsight = $state(0);
const activeInsightIdx = $derived(insights[pickedInsight] ? pickedInsight : 0);
const activeInsight = $derived<PatternInsight | undefined>(insights[activeInsightIdx]);
const insightMarks = $derived(
	activeInsight ? countByDay(insightSupportMeals(periodMeals, activeInsight)) : null
);

let tab = $state<'calendar' | 'weekday' | 'slot'>('calendar');
const tabSource = $derived(layerMeals(periodMeals, layer));
const tabSourceName = $derived.by(() => {
	if (layer.kind === 'alcohol') {
		return '음주한 끼니';
	}
	return layer.kind === 'food' ? layer.tag : '사진 끼니 전체';
});
const weekdayBars = $derived(
	countByWeekday(tabSource).map((count, idx) => ({
		key: String(idx),
		label: WEEKDAY_LABELS[idx] ?? '',
		count,
		weekend: idx >= 5
	}))
);
const slotBars = $derived(
	countBySlot(tabSource).map((row) => ({
		key: row.slot,
		label: row.label,
		count: row.count,
		weekend: false
	}))
);

function insightLayer(insight: PatternInsight | undefined): CalendarLayer | null {
	if (!insight) {
		return null;
	}
	if (insight.kind === 'food') {
		return { kind: 'food', tag: insight.tag };
	}
	return { kind: insight.kind };
}

function pickDay(iso: string): void {
	pickedIso = iso;
}

function pickLayer(next: CalendarLayer): void {
	pickedLayer = next;
}
</script>

{#snippet pageHead()}
	<div class="flex min-w-0 items-center justify-between gap-2 px-1 pt-1" data-fb="리포트 · 페이지 머리 ({layout})">
		<div class="grid min-w-0 gap-0.5">
			<span class="tnum text-title font-extrabold text-ink-1">{periodLabel}</span>
			<span class="card-sub tnum text-xs! break-keep">{periodWord} · 기록 {daily.loggedDaysCount}일 · 사진 {periodMeals.length}끼</span>
		</div>
		<PeriodToggle {store} />
	</div>
{/snippet}

{#snippet patternSlot()}
	<MealPatternBody
		meals={periodMeals}
		{period}
		variant={patternVariant}
		{layer}
		onLayerChange={pickLayer}
		calendarCells={null}
		insightPick={null}
	/>
{/snippet}

{#snippet patternCard()}
	<MealPatternCard
		meals={periodMeals}
		{period}
		variant={patternVariant}
		{layer}
		onLayerChange={pickLayer}
		calendarCells={null}
		lead={insightSet.lead.pattern}
	/>
{/snippet}

{#snippet trendHead()}
	<div class="report-card-head">
		<h2 class="card-title whitespace-nowrap">열량 추이</h2>
		<span class="card-sub whitespace-nowrap">{period === 'week' ? '일별' : '주별 일평균'}</span>
	</div>
	{#if insightSet.lead.trend}<p class="card-lead">{insightSet.lead.trend}</p>{/if}
{/snippet}

{#snippet trend()}
	<ReportTrendCard {store} {points} {goalKcal} {variant} head={trendHead} />
{/snippet}

{#snippet dayDetail(emphasis: CalendarLayer | null)}
	<DayMealDetail {store} day={selectedDay} meals={periodMeals} {goalKcal} {emphasis} />
{/snippet}

{#snippet layerCalendar()}
	{#if pageHasChips}
		<LayerChips {layer} {alcoholCount} foods={chipFoods} onChange={pickLayer} />
	{/if}
	<MergedCalendar
		{cells}
		mode={calendarMode}
		marks={decoration.marks}
		marksLabel={decoration.label}
		glyphs={decoration.glyphs}
		{selectedIso}
		onPick={pickDay}
	/>
	<CalendarLegend marksLabel={decoration.marks ? decoration.label : null} withGlyphs={decoration.glyphs !== null} />
{/snippet}

{#snippet countBars(rows: { key: string; label: string; count: number; weekend: boolean }[], caption: string)}
	{@const max = Math.max(1, ...rows.map((row) => row.count))}
	<ul class="tnum grid gap-2" aria-label={caption}>
		{#each rows as row (row.key)}
			<li class="grid grid-cols-[2.5em_minmax(0,1fr)_3em] items-center gap-2.5 text-caption" aria-label="{row.label} {row.count}끼">
				<span class="whitespace-nowrap {row.weekend ? 'font-extrabold text-ink-1' : 'font-semibold text-ink-2'}" aria-hidden="true">{row.label}</span>
				<span class="h-3 min-w-0 overflow-hidden rounded-md bg-tile" aria-hidden="true">
					<span class="block h-full w-(--w) rounded-md bg-accent" style="--w:{(row.count / max) * 100}%"></span>
				</span>
				<span class="whitespace-nowrap text-right font-bold text-ink-1" aria-hidden="true">{row.count}끼</span>
			</li>
		{/each}
	</ul>
{/snippet}

{@render pageHead()}
{#if insightVariant === 'I1' || insightVariant === 'I3'}
	<ReportSummaryInsights variant={insightVariant} insights={insightSet.summary} title="{periodWord} 요약" />
{/if}

{#if layout === 'L1'}
	<section class="w-card report-card" data-fb="리포트 · L1 식사 기록(패턴+캘린더 통합)">
		<div class="report-card-head">
			<h2 class="card-title whitespace-nowrap">식사 기록</h2>
			<span class="card-sub whitespace-nowrap">{decoration.label || '열량 기준'}</span>
		</div>
		{@render patternSlot()}
		<div class="h-px bg-hairline" aria-hidden="true"></div>
		{@render layerCalendar()}
		{@render dayDetail(layer)}
	</section>
	{@render trend()}
	<MacroBalanceCard {macroTargets} />
{:else if layout === 'L2'}
	<section class="w-card report-card" data-fb="리포트 · L2 인사이트 + 근거 캘린더">
		<div class="report-card-head">
			<h2 class="card-title whitespace-nowrap">{periodWord} 패턴</h2>
			<span class="card-sub whitespace-nowrap">사진 {periodMeals.length}끼</span>
		</div>
		{#if insights.length === 0}
			<p class="card-sub wrap">{periodWord} 사진 기록이 없어요.</p>
		{:else if insightsAreSlot}
			<MealPatternBody
				meals={periodMeals}
				{period}
				variant="K4"
				{layer}
				onLayerChange={pickLayer}
				calendarCells={null}
				insightPick={{ active: activeInsightIdx, onPick: (idx) => (pickedInsight = idx) }}
			/>
			{@render insightCalendar()}
		{:else if slotDrivesLayer}
			{@render patternSlot()}
			{@render layerCalendar()}
			{@render dayDetail(layer)}
		{:else}
			{@render patternSlot()}
			<h3 class="border-t border-hairline pt-3 text-caption font-bold text-ink-1">문장을 눌러 근거 날짜 보기</h3>
			<div class="grid gap-1.5" role="group" aria-label="패턴 문장 선택">
				{#each insights as insight, idx (insight.kind)}
					<button
						type="button"
						class="group grid min-h-11 cursor-pointer grid-cols-[1.375rem_minmax(0,1fr)] items-center gap-2.5 rounded-xl bg-tile px-2.5 py-1.5 text-left text-ink-2 aria-pressed:bg-accent-soft aria-pressed:text-ink-1 aria-pressed:shadow-[inset_0_0_0_0.09375rem_var(--accent)]"
						aria-pressed={activeInsight === insight}
						onclick={() => (pickedInsight = idx)}
					>
						<span class="grid size-[1.375rem] place-items-center rounded-full bg-card text-micro font-extrabold text-ink-2 group-aria-pressed:bg-accent group-aria-pressed:text-on-accent" aria-hidden="true">{idx + 1}</span>
						<span class="text-xs font-semibold [overflow-wrap:anywhere] break-keep">{insight.text}</span>
					</button>
				{/each}
			</div>
			{@render insightCalendar()}
		{/if}
	</section>
	{@render trend()}
	<MacroBalanceCard {macroTargets} />
{:else if layout === 'L3'}
	{@render trend()}
	<section class="w-card report-card" data-fb="리포트 · L3 패턴 탭 카드 ({tab})">
		<div class="report-card-head">
			<h2 class="card-title whitespace-nowrap">식사 패턴</h2>
			<span class="card-sub whitespace-nowrap">사진 {periodMeals.length}끼</span>
		</div>
		{@render patternSlot()}
		<div class="h-px bg-hairline" aria-hidden="true"></div>
		<div class="inline-grid w-full shrink-0 grid-cols-3 gap-0.5 rounded-tile bg-tile p-[0.1875rem]" role="group" aria-label="패턴 보기 방식">
			<button type="button" class="relative h-7.5 min-w-11 cursor-pointer whitespace-nowrap rounded-lg bg-transparent px-2 text-xs font-bold text-ink-2 after:absolute after:inset-[-0.4375rem_-0.0625rem] after:content-[''] aria-pressed:bg-card aria-pressed:text-ink-1 aria-pressed:shadow-[0_0.0625rem_0.125rem_rgb(0_0_0/0.12)]" aria-pressed={tab === 'calendar'} onclick={() => (tab = 'calendar')}>달력</button>
			<button type="button" class="relative h-7.5 min-w-11 cursor-pointer whitespace-nowrap rounded-lg bg-transparent px-2 text-xs font-bold text-ink-2 after:absolute after:inset-[-0.4375rem_-0.0625rem] after:content-[''] aria-pressed:bg-card aria-pressed:text-ink-1 aria-pressed:shadow-[0_0.0625rem_0.125rem_rgb(0_0_0/0.12)]" aria-pressed={tab === 'weekday'} onclick={() => (tab = 'weekday')}>요일</button>
			<button type="button" class="relative h-7.5 min-w-11 cursor-pointer whitespace-nowrap rounded-lg bg-transparent px-2 text-xs font-bold text-ink-2 after:absolute after:inset-[-0.4375rem_-0.0625rem] after:content-[''] aria-pressed:bg-card aria-pressed:text-ink-1 aria-pressed:shadow-[0_0.0625rem_0.125rem_rgb(0_0_0/0.12)]" aria-pressed={tab === 'slot'} onclick={() => (tab = 'slot')}>끼니</button>
		</div>
		{#if tab === 'calendar'}
			{@render layerCalendar()}
			{@render dayDetail(layer)}
		{:else}
			{#if pageHasChips}
				<LayerChips {layer} {alcoholCount} foods={chipFoods} onChange={pickLayer} />
			{/if}
			<p class="text-xs text-ink-2 [overflow-wrap:anywhere] break-keep">
				{tabSourceName} {tabSource.length}끼를 {tab === 'weekday' ? '요일' : '끼니'}별로 나눴어요.
			</p>
			{#if tab === 'weekday'}
				{@render countBars(weekdayBars, '요일별 끼니 수')}
			{:else}
				{@render countBars(slotBars, '끼니별 끼니 수')}
			{/if}
		{/if}
	</section>
	<MacroBalanceCard {macroTargets} />
{:else if layout === 'L4'}
	{@render patternCard()}
	<WeekTimeline
		{store}
		{cells}
		days={periodDays}
		meals={periodMeals}
		marks={decoration.marks}
		marksLabel={decoration.label}
		glyphs={pageGlyphs}
		{goalKcal}
		{selectedIso}
		onPick={pickDay}
	/>
	<MacroBalanceCard {macroTargets} />
{:else if layout === 'L5'}
	{#if period === 'week'}
		<ReportTrendCard {store} {points} {goalKcal} {variant} head={trendHead} onSelect={(pt) => pickDay(pt.iso ?? TODAY_ISO)}>
			{#snippet columnMarks(pt)}
				{@const count = decoration.marks?.get(pt.iso ?? '') ?? 0}
				{@const letters = pageGlyphs?.get(pt.iso ?? '') ?? []}
				<span class="max-w-full overflow-hidden whitespace-nowrap text-[0.625rem] leading-[1.2] font-bold text-ink-2" aria-hidden="true">
					{#if decoration.marks}{count > 0 ? '●'.repeat(Math.min(count, 2)) : '·'}{:else}{letters.length > 0 ? letters.join('') : '·'}{/if}
				</span>
			{/snippet}
			{#snippet detail(pt)}
				<DayMealDetail {store} day={pt} meals={periodMeals} {goalKcal} emphasis={layer} />
			{/snippet}
			<p class="text-xs text-ink-3 [overflow-wrap:anywhere] break-keep">{decoration.marks ? `날짜 아래 ●: ${decoration.label}` : GLYPH_NOTE}</p>
		</ReportTrendCard>
	{:else}
		<ReportTrendCard {store} {points} {goalKcal} {variant} head={trendHead}>
			<div class="grid min-w-0 gap-2.5 border-t border-hairline pt-3">
				<h3 class="text-caption font-bold text-ink-1">날짜별</h3>
				{#if insightSet.lead.calendar}<p class="card-lead">{insightSet.lead.calendar}</p>{/if}
				<MergedCalendar
					{cells}
					mode="grid"
					marks={decoration.marks}
					marksLabel={decoration.label}
					glyphs={pageGlyphs}
					{selectedIso}
					onPick={pickDay}
				/>
				<CalendarLegend marksLabel={decoration.marks ? decoration.label : null} withGlyphs={pageGlyphs !== null} />
				{@render dayDetail(layer)}
			</div>
		</ReportTrendCard>
	{/if}
	{@render patternCard()}
	<MacroBalanceCard {macroTargets} lead={insightSet.lead.macro} />
{/if}

{#snippet insightCalendar()}
	<MergedCalendar
		{cells}
		mode={calendarMode}
		marks={insightMarks}
		marksLabel="근거가 된 날"
		glyphs={null}
		{selectedIso}
		onPick={pickDay}
	/>
	<CalendarLegend marksLabel="근거가 된 날" withGlyphs={false} />
	{@render dayDetail(insightLayer(activeInsight))}
{/snippet}

