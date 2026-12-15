<script lang="ts">
import { untrack } from 'svelte';
import { itemNutrition } from '#lib/domain/meals.ts';
import { PLACES } from '#lib/domain/reports.ts';
import type { FoodTag, MealEditDraft, MealEditScope, MealPlace } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	scope: MealEditScope;
	onDone: () => void;
}

let { store, scope, onDone }: Props = $props();

// 열 때의 값을 초안으로 잡는다. 저장을 누르기 전에는 식사에 아무것도 반영하지 않는다
const start = untrack(() => {
	const meal = store.activeDetailMeal();
	return {
		foodTags: [...meal.foodTags],
		placeUser: meal.placeUser,
		alcoholUser: meal.alcoholUser,
		items: store.items.filter((item) => !item.pending).map((item) => ({ ...item }))
	};
});

let tags = $state<FoodTag[]>([...start.foodTags]);
let place = $state<MealPlace | null>(start.placeUser);
let alcohol = $state<boolean | null>(start.alcoholUser);
let rows = $state(
	start.items.map((item) => ({ id: item.id, name: item.name, grams: String(item.g), kcal: '' }))
);
let added = $state<{ key: number; name: string; grams: string }[]>([]);
let addSeq = 0;
let error = $state('');

const foodLock = $derived(store.foodEditBlockReason());
const showContext = $derived(scope !== 'food');
const showFood = $derived(scope !== 'context');

function addRow(): void {
	addSeq += 1;
	added = [...added, { key: addSeq, name: '', grams: '' }];
}

function buildDraft(): MealEditDraft | string {
	const items: MealEditDraft['items'] = [];
	for (const row of rows) {
		const original = start.items.find((item) => item.id === row.id);
		const grams = Number(row.grams);
		if (!original || !(grams > 0)) {
			return `${row.name} 중량은 0보다 큰 숫자로 적어 주세요.`;
		}
		const kcalText = row.kcal.trim();
		const kcal = kcalText === '' ? null : Number(kcalText);
		if (kcal !== null && !(kcal >= 0)) {
			return `${row.name} 열량은 0 이상 숫자로 적어 주세요.`;
		}
		if (grams !== original.g || kcal !== null) {
			items.push({ id: row.id, grams, kcal });
		}
	}
	const newFoods = added.map((row) => ({ name: row.name.trim(), grams: Number(row.grams) }));
	if (newFoods.some((food) => !food.name || !(food.grams > 0))) {
		return '추가할 음식마다 이름과 0보다 큰 중량(g)을 적어 주세요.';
	}
	return { foodTags: tags, placeUser: place, alcoholUser: alcohol, items, added: newFoods };
}

function save(): void {
	const draft = buildDraft();
	if (typeof draft === 'string') {
		error = draft;
		return;
	}
	if (store.saveMealEdit(draft, scope)) {
		onDone();
	}
}
</script>

<!-- 취소·저장 버튼은 여는 쪽이 그린다(시트는 아래 고정, 접이식은 폼 바로 아래). 저장은 form="meal-edit-{scope}" -->
<form
	id="meal-edit-{scope}"
	class="edit-form"
	data-meal-edit={scope}
	onsubmit={(event) => {
		event.preventDefault();
		save();
	}}
>
	{#if showContext}
		<fieldset class="group">
			<legend class="group-title">음식 태그</legend>
			{#if foodLock}
				<p class="note">{foodLock}</p>
			{/if}
			<ul class="chips" aria-label="음식 태그">
				{#each tags as tag (tag)}
					<li class="chip">
						<span>{tag}</span>
						{#if !foodLock}
							<button
								type="button"
								class="chip-x"
								aria-label="{tag} 태그 지우기"
								onclick={() => (tags = tags.filter((t) => t !== tag))}
							>
								<span aria-hidden="true">×</span>
							</button>
						{/if}
					</li>
				{:else}
					<li class="chip is-etc">기타</li>
				{/each}
			</ul>
			{#if !foodLock && tags.length < start.foodTags.length}
				<button type="button" class="text-btn" onclick={() => (tags = [...start.foodTags])}>태그 되돌리기</button>
			{/if}
		</fieldset>

		<div class="group">
			<span id="edit-place-label" class="group-title">장소</span>
			<div class="opts" role="radiogroup" aria-labelledby="edit-place-label">
				<button type="button" role="radio" class="opt" aria-checked={place === null} onclick={() => (place = null)}>
					자동 추정
				</button>
				{#each PLACES as option (option)}
					<button
						type="button"
						role="radio"
						class="opt"
						aria-checked={place === option}
						onclick={() => (place = option)}
					>
						{option}
					</button>
				{/each}
			</div>
		</div>

		<div class="group">
			<span id="edit-alcohol-label" class="group-title">음주</span>
			<div class="opts" role="radiogroup" aria-labelledby="edit-alcohol-label">
				<button type="button" role="radio" class="opt" aria-checked={alcohol === null} onclick={() => (alcohol = null)}>
					자동 추정
				</button>
				<button type="button" role="radio" class="opt" aria-checked={alcohol === false} onclick={() => (alcohol = false)}>
					안 마심
				</button>
				<button type="button" role="radio" class="opt" aria-checked={alcohol === true} onclick={() => (alcohol = true)}>
					마심
				</button>
			</div>
		</div>
	{/if}

	{#if showFood}
		<fieldset class="group">
			<legend class="group-title">음식 목록</legend>
			{#if foodLock}
				<p class="note">{foodLock}</p>
			{:else}
				<ul class="food-rows">
					{#each rows as row (row.id)}
						{@const original = start.items.find((item) => item.id === row.id)}
						<li class="food-row">
							<span class="food-name">{row.name}</span>
							<label class="field">
								<span class="sr-only">{row.name} 중량 (g)</span>
								<input class="m-input tnum" type="text" inputmode="decimal" bind:value={row.grams} oninput={() => (error = '')} />
								<span class="unit" aria-hidden="true">g</span>
							</label>
							<label class="field">
								<span class="sr-only">{row.name} 열량 (kcal), 비우면 중량에 맞춰 계산</span>
								<input
									class="m-input tnum"
									type="text"
									inputmode="decimal"
									placeholder={original ? String(itemNutrition(original).kcal) : ''}
									bind:value={row.kcal}
									oninput={() => (error = '')}
								/>
								<span class="unit" aria-hidden="true">kcal</span>
							</label>
						</li>
					{/each}
					{#each added as row, i (row.key)}
						<li class="food-row is-new">
							<label class="field name-field">
								<span class="sr-only">추가 음식 이름 {i + 1}</span>
								<input class="m-input" type="text" maxlength="100" placeholder="음식 이름" bind:value={row.name} />
							</label>
							<label class="field">
								<span class="sr-only">추가 음식 중량 (g) {i + 1}</span>
								<input class="m-input tnum" type="text" inputmode="decimal" bind:value={row.grams} />
								<span class="unit" aria-hidden="true">g</span>
							</label>
							<button
								type="button"
								class="chip-x"
								aria-label="추가 음식 {i + 1} 빼기"
								onclick={() => (added = added.filter((r) => r.key !== row.key))}
							>
								<span aria-hidden="true">×</span>
							</button>
						</li>
					{/each}
				</ul>
				<p class="note">열량을 비워 두면 중량에 맞춰 다시 계산해요.</p>
				<button type="button" class="text-btn" style="justify-self:start" onclick={addRow}>+ 음식 추가</button>
			{/if}
		</fieldset>
	{/if}

	{#if error}
		<p class="error" role="alert">{error}</p>
	{/if}
</form>

<style>
	.edit-form {
		display: grid;
		gap: 14px;
		min-width: 0;
	}
	.group {
		display: grid;
		gap: 6px;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.group-title {
		padding: 0;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-3);
	}
	.note {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ink-3);
		overflow-wrap: anywhere;
	}
	.chips {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		min-height: 44px;
		padding: 0 12px;
		border-radius: 22px;
		background: var(--tile);
		color: var(--ink-1);
		font-size: 0.8125rem;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.chip:has(.chip-x) {
		padding-right: 0;
	}
	.chip.is-etc {
		color: var(--ink-3);
	}
	.chip-x {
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
		cursor: pointer;
	}
	.chip-x:focus-visible,
	.opt:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.opt {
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
	.opt[aria-checked="true"] {
		background: var(--day-active-bg);
		color: var(--day-active-fg);
	}
	.opt[aria-checked="true"]::before {
		content: "✓";
		margin-right: 4px;
	}
	.food-rows {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.food-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 6px;
		align-items: center;
	}
	.food-name,
	.name-field {
		grid-column: 1 / -1;
		font-size: 0.875rem;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.food-row.is-new {
		grid-template-columns: minmax(0, 1fr) 44px;
	}
	.food-row.is-new .name-field {
		grid-column: 1 / -1;
	}
	.field {
		position: relative;
		display: flex;
		align-items: center;
		min-width: 0;
	}
	.field .m-input {
		width: 100%;
		min-width: 0;
		padding-right: 44px;
	}
	.unit {
		position: absolute;
		right: 10px;
		font-size: 0.75rem;
		color: var(--ink-3);
		pointer-events: none;
	}
	.error {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--error-ink);
	}
</style>
