<script lang="ts">
import { Calendar, ChevronLeft, ChevronRight } from '@lucide/svelte';
import { onMount } from 'svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
let railEl: HTMLDivElement | undefined = $state();

const DOT_CLASS: Record<'' | 'is-warn' | 'is-off', string> = {
	'': 'bg-accent',
	'is-warn': 'bg-macro-fat',
	'is-off': 'border border-ink-3 opacity-35'
};
const PILL =
	'relative inline-flex h-6 cursor-pointer items-center justify-center gap-1 rounded-full px-2.5 text-xs font-bold whitespace-nowrap after:absolute after:-inset-x-1 after:-inset-y-2.5';
const NAV_BTN =
	'week-nav-btn relative inline-flex h-7 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-bold whitespace-nowrap text-ink-2 after:absolute after:inset-x-0 after:-inset-y-2 @max-[18.75rem]:min-w-8 @max-[18.75rem]:after:-inset-x-1.5 enabled:hover:bg-tile enabled:hover:text-ink-1 disabled:cursor-default disabled:opacity-32';

const monthLabel = $derived(store.selectedWeekMonthLabel());
const compactMonthLabel = $derived(
	monthLabel.replace(
		/^(\d{4})년 (\d{1,2})월$/,
		(_, y: string, m: string) => `${y}.${m.padStart(2, '0')}`
	)
);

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
	<div class="@container min-w-0 shrink-0 border-b border-hairline bg-card" data-fb="주간/스크롤 날짜 탐색 바">
		<div class="flex min-h-8 items-center justify-between gap-1 px-3 @max-[18.75rem]:px-1">
			<button type="button" class={NAV_BTN} aria-label="이전 주" onclick={() => store.shiftWeek(-1)}>
				<ChevronLeft size={14} strokeWidth={2.4} aria-hidden="true" />
				<span class="@max-[18.75rem]:sr-only">이전 주</span>
			</button>
			<div class="inline-flex min-w-0 items-center gap-1.5">
				<button
					type="button"
					class="{PILL} tnum bg-tile text-ink-1"
					aria-label="{monthLabel} 전체 달력 열기"
					onclick={() => store.openCalendarSheet()}
				>
					<span class="@max-[20rem]:hidden">{monthLabel}</span>
					<span class="hidden @max-[20rem]:inline">{compactMonthLabel}</span>
					<Calendar size={12} strokeWidth={2.2} aria-hidden="true" />
				</button>
				{#if store.selectedDay !== 'd17' || !store.isAtCurrentWeek()}
					<button
						type="button"
						class="{PILL} bg-accent-soft text-accent"
						onclick={() => store.jumpToToday()}
					>
						오늘
					</button>
				{/if}
			</div>
			<button
				type="button"
				class={NAV_BTN}
				aria-label="다음 주"
				disabled={!store.canShiftNextWeek()}
				onclick={() => store.shiftWeek(1)}
			>
				<span class="@max-[18.75rem]:sr-only">다음 주</span>
				<ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
			</button>
		</div>

		<div
			bind:this={railEl}
			class="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
			role="group"
			aria-label="날짜 선택 (좌우 스와이프)"
			onscroll={handleRailScroll}
		>
			{#each store.weeks as wk (wk.id)}
				<div
					class="grid w-full shrink-0 basis-full snap-start grid-cols-7 gap-1 px-2 pb-2 max-[21.5625rem]:gap-0 max-[21.5625rem]:px-1"
				>
					{#each wk.days as d (d.id)}
						<button
							type="button"
							class="group tnum flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-0.5 text-ink-2 enabled:hover:bg-tile disabled:cursor-default disabled:opacity-30"
							aria-pressed={store.selectedDay === d.id}
							aria-label={d.label}
							disabled={d.future}
							onclick={() => store.selectDay(d.id, wk.idx)}
						>
							<span class="text-xs text-ink-3">{d.w}</span>
							<span
								class="inline-flex size-6.5 items-center justify-center rounded-full text-caption font-bold text-ink-1 group-aria-pressed:bg-day-active-bg group-aria-pressed:text-day-active-fg"
								>{d.n}</span
							>
							<span
								class="size-1.25 rounded-full {DOT_CLASS[d.future ? 'is-off' : store.dayDotClassForId(d.id)]}"
								aria-hidden="true"
							></span>
						</button>
					{/each}
				</div>
			{/each}
		</div>
	</div>
{/if}
