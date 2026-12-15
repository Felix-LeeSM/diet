<script lang="ts">
import {
	buildPatternInsights,
	type CalendarLayer,
	decorateLayer,
	FOOD_MIN_COUNT,
	type PatternInsight,
	type PeriodDayCell,
	PLACE_GLYPHS,
	type ReportPeriod,
	rankFoodTags,
	summarizeAlcohol,
	summarizePlaces,
	topFoodTags,
	WEEKDAY_LABELS
} from '#lib/domain/reports.ts';
import type { MealPlace, PatternVariant, TaggedMeal } from '#lib/domain/types.ts';
import LayerChips from './LayerChips.svelte';
import MergedCalendar from './MergedCalendar.svelte';

interface Props {
	meals: TaggedMeal[];
	period: ReportPeriod;
	variant: PatternVariant;
	layer: CalendarLayer;
	onLayerChange: (layer: CalendarLayer) => void;
	// null 이면 페이지 달력이 레이어를 그리므로 K3 은 칩만 낸다 (L0 만 자체 달력을 넘긴다)
	calendarCells: PeriodDayCell[] | null;
	// L2 에서 K4 문장이 곧 근거 선택 버튼이 된다
	insightPick: { active: number; onPick: (idx: number) => void } | null;
}

let { meals, period, variant, layer, onLayerChange, calendarCells, insightPick }: Props = $props();

// 장소별 막대·견본 색. 배달만 연한 면이라 글자색이 다르다
const PLACE_TONE = new Map<MealPlace, string>([
	['집밥', 'bg-accent text-on-accent'],
	['외식', 'bg-macro-carb text-on-accent'],
	['포장', 'bg-macro-fat text-on-accent'],
	['배달', 'bg-heat-2-bg text-heat-2-ink']
]);
const PBAR = {
	full: 'flex h-6 min-w-0 gap-0.5 overflow-hidden rounded-lg bg-tile',
	compact: 'flex h-2 min-w-0 gap-px overflow-hidden rounded-sm bg-tile',
	onCard: 'flex h-2 min-w-0 gap-px overflow-hidden rounded-sm bg-card'
} as const;
const NOTE = 'text-xs font-medium text-ink-3 [overflow-wrap:anywhere] break-keep';
const MUTED = 'm-0 text-caption text-ink-3 [overflow-wrap:anywhere] break-keep';
const LINE_MAIN = 'text-sm font-bold text-ink-1 [overflow-wrap:anywhere] break-keep';
const SUB_TITLE =
	'm-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-caption font-bold text-ink-1';
const GUESS_CUE =
	'underline decoration-ink-3 decoration-dotted decoration-[0.09375rem] underline-offset-3';
const RANK_NO =
	'inline-grid size-[1.375rem] shrink-0 place-items-center rounded-full text-micro font-extrabold text-ink-2';
const LINE = 'grid grid-cols-[6.5em_minmax(0,1fr)] items-baseline gap-2.5';
const LINE_DT = 'text-xs font-bold text-ink-3 break-keep';
const LINE_DD = 'm-0 grid min-w-0 gap-0.5';
const BLOCK = 'grid min-w-0 gap-2';
const BLOCK_NEXT = 'border-t border-hairline pt-3';
const INSIGHT =
	'grid min-h-11 w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 rounded-xl border-0 bg-tile px-3 py-2.5 text-left text-ink-1';
const MINI_CARD = 'grid min-w-0 snap-start content-start gap-1.5 rounded-xl bg-tile p-3';
const CARD_BIG = 'text-lg font-extrabold! text-ink-1 [overflow-wrap:anywhere] break-keep';
// 막대 안 글자는 이 비율 이상일 때만 넣는다 (좁은 칸에서 글자 잘림 방지)
const INLINE_LABEL_MIN_PCT = 12;

const periodWord = $derived(period === 'week' ? '최근 7일' : '최근 4주');
const thresholdWord = $derived(
	period === 'week' ? `${FOOD_MIN_COUNT.week}번 이상` : `${FOOD_MIN_COUNT.month}번 이상`
);
const places = $derived(summarizePlaces(meals));
const placeRows = $derived(
	places.shares.filter((row) => row.count > 0).sort((a, b) => b.count - a.count)
);
const alcohol = $derived(summarizeAlcohol(meals));
const foods = $derived(topFoodTags(meals, period));
const foodMax = $derived(Math.max(1, ...foods.map((row) => row.count)));
const chipFoods = $derived(rankFoodTags(meals).slice(0, 4));
const insights = $derived(buildPatternInsights(meals, period));
const decoration = $derived(decorateLayer(meals, layer));

let pickedIso = $state<string | null>(null);
const ownSelectedIso = $derived(
	pickedIso && calendarCells?.some((cell) => cell.inPeriod && cell.iso === pickedIso)
		? pickedIso
		: (calendarCells?.findLast((cell) => cell.inPeriod)?.iso ?? '')
);

const alcoholWord = $derived.by(() => {
	if (alcohol.count === 0) {
		return '없음';
	}
	return alcohol.weekend === alcohol.count
		? `${alcohol.count}회 · 모두 주말`
		: `${alcohol.count}회 · 주말 ${alcohol.weekend}회`;
});

const layerCaption = $derived.by(() => {
	if (layer.kind === 'place') {
		return '날짜 아래 글자로 그날 먹은 장소를 보여줘요.';
	}
	if (layer.kind === 'alcohol') {
		return `음주한 날 ${decoration.marks?.size ?? 0}일을 진하게 칠했어요.`;
	}
	if (layer.kind === 'food') {
		return `${layer.tag} 있는 날 ${decoration.marks?.size ?? 0}일을 진하게 칠했어요.`;
	}
	return '달력은 하루 열량 기준이에요. 장소·음주·음식 태그를 고르면 달력 표시가 바뀌어요.';
});

function insightLabel(insight: PatternInsight): string {
	if (insight.kind === 'place') {
		return '장소';
	}
	return insight.kind === 'alcohol' ? '음주' : '음식';
}
</script>

{#snippet guessNote()}
	<span class="{NOTE} tnum">
		장소 아는 {places.known}끼 기준{#if places.guessed > 0}{' · '}<span class={GUESS_CUE} title="자동으로 추정했어요">자동 추정</span> {places.guessed}끼 포함{/if}{#if places.unknown > 0}{' · '}모름 {places.unknown}끼 제외{/if}
	</span>
{/snippet}

{#snippet placeBar(kind: keyof typeof PBAR)}
	<div class={PBAR[kind]} role="img" aria-label="장소 비율 {placeRows.map((row) => `${row.place} ${row.pct}%`).join(', ')}">
		{#each placeRows as row (row.place)}
			<span class="grid w-(--w) min-w-0 place-items-center {PLACE_TONE.get(row.place)}" style="--w:{row.pct}%">
				{#if kind === 'full' && row.pct >= INLINE_LABEL_MIN_PCT}
					<span class="text-micro font-extrabold" aria-hidden="true">{PLACE_GLYPHS.get(row.place)}</span>
				{/if}
			</span>
		{/each}
	</div>
{/snippet}

{#snippet weekdayDots(days: number[])}
	<span class="inline-grid max-w-full grid-cols-[repeat(7,minmax(0,1.375rem))] gap-1" aria-hidden="true">
		{#each WEEKDAY_LABELS as label, idx (label)}
			{@const count = days[idx] ?? 0}
			<span class="grid justify-items-center gap-0.5">
				<span
					class="grid size-3.5 place-items-center rounded-full text-[0.5625rem] font-extrabold {count > 0
						? 'bg-ink-1 text-card'
						: 'text-on-accent shadow-[inset_0_0_0_0.09375rem_var(--hairline)]'}">{count > 1 ? count : ''}</span
				>
				<span class="text-[0.625rem] {idx >= 5 ? 'font-extrabold text-ink-1' : 'font-semibold text-ink-3'}">{label}</span>
			</span>
		{/each}
	</span>
{/snippet}

{#snippet foodEmpty()}
	<span class={MUTED}>{periodWord} {thresholdWord} 나온 음식 태그가 아직 없어요</span>
{/snippet}

<div class="@container grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3" data-pattern-variant={variant}>
	{#if meals.length === 0}
		<p class={MUTED}>{periodWord} 사진 기록이 없어요.</p>
	{:else if variant === 'K0'}
		<dl class="m-0 grid gap-2.5">
			<div class={LINE}>
				<dt class={LINE_DT}>장소</dt>
				<dd class={LINE_DD}>
					<span class="{LINE_MAIN} tnum">
						{#each placeRows as row, idx (row.place)}{idx > 0 ? ' · ' : ''}<span class="whitespace-nowrap">{row.place} {row.pct}%</span>{/each}
					</span>
					{@render guessNote()}
				</dd>
			</div>
			<div class="{LINE} border-t border-hairline pt-2.5">
				<dt class={LINE_DT}>음주</dt>
				<dd class={LINE_DD}><span class="{LINE_MAIN} tnum">{alcoholWord}</span></dd>
			</div>
			<div class="{LINE} border-t border-hairline pt-2.5">
				<dt class={LINE_DT}>자주 나온 음식</dt>
				<dd class={LINE_DD}>
					{#if foods.length === 0}
						{@render foodEmpty()}
					{:else}
						<span class="{LINE_MAIN} tnum">
							{#each foods as row, idx (row.tag)}{idx > 0 ? ' · ' : ''}<span class="whitespace-nowrap">{row.tag} {row.count}번</span>{/each}
						</span>
					{/if}
				</dd>
			</div>
		</dl>
	{:else if variant === 'K1'}
		<div class={BLOCK}>
			<h3 class={SUB_TITLE}>장소</h3>
			{@render placeBar('full')}
			<ul class="tnum m-0 grid list-none grid-cols-2 gap-x-3 gap-y-1.5 p-0">
				{#each placeRows as row (row.place)}
					<li class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-caption text-ink-2">
						<span
							class="inline-grid size-[1.125rem] place-items-center rounded-[0.3125rem] text-[0.625rem] font-extrabold {PLACE_TONE.get(row.place)}"
							aria-hidden="true">{PLACE_GLYPHS.get(row.place)}</span
						>
						<span>{row.place}</span>
						<strong class="text-ink-1">{row.pct}%</strong>
						<span class={NOTE}>{row.count}끼{#if row.guessed > 0}{' · '}<span class={GUESS_CUE}>추정 {row.guessed}</span>{/if}</span>
					</li>
				{/each}
			</ul>
			{@render guessNote()}
		</div>
		<div class="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 {BLOCK_NEXT}">
			<div class="grid gap-0.5">
				<h3 class={SUB_TITLE}>음주</h3>
				<strong class="tnum text-2xl leading-[1.1] font-extrabold! text-ink-1">{alcohol.count}<span class="ml-0.5 text-caption">회</span></strong>
			</div>
			<div role="img" aria-label="요일별 음주 {WEEKDAY_LABELS.map((label, idx) => `${label} ${alcohol.days[idx] ?? 0}`).join(', ')}">
				{@render weekdayDots(alcohol.days)}
			</div>
		</div>
		<div class="{BLOCK} {BLOCK_NEXT}">
			<h3 class={SUB_TITLE}>자주 나온 음식 <span class={NOTE}>{thresholdWord}</span></h3>
			{#if foods.length === 0}
				{@render foodEmpty()}
			{:else}
				<ol class="tnum m-0 flex list-none flex-wrap gap-1.5 p-0">
					{#each foods as row, idx (row.tag)}
						<li
							class="inline-flex h-8 max-w-full min-w-0 items-center gap-1.5 rounded-2xl bg-tile pr-2.5 pl-1 text-caption font-bold text-ink-1"
						>
							<span class="{RANK_NO} bg-card" aria-hidden="true">{idx + 1}</span>
							<span class="trunc" title={row.tag}>{row.tag}</span>
							<span class="text-xs whitespace-nowrap text-ink-3">{row.count}번</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>
	{:else if variant === 'K2'}
		<div class={BLOCK}>
			<h3 class={SUB_TITLE}>자주 나온 음식 <span class={NOTE}>{periodWord} {thresholdWord}</span></h3>
			{#if foods.length === 0}
				{@render foodEmpty()}
			{:else}
				<ol class="tnum m-0 grid list-none gap-2 p-0">
					{#each foods as row, idx (row.tag)}
						<li class="grid grid-cols-[minmax(0,7.5em)_minmax(0,1fr)_2.75em] items-center gap-2 text-caption">
							<span class="flex min-w-0 items-center gap-1.5 font-bold text-ink-1">
								<span class="{RANK_NO} bg-tile" aria-hidden="true">{idx + 1}</span>
								<span class="trunc" title={row.tag}>{row.tag}</span>
							</span>
							<span class="h-3 min-w-0 overflow-hidden rounded-md bg-tile" aria-hidden="true">
								<span class="block h-full w-(--w) rounded-md bg-accent" style="--w:{(row.count / foodMax) * 100}%"></span>
							</span>
							<span class="text-right font-bold whitespace-nowrap text-ink-1">{row.count}번</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>
		<div class="grid gap-2 border-t border-hairline pt-3">
			<div class="grid grid-cols-[2.75em_minmax(0,1fr)] items-center gap-2.5">
				<span class="text-xs font-bold text-ink-3">장소</span>
				<div class="grid min-w-0 gap-1">
					{@render placeBar('compact')}
					<span class="{NOTE} tnum">
						{#each placeRows as row, idx (row.place)}{idx > 0 ? ' · ' : ''}<span class="whitespace-nowrap">{row.place} {row.pct}%</span>{/each}
					</span>
				</div>
			</div>
			<div class="grid grid-cols-[2.75em_minmax(0,1fr)] items-center gap-2.5">
				<span class="text-xs font-bold text-ink-3">음주</span>
				<span class="grid min-w-0 gap-1 {LINE_MAIN} tnum">{alcoholWord}</span>
			</div>
		</div>
		{@render guessNote()}
	{:else if variant === 'K3'}
		<LayerChips {layer} alcoholCount={alcohol.count} foods={chipFoods} onChange={onLayerChange} />
		<p class="{NOTE} wrap">{layerCaption}</p>
		{#if calendarCells}
			<MergedCalendar
				cells={calendarCells}
				mode={period === 'week' ? 'strip' : 'grid'}
				marks={decoration.marks}
				marksLabel={decoration.label}
				glyphs={decoration.glyphs}
				selectedIso={ownSelectedIso}
				onPick={(iso) => (pickedIso = iso)}
			/>
		{/if}
		{#if layer.kind === 'place'}
			<span class="{NOTE} tnum">
				{placeRows.map((row) => `${PLACE_GLYPHS.get(row.place)} ${row.place} ${row.pct}%`).join(' · ')}
			</span>
			{@render guessNote()}
		{/if}
	{:else if variant === 'K4'}
		<ol class="m-0 grid list-none gap-1.5 p-0">
			{#each insights as insight, idx (insight.kind)}
				{@const label = insightLabel(insight)}
				<li>
					{#if insightPick}
						<button
							type="button"
							class="{INSIGHT} cursor-pointer aria-pressed:bg-accent-soft aria-pressed:shadow-[inset_0_0_0_0.09375rem_var(--accent)]"
							aria-pressed={insightPick.active === idx}
							onclick={() => insightPick?.onPick(idx)}
						>
							{@render insightInner(insight, label)}
						</button>
					{:else}
						<div class={INSIGHT}>{@render insightInner(insight, label)}</div>
					{/if}
				</li>
			{/each}
		</ol>
		{#if !insights.some((insight) => insight.kind === 'food')}
			<p class={NOTE}>{@render foodEmpty()}</p>
		{/if}
	{:else}
		<!-- 가로로 넘기는 영역은 키보드로도 스크롤할 수 있게 초점을 받는다 -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			class="cards grid min-w-0 auto-cols-[78%] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain snap-x snap-mandatory pb-1 @min-[35rem]:grid-flow-row @min-[35rem]:grid-cols-3 @min-[35rem]:overflow-x-visible"
			role="region"
			aria-label="식사 패턴 카드 3장, 옆으로 넘겨 보기"
			tabindex="0"
		>
			<article class={MINI_CARD}>
				<h3 class={SUB_TITLE}>장소</h3>
				<strong class="{CARD_BIG} tnum">{placeRows[0] ? `${placeRows[0].place} ${placeRows[0].pct}%` : '모름'}</strong>
				{@render placeBar('onCard')}
				<span class="{NOTE} tnum">
					{placeRows.slice(1).map((row) => `${row.place} ${row.pct}%`).join(' · ')}
				</span>
				{@render guessNote()}
			</article>
			<article class={MINI_CARD}>
				<h3 class={SUB_TITLE}>음주</h3>
				<strong class="{CARD_BIG} tnum">{alcohol.count}회</strong>
				<span role="img" aria-label="요일별 음주 {WEEKDAY_LABELS.map((label, idx) => `${label} ${alcohol.days[idx] ?? 0}`).join(', ')}">
					{@render weekdayDots(alcohol.days)}
				</span>
				<span class={NOTE}>{alcoholWord === '없음' ? `${periodWord} 기록 없음` : alcoholWord}</span>
			</article>
			<article class={MINI_CARD}>
				<h3 class={SUB_TITLE}>자주 나온 음식</h3>
				{#if foods.length === 0}
					{@render foodEmpty()}
				{:else}
					<strong class="{CARD_BIG} trunc" title={foods[0]?.tag}>{foods[0]?.tag} {foods[0]?.count}번</strong>
					<span class="{NOTE} tnum">
						{foods.slice(1).map((row) => `${row.tag} ${row.count}`).join(' · ') || thresholdWord}
					</span>
				{/if}
			</article>
		</div>
	{/if}
</div>

{#snippet insightInner(insight: PatternInsight, label: string)}
	<span class="text-micro font-extrabold whitespace-nowrap text-ink-3" aria-hidden="true">{label}</span>
	<span class="insight-text text-sm font-bold [overflow-wrap:anywhere] break-keep">{insight.text}</span>
	<span class="col-[2] block max-w-45 min-w-0" aria-hidden="true">
		{#if insight.kind === 'place'}
			<span class={PBAR.compact}>
				{#each insight.shares.filter((row) => row.count > 0) as row (row.place)}
					<span class="grid w-(--w) min-w-0 place-items-center {PLACE_TONE.get(row.place)}" style="--w:{row.pct}%"></span>
				{/each}
			</span>
		{:else if insight.kind === 'alcohol'}
			{@render weekdayDots(insight.days)}
		{:else}
			<span class="flex flex-wrap items-center gap-[0.1875rem]">
				{#each Array.from({ length: Math.min(insight.count, 8) }, (_, i) => i) as i (i)}
					<span class="size-2 rounded-full bg-accent"></span>
				{/each}
				<span class="{NOTE} tnum">/{insight.total}끼</span>
			</span>
		{/if}
	</span>
{/snippet}
