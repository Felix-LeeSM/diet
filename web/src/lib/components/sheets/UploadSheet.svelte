<script lang="ts">
import { photoLimit } from '#lib/domain/meals.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import BottomSheet from './BottomSheet.svelte';
import UploadExtraFields from './UploadExtraFields.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const meal = $derived(store.uploadMealObj());
const maxPhotos = $derived(photoLimit(store.uploadSlot));
const photoCount = $derived(store.uploadPhotos.length);
let fileInput = $state<HTMLInputElement>();
const extraVariant = $derived(store.sel.uploadExtra);
</script>

<BottomSheet
	open={store.sheet === 'upload'}
	title="{meal.label} 기록하기"
	onClose={() => store.closeSheet()}
>
	{#snippet actions()}
		<button
			type="button"
			class="t-mini-btn"
			style="min-height:44px;height:auto;padding:8px 12px"
			onclick={() => store.submitUpload('queued')}
		>
			분석 요청 (~15분)
		</button>
		<button type="button" class="soft-cta" onclick={() => store.submitUpload('analyzed')}>
			올리고 바로 결과 보기
		</button>
	{/snippet}

	<div class="photo-box">
		<div class="photo-head">
			<div style="min-width:0">
				<strong style="font-size:0.8125rem;display:block">
					{photoCount > 0 ? `사진 ${photoCount}장 / 최대 ${maxPhotos}장` : '사진 (선택)'}
				</strong>
				<span class="card-sub wrap" style="font-size:0.75rem">
					{photoCount > 0
						? `${store.uploadSlot === 'snack' ? '간식' : '식사'}는 최대 ${maxPhotos}장까지 첨부 가능`
						: '첨부하지 않으면 설명만으로 분석해요.'}
				</span>
			</div>
			{#if photoCount < maxPhotos}
				<button type="button" class="t-mini-btn soft" style="flex-shrink:0" onclick={() => fileInput?.click()}>
					{photoCount === 0 ? '사진 첨부' : '+ 사진 추가'}
				</button>
			{/if}
		</div>
		<input
			bind:this={fileInput}
			type="file"
			accept="image/*"
			multiple
			hidden
			aria-label="사진 고르기"
			onchange={(event) => {
				const input = event.currentTarget;
				store.addUploadFiles(Array.from(input.files ?? []));
				// 같은 사진을 다시 골라도 change 가 일어나도록 비운다
				input.value = '';
			}}
		/>
		<p class="wrap photo-notice" role="status">{store.uploadPhotoNotice}</p>
		{#if photoCount > 0}
			<ul class="photo-thumbs" aria-label="담은 사진">
				{#each store.uploadPhotos as photo, i (photo.id)}
					<li class="photo-thumb">
						<img src={photo.url} alt="사진 {i + 1}" />
						<button
							type="button"
							class="photo-remove"
							aria-label="사진 {i + 1} 지우기"
							onclick={() => store.removeUploadPhoto(photo.id)}
						>
							<span aria-hidden="true">×</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	<div>
		<label for="upload-note" class="card-sub" style="display:block;margin-bottom:4px">
			{photoCount > 0 ? '설명 (선택)' : '음식 설명 (사진 없으면 필수)'}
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

	<UploadExtraFields {store} variant={extraVariant} />
</BottomSheet>

<style>
	.photo-box {
		background: var(--tile);
		border-radius: 12px;
		padding: 10px 12px;
		display: grid;
		gap: 10px;
	}
	.photo-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		flex-wrap: wrap;
	}
	.photo-notice {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-2);
	}
	.photo-notice:empty {
		display: none;
	}
	.photo-thumbs {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	.photo-thumb {
		position: relative;
		aspect-ratio: 1 / 1;
		border-radius: 8px;
		overflow: hidden;
		background: var(--card);
	}
	.photo-thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	/* 보이는 원은 작게, 누르는 영역은 44px */
	.photo-remove {
		position: absolute;
		top: -6px;
		right: -6px;
		width: 44px;
		height: 44px;
		display: flex;
		align-items: flex-start;
		justify-content: flex-end;
		padding: 10px;
		border: 0;
		background: transparent;
		cursor: pointer;
	}
	.photo-remove span {
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: rgba(16, 18, 20, 0.72);
		color: #ffffff;
		font-size: 0.875rem;
		font-weight: 700;
		line-height: 22px;
		text-align: center;
	}
	.photo-remove:focus-visible {
		outline: none;
	}
	.photo-remove:focus-visible span {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
