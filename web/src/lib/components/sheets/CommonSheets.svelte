<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import MealEditForm from '../meals/MealEditForm.svelte';
import BottomSheet from './BottomSheet.svelte';
import ItemEditForm from './ItemEditForm.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<BottomSheet
	open={store.sheet === 'mealActions'}
	title="{store.activeDetailMeal().label} 관리"
	onClose={() => store.closeSheet()}
>
	<button
		type="button"
		class="t-mini-btn err"
		style="height:40px"
		onclick={() => {
			store.setMealStatus(store.activeDetailMeal().key, 'empty');
			store.closeSheet();
			store.goSubView('main');
		}}
	>
		기록 삭제 (비워두기)
	</button>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'editGrams' && Boolean(store.editingItemObj())}
	title={store.editingItemObj()?.name ?? '음식 양 정정'}
	onClose={() => store.closeSheet()}
>
	{#snippet actions()}
		<button type="submit" form="item-edit-form" class="soft-cta">저장</button>
	{/snippet}
	{@const item = store.editingItemObj()}
	{#if item}
		{#key item.id}
			<ItemEditForm {item} onSave={(grams, kcal) => store.saveItemEdit(item.id, grams, kcal)} />
		{/key}
	{/if}
</BottomSheet>

<BottomSheet
	open={store.sheet === 'addItem'}
	title="음식 추가"
	onClose={() => store.closeSheet()}
>
	{#snippet actions()}
		<button type="submit" form="add-food-form" class="soft-cta">추가하고 계산</button>
	{/snippet}
	<p class="card-sub wrap" style="font-size:0.75rem;word-break:keep-all">
		여러 음식을 적고 한 번에 계산해요. 이미 있는 음식의 값은 바뀌지 않아요.
	</p>
	<form
		id="add-food-form"
		style="display:grid;gap:10px;min-width:0"
		novalidate
		onsubmit={(event) => {
			event.preventDefault();
			store.submitAddFoods();
		}}
	>
		<ol class="add-rows">
			{#each store.addDrafts as row, idx (row.id)}
				<li class="add-row">
					<div class="add-field add-name">
						<label for="add-food-name-{idx}">음식 이름 {idx + 1}</label>
						<input
							id="add-food-name-{idx}"
							type="text"
							class="m-input"
							placeholder="예: 삶은 계란"
							autocomplete="off"
							bind:value={row.name}
							oninput={() => (store.addError = '')}
						/>
					</div>
					<div class="add-field add-grams">
						<label for="add-food-grams-{idx}">중량 (g) {idx + 1}</label>
						<input
							id="add-food-grams-{idx}"
							type="text"
							inputmode="decimal"
							class="m-input tnum"
							placeholder="100"
							autocomplete="off"
							bind:value={row.grams}
							oninput={() => (store.addError = '')}
						/>
					</div>
					{#if store.addDrafts.length > 1}
						<button
							type="button"
							class="row-remove"
							aria-label="{idx + 1}번 음식 지우기"
							onclick={() => store.removeDraftRow(row.id)}
						>
							<span aria-hidden="true">×</span>
						</button>
					{/if}
				</li>
			{/each}
		</ol>
		<button type="button" class="t-mini-btn" style="min-height:44px;justify-self:start" onclick={() => store.addDraftRow()}>
			+ 한 줄 더
		</button>
		{#if store.addError}
			<p class="wrap" role="alert" style="color:var(--error-ink);font-size:0.75rem;font-weight:700;margin:0">
				{store.addError}
			</p>
		{/if}
	</form>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'targets'}
	title="{store.activeMemberObj().name} 회원 일일 목표"
	onClose={() => store.closeSheet()}
>
	{#snippet actions()}
		<button type="button" class="soft-cta" onclick={() => store.saveTargets()}>목표 저장</button>
	{/snippet}
	<div style="display:grid;gap:10px">
		<div>
			<label for="t-kcal" class="card-sub" style="display:block;margin-bottom:4px">
				목표 칼로리 (kcal)
			</label>
			<input
				id="t-kcal"
				type="number"
				class="m-input"
				style="width:100%"
				bind:value={store.targets.kcal}
			/>
		</div>
		<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
			<div>
				<label for="t-carb" class="card-sub" style="display:block;margin-bottom:4px">탄수(g)</label>
				<input
					id="t-carb"
					type="number"
					class="m-input"
					style="width:100%"
					bind:value={store.targets.carb}
				/>
			</div>
			<div>
				<label for="t-prot" class="card-sub" style="display:block;margin-bottom:4px">단백(g)</label>
				<input
					id="t-prot"
					type="number"
					class="m-input"
					style="width:100%"
					bind:value={store.targets.protein}
				/>
			</div>
			<div>
				<label for="t-fat" class="card-sub" style="display:block;margin-bottom:4px">지방(g)</label>
				<input
					id="t-fat"
					type="number"
					class="m-input"
					style="width:100%"
					bind:value={store.targets.fat}
				/>
			</div>
		</div>
	</div>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'profile'}
	title="프로필 수정"
	onClose={() => store.closeSheet()}
>
	{#snippet actions()}
		<button type="button" class="soft-cta" onclick={() => store.closeSheet()}>저장</button>
	{/snippet}
	<div>
		<label for="p-name" class="card-sub" style="display:block;margin-bottom:4px">표시 이름</label>
		<input
			id="p-name"
			type="text"
			class="m-input"
			style="width:100%"
			bind:value={store.displayName}
		/>
	</div>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'roleSwitch'}
	title="사용 화면 전환"
	onClose={() => store.closeSheet()}
>
	<div style="display:grid;gap:8px">
		{#each store.accountRoles as r (r)}
			<button
				type="button"
				class="role-choice-btn"
				aria-pressed={store.role === r}
				onclick={() => {
					store.setRole(r, true);
					store.closeSheet();
				}}
			>
				<span class="wrap">
					<strong style="display:block;font-size:0.9375rem">{store.roleLabel(r)}</strong>
					<span class="card-sub">
						{r === 'trainer'
							? '담당 회원 식단 확인·목표·코멘트'
							: r === 'admin'
								? '월 예산·작업 상태 관리'
								: '내 하루 식단 기록'}
					</span>
				</span>
				{#if store.role === r}
					<span style="color:var(--accent);font-weight:700;font-size:0.8125rem;flex-shrink:0">
						사용 중
					</span>
				{:else if store.unreadCount(r) > 0}
					<span
						class="tnum"
						style="color:var(--accent);font-weight:700;font-size:0.8125rem;flex-shrink:0"
					>
						새 알림 {store.unreadCount(r)}
					</span>
				{/if}
			</button>
		{/each}
	</div>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'mealEdit'}
	title="{store.activeDetailMeal().label} 정보 수정"
	onClose={() => store.closeSheet()}
>
	{#snippet actions()}
		<button type="button" class="t-mini-btn sheet-cancel" onclick={() => store.closeSheet()}>취소</button>
		<button type="submit" form="meal-edit-all" class="soft-cta">저장</button>
	{/snippet}
	<MealEditForm {store} scope="all" onDone={() => store.closeSheet()} />
</BottomSheet>

<BottomSheet
	open={store.sheet === 'devFeedback'}
	title="개발자에게 피드백 보내기"
	onClose={() => store.closeSheet()}
>
	{#snippet actions()}
		<button type="button" class="soft-cta" onclick={() => store.submitDevFeedback()}>개발자에게 보내기</button>
	{/snippet}
	<div class="fb-tag-row" role="group" aria-label="문의 유형">
		{#each ['버그/오류', '기능 제안', '개선 의견'] as kind (kind)}
			<button
				type="button"
				class="fb-tag-btn"
				aria-pressed={store.devKind === kind}
				onclick={() => {
					store.devKind = kind;
				}}
			>
				{kind}
			</button>
		{/each}
	</div>
	<div>
		<label for="dev-body" class="card-sub" style="display:block;margin-bottom:4px">내용</label>
		<textarea
			id="dev-body"
			class="fb-textarea"
			placeholder="불편한 점, 오류 상황, 추가되었으면 하는 기능을 적어주세요."
			bind:value={store.devDraft}
		></textarea>
	</div>
	<label
		for="dev-include-ctx"
		style="display:flex;align-items:center;gap:8px;min-height:44px;font-size:0.8125rem;color:var(--ink-2);cursor:pointer"
	>
		<input
			id="dev-include-ctx"
			type="checkbox"
			style="width:20px;height:20px;flex-shrink:0"
			bind:checked={store.devIncludeCtx}
		/>
		<span>
			현재 화면 정보 함께 첨부 ({store.sel.role} · {store.sel.combo} · {store.selectedDateTitle()})
		</span>
	</label>
	{#if store.devReports.length > 0}
		<div style="display:grid;gap:6px;padding-top:8px;border-top:1px solid var(--hairline)">
			<span class="card-sub" style="font-weight:700">보낸 의견 ({store.devReports.length}건)</span>
			{#each store.devReports.slice().reverse().slice(0, 3) as report (report.id)}
				<div
					style="background:var(--tile);border-radius:10px;padding:8px 10px;font-size:0.75rem;display:grid;gap:2px"
				>
					<div style="display:flex;justify-content:space-between;gap:8px;min-width:0">
						<strong class="wrap">
							[{report.kind}] {report.component ? `${report.component} · ` : ''}{report.sender}
						</strong>
						<span class="card-sub tnum" style="flex-shrink:0">{report.time}</span>
					</div>
					<p class="wrap" style="color:var(--ink-2)">{report.body}</p>
				</div>
			{/each}
		</div>
	{/if}
</BottomSheet>

<style>
	.sheet-cancel {
		min-height: 44px;
		padding: 0 16px;
	}
	.add-rows {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
		min-width: 0;
	}
	.add-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 5.5em) auto;
		align-items: end;
		gap: 8px;
		min-width: 0;
	}
	.add-field {
		display: grid;
		gap: 4px;
		min-width: 0;
	}
	.add-field label {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-2);
		white-space: nowrap;
	}
	.add-field input {
		width: 100%;
		min-height: 44px;
	}
	.row-remove {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 12px;
		background: var(--tile);
		color: var(--ink-2);
		font-size: 1.125rem;
		cursor: pointer;
	}
	@media (max-width: 400px) {
		.add-row {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.add-name {
			grid-column: 1 / -1;
		}
	}
	.role-choice-btn {
		width: 100%;
		min-height: 52px;
		padding: 12px;
		border: 1px solid var(--hairline);
		border-radius: 14px;
		background: var(--card);
		color: var(--ink-1);
		text-align: left;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.role-choice-btn[aria-pressed="true"] {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.fb-tag-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.fb-tag-btn {
		min-width: 44px;
		min-height: 44px;
		padding: 4px 12px;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--card);
		color: var(--ink-2);
		font-size: 0.8125rem;
		font-weight: 700;
		cursor: pointer;
	}
	.fb-tag-btn[aria-pressed="true"] {
		background: var(--accent-soft);
		border-color: var(--accent);
		color: var(--accent);
	}
	.fb-textarea {
		width: 100%;
		min-height: 92px;
		padding: 12px;
		border: 1px solid var(--hairline);
		border-radius: 8px;
		background: var(--tile);
		color: var(--ink-1);
		font-size: 0.9375rem;
		line-height: 1.5;
		resize: vertical;
	}
</style>
