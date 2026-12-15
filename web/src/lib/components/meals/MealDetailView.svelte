<script lang="ts">
import { ChevronRight } from '@lucide/svelte';
import { slide } from 'svelte/transition';
import {
	foodListSummary,
	formatNum,
	hasMealPhoto,
	itemNutrition,
	mealKcal,
	mealProt,
	mealStatusLabel,
	sumReadyItems
} from '#lib/domain/meals.ts';
import {
	effectiveAlcohol,
	effectivePlace,
	foodTagsLabel,
	mealContextSummary,
	PLACES
} from '#lib/domain/reports.ts';
import type { MealEditScope } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import { motionDuration } from '#lib/ui/motion.ts';
import PlaceText from '../report/PlaceText.svelte';
import MealEditForm from './MealEditForm.svelte';
import MealPhotoGallery from './MealPhotoGallery.svelte';
import MealStatusPanel from './MealStatusPanel.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const meal = $derived(store.activeDetailMeal());
const place = $derived(effectivePlace(meal));
const alcohol = $derived(effectiveAlcohol(meal));
const variant = $derived(store.sel.detail);
const analyzed = $derived(meal.status === 'analyzed');
// 정정 버튼은 늘 보이고, 할 수 없으면 흐리게 두고 누를 때 이유를 알린다
// 장소·음주는 분석 중에도 고칠 수 있고, 음식 목록·태그는 분석이 끝난 뒤에만 고친다
const block = $derived(store.correctionBlockReason());
const foodBlock = $derived(store.foodEditBlockReason());

function guarded(reason: string | null, action: () => void): void {
	if (reason) {
		store.showBlocked(reason);
		return;
	}
	action();
}
// 아침은 음식 목록 합계를 따르고, 나머지 끼니는 저장된 값을 쓴다
const macros = $derived(
	meal.key === 'breakfast'
		? sumReadyItems(store.items)
		: { kcal: meal.kcal, carb: meal.carb, protein: meal.protein, fat: meal.fat }
);
const SOURCE_WORDS = { user: '사용자 입력', guess: '자동 추정' } as const;
const foodLine = $derived(
	analyzed
		? foodListSummary(store.items)
		: meal.status === 'failed'
			? '분석에 실패해 음식 목록이 없어요'
			: '분석이 끝나면 보여요'
);

// V1: 접힌 줄과 수정 모드. 저장 전에는 아무것도 반영하지 않는다
let ctxOpen = $state(false);
let foodOpen = $state(false);
let ctxEditing = $state(false);
let foodEditing = $state(false);
</script>

{#snippet editActions(scope: MealEditScope, onCancel: () => void)}
	<div class="edit-actions">
		<button type="button" class="t-mini-btn edit-cancel" onclick={onCancel}>취소</button>
		<button type="submit" form="meal-edit-{scope}" class="soft-cta">저장</button>
	</div>
{/snippet}

{#snippet contextReadOnly()}
	<div class="ctx-row">
		<span class="ctx-key">태그</span>
		<ul class="tag-chips" aria-label="음식 태그">
			{#each meal.foodTags as tag (tag)}
				<li class="tag-chip" data-food-tag={tag}>{tag}</li>
			{:else}
				<li class="tag-chip is-etc">기타</li>
			{/each}
		</ul>
	</div>
	<div class="ctx-row" data-meal-place-source={place.source}>
		<span class="ctx-key">장소</span>
		<span class="ctx-val">
			<strong><PlaceText {place} /></strong>
			<span class="src src-{place.source}">{SOURCE_WORDS[place.source]}</span>
		</span>
	</div>
	<div class="ctx-row" data-meal-alcohol-source={alcohol.source}>
		<span class="ctx-key">음주</span>
		<span class="ctx-val">
			<strong>{alcohol.value ? '마심' : '안 마심'}</strong>
			<span class="src src-{alcohol.source}">{SOURCE_WORDS[alcohol.source]}</span>
		</span>
	</div>
{/snippet}

{#snippet foodReadOnly()}
	{#if analyzed}
		<ul class="food-list">
			{#each store.items as item (item.id)}
				{@const n = itemNutrition(item)}
				<li class="food-line">
					<span class="wrap" style="font-weight:700">{item.name}</span>
					<span class="card-sub tnum">
						{#if item.pending}계산 중{:else}{item.g}g · {n.kcal} kcal{#if item.kcalEdited}{' · '}<span class="edited-cue">직접 수정</span>{/if}{/if}
					</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="ctx-note">{foodLine}</p>
	{/if}
{/snippet}

{#snippet comments()}
	<section class="w-card" aria-label="코멘트" data-fb="식사 상세 · 1:1 코멘트 스레드">
		<h2 class="card-title">코멘트 (<span class="tnum">{meal.comments.length}</span>)</h2>
		{#if meal.comments.length === 0}
			<p class="card-sub">아직 코멘트가 없습니다. 첫 의견을 남겨보세요.</p>
		{/if}
		{#each meal.comments as comment (comment.id)}
			<div class="comment-bubble {comment.isTrainer ? 'is-trainer' : ''}">
				<div style="display:flex;justify-content:space-between;gap:8px;min-width:0;font-size:0.75rem">
					<strong class="wrap">{comment.author}</strong>
					<span class="card-sub tnum" style="flex-shrink:0">{comment.time}</span>
				</div>
				<p class="wrap" style="color:var(--ink-2)">{comment.body}</p>
			</div>
		{/each}
		<form
			style="display:flex;flex-wrap:wrap;gap:8px;min-width:0"
			onsubmit={(event) => {
				event.preventDefault();
				store.addComment();
			}}
		>
			<label for="c-input" class="sr-only">댓글 입력</label>
			<input
				id="c-input"
				type="text"
				class="m-input"
				style="flex:1 1 160px;width:0"
				placeholder={store.role === 'trainer' ? '회원에게 피드백 남기기' : '트레이너에게 남길 말'}
				bind:value={store.draft}
			/>
			<button type="submit" class="soft-cta" style="margin-left:auto">보내기</button>
		</form>
	</section>
{/snippet}

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px" data-detail-variant={variant}>
	<section class="w-card" data-fb="식사 상세 · 사진 및 영양 비율">
		{#if hasMealPhoto(meal)}
			<MealPhotoGallery
				photos={meal.photos}
				label={meal.label}
				overlay={analyzed ? '' : mealStatusLabel(meal, store.items)}
			/>
		{:else}
			<div style="background:var(--tile);border-radius:12px;padding:12px;display:grid;gap:4px">
				<span class="card-sub" style="font-size:0.75rem">사진 없음 · 설명으로 분석</span>
				<strong class="wrap" style="font-size:0.9375rem">{meal.title}</strong>
			</div>
		{/if}
		{#if analyzed}
			<div class="kcal-hero-row tnum">
				<div>
					<span class="kcal-big">{formatNum(mealKcal(meal, store.items))}</span>
					<span class="kcal-goal"> kcal</span>
				</div>
				<span class="card-sub wrap" style="text-align:right">{foodTagsLabel(meal.foodTags)}</span>
			</div>
			<div class="ratio-bar" aria-label="탄단지 비율">
				<div style="width:45%;background:var(--macro-carb)"></div>
				<div style="width:32%;background:var(--macro-prot)"></div>
				<div style="width:23%;background:var(--macro-fat)"></div>
			</div>
			<div class="ratio-legend tnum">
				<span class="legend-item">
					<span class="legend-dot" style="background:var(--macro-carb)"></span>탄 {macros.carb}g
				</span>
				<span class="legend-item">
					<span class="legend-dot" style="background:var(--macro-prot)"></span>
					단 {mealProt(meal, store.items)}g
				</span>
				<span class="legend-item">
					<span class="legend-dot" style="background:var(--macro-fat)"></span>지 {macros.fat}g
				</span>
			</div>
		{:else}
			<MealStatusPanel {store} {meal} />
		{/if}
	</section>

	{#if variant === 'V0'}
		<section class="w-card" aria-labelledby="meal-context-title" data-fb="식사 상세 · 장소·음주">
			<div class="card-head">
				<h2 id="meal-context-title" class="card-title">
					태그·장소·음주
					{#if !block}<span class="card-sub">(눌러서 정정)</span>{/if}
				</h2>
			</div>
			<div class="ctx-row">
				<span class="ctx-key">태그</span>
				<ul class="tag-chips" aria-label="음식 태그">
					{#each meal.foodTags as tag (tag)}
						<!-- 칩마다 잠긴 ×를 두면 칩이 붐벼서, 태그를 고칠 수 없을 때는 지우기 버튼을 숨긴다 -->
						<li class="tag-chip {foodBlock ? '' : 'is-removable'}" data-food-tag={tag}>
							<span>{tag}</span>
							{#if !foodBlock}
								<button
									type="button"
									class="tag-remove"
									aria-label="{tag} 태그 지우기"
									onclick={() => store.removeMealTag(meal.key, tag)}
								>
									<span aria-hidden="true">×</span>
								</button>
							{/if}
						</li>
					{:else}
						<li class="tag-chip is-etc">기타</li>
					{/each}
				</ul>
			</div>
			<div class="ctx-row" data-meal-place-source={place.source}>
				<span class="ctx-key">장소</span>
				<span class="ctx-val">
					<strong><PlaceText {place} /></strong>
					<span class="src src-{place.source}" aria-hidden="true">{SOURCE_WORDS[place.source]}</span>
				</span>
			</div>
			<div class="ctx-opts" role="radiogroup" aria-label="장소 정정">
				{#each PLACES as option (option)}
					<button
						type="button"
						role="radio"
						class="ctx-opt"
						aria-checked={place.value === option && place.source === 'user'}
						aria-disabled={block ? 'true' : undefined}
						onclick={() => guarded(block, () => store.setMealPlace(meal.key, option))}
					>
						{option}
					</button>
				{/each}
			</div>
			{#if place.source === 'user' && !block}
				<button type="button" class="text-btn ctx-reset" onclick={() => store.setMealPlace(meal.key, null)}>
					자동 추정으로 되돌리기
				</button>
			{/if}
			<div class="ctx-row" data-meal-alcohol-source={alcohol.source}>
				<span class="ctx-key">음주</span>
				<span class="ctx-val">
					<strong class={alcohol.source === 'guess' ? 'guess-cue' : ''}>
						{alcohol.value ? '마심' : '안 마심'}<span class="sr-only"> ({SOURCE_WORDS[alcohol.source]})</span>
					</strong>
					<span class="src src-{alcohol.source}" aria-hidden="true">{SOURCE_WORDS[alcohol.source]}</span>
				</span>
			</div>
			<div class="ctx-opts" role="radiogroup" aria-label="음주 정정">
				{#each [false, true] as option (option)}
					<button
						type="button"
						role="radio"
						class="ctx-opt"
						aria-checked={alcohol.value === option && alcohol.source === 'user'}
						aria-disabled={block ? 'true' : undefined}
						onclick={() => guarded(block, () => store.setMealAlcohol(meal.key, option))}
					>
						{option ? '마심' : '안 마심'}
					</button>
				{/each}
			</div>
			{#if place.source === 'guess' || alcohol.source === 'guess'}
				<p class="ctx-note"><span class="guess-cue">점선</span>은 사진과 설명으로 자동 추정한 값이에요.</p>
			{/if}
		</section>

		<section class="w-card" aria-label="음식별 양 정정" data-fb="식사 상세 · 음식 목록 및 양 정정">
			<div class="card-head">
				<h2 class="card-title">
					음식 목록
					{#if !foodBlock}
						<span class="card-sub">(눌러서 양 정정)</span>
					{/if}
				</h2>
				<button
					type="button"
					class="t-mini-btn soft"
					aria-disabled={foodBlock ? 'true' : undefined}
					onclick={() => guarded(foodBlock, () => store.openAddFood())}
				>
					+ 추가
				</button>
			</div>
			{#if analyzed}
				<div>
					{#each store.items as item (item.id)}
						{@const n = itemNutrition(item)}
						<button
							type="button"
							class="food-edit-row {item.pending ? 'is-pending' : ''}"
							disabled={item.pending}
							aria-disabled={foodBlock && !item.pending ? 'true' : undefined}
							aria-busy={item.pending}
							onclick={() => guarded(foodBlock, () => store.openGramsEditor(item))}
						>
							<div class="wrap" style="flex:1 1 auto">
								<div class="wrap" style="font-weight:700;font-size:0.9375rem">{item.name}</div>
								<div class="card-sub tnum item-kcal">
									{#if item.pending}
										<span class="calc-dot" aria-hidden="true"></span>계산 중
									{:else}
										{n.kcal} kcal{item.aiG ? ` · 처음 계산 ${item.aiG}g` : ' · 직접 추가'}{#if item.kcalEdited}{' · '}<span class="edited-cue">직접 수정</span>{/if}
									{/if}
								</div>
							</div>
							<div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
								<strong class="tnum" style="font-size:0.9375rem">{item.g}g</strong>
								{#if !foodBlock && !item.pending}
									<ChevronRight size={16} strokeWidth={2} style="color:var(--ink-3)" aria-hidden="true" />
								{/if}
							</div>
						</button>
					{/each}
				</div>
				{#if store.isEdited() && !foodBlock}
					<div style="display:flex;justify-content:space-between;align-items:center;padding-top:4px">
						<span class="card-sub tnum">원래 계산 값: 620 kcal</span>
						<button type="button" class="t-mini-btn" onclick={() => store.resetAi()}>원래 값 복원</button>
					</div>
				{/if}
			{:else}
				<p class="ctx-note">{foodLine}</p>
			{/if}
		</section>

		{@render comments()}
	{:else if variant === 'V1'}
		{@render comments()}

		<section class="w-card fold" data-fb="식사 상세 · 태그·장소·음주 (접이식)">
			<button
				type="button"
				class="fold-head"
				aria-expanded={ctxOpen}
				aria-controls="fold-context"
				onclick={() => (ctxOpen = !ctxOpen)}
			>
				<span class="fold-copy">
					<span class="fold-title">태그·장소·음주</span>
					<span class="fold-sum trunc" title={mealContextSummary(meal)}>{mealContextSummary(meal)}</span>
				</span>
				<span class="caret {ctxOpen ? 'is-open' : ''}" aria-hidden="true">›</span>
			</button>
			{#if ctxOpen}
				<div id="fold-context" class="fold-body" transition:slide={{ duration: motionDuration(200) }}>
					{#if ctxEditing}
						<MealEditForm {store} scope="context" onDone={() => (ctxEditing = false)} />
						{@render editActions('context', () => (ctxEditing = false))}
					{:else}
						{@render contextReadOnly()}
						<button
							type="button"
							class="t-mini-btn soft fold-edit"
							aria-disabled={block ? 'true' : undefined}
							onclick={() => guarded(block, () => (ctxEditing = true))}
						>
							태그·장소·음주 수정
						</button>
					{/if}
				</div>
			{/if}
		</section>

		<section class="w-card fold" data-fb="식사 상세 · 음식 목록 (접이식)">
			<button
				type="button"
				class="fold-head"
				aria-expanded={foodOpen}
				aria-controls="fold-food"
				onclick={() => (foodOpen = !foodOpen)}
			>
				<span class="fold-copy">
					<span class="fold-title">음식 목록</span>
					<span class="fold-sum trunc" title={foodLine}>{foodLine}</span>
				</span>
				<span class="caret {foodOpen ? 'is-open' : ''}" aria-hidden="true">›</span>
			</button>
			{#if foodOpen}
				<div id="fold-food" class="fold-body" transition:slide={{ duration: motionDuration(200) }}>
					{#if foodEditing}
						<MealEditForm {store} scope="food" onDone={() => (foodEditing = false)} />
						{@render editActions('food', () => (foodEditing = false))}
					{:else}
						{@render foodReadOnly()}
						<button
							type="button"
							class="t-mini-btn soft fold-edit"
							aria-disabled={foodBlock ? 'true' : undefined}
							onclick={() => guarded(foodBlock, () => (foodEditing = true))}
						>
							음식 목록 수정
						</button>
					{/if}
				</div>
			{/if}
		</section>
	{:else}
		<section class="w-card" aria-labelledby="meal-info-title" data-fb="식사 상세 · 읽기 전용 정보">
			<div class="card-head">
				<h2 id="meal-info-title" class="card-title">태그·장소·음주</h2>
			</div>
			{@render contextReadOnly()}
			<h2 class="card-title" style="margin-top:4px">음식 목록</h2>
			{@render foodReadOnly()}
			<button
				type="button"
				class="t-mini-btn soft fold-edit"
				aria-disabled={block ? 'true' : undefined}
				onclick={() => store.openMealEditSheet()}
			>
				수정하기
			</button>
		</section>

		{@render comments()}
	{/if}
</div>

<style>
	.edit-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
	.edit-cancel {
		min-height: 44px;
		padding: 0 16px;
	}
	.ctx-row {
		display: grid;
		grid-template-columns: 3em minmax(0, 1fr);
		align-items: baseline;
		gap: 10px;
		font-size: 0.875rem;
	}
	.ctx-key {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-3);
	}
	.ctx-val {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 8px;
		min-width: 0;
		color: var(--ink-1);
	}
	.src {
		font-size: 0.6875rem;
		font-weight: 700;
		padding: 1px 6px;
		border-radius: 6px;
		white-space: nowrap;
	}
	.src-user {
		background: var(--accent-soft);
		color: var(--ink-1);
	}
	.src-guess {
		color: var(--ink-3);
		box-shadow: inset 0 0 0 1px var(--hairline);
	}
	.guess-cue {
		text-decoration: underline dotted;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 3px;
		text-decoration-color: var(--ink-3);
	}
	.ctx-opts {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.ctx-opt {
		min-height: 44px;
		padding: 0 14px;
		border: 0;
		border-radius: 22px;
		background: var(--tile);
		color: var(--ink-2);
		font: inherit;
		font-size: 0.8125rem;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
	}
	.ctx-opt[aria-checked="true"] {
		background: var(--day-active-bg);
		color: var(--day-active-fg);
	}
	.ctx-opt[aria-checked="true"]::before {
		content: "✓";
		margin-right: 4px;
	}
	.edited-cue {
		display: inline-block;
		padding: 0 6px;
		border-radius: 6px;
		box-shadow: inset 0 0 0 1px var(--ink-3);
		color: var(--ink-1);
		font-weight: 700;
	}
	.calc-dot {
		display: inline-block;
		width: 8px;
		height: 8px;
		margin-right: 6px;
		border-radius: 50%;
		border: 1.5px solid var(--ink-3);
		border-right-color: transparent;
		animation: calc-spin 900ms linear infinite;
		vertical-align: -1px;
	}
	@keyframes calc-spin {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.calc-dot {
			animation: none;
		}
	}
	.tag-chips {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		min-width: 0;
	}
	.tag-chip {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		min-height: 32px;
		padding: 0 12px;
		border-radius: 16px;
		background: var(--tile);
		color: var(--ink-1);
		font-size: 0.8125rem;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.tag-chip.is-removable {
		min-height: 44px;
		padding-right: 0;
		border-radius: 22px;
	}
	.tag-chip.is-etc {
		color: var(--ink-3);
	}
	.tag-remove {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--ink-2);
		font-size: 1.125rem;
		line-height: 1;
		cursor: pointer;
	}
	.tag-remove:hover {
		color: var(--ink-1);
	}
	.tag-remove:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -4px;
	}
	.ctx-reset {
		justify-self: start;
	}
	.ctx-note {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ink-3);
		overflow-wrap: anywhere;
		word-break: keep-all;
	}
	.food-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.food-line {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 2px 8px;
		font-size: 0.875rem;
	}
	.fold {
		gap: 0;
		padding-top: 4px;
		padding-bottom: 4px;
	}
	.fold-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		width: 100%;
		min-height: 52px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--ink-1);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.fold-head:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		border-radius: 8px;
	}
	.fold-copy {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.fold-title {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-3);
	}
	.fold-sum {
		font-size: 0.9375rem;
		font-weight: 700;
	}
	.fold-body {
		display: grid;
		gap: 10px;
		padding: 4px 0 12px;
		min-width: 0;
	}
	.fold-edit {
		justify-self: start;
		min-height: 44px;
		padding: 0 14px;
	}
	.caret {
		display: inline-block;
		flex-shrink: 0;
		color: var(--ink-3);
		transform: rotate(90deg);
		transition: transform 180ms ease;
	}
	.caret.is-open {
		transform: rotate(-90deg);
	}
	@media (prefers-reduced-motion: reduce) {
		.caret {
			transition: none;
		}
	}
</style>
