<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import BottomSheet from './BottomSheet.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const meal = $derived(store.uploadMealObj());
const maxPhotos = $derived(store.uploadSlot === 'snack' ? 4 : 2);
</script>

<BottomSheet
	open={store.sheet === 'upload'}
	label="식사 기록하기"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">{meal.label} 기록하기</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>

	<div
		style="background:var(--tile);border-radius:12px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"
	>
		<div style="min-width:0">
			<strong style="font-size:0.8125rem;display:block">
				{store.uploadPhotoCount > 0 ? `사진 ${store.uploadPhotoCount}장 첨부됨` : '사진 (선택)'}
			</strong>
			<span class="card-sub wrap" style="font-size:0.75rem">
				{store.uploadPhotoCount > 0
					? store.uploadSlot === 'snack'
						? '간식은 최대 4장까지 첨부 가능'
						: '식사는 최대 2장까지 첨부 가능'
					: '첨부하지 않으면 설명만으로 분석해요.'}
			</span>
		</div>
		<div style="display:flex;gap:6px;flex-shrink:0">
			{#if store.uploadPhotoCount < maxPhotos}
				<button
					type="button"
					class="t-mini-btn soft"
					onclick={() => {
						store.uploadPhotoCount += 1;
						store.uploadError = '';
					}}
				>
					{store.uploadPhotoCount === 0 ? '사진 첨부' : '+ 추가'}
				</button>
			{/if}
			{#if store.uploadPhotoCount > 0}
				<button
					type="button"
					class="t-mini-btn"
					onclick={() => {
						store.uploadPhotoCount = 0;
					}}
				>
					빼기
				</button>
			{/if}
		</div>
	</div>

	<div>
		<label for="upload-note" class="card-sub" style="display:block;margin-bottom:4px">
			{store.uploadPhotoCount > 0 ? '설명 (선택)' : '음식 설명 (사진 없으면 필수)'}
		</label>
		<input
			id="upload-note"
			type="text"
			class="m-input"
			style="width:100%"
			placeholder="예: 3명이서 나눠 먹음, 밥 반 공기만, 제로콜라, 사진에 없는 계란 1개 추가"
			bind:value={store.uploadDraft}
			oninput={() => {
				store.uploadError = '';
			}}
		/>
		{#if store.uploadError}
			<p class="wrap" style="color:var(--error-ink);font-size:0.75rem;margin-top:4px;font-weight:700">
				{store.uploadError}
			</p>
		{/if}
	</div>

	<div style="display:flex;flex-wrap:wrap;gap:8px">
		<button
			type="button"
			class="t-mini-btn"
			style="flex:1 1 150px;min-height:44px;height:auto;padding:8px 12px"
			onclick={() => store.submitUpload('queued')}
		>
			분석 요청 (~15분)
		</button>
		<button
			type="button"
			class="soft-cta"
			style="flex:1 1 150px"
			onclick={() => store.submitUpload('analyzed')}
		>
			올리고 바로 결과 보기
		</button>
	</div>
</BottomSheet>
