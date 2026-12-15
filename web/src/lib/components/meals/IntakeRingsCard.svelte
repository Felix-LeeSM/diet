<script lang="ts">
import { formatNum, ringDash } from '#lib/domain/meals.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<section class="w-card" aria-label="오늘 섭취 목표 링" data-fb="P1 · 오늘 섭취 요약 카드 (4링)">
	<div class="kcal-hero-row tnum">
		<div>
			<span class="kcal-big">{formatNum(store.todayKcal())}</span>
			<span class="kcal-goal"> / {formatNum(store.targets.kcal)} kcal</span>
		</div>
		<span class="card-sub">
			남은 {formatNum(Math.max(0, store.targets.kcal - store.todayKcal()))} kcal
		</span>
	</div>
	<div class="rings-grid tnum">
		<div class="ring-cell">
			<div class="ring-wrap">
				<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
					<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
					<circle
						cx="26"
						cy="26"
						r="21"
						fill="none"
						stroke="var(--accent)"
						stroke-width="5"
						stroke-linecap="round"
						stroke-dasharray={ringDash(store.todayKcal() / store.targets.kcal)}
						transform="rotate(-90 26 26)"
					/>
				</svg>
				<span class="ring-pct">
					{Math.round((store.todayKcal() / store.targets.kcal) * 100)}%
				</span>
			</div>
			<span class="ring-name">열량</span>
		</div>
		<div class="ring-cell">
			<div class="ring-wrap">
				<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
					<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
					<circle
						cx="26"
						cy="26"
						r="21"
						fill="none"
						stroke="var(--macro-carb)"
						stroke-width="5"
						stroke-linecap="round"
						stroke-dasharray={ringDash(store.todayCarb() / store.targets.carb)}
						transform="rotate(-90 26 26)"
					/>
				</svg>
				<span class="ring-pct">
					{Math.round((store.todayCarb() / store.targets.carb) * 100)}%
				</span>
			</div>
			<span class="ring-name">탄수 {store.todayCarb()}g</span>
		</div>
		<div class="ring-cell">
			<div class="ring-wrap">
				<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
					<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
					<circle
						cx="26"
						cy="26"
						r="21"
						fill="none"
						stroke="var(--macro-prot)"
						stroke-width="5"
						stroke-linecap="round"
						stroke-dasharray={ringDash(store.todayProt() / store.targets.protein)}
						transform="rotate(-90 26 26)"
					/>
				</svg>
				<span class="ring-pct">
					{Math.round((store.todayProt() / store.targets.protein) * 100)}%
				</span>
			</div>
			<span class="ring-name">단백 {store.todayProt()}g</span>
		</div>
		<div class="ring-cell">
			<div class="ring-wrap">
				<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
					<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
					<circle
						cx="26"
						cy="26"
						r="21"
						fill="none"
						stroke="var(--macro-fat)"
						stroke-width="5"
						stroke-linecap="round"
						stroke-dasharray={ringDash(store.todayFat() / store.targets.fat)}
						transform="rotate(-90 26 26)"
					/>
				</svg>
				<span class="ring-pct">
					{Math.round((store.todayFat() / store.targets.fat) * 100)}%
				</span>
			</div>
			<span class="ring-name">지방 {store.todayFat()}g</span>
		</div>
	</div>
</section>

<style>
	.rings-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 6px;
	}
	@media (max-width: 330px) {
		.rings-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.ring-cell {
		display: grid;
		justify-items: center;
		gap: 4px;
		text-align: center;
		min-width: 0;
	}
	.ring-wrap {
		position: relative;
		width: 52px;
		height: 52px;
	}
	.ring-pct {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-1);
	}
	.ring-name {
		font-size: 0.75rem;
		color: var(--ink-2);
	}
</style>
