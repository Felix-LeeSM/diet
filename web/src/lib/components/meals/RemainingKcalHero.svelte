<script lang="ts">
import { formatNum } from '#lib/domain/meals.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	/** goal: 먹은 양 + '목표 Ng' (P9) · progress: 먹은/목표 g + 영양소별 진행 막대 (P3·P7·P11) */
	macros: 'goal' | 'progress';
	/** 의견 보내기에서 고를 카드 이름 */
	fb: string;
}

let { store, macros, fb }: Props = $props();

const remainKcal = $derived(store.targets.kcal - store.todayKcal());
const macroRows = $derived([
	{
		key: 'carb',
		name: '탄수화물',
		eaten: store.todayCarb(),
		target: store.targets.carb,
		color: 'var(--macro-carb)'
	},
	{
		key: 'prot',
		name: '단백질',
		eaten: store.todayProt(),
		target: store.targets.protein,
		color: 'var(--macro-prot)'
	},
	{
		key: 'fat',
		name: '지방',
		eaten: store.todayFat(),
		target: store.targets.fat,
		color: 'var(--macro-fat)'
	}
]);

function goalPct(eaten: number, target: number): number {
	return target > 0 ? Math.min(100, Math.round((eaten / target) * 100)) : 0;
}
</script>

<section class="w-card toss-hero" aria-label="오늘 남은 섭취량" data-fb={fb}>
	<h2 class="toss-headline tnum wrap">
		{#if remainKcal >= 0}
			오늘 <span style="color:var(--accent)">{formatNum(remainKcal)} kcal</span><br />더 먹을 수 있어요
		{:else}
			목표보다 <span style="color:var(--accent)">{formatNum(-remainKcal)} kcal</span><br />여유 있게 먹었어요
		{/if}
	</h2>
	<div
		class="ratio-bar"
		style="height:8px"
		role="img"
		aria-label="탄수화물 {store.macroPct('carb')}%, 단백질 {store.macroPct('prot')}%, 지방 {store.macroPct('fat')}%"
	>
		{#if store.todayKcal() > 0}
			<div style="width:{store.macroPct('carb')}%;background:var(--macro-carb)"></div>
			<div style="width:{store.macroPct('prot')}%;background:var(--macro-prot)"></div>
			<div style="width:{store.macroPct('fat')}%;background:var(--macro-fat)"></div>
		{/if}
	</div>
	<div class="toss-macros tnum" class:is-progress={macros === 'progress'}>
		{#each macroRows as row (row.key)}
			<div class="toss-macro" data-macro={row.key}>
				<span class="toss-macro-k">
					<span class="legend-dot" style="background:{row.color}" aria-hidden="true"></span>{row.name}
				</span>
				{#if macros === 'goal'}
					<strong class="toss-macro-v">{row.eaten}<span class="toss-unit">g</span></strong>
					<span class="card-sub">목표 {row.target}g</span>
				{:else}
					<strong class="toss-macro-v">{row.eaten}<span class="toss-unit">/{row.target}g</span></strong>
					<span
						class="macro-meter"
						role="img"
						aria-label="{row.name} 목표의 {goalPct(row.eaten, row.target)}%"
					>
						<span style="width:{goalPct(row.eaten, row.target)}%;background:{row.color}"></span>
					</span>
				{/if}
			</div>
		{/each}
	</div>
</section>

<style>
	.toss-hero {
		padding: 20px;
		gap: 14px;
	}
	.toss-headline {
		margin: 0;
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.3;
		letter-spacing: -0.03em;
		color: var(--ink-1);
	}
	.toss-macros {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	/* 큰 글자·좁은 폭에서는 3칸이 2칸+1칸으로 내려간다 */
	.toss-macros.is-progress {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 84px), 1fr));
		gap: 10px 12px;
	}
	.toss-macro {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.toss-macro-k {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.8125rem;
		color: var(--ink-2);
		overflow-wrap: anywhere;
	}
	.toss-macro-v {
		font-size: 1.0625rem;
		color: var(--ink-1);
		overflow-wrap: anywhere;
	}
	.toss-unit {
		margin-left: 2px;
		font-size: 0.75rem;
		font-weight: 400;
		color: var(--ink-3);
	}
	.is-progress .toss-unit {
		margin-left: 0;
	}
	.macro-meter {
		display: block;
		height: 4px;
		margin-top: 4px;
		border-radius: 2px;
		background: var(--tile);
		overflow: hidden;
	}
	.macro-meter > span {
		display: block;
		height: 100%;
		border-radius: 2px;
	}
</style>
