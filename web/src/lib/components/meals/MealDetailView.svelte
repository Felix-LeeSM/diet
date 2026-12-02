<script lang="ts">
import { ChevronRight } from '@lucide/svelte';
import { formatNum, hasMealPhoto, mealKcal, mealProt } from '#lib/domain/meals.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const meal = $derived(store.activeDetailMeal());
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
	<section class="w-card" data-fb="식사 상세 · 사진 및 영양 비율">
		{#if hasMealPhoto(meal)}
			<img class="detail-photo" src={meal.img} alt="{meal.label} 사진" />
		{:else}
			<div style="background:var(--tile);border-radius:12px;padding:12px;display:grid;gap:4px">
				<span class="card-sub" style="font-size:0.75rem">사진 없음 · 설명으로 분석됨</span>
				<strong class="wrap" style="font-size:0.9375rem">{meal.title}</strong>
			</div>
		{/if}
		<div class="kcal-hero-row tnum">
			<div>
				<span class="kcal-big">{formatNum(mealKcal(meal, store.items))}</span>
				<span class="kcal-goal"> kcal · 점수 {meal.score}/4</span>
			</div>
			<span class="card-sub">{meal.tags}</span>
		</div>
		<div class="ratio-bar" aria-label="탄단지 비율">
			<div style="width:45%;background:var(--macro-carb)"></div>
			<div style="width:32%;background:var(--macro-prot)"></div>
			<div style="width:23%;background:var(--macro-fat)"></div>
		</div>
		<div class="ratio-legend tnum">
			<span class="legend-item">
				<span class="legend-dot" style="background:var(--macro-carb)"></span>탄 {meal.carb}g
			</span>
			<span class="legend-item">
				<span class="legend-dot" style="background:var(--macro-prot)"></span>
				단 {mealProt(meal, store.items)}g
			</span>
			<span class="legend-item">
				<span class="legend-dot" style="background:var(--macro-fat)"></span>지 {meal.fat}g
			</span>
		</div>
	</section>

	<section class="w-card" aria-label="음식별 양 정정" data-fb="식사 상세 · 음식 목록 및 양 정정">
		<div class="card-head">
			<h2 class="card-title">
				음식 목록
				{#if store.canTraineeEdit()}
					<span class="card-sub">(눌러서 양 정정)</span>
				{/if}
			</h2>
			{#if store.canTraineeEdit()}
				<button
					type="button"
					class="t-mini-btn soft"
					onclick={() => {
						store.sheet = 'addItem';
					}}
				>
					+ 추가
				</button>
			{/if}
		</div>
		<div>
			{#each store.items as item (item.id)}
				<button
					type="button"
					class="food-edit-row"
					disabled={!store.canTraineeEdit()}
					onclick={() => store.openGramsEditor(item)}
				>
					<div class="wrap" style="flex:1 1 auto">
						<div class="wrap" style="font-weight:700;font-size:0.9375rem">{item.name}</div>
						<div class="card-sub tnum">
							{Math.round(item.g * item.kcalPerG)} kcal{item.aiG
								? ` · 처음 계산 ${item.aiG}g`
								: ' · 직접 추가'}
						</div>
					</div>
					<div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
						<strong class="tnum" style="font-size:0.9375rem">{item.g}g</strong>
						{#if store.canTraineeEdit()}
							<ChevronRight size={16} strokeWidth={2} style="color:var(--ink-3)" aria-hidden="true" />
						{/if}
					</div>
				</button>
			{/each}
		</div>
		{#if store.isEdited() && store.canTraineeEdit()}
			<div style="display:flex;justify-content:space-between;align-items:center;padding-top:4px">
				<span class="card-sub tnum">원래 계산 값: 620 kcal</span>
				<button type="button" class="t-mini-btn" onclick={() => store.resetAi()}>원래 값 복원</button>
			</div>
		{/if}
	</section>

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
</div>

<style>
	.detail-photo {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		border-radius: 12px;
		background: var(--tile);
	}
</style>
