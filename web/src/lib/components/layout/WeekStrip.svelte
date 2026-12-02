<script lang="ts">
import { Calendar, ChevronLeft, ChevronRight } from '@lucide/svelte';
import { onMount } from 'svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
let railEl: HTMLDivElement | undefined = $state();

const visible = $derived(
	store.authView === 'app' &&
		store.subView === 'main' &&
		store.navTab === 'today' &&
		(store.role === 'trainee' || (store.role === 'trainer' && store.trainerViewingMember))
);

function scrollRail(idx: number, smooth: boolean): void {
	const rail = railEl;
	if (!rail) {
		return;
	}
	const w = rail.clientWidth;
	if (!w) {
		return;
	}
	const left = w * idx;
	if (smooth && rail.scrollTo) {
		rail.scrollTo({ left, behavior: 'smooth' });
	} else {
		rail.style.scrollSnapType = 'none';
		rail.scrollLeft = left;
		requestAnimationFrame(() => {
			if (railEl) {
				railEl.style.scrollSnapType = 'x mandatory';
			}
		});
	}
}

$effect(() => {
	const sig = store.weekScrollSignal;
	if (visible && railEl) {
		requestAnimationFrame(() => scrollRail(sig.idx, sig.smooth));
	}
});

onMount(() => {
	const onResize = (): void => {
		if (visible) {
			scrollRail(store.weekIdx, false);
		}
	};
	window.addEventListener('resize', onResize);
	return () => window.removeEventListener('resize', onResize);
});

function handleRailScroll(event: Event): void {
	if (!store.canSyncWeekScroll()) {
		return;
	}
	const target = event.currentTarget as HTMLDivElement;
	if (!target.clientWidth) {
		return;
	}
	const idx = Math.max(0, Math.min(2, Math.round(target.scrollLeft / target.clientWidth)));
	if (idx !== store.weekIdx) {
		store.weekIdx = idx;
	}
}
</script>

{#if visible}
	<div class="week-box" data-fb="주간/스크롤 날짜 탐색 바">
		<div class="week-pager">
			<button
				type="button"
				class="week-nav-btn"
				aria-label="이전 주"
				onclick={() => store.shiftWeek(-1)}
			>
				<ChevronLeft size={14} strokeWidth={2.4} aria-hidden="true" />
				<span>이전 주</span>
			</button>
			<div class="week-label-row">
				<button
					type="button"
					class="week-month-pill tnum"
					aria-label="전체 달력 열기"
					onclick={() => store.openCalendarSheet()}
				>
					<span>{store.selectedWeekMonthLabel()}</span>
					<Calendar size={12} strokeWidth={2.2} aria-hidden="true" />
				</button>
				{#if store.selectedDay !== 'd17' || !store.isAtCurrentWeek()}
					<button type="button" class="week-today-pill" onclick={() => store.jumpToToday()}>
						오늘
					</button>
				{/if}
			</div>
			<button
				type="button"
				class="week-nav-btn"
				aria-label="다음 주"
				disabled={!store.canShiftNextWeek()}
				onclick={() => store.shiftWeek(1)}
			>
				<span>다음 주</span>
				<ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
			</button>
		</div>

		<div
			bind:this={railEl}
			class="week-scroll-rail"
			role="group"
			aria-label="날짜 선택 (좌우 스와이프)"
			onscroll={handleRailScroll}
		>
			{#each store.weeks as wk (wk.id)}
				<div class="week-page">
					{#each wk.days as d (d.id)}
						<button
							type="button"
							class="day-btn tnum"
							aria-pressed={store.selectedDay === d.id}
							aria-label={d.label}
							disabled={d.future}
							onclick={() => store.selectDay(d.id, wk.idx)}
						>
							<span class="day-w">{d.w}</span>
							<span class="day-n">{d.n}</span>
							<span
								class="day-dot {d.future ? 'is-off' : store.dayDotClassForId(d.id)}"
								aria-hidden="true"
							></span>
						</button>
					{/each}
				</div>
			{/each}
		</div>
	</div>
{/if}

<style>
	.week-box {
		flex-shrink: 0;
		background: var(--card);
		border-bottom: 1px solid var(--hairline);
		min-width: 0;
	}
	.week-pager {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 4px;
		padding: 0 12px;
		min-height: 32px;
	}
	.week-nav-btn {
		position: relative;
		min-width: 44px;
		height: 28px;
		padding: 0 8px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: var(--ink-2);
		font-size: 0.75rem;
		font-weight: 700;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		cursor: pointer;
	}
	.week-nav-btn::after {
		content: "";
		position: absolute;
		inset: -8px 0;
	}
	.week-nav-btn:hover:not(:disabled) {
		background: var(--tile);
		color: var(--ink-1);
	}
	.week-nav-btn:disabled {
		opacity: 0.32;
		cursor: default;
	}
	.week-label-row {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}
	.week-today-pill,
	.week-month-pill {
		position: relative;
		height: 24px;
		padding: 0 10px;
		border: 0;
		border-radius: 999px;
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		white-space: nowrap;
	}
	.week-today-pill {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.week-month-pill {
		background: var(--tile);
		color: var(--ink-1);
	}
	.week-today-pill::after,
	.week-month-pill::after {
		content: "";
		position: absolute;
		inset: -10px -4px;
	}
	.week-scroll-rail {
		display: flex;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		-webkit-overflow-scrolling: touch;
	}
	.week-scroll-rail::-webkit-scrollbar {
		display: none;
	}
	.week-page {
		flex: 0 0 100%;
		width: 100%;
		scroll-snap-align: start;
		padding: 0 8px 8px;
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
	}
	@media (max-width: 345px) {
		.week-page {
			padding: 0 4px 8px;
			gap: 0;
		}
	}
	.day-btn {
		min-height: 44px;
		padding: 2px 0;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: var(--ink-2);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		cursor: pointer;
	}
	.day-btn:hover:not(:disabled) {
		background: var(--tile);
	}
	.day-btn:disabled {
		opacity: 0.3;
		cursor: default;
	}
	.day-w {
		font-size: 0.75rem;
		color: var(--ink-3);
	}
	.day-n {
		width: 26px;
		height: 26px;
		border-radius: 999px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 0.8125rem;
		font-weight: 700;
		color: var(--ink-1);
	}
	.day-btn[aria-pressed="true"] .day-n {
		background: var(--day-active-bg);
		color: var(--day-active-fg);
	}
	.day-dot {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--accent);
	}
	.day-dot.is-warn {
		background: var(--macro-fat);
	}
	.day-dot.is-off {
		background: transparent;
		border: 1px solid var(--ink-3);
		opacity: 0.35;
	}
</style>
