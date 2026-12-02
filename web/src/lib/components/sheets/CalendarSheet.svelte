<script lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import BottomSheet from './BottomSheet.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const cells = $derived(store.calGridCells());
</script>

<BottomSheet
	open={store.sheet === 'calendar'}
	label="날짜 이동 달력"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">날짜 이동</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>

	<div style="display:flex;flex-wrap:wrap;gap:6px" role="group" aria-label="빠른 날짜 이동">
		<button type="button" class="t-mini-btn soft" onclick={() => store.jumpToDate('2026-12-02')}>
			오늘 (12/2)
		</button>
		<button type="button" class="t-mini-btn" onclick={() => store.jumpToDate('2026-11-25')}>
			1주 전
		</button>
		<button type="button" class="t-mini-btn" onclick={() => store.jumpToDate('2026-11-18')}>
			2주 전
		</button>
		<button type="button" class="t-mini-btn" onclick={() => store.jumpToDate('2026-11-02')}>
			1개월 전
		</button>
		<button type="button" class="t-mini-btn" onclick={() => store.jumpToDate('2026-10-02')}>
			2개월 전
		</button>
	</div>

	<div class="cal-month-head">
		<button type="button" class="week-nav-btn" aria-label="이전 달" onclick={() => store.shiftCalMonth(-1)}>
			<ChevronLeft size={14} strokeWidth={2.4} aria-hidden="true" />
			<span>이전 달</span>
		</button>
		<strong class="tnum" style="font-size:0.9375rem">{store.calYear}년 {store.calMonth}월</strong>
		<button
			type="button"
			class="week-nav-btn"
			aria-label="다음 달"
			disabled={store.calYear >= 2026 && store.calMonth >= 12}
			onclick={() => store.shiftCalMonth(1)}
		>
			<span>다음 달</span>
			<ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
		</button>
	</div>

	<div class="cal-weekdays" aria-hidden="true">
		<span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span><span>일</span>
	</div>

	<div class="cal-days-grid tnum">
		{#each cells as cell (cell.key)}
			<div style="min-height:44px;display:flex;align-items:center;justify-content:center">
				{#if !cell.blank}
					<button
						type="button"
						class="cal-day-btn {cell.iso === '2026-12-02' ? 'is-today' : ''}"
						disabled={cell.future}
						aria-pressed={store.selectedDay === cell.dayId}
						aria-label={cell.label}
						onclick={() => {
							if (!cell.future) {
								store.jumpToDate(cell.iso);
							}
						}}
					>
						<span>{cell.d}</span>
						<span
							class="day-dot {cell.future ? 'is-off' : store.dayDotClassForId(cell.dayId)}"
							aria-hidden="true"
						></span>
					</button>
				{/if}
			</div>
		{/each}
	</div>
</BottomSheet>

<style>
	.cal-month-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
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
	.week-nav-btn:disabled {
		opacity: 0.32;
		cursor: default;
	}
	.cal-weekdays {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
		text-align: center;
		font-size: 0.75rem;
		color: var(--ink-3);
		font-weight: 700;
	}
	.cal-days-grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
	}
	.cal-day-btn {
		min-height: 44px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: var(--ink-1);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		cursor: pointer;
		font-size: 0.875rem;
		font-weight: 700;
		padding: 4px 2px;
	}
	.cal-day-btn:hover:not(:disabled) {
		background: var(--tile);
	}
	.cal-day-btn:disabled {
		opacity: 0.28;
		cursor: default;
	}
	.cal-day-btn[aria-pressed="true"] {
		background: var(--day-active-bg);
		color: var(--day-active-fg);
	}
	.cal-day-btn[aria-pressed="true"] .day-dot {
		background: var(--day-active-fg);
		border-color: var(--day-active-fg);
	}
	.cal-day-btn.is-today:not([aria-pressed="true"]) {
		box-shadow: inset 0 0 0 1.5px var(--accent);
		color: var(--accent);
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
