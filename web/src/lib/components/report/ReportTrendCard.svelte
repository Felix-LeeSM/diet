<script lang="ts">
import type { Snippet } from 'svelte';
import { FIXED_START_ISO, TODAY_ISO } from '#lib/domain/dates.ts';
import { formatNum } from '#lib/domain/meals.ts';
import {
	buildChartGeometry,
	classifyKcalPoint,
	formatGoalDiffCompact,
	type PointTone,
	summarizeReport
} from '#lib/domain/reports.ts';
import type { ReportPoint, ReportVariant } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	points: ReportPoint[];
	goalKcal: number;
	variant: ReportVariant;
	head: Snippet;
	columnMarks?: Snippet<[ReportPoint]>;
	detail?: Snippet<[ReportPoint]>;
	children?: Snippet;
	onSelect?: (point: ReportPoint) => void;
}

let { store, points, goalKcal, variant, head, columnMarks, detail, children, onSelect }: Props =
	$props();

const summary = $derived(summarizeReport(points, goalKcal));
const geom = $derived(buildChartGeometry(points, goalKcal));

let selectedIdx = $state(0);

$effect(() => {
	const len = points.length;
	selectedIdx = len > 0 ? Math.max(0, len - 1) : 0;
});

const activePoint = $derived(points[selectedIdx] ?? points[0]);
const activeTone = $derived<PointTone>(
	activePoint ? classifyKcalPoint(activePoint.kcal, goalKcal) : 'empty'
);

function inspectBadgeText(kcal: number, isToday?: boolean): string {
	if (isToday && kcal > 0 && kcal < goalKcal) {
		return `잔여 ${formatNum(goalKcal - kcal)}`;
	}
	return formatGoalDiffCompact(kcal, goalKcal);
}

function barFill(kcal: number): string {
	const tone = classifyKcalPoint(kcal, goalKcal);
	if (tone === 'over') {
		return 'var(--ink-1)';
	}
	if (tone === 'low') {
		return 'var(--ink-3)';
	}
	if (tone === 'empty') {
		return 'var(--tile)';
	}
	return 'var(--accent)';
}

const DIFF_COLOR = {
	ok: 'text-accent',
	over: 'text-ink-1',
	low: 'text-ink-3',
	empty: 'text-ink-3'
} as const;
const AXIS = 'tnum fill-ink-3 font-semibold';

function tickLabel(val: number): string {
	if (val <= 0) {
		return '0';
	}
	return `${(val / 1000).toFixed(1)}k`;
}
</script>

<section class="w-card report-card" data-fb="리포트 · 주간/월간 추이 ({variant})">
	{@render head()}

	<div class="tnum grid min-w-0 gap-0.5">
		<div class="hero-top-row flex min-w-0 items-center justify-between gap-2">
			<span class="card-sub whitespace-nowrap">
				{store.reportPeriod === 'week' ? '일평균 열량' : '주간 일평균'}
			</span>
			<span class="tnum shrink-0 text-caption font-bold whitespace-nowrap text-accent">
				적정 {summary.kcalHitCount}/{points.length}{store.reportPeriod === 'week' ? '일' : '주'}
			</span>
		</div>
		<div class="hero-val-row flex min-w-0 items-baseline gap-1 whitespace-nowrap">
			<strong class="kcal-big">{formatNum(summary.avgKcal)}</strong>
			<span class="shrink-0 text-sm font-semibold text-ink-2">kcal</span>
			<span class="kcal-goal trunc">/ 목표 {formatNum(goalKcal)}</span>
		</div>
	</div>

	<div class="relative w-full">
		<svg
			viewBox="0 0 320 146"
			class="block h-auto w-full"
			aria-label={variant === 'D1' ? '열량 목표 대역 막대 차트' : '섭취 열량 추세선 차트'}
		>
			{#if variant === 'D3'}
				<defs>
					<linearGradient id="dietTrendFill" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stop-color="var(--accent)" stop-opacity="0.18" />
						<stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
					</linearGradient>
				</defs>
			{/if}
			<rect
				x="36"
				y={geom.bandTop}
				width="276"
				height={geom.bandHeight}
				rx="4"
				fill="var(--heat-1-bg)"
				opacity="0.72"
			/>
			<line
				x1="36"
				y1="132"
				x2="312"
				y2="132"
				stroke="var(--hairline)"
				stroke-width="1"
			/>
			<text x="30" y={geom.yFor(geom.ticks[0] ?? 2400) + 3} text-anchor="end" font-size="9" class={AXIS}>
				{tickLabel(geom.ticks[0] ?? 2400)}
			</text>
			<text x="30" y={geom.goalY + 3} text-anchor="end" font-size="9" class={AXIS}>목표</text>
			<text x="30" y="135" text-anchor="end" font-size="9" class={AXIS}>0</text>
			<line
				x1="36"
				y1={geom.goalY}
				x2="312"
				y2={geom.goalY}
				stroke="var(--ink-3)"
				stroke-width="1"
				stroke-dasharray="3 3"
				opacity="0.4"
			/>
			{#if variant === 'D1'}
				{#each points as pt, idx (pt.id)}
					{@const cx = geom.xCenters[idx] ?? 50}
					{@const barY = geom.yFor(pt.kcal)}
					{@const barH = Math.max(4, 132 - barY)}
					<rect
						x={cx - geom.barWidth / 2}
						y={pt.kcal > 0 ? barY : 128}
						width={geom.barWidth}
						height={pt.kcal > 0 ? barH : 4}
						rx="6"
						fill={barFill(pt.kcal)}
						opacity={idx === selectedIdx ? 1 : 0.55}
					/>
					<text
						x={cx}
						y="144"
						text-anchor="middle"
						font-size="9"
						class={idx === selectedIdx ? 'fill-accent font-bold' : 'fill-ink-3 font-semibold'}
					>
						{pt.shortLabel}
					</text>
				{/each}
			{:else}
				{#if geom.smoothAreaPath}
					<path d={geom.smoothAreaPath} fill="url(#dietTrendFill)" />
				{/if}
				{#if geom.smoothLinePath}
					<path
						d={geom.smoothLinePath}
						fill="none"
						stroke="var(--accent)"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				{/if}
				{#each points as pt, idx (pt.id)}
					{@const cx = geom.xCenters[idx] ?? 50}
					{@const cy = geom.yFor(pt.kcal)}
					{#if pt.kcal > 0}
						{#if idx === selectedIdx}
							<circle cx={cx} cy={cy} r="9" fill="var(--heat-2-bg)" opacity="0.85" />
						{/if}
						<circle
							cx={cx}
							cy={cy}
							r={idx === selectedIdx ? 5 : 3.25}
							fill={idx === selectedIdx ? 'var(--accent)' : 'var(--card)'}
							stroke="var(--accent)"
							stroke-width="2"
						/>
					{/if}
					<text
						x={cx}
						y="144"
						text-anchor="middle"
						font-size="9"
						class={idx === selectedIdx ? 'fill-accent font-bold' : 'fill-ink-3 font-semibold'}
					>
						{pt.shortLabel}
					</text>
				{/each}
			{/if}
		</svg>
		<div class="absolute inset-y-0 right-[2.5%] left-[11.25%] grid auto-cols-[minmax(0,1fr)] grid-flow-col" aria-label="차트 시점 선택">
			{#each points as pt, idx (pt.id)}
				<button
					type="button"
					class="min-h-11 min-w-0 cursor-pointer bg-transparent p-0"
					aria-pressed={selectedIdx === idx}
					aria-label="{pt.fullLabel} {formatNum(pt.kcal)} kcal"
					onclick={() => {
						selectedIdx = idx;
					}}
				></button>
			{/each}
		</div>
	</div>
	{#if columnMarks}
		<div
			class="-mt-1.5 mr-[2.5%] mb-0 ml-[11.25%] grid min-w-0 grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
			style="--cols:{points.length}"
		>
			{#each points as pt (pt.id)}
				<div class="grid min-w-0 justify-items-center gap-0.5">{@render columnMarks(pt)}</div>
			{/each}
		</div>
	{/if}

	{#if activePoint && detail}
		{@render detail(activePoint)}
	{:else}
	{#if activePoint}
		<div class="tnum flex min-w-0 items-center justify-between gap-2.5 border-t border-hairline pt-3">
			<div class="grid min-w-0 flex-auto gap-0.5">
				<div class="inspect-top flex min-w-0 items-center gap-1.5">
					<strong class="trunc text-sm">{activePoint.fullLabel}</strong>
					<span class="shrink-0 text-xs font-bold whitespace-nowrap {DIFF_COLOR[activeTone]}">
						{inspectBadgeText(activePoint.kcal, activePoint.iso === TODAY_ISO)}
					</span>
				</div>
				<span class="card-sub trunc text-xs!">
					{#if activePoint.kcal > 0}
						{formatNum(activePoint.kcal)} kcal · 단 {activePoint.protein}g · 탄 {activePoint.carb}g
					{:else}
						기록된 식사 없음
					{/if}
				</span>
			</div>
			{#if activePoint.iso && activePoint.iso >= FIXED_START_ISO}
				<button
					type="button"
					class="text-btn shrink-0 text-accent!"
					onclick={() => {
						if (activePoint.iso) {
							store.jumpToDate(activePoint.iso);
						}
					}}
				>
					식단 보기 ›
				</button>
			{/if}
		</div>
	{/if}
	{/if}
	{@render children?.()}
</section>

