<script lang="ts">
import { TriangleAlert, XCircle } from '@lucide/svelte';
import { formatNum, mealKcal } from '#lib/domain/meals.ts';
import { foodTagsLabel } from '#lib/domain/reports.ts';
import type { Meal } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	meal: Meal;
}

let { store, meal }: Props = $props();

const uploadBlock = $derived(store.uploadBlockReason());
const analyzeBlock = $derived(store.analyzeBlockReason());

// 모든 상태가 제목 한 줄 + 보조 한 줄 + 버튼 하나로 같은 높이를 차지한다
const lines = $derived.by((): { title: string; sub: string } => {
	switch (meal.status) {
		case 'analyzed':
			return {
				title: `${meal.label} · ${meal.title}`,
				sub: `${meal.time} · ${formatNum(mealKcal(meal, store.items))} kcal · ${foodTagsLabel(meal.foodTags)}`
			};
		case 'queued':
			return { title: `${meal.label} 분석 중`, sub: `${meal.time} · 보통 15분 안에 끝나요` };
		case 'needs_confirmation':
			return { title: `${meal.label} 사진 확인이 필요해요`, sub: `${meal.time} · ${meal.title}` };
		case 'failed':
			return { title: `${meal.label} 분석에 실패했어요`, sub: `${meal.time} · ${meal.title}` };
		case 'budget_hold':
			return { title: `${meal.label} · 한도 도달 대기`, sub: '다음 달 1일부터 자동으로 계산돼요' };
		default:
			return {
				title: `${meal.label} 기록 없음`,
				sub: uploadBlock ? '이 날은 새로 기록할 수 없어요' : '사진이나 설명으로 기록해요'
			};
	}
});

const detailLabel = $derived(
	store.role === 'trainer' || !store.canEditDay() ? '상세 · 댓글' : '상세 · 정정'
);

function guarded(block: string | null, action: () => void): void {
	if (block) {
		store.showBlocked(block);
		return;
	}
	action();
}
</script>

<div class="sel-meal is-{meal.status}" data-selected-meal={meal.key}>
	{#snippet textLines()}
		<strong class="sel-title">
			{#if meal.status === 'needs_confirmation'}
				<TriangleAlert size={14} strokeWidth={2.4} class="sel-icon" aria-hidden="true" />
			{:else if meal.status === 'failed'}
				<XCircle size={14} strokeWidth={2.4} class="sel-icon" aria-hidden="true" />
			{:else if meal.status === 'queued'}
				<span class="pulse-dot" aria-hidden="true"></span>
			{/if}
			<span class="trunc" title={lines.title}>{lines.title}</span>
		</strong>
		<span class="sel-sub trunc tnum" title={lines.sub}>{lines.sub}</span>
	{/snippet}
	{#if meal.status === 'empty'}
		<div class="sel-text">{@render textLines()}</div>
	{:else}
		<button
			type="button"
			class="sel-text is-link"
			aria-label="{meal.label} 상세 보기"
			onclick={() => store.openMealDetail(meal.key)}
		>
			{@render textLines()}
		</button>
	{/if}
	{#if meal.status === 'needs_confirmation'}
		<button
			type="button"
			class="t-mini-btn soft sel-btn"
			data-meal-cue={meal.key}
			aria-label="{meal.label} 사진 확인하기"
			onclick={() => store.openMealDetail(meal.key)}
		>
			확인
		</button>
	{:else if meal.status === 'failed'}
		<button
			type="button"
			class="t-mini-btn err sel-btn"
			data-meal-cue={meal.key}
			aria-label="{meal.label} 분석 다시 시도"
			aria-disabled={analyzeBlock ? 'true' : undefined}
			onclick={() => guarded(analyzeBlock, () => store.retryMeal(meal.key))}
		>
			다시 시도
		</button>
	{:else if meal.status === 'empty'}
		<button
			type="button"
			class="t-mini-btn soft sel-btn"
			aria-label="{meal.label} 기록하기"
			aria-disabled={uploadBlock ? 'true' : undefined}
			onclick={() => guarded(uploadBlock, () => store.openUploadFor(meal.key))}
		>
			기록하기
		</button>
	{:else if meal.status === 'analyzed'}
		<button type="button" class="t-mini-btn soft sel-btn" onclick={() => store.openMealDetail(meal.key)}>
			{detailLabel}
		</button>
	{/if}
</div>

<style>
	/* 상태가 바뀌어도 높이가 같도록 두 줄 높이를 rem 으로 고정한다(글자를 키우면 모든 상태가 함께 커진다) */
	.sel-meal {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		min-height: max(44px, 2.75rem);
		min-width: 0;
	}
	.sel-text {
		grid-column: 1;
		display: grid;
		grid-template-rows: 1.375rem 1.125rem;
		align-content: center;
		min-width: 0;
	}
	.sel-text.is-link {
		width: 100%;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: transparent;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.sel-text.is-link:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		border-radius: 6px;
	}
	.sel-title {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
		font-size: 0.9375rem;
		font-weight: 800;
		line-height: 1.375rem;
		color: var(--ink-1);
	}
	.sel-title :global(.sel-icon) {
		flex-shrink: 0;
	}
	.is-needs_confirmation .sel-title :global(.sel-icon) {
		color: var(--confirm-ink);
	}
	.is-failed .sel-title :global(.sel-icon) {
		color: var(--error-ink);
	}
	.sel-sub {
		display: block;
		min-width: 0;
		font-size: 0.75rem;
		line-height: 1.125rem;
		color: var(--ink-3);
	}
	.sel-btn {
		min-height: 44px;
		padding: 0 14px;
		white-space: nowrap;
	}
</style>
