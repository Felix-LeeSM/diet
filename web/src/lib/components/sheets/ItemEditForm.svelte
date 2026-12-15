<script lang="ts">
import { untrack } from 'svelte';
import { itemNutrition, setItemGrams, setItemKcal } from '#lib/domain/meals.ts';
import type { MealItem } from '#lib/domain/types.ts';

interface Props {
	item: MealItem;
	onSave: (grams: number, kcal: number | null) => void;
}

let { item, onSave }: Props = $props();

// 시트가 열릴 때의 값으로 입력을 시작한다 ({#key item.id} 로 다시 만든다)
const initial = untrack(() => itemNutrition(item));
let gramsText = $state(untrack(() => String(item.g)));
let kcalText = $state(String(initial.kcal));
let kcalTouched = $state(false);
let error = $state('');

function parse(text: string): number {
	const trimmed = text.trim().replace(',', '.');
	return trimmed === '' ? Number.NaN : Number(trimmed);
}

const grams = $derived(parse(gramsText));
// kcal 을 손대기 전에는 g 에 맞춰 kcal 칸을 다시 계산해 보여준다
const shownKcal = $derived(
	kcalTouched ? kcalText : grams > 0 ? String(Math.round(grams * item.kcalPerG)) : ''
);
const preview = $derived.by(() => {
	const kcal = parse(shownKcal);
	if (!(grams > 0) || !(kcal >= 0)) {
		return null;
	}
	const resized = setItemGrams(item, grams);
	return itemNutrition(kcalTouched ? setItemKcal(resized, kcal) : resized);
});

function save(): void {
	if (!(grams > 0)) {
		error = '중량은 0보다 큰 숫자로 적어 주세요.';
		return;
	}
	const kcal = parse(shownKcal);
	if (kcalTouched && !(kcal >= 0)) {
		error = '열량은 0 이상 숫자로 적어 주세요.';
		return;
	}
	error = '';
	onSave(grams, kcalTouched ? kcal : null);
}
</script>

<!-- 저장 버튼은 시트 아래 고정 영역에 있고 form="item-edit-form" 으로 이 폼을 제출한다 -->
<form
	id="item-edit-form"
	class="edit-form"
	novalidate
	onsubmit={(event) => {
		event.preventDefault();
		save();
	}}
>
	<p class="card-sub tnum wrap">
		처음 계산: {item.aiG ? `${item.aiG}g` : '직접 추가한 음식'} · 지금 {initial.kcal} kcal{item.kcalEdited ? ' (직접 수정)' : ''}
	</p>
	<div class="fields">
		<div class="field">
			<label for="edit-item-grams">중량 (g)</label>
			<div class="unit-input">
				<input
					id="edit-item-grams"
					class="m-input tnum"
					type="text"
					inputmode="decimal"
					autocomplete="off"
					aria-invalid={error.startsWith('중량')}
					aria-describedby={error ? 'edit-item-error' : undefined}
					bind:value={gramsText}
					oninput={() => (error = '')}
				/>
				<span class="unit" aria-hidden="true">g</span>
			</div>
		</div>
		<div class="field">
			<label for="edit-item-kcal">열량 (kcal)</label>
			<div class="unit-input">
				<input
					id="edit-item-kcal"
					class="m-input tnum"
					type="text"
					inputmode="decimal"
					autocomplete="off"
					aria-invalid={error.startsWith('열량')}
					aria-describedby={error ? 'edit-item-error' : 'edit-item-kcal-hint'}
					value={shownKcal}
					oninput={(event) => {
						kcalTouched = true;
						kcalText = event.currentTarget.value;
						error = '';
					}}
				/>
				<span class="unit" aria-hidden="true">kcal</span>
			</div>
		</div>
	</div>
	<p id="edit-item-kcal-hint" class="hint wrap">
		g 을 고치면 열량·탄단지가 비례해서 바뀌어요. 열량을 직접 고치면 탄단지도 같은 비율로 맞춰요.
	</p>
	{#if preview}
		<p class="preview tnum" aria-live="polite">
			저장하면 {preview.kcal} kcal · 탄 {preview.carb}g · 단 {preview.protein}g · 지 {preview.fat}g
		</p>
	{/if}
	{#if error}
		<p id="edit-item-error" class="error wrap" role="alert">{error}</p>
	{/if}
</form>

<style>
	.edit-form {
		display: grid;
		gap: 10px;
		min-width: 0;
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(8.5em, 1fr));
		gap: 10px;
	}
	.field {
		display: grid;
		gap: 4px;
		min-width: 0;
	}
	.field label {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-2);
	}
	.unit-input {
		position: relative;
		min-width: 0;
	}
	.unit-input input {
		width: 100%;
		min-height: 44px;
		padding-right: 3.25em;
	}
	.unit {
		position: absolute;
		right: 12px;
		top: 50%;
		transform: translateY(-50%);
		font-size: 0.8125rem;
		color: var(--ink-3);
		pointer-events: none;
	}
	.hint {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ink-3);
		word-break: keep-all;
	}
	.preview {
		margin: 0;
		font-size: 0.8125rem;
		font-weight: 700;
		color: var(--ink-1);
		overflow-wrap: anywhere;
	}
	.error {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--error-ink);
	}
</style>
