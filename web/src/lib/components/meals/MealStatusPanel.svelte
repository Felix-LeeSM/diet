<script lang="ts">
import { Clock, LoaderCircle, TriangleAlert, XCircle } from '@lucide/svelte';
import type { Meal } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	meal: Meal;
}

let { store, meal }: Props = $props();

let editingDescription = $state(false);
let description = $state('');
let descriptionError = $state('');

const analyzeBlock = $derived(store.analyzeBlockReason());
// W1: 면은 일반 카드, 상태 색은 왼쪽 선·아이콘·배지에만. 예산 보류는 사용자가 할 일이 없어 정보색을 쓴다
const BADGE_WORDS = new Map<Meal['status'], string>([
	['queued', '분석 중'],
	['needs_confirmation', '확인 필요'],
	['failed', '분석 실패'],
	['budget_hold', '한도 대기']
]);
const uploadBlock = $derived(store.uploadBlockReason());
const deleteBlock = $derived(store.traineeOnlyBlockReason('식사 삭제'));
const describeBlock = $derived(store.traineeOnlyBlockReason('설명 수정'));

// 할 수 없는 동작도 보이게 두고, 누르면 이유를 알린다
function guarded(block: string | null, action: () => void): void {
	if (block) {
		store.showBlocked(block);
		return;
	}
	action();
}

function openDescriptionEditor(): void {
	description = meal.title;
	descriptionError = '';
	editingDescription = true;
}

function submitDescription(): void {
	if (!description.trim()) {
		descriptionError = '무엇을 먹었는지 한 줄로 적어 주세요.';
		return;
	}
	if (store.reanalyzeWithDescription(description)) {
		editingDescription = false;
	}
}
</script>

{#snippet deleteButton()}
	<button
		type="button"
		class="t-mini-btn state-btn"
		aria-disabled={deleteBlock ? 'true' : undefined}
		onclick={() => guarded(deleteBlock, () => (store.sheet = 'mealActions'))}
	>
		삭제
	</button>
{/snippet}

<section
	class="state-panel is-{meal.status}"
	aria-labelledby="meal-state-title"
	data-meal-state={meal.status}
	data-fb="식사 상세 · 분석 상태"
>
	<span class="alert-badge">
		{#if meal.status === 'needs_confirmation'}
			<TriangleAlert size={12} strokeWidth={2.4} aria-hidden="true" />
		{:else if meal.status === 'failed'}
			<XCircle size={12} strokeWidth={2.4} aria-hidden="true" />
		{:else if meal.status === 'budget_hold'}
			<Clock size={12} strokeWidth={2.4} aria-hidden="true" />
		{:else}
			<LoaderCircle size={12} strokeWidth={2.4} aria-hidden="true" />
		{/if}
		{BADGE_WORDS.get(meal.status)}
	</span>
	{#if meal.status === 'queued'}
		<h2 id="meal-state-title" class="state-title">
			<span class="pulse-dot" aria-hidden="true"></span>{meal.label} 분석 중
		</h2>
		<p class="state-text" role="status">보통 15분 안에 끝나요. 그동안 장소·음주와 댓글은 남길 수 있어요.</p>
	{:else if meal.status === 'needs_confirmation'}
		<h2 id="meal-state-title" class="state-title">음식 사진이 맞나요?</h2>
		<p class="state-text" role="status">음식으로 보기 어려운 사진이라 확인이 필요해요. 맞으면 바로 계산해요.</p>
		<div class="state-actions">
			<button
				type="button"
				class="soft-cta"
				aria-disabled={analyzeBlock ? 'true' : undefined}
				onclick={() => guarded(analyzeBlock, () => store.confirmMeal(meal.key))}
			>
				음식 맞아요
			</button>
			<button
				type="button"
				class="t-mini-btn state-btn"
				aria-disabled={uploadBlock ? 'true' : undefined}
				onclick={() => guarded(uploadBlock, () => store.openUploadFor(meal.key))}
			>
				다시 올리기
			</button>
			{@render deleteButton()}
		</div>
	{:else if meal.status === 'failed'}
		<h2 id="meal-state-title" class="state-title">{meal.label} 분석에 실패했어요</h2>
		<p class="state-text" role="status">
			잠시 연결이 불안정해 계산하지 못했어요. 다시 시도하거나 설명을 고쳐 다시 분석할 수 있어요.
		</p>
		{#if editingDescription}
			<form
				class="describe-form"
				onsubmit={(event) => {
					event.preventDefault();
					submitDescription();
				}}
			>
				<label for="failed-description" class="card-sub">음식 설명</label>
				<input
					id="failed-description"
					type="text"
					class="m-input"
					maxlength="500"
					bind:value={description}
					oninput={() => (descriptionError = '')}
				/>
				{#if descriptionError}
					<p class="field-error" role="alert">{descriptionError}</p>
				{/if}
				<div class="state-actions">
					<button type="submit" class="soft-cta">다시 분석</button>
					<button type="button" class="t-mini-btn state-btn" onclick={() => (editingDescription = false)}>
						취소
					</button>
				</div>
			</form>
		{:else}
			<div class="state-actions">
				<button
					type="button"
					class="soft-cta"
					aria-disabled={analyzeBlock ? 'true' : undefined}
					onclick={() => guarded(analyzeBlock, () => store.retryMeal(meal.key))}
				>
					다시 시도
				</button>
				<button
					type="button"
					class="t-mini-btn state-btn"
					aria-disabled={describeBlock ? 'true' : undefined}
					onclick={() => guarded(describeBlock, openDescriptionEditor)}
				>
					설명 고쳐서 다시 분석
				</button>
				{@render deleteButton()}
			</div>
		{/if}
	{:else if meal.status === 'budget_hold'}
		<h2 id="meal-state-title" class="state-title">{meal.label} · 이번 달 분석 한도 도달</h2>
		<p class="state-text" role="status">
			이번 달 자동 분석 한도에 도달해 다음 달 1일부터 자동으로 이어서 계산됩니다.
		</p>
	{/if}
</section>

<style>
	.state-panel {
		--mark: var(--ink-3);
		--mark-bg: var(--tile);
		display: grid;
		gap: 8px;
		padding: 12px 12px 12px 15px;
		border-radius: 12px;
		background: var(--card);
		color: var(--ink-2);
		box-shadow:
			inset 3px 0 0 var(--mark),
			inset 0 0 0 1px var(--hairline);
	}
	.state-panel.is-needs_confirmation {
		--mark: var(--confirm-ink);
		--mark-bg: var(--confirm-bg);
	}
	.state-panel.is-failed {
		--mark: var(--error-ink);
		--mark-bg: var(--error-bg);
	}
	.state-panel.is-budget_hold {
		--mark: var(--info-ink);
		--mark-bg: var(--info-bg);
	}
	.state-title {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 0.9375rem;
		font-weight: 800;
		color: var(--ink-1);
		overflow-wrap: anywhere;
	}
	.state-text {
		margin: 0;
		font-size: 0.8125rem;
		overflow-wrap: anywhere;
		word-break: keep-all;
	}
	.state-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.state-btn {
		min-height: 44px;
		padding: 0 14px;
	}
	.describe-form {
		display: grid;
		gap: 6px;
	}
	.field-error {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--error-ink);
	}
</style>
