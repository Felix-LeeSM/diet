<script lang="ts">
import { REPORT_CALENDAR, REPORT_SERIES, type ReportCalendarCell } from '#lib/domain/fixtures.ts';
import { formatNum, ringDash } from '#lib/domain/meals.ts';
import {
	buildChartGeometry,
	classifyKcalPoint,
	formatGoalDiffCompact,
	type PointTone,
	summarizeReport
} from '#lib/domain/reports.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const seriesKey = $derived(store.role === 'trainer' ? store.activeMember : 'pjh');
const dataset = $derived(REPORT_SERIES[seriesKey] ?? REPORT_SERIES.pjh);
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
		? summarizeReport(dataset, points, goalKcal, goalProtein)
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
				proteinHitCount: 0,
				loggedDaysCount: 0,
				loggedMealsCount: 0,
				avgScore: '-',
				carbPct: 0,
				protPct: 0,
				fatPct: 0
			}
);
const geom = $derived(buildChartGeometry(points, goalKcal));

let selectedIdx = $state(0);
let selectedCalIso = $state('2026-12-01');

$effect(() => {
	const len = points.length;
	selectedIdx = len > 0 ? Math.max(0, len - 1) : 0;
});

const activePoint = $derived(points[selectedIdx] ?? points[0]);
const activeTone = $derived<PointTone>(
	activePoint ? classifyKcalPoint(activePoint.kcal, goalKcal) : 'empty'
);
const activeCalCell = $derived<ReportCalendarCell | undefined>(
	REPORT_CALENDAR.find((c) => c.iso === selectedCalIso) ?? REPORT_CALENDAR[15]
);
const variant = $derived(store.sel.report);
const periodLabel = $derived(store.reportPeriod === 'week' ? '11.26 ~ 12.02' : '11.10 ~ 12.02');
const macroTargets = $derived([
	{ label: '단백질', avg: summary.avgProtein, goal: goalProtein, color: 'var(--macro-prot)' },
	{ label: '탄수화물', avg: summary.avgCarb, goal: goalCarb, color: 'var(--macro-carb)' },
	{ label: '지방', avg: summary.avgFat, goal: goalFat, color: 'var(--macro-fat)' }
]);

const topTag = $derived(dataset?.tagStats.find((t) => t.kind === 'ok') ?? dataset?.tagStats[0]);
const watchTag = $derived(
	dataset?.tagStats.find((t) => t.kind === 'warn') ??
		dataset?.tagStats.find((t) => t.kind === 'neutral')
);
const patternCallout = $derived.by(() => {
	if (!topTag || !watchTag) {
		return '';
	}
	return `${topTag.label} 식사는 평균 ${topTag.avgScore.toFixed(1)}점, ${watchTag.label}은 ${watchTag.avgScore.toFixed(1)}점으로 나타났어요.`;
});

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

function tickLabel(val: number): string {
	if (val <= 0) {
		return '0';
	}
	return `${(val / 1000).toFixed(1)}k`;
}

function calCellToneClass(cell: ReportCalendarCell): string {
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
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px" data-proto-target>
	{#if store.role === 'trainer'}
		<section class="w-card report-card" style="padding:14px 16px;gap:10px" data-fb="트레이너 · 회원 선택 및 목표">
			<div class="trainer-top-row">
				<div class="trainer-member-pills">
					{#each store.members as member (member.id)}
						<button
							type="button"
							class="t-mini-btn {store.activeMember === member.id ? 'soft' : ''}"
							style="max-width:100%;min-width:0"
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
					class="t-mini-btn soft"
					style="flex-shrink:0"
					onclick={() => {
						store.sheet = 'targets';
					}}
				>
					목표 수정
				</button>
			</div>
			<div class="card-sub trunc tnum" style="font-size:0.75rem">
				목표 {formatNum(goalKcal)} kcal · 탄 {goalCarb} · 단 {goalProtein} · 지 {goalFat}g
			</div>
		</section>
	{/if}

	<section class="w-card report-card" data-fb="리포트 · 주간/월간 추이 ({variant})">
		<div class="report-card-head">
			<span class="card-title tnum" style="white-space:nowrap">{periodLabel}</span>
			<div class="compact-seg" role="group" aria-label="기간 선택">
				<button
					type="button"
					class="compact-seg-btn"
					aria-pressed={store.reportPeriod === 'week'}
					onclick={() => {
						store.reportPeriod = 'week';
					}}
				>
					주간
				</button>
				<button
					type="button"
					class="compact-seg-btn"
					aria-pressed={store.reportPeriod === 'month'}
					onclick={() => {
						store.reportPeriod = 'month';
					}}
				>
					월간
				</button>
			</div>
		</div>

		{#if variant === 'D1' || variant === 'D3'}
			<div class="hero-block tnum">
				<div class="hero-top-row">
					<span class="card-sub hero-kicker">
						{store.reportPeriod === 'week' ? '일평균 열량' : '주간 일평균'}
					</span>
					<span class="hero-status tnum">
						적정 {summary.kcalHitCount}/{points.length}{store.reportPeriod === 'week' ? '일' : '주'}
					</span>
				</div>
				<div class="hero-val-row">
					<strong class="kcal-big">{formatNum(summary.avgKcal)}</strong>
					<span class="kcal-unit">kcal</span>
					<span class="kcal-goal trunc">/ 목표 {formatNum(goalKcal)}</span>
				</div>
			</div>

			<div class="chart-stage">
				<svg
					viewBox="0 0 320 146"
					class="report-svg"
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
					<text x="30" y={geom.yFor(geom.ticks[0] ?? 2400) + 3} text-anchor="end" class="axis-txt tnum">
						{tickLabel(geom.ticks[0] ?? 2400)}
					</text>
					<text x="30" y={geom.goalY + 3} text-anchor="end" class="axis-txt tnum">목표</text>
					<text x="30" y="135" text-anchor="end" class="axis-txt tnum">0</text>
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
								class="axis-txt {idx === selectedIdx ? 'is-selected' : ''}"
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
								class="axis-txt {idx === selectedIdx ? 'is-selected' : ''}"
							>
								{pt.shortLabel}
							</text>
						{/each}
					{/if}
				</svg>
				<div class="chart-hit-layer" aria-label="차트 시점 선택">
					{#each points as pt, idx (pt.id)}
						<button
							type="button"
							class="svg-hit-col"
							aria-pressed={selectedIdx === idx}
							aria-label="{pt.fullLabel} {formatNum(pt.kcal)} kcal"
							onclick={() => {
								selectedIdx = idx;
							}}
						></button>
					{/each}
				</div>
			</div>
		{:else if variant === 'D2'}
			<div class="hero-block tnum">
				<div class="hero-top-row">
					<span class="card-sub hero-kicker">탄·단·지 열량 비중</span>
					<span class="hero-status tnum">단백 달성 {summary.proteinHitCount}/{points.length}</span>
				</div>
				<div class="hero-val-row">
					<strong class="kcal-big">{summary.carbPct}:{summary.protPct}:{summary.fatPct}</strong>
					<span class="kcal-unit">%</span>
					<span class="kcal-goal trunc">/ 단백 {summary.avgProtein}g</span>
				</div>
			</div>

			<div class="macro-bars-wrap" role="group" aria-label="일별 탄단지 비율">
				{#each points as pt, idx (pt.id)}
					{@const totalH = Math.max(8, Math.min(100, Math.round((pt.kcal / (goalKcal * 1.25)) * 100)))}
					<button
						type="button"
						class="macro-col-btn"
						aria-pressed={selectedIdx === idx}
						aria-label="{pt.fullLabel} 탄 {pt.carb}g 단 {pt.protein}g 지 {pt.fat}g"
						onclick={() => {
							selectedIdx = idx;
						}}
					>
						<div class="macro-track">
							{#if pt.kcal > 0}
								<div class="macro-stack" style="height:{totalH}%">
									<div style="flex:{pt.fat * 9};background:var(--macro-fat)"></div>
									<div style="flex:{pt.protein * 4};background:var(--macro-prot)"></div>
									<div style="flex:{pt.carb * 4};background:var(--macro-carb)"></div>
								</div>
							{:else}
								<div class="macro-empty-dot"></div>
							{/if}
						</div>
						<span class="macro-lbl tnum">{pt.shortLabel}</span>
						<span class="macro-sub tnum">{pt.kcal > 0 ? `${pt.protein}g` : '-'}</span>
					</button>
				{/each}
			</div>

			<div class="ratio-legend tnum">
				<span class="legend-item">
					<span class="legend-dot" style="background:var(--macro-carb)"></span>탄 {summary.avgCarb}g
				</span>
				<span class="legend-item">
					<span class="legend-dot" style="background:var(--macro-prot)"></span>단 {summary.avgProtein}g
				</span>
				<span class="legend-item">
					<span class="legend-dot" style="background:var(--macro-fat)"></span>지 {summary.avgFat}g
				</span>
			</div>
		{:else}
			<div class="hero-block tnum">
				<div class="hero-top-row">
					<span class="card-sub hero-kicker">평균 식사 점수</span>
					<span class="hero-status tnum">기록 {summary.loggedMealsCount}끼</span>
				</div>
				<div class="hero-val-row">
					<strong class="kcal-big">{summary.avgScore}</strong>
					<span class="kcal-unit">/ 4.0</span>
					<span class="kcal-goal trunc">/ 일평균 {formatNum(summary.avgKcal)} kcal</span>
				</div>
			</div>

			<div class="habit-table">
				<div class="habit-head">
					<span>{store.reportPeriod === 'week' ? '날짜' : '주차'}</span>
					<span>아</span><span>점</span><span>저</span><span>간</span>
					<span style="text-align:right">kcal</span>
				</div>
				{#each points as pt, idx (pt.id)}
					<button
						type="button"
						class="habit-row tnum"
						aria-pressed={selectedIdx === idx}
						onclick={() => {
							selectedIdx = idx;
						}}
					>
						<span class="trunc" style="font-weight:700;text-align:left" title={pt.fullLabel}>
							{pt.shortLabel}
						</span>
						{#each pt.slots as slotState, slotIdx (slotIdx)}
							<span class="habit-dot {slotState}" aria-hidden="true"></span>
						{/each}
						<span style="text-align:right;font-weight:700;color:var(--ink-2)">
							{pt.kcal > 0 ? formatNum(pt.kcal) : '-'}
						</span>
					</button>
				{/each}
			</div>
		{/if}

		{#if activePoint}
			<div class="inspect-row tnum">
				<div class="inspect-copy">
					<div class="inspect-top">
						<strong class="trunc" style="font-size:0.875rem">{activePoint.fullLabel}</strong>
						<span class="inspect-diff {activeTone}">
							{inspectBadgeText(activePoint.kcal, activePoint.iso === '2026-12-02')}
						</span>
					</div>
					<span class="card-sub trunc" style="font-size:0.75rem">
						{#if activePoint.kcal > 0}
							{formatNum(activePoint.kcal)} kcal · 단 {activePoint.protein}g · 탄 {activePoint.carb}g
						{:else}
							기록된 식사 없음
						{/if}
					</span>
				</div>
				{#if activePoint.iso && activePoint.iso >= '2026-11-16'}
					<button
						type="button"
						class="text-btn"
						style="color:var(--accent);flex-shrink:0"
						onclick={() => {
							if (activePoint.iso) {
								store.jumpToDate(activePoint.iso);
							}
						}}
					>
						식단 보기 ›
					</button>
				{:else if activePoint.score !== null}
					<span class="card-sub" style="font-weight:700;flex-shrink:0">{activePoint.score}/4점</span>
				{/if}
			</div>
		{/if}
	</section>

	<section class="w-card report-card" data-fb="리포트 · 목표 영양 균형">
		<div class="report-card-head">
			<h2 class="card-title" style="white-space:nowrap">영양 균형</h2>
			<span class="card-sub tnum" style="white-space:nowrap">일평균 / 목표</span>
		</div>
		<div class="macro-rings-grid">
			{#each macroTargets as macro (macro.label)}
				{@const ratio = macro.goal > 0 ? macro.avg / macro.goal : 0}
				{@const pct = Math.round(ratio * 100)}
				<div class="macro-ring-col">
					<div class="macro-ring-wrap">
						<svg width="56" height="56" viewBox="0 0 52 52" aria-hidden="true">
							<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
							<circle
								cx="26"
								cy="26"
								r="21"
								fill="none"
								stroke={macro.color}
								stroke-width="5"
								stroke-linecap="round"
								stroke-dasharray={ringDash(ratio)}
								transform="rotate(-90 26 26)"
							/>
						</svg>
						<span class="macro-ring-pct tnum">{pct}%</span>
					</div>
					<span class="macro-ring-label">{macro.label}</span>
					<span class="macro-ring-val tnum">{macro.avg}/{macro.goal}g</span>
				</div>
			{/each}
		</div>
	</section>

	<section class="w-card report-card" data-fb="리포트 · 식습관 및 태그 점수">
		<div class="report-card-head">
			<h2 class="card-title" style="white-space:nowrap">식사 패턴</h2>
			<span class="card-sub tnum" style="white-space:nowrap;color:var(--accent);font-weight:700">
				평균 {summary.avgScore} / 4점
			</span>
		</div>
		<div class="tag-list">
			{#each dataset?.tagStats ?? [] as tag (tag.label)}
				<div class="tag-list-row">
					<div class="tag-list-left">
						<span class="tag-dot {tag.kind === 'ok' ? 'is-ok' : ''}" aria-hidden="true"></span>
						<span class="trunc" style="font-weight:600;color:var(--ink-1)">{tag.label}</span>
					</div>
					<div class="tag-list-right tnum">
						<span class="card-sub">{tag.count}끼</span>
						<strong style="color:{tag.kind === 'ok' ? 'var(--accent)' : 'var(--ink-2)'}">
							{tag.avgScore.toFixed(1)}점
						</strong>
					</div>
				</div>
			{/each}
		</div>
		{#if patternCallout}
			<p class="card-sub wrap" style="border-top:1px solid var(--hairline);padding-top:10px;font-size:0.75rem">
				{patternCallout}
			</p>
		{/if}
	</section>

	<section class="w-card report-card" data-fb="리포트 · 최근 3주 달성 캘린더">
		<div class="report-card-head">
			<h2 class="card-title" style="white-space:nowrap">식사 캘린더</h2>
			<span class="cal-legend tnum">
				<span class="cal-leg-item"><span class="cal-leg-dot is-hit" aria-hidden="true"></span>적정</span>
				<span class="cal-leg-item"><span class="cal-leg-dot is-over" aria-hidden="true"></span>초과</span>
				<span class="cal-leg-item"><span class="cal-leg-dot is-low" aria-hidden="true"></span>일부</span>
			</span>
		</div>
		<div class="cal-weekdays" aria-hidden="true">
			<span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span><span>일</span>
		</div>
		<div class="cal-grid tnum">
			{#each REPORT_CALENDAR as cell (cell.iso)}
				{@const cellTone = calCellToneClass(cell)}
				<button
					type="button"
					class="cal-cell-btn {cellTone} {cell.isToday ? 'is-today' : ''} {selectedCalIso === cell.iso ? 'is-picked' : ''}"
					disabled={cell.future}
					aria-pressed={selectedCalIso === cell.iso}
					aria-label="{cell.label} · {cell.kcal > 0 ? `${formatNum(cell.kcal)} kcal` : '기록 없음'}"
					onclick={() => {
						if (!cell.future) {
							selectedCalIso = cell.iso;
						}
					}}
				>
					<span class="cal-day-circle">{cell.d}</span>
					<span class="cal-dot-slot" aria-hidden="true">
						{#if cellTone === 'is-over'}
							<span class="cal-over-dot"></span>
						{/if}
					</span>
				</button>
			{/each}
		</div>
		{#if activeCalCell}
			{@const calTone = classifyKcalPoint(activeCalCell.kcal, goalKcal)}
			<div class="inspect-row tnum">
				<div class="inspect-copy">
					<div class="inspect-top">
						<strong class="trunc" style="font-size:0.875rem">{activeCalCell.label}</strong>
						<span class="inspect-diff {calTone}">
							{inspectBadgeText(activeCalCell.kcal, activeCalCell.isToday)}
						</span>
					</div>
					<span class="card-sub trunc" style="font-size:0.75rem">
						{activeCalCell.kcal > 0
							? `${formatNum(activeCalCell.kcal)} kcal · ${activeCalCell.cnt}끼`
							: '기록된 식사 없음'}
					</span>
				</div>
				<button
					type="button"
					class="text-btn"
					style="color:var(--accent);flex-shrink:0"
					onclick={() => store.jumpToDate(activeCalCell.iso)}
				>
					식단 보기 ›
				</button>
			</div>
		{/if}
	</section>
</div>

<style>
	.report-card {
		padding: 16px;
		gap: 14px;
	}
	.trainer-top-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-width: 0;
	}
	.trainer-member-pills {
		display: flex;
		gap: 6px;
		min-width: 0;
		flex: 1 1 auto;
		overflow-x: auto;
	}
	.report-card-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-width: 0;
	}
	.compact-seg {
		display: inline-grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		background: var(--tile);
		padding: 3px;
		border-radius: 10px;
		gap: 2px;
		flex-shrink: 0;
	}
	.compact-seg-btn {
		position: relative;
		min-width: 44px;
		height: 28px;
		padding: 0 10px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: var(--ink-2);
		font-size: 0.75rem;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
	}
	.compact-seg-btn::after {
		content: "";
		position: absolute;
		inset: -8px -2px;
	}
	.compact-seg-btn[aria-pressed="true"] {
		background: var(--card);
		color: var(--ink-1);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
	}
	.hero-block {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.hero-top-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-width: 0;
	}
	.hero-kicker {
		white-space: nowrap;
	}
	.hero-status {
		font-size: 0.8125rem;
		font-weight: 700;
		color: var(--accent);
		white-space: nowrap;
		flex-shrink: 0;
	}
	.hero-val-row {
		display: flex;
		align-items: baseline;
		gap: 4px;
		min-width: 0;
		white-space: nowrap;
	}
	.kcal-unit {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--ink-2);
		flex-shrink: 0;
	}
	.chart-stage {
		position: relative;
		width: 100%;
	}
	.report-svg {
		width: 100%;
		height: auto;
		display: block;
	}
	.axis-txt {
		font-size: 9px;
		fill: var(--ink-3);
		font-weight: 600;
	}
	.axis-txt.is-selected {
		fill: var(--accent);
		font-weight: 700;
	}
	.chart-hit-layer {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 11.25%;
		right: 2.5%;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
	}
	.svg-hit-col {
		border: 0;
		padding: 0;
		background: transparent;
		cursor: pointer;
		min-width: 0;
		min-height: 44px;
	}
	.inspect-row {
		border-top: 1px solid var(--hairline);
		padding-top: 12px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		min-width: 0;
	}
	.inspect-copy {
		display: grid;
		gap: 2px;
		min-width: 0;
		flex: 1 1 auto;
	}
	.inspect-top {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}
	.inspect-diff {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-3);
		white-space: nowrap;
		flex-shrink: 0;
	}
	.inspect-diff.ok {
		color: var(--accent);
	}
	.inspect-diff.over {
		color: var(--ink-1);
	}
	.macro-bars-wrap {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: 6px;
		padding-top: 4px;
	}
	.macro-col-btn {
		min-width: 0;
		min-height: 44px;
		border: 0;
		border-radius: 10px;
		padding: 6px 2px;
		background: transparent;
		color: inherit;
		display: grid;
		justify-items: center;
		gap: 4px;
		cursor: pointer;
	}
	.macro-col-btn[aria-pressed="true"] {
		background: var(--accent-soft);
	}
	.macro-track {
		width: 100%;
		max-width: 24px;
		height: 92px;
		border-radius: 8px;
		background: var(--tile);
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
	}
	.macro-stack {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 1.5px;
		background: var(--card);
		border-radius: 6px;
		overflow: hidden;
	}
	.macro-empty-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--ink-3);
		opacity: 0.35;
		margin: 0 auto 4px;
	}
	.macro-lbl {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-1);
	}
	.macro-sub {
		font-size: 0.6875rem;
		color: var(--ink-3);
	}
	.ratio-legend {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 4px;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--ink-2);
	}
	.legend-item {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		white-space: nowrap;
	}
	.legend-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		flex-shrink: 0;
	}
	.macro-rings-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		padding: 2px 0;
	}
	.macro-ring-col {
		display: grid;
		justify-items: center;
		gap: 4px;
		min-width: 0;
	}
	.macro-ring-wrap {
		position: relative;
		width: 56px;
		height: 56px;
		display: grid;
		place-items: center;
	}
	.macro-ring-pct {
		position: absolute;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-1);
	}
	.macro-ring-label {
		font-size: 0.8125rem;
		font-weight: 700;
		color: var(--ink-1);
		white-space: nowrap;
	}
	.macro-ring-val {
		font-size: 0.75rem;
		color: var(--ink-3);
		white-space: nowrap;
	}
	.tag-list {
		display: grid;
	}
	.tag-list-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 0;
		border-top: 1px solid var(--hairline);
		font-size: 0.875rem;
		min-width: 0;
	}
	.tag-list-row:first-child {
		border-top: 0;
		padding-top: 2px;
	}
	.tag-list-row:last-child {
		padding-bottom: 2px;
	}
	.tag-list-left {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.tag-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--ink-3);
		flex-shrink: 0;
	}
	.tag-dot.is-ok {
		background: var(--accent);
	}
	.tag-list-right {
		display: inline-flex;
		align-items: baseline;
		gap: 10px;
		white-space: nowrap;
		flex-shrink: 0;
	}
	.habit-table {
		display: grid;
		gap: 4px;
	}
	.habit-head,
	.habit-row {
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) repeat(4, 18px) minmax(44px, auto);
		align-items: center;
		gap: 6px;
		padding: 6px 8px;
		font-size: 0.75rem;
	}
	.habit-head {
		color: var(--ink-3);
		font-weight: 700;
		padding-bottom: 2px;
	}
	.habit-head > span:nth-child(n + 2):nth-child(-n + 5) {
		text-align: center;
	}
	.habit-row {
		width: 100%;
		min-height: 44px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: var(--ink-1);
		cursor: pointer;
	}
	.habit-row[aria-pressed="true"] {
		background: var(--accent-soft);
	}
	.habit-dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		justify-self: center;
	}
	.habit-dot.logged {
		background: var(--accent);
	}
	.habit-dot.warn {
		background: var(--ink-2);
	}
	.habit-dot.err {
		background: var(--error-ink);
	}
	.habit-dot.none {
		background: var(--tile);
		border: 1px solid var(--hairline);
	}
	.cal-legend {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-size: 0.75rem;
		color: var(--ink-3);
		white-space: nowrap;
		flex-shrink: 0;
	}
	.cal-leg-item {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		white-space: nowrap;
	}
	.cal-leg-dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		display: inline-block;
	}
	.cal-leg-dot.is-hit {
		background: var(--heat-2-bg);
	}
	.cal-leg-dot.is-over {
		width: 5px;
		height: 5px;
		background: var(--ink-1);
	}
	.cal-leg-dot.is-low {
		background: var(--tile);
		box-shadow: inset 0 0 0 1px var(--hairline);
	}
	.cal-weekdays {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
		text-align: center;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-3);
	}
	.cal-grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
	}
	.cal-cell-btn {
		width: 100%;
		min-height: 46px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: var(--ink-2);
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 3px;
		cursor: pointer;
		min-width: 0;
		padding: 2px 0;
	}
	.cal-day-circle {
		width: 32px;
		height: 32px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		font-size: 0.8125rem;
		font-weight: 700;
		line-height: 1;
	}
	.cal-cell-btn.is-hit .cal-day-circle {
		background: var(--heat-2-bg);
		color: var(--heat-2-ink);
	}
	.cal-cell-btn.is-low .cal-day-circle,
	.cal-cell-btn.is-over .cal-day-circle {
		background: var(--tile);
		color: var(--ink-2);
	}
	.cal-cell-btn.is-over .cal-day-circle {
		color: var(--ink-1);
	}
	.cal-cell-btn.is-today .cal-day-circle {
		box-shadow: inset 0 0 0 1.5px var(--accent);
		color: var(--accent);
	}
	.cal-cell-btn.is-picked .cal-day-circle {
		background: var(--day-active-bg);
		color: var(--day-active-fg);
		box-shadow: none;
	}
	.cal-dot-slot {
		height: 4px;
		display: grid;
		place-items: center;
	}
	.cal-over-dot {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--ink-1);
	}
	.cal-cell-btn:hover:not(:disabled) .cal-day-circle {
		filter: brightness(0.95);
	}
	.cal-cell-btn:disabled {
		opacity: 0.32;
		cursor: default;
	}
</style>
