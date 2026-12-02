<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import BottomSheet from './BottomSheet.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<BottomSheet
	open={store.sheet === 'mealActions'}
	label="식사 관리"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">{store.activeDetailMeal().label} 관리</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>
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
	open={store.sheet === 'editGrams' && Boolean(store.editingItem)}
	label="음식 양 정정"
	onClose={() => store.closeSheet()}
>
	{@const item = store.editingItem}
	<div class="card-head">
		<h2 class="card-title wrap" style="font-size:1.0625rem;flex:1 1 160px">
			{item ? item.name : ''}
		</h2>
		<button type="button" class="text-btn" style="flex-shrink:0" onclick={() => store.closeSheet()}>
			닫기
		</button>
	</div>
	{#if item}
		<div class="card-sub tnum">
			원래 계산 추정: {item.aiG || item.g}g · 현재: {Math.round(item.g * item.kcalPerG)} kcal
		</div>
		<div style="display:flex;align-items:center;justify-content:center;gap:14px">
			<button
				type="button"
				class="t-mini-btn"
				style="min-width:52px"
				onclick={() => {
					item.g = Math.max(10, item.g - 10);
				}}
			>
				-10g
			</button>
			<strong class="kcal-big tnum">{item.g}g</strong>
			<button
				type="button"
				class="t-mini-btn soft"
				style="min-width:52px"
				onclick={() => {
					item.g += 10;
				}}
			>
				+10g
			</button>
		</div>
	{/if}
	<button type="button" class="soft-cta" onclick={() => store.closeSheet()}>
		저장 (영양 즉시 재계산)
	</button>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'addItem'}
	label="음식 추가"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">음식 추가</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>
	<div style="display:grid;gap:8px">
		<div>
			<label for="add-food-name" class="card-sub" style="display:block;margin-bottom:4px">
				음식 이름
			</label>
			<input
				id="add-food-name"
				type="text"
				class="m-input"
				style="width:100%"
				placeholder="예: 삶은 계란"
				bind:value={store.newFoodName}
			/>
		</div>
		<div>
			<label for="add-food-grams" class="card-sub" style="display:block;margin-bottom:4px">
				중량 (g)
			</label>
			<input
				id="add-food-grams"
				type="number"
				class="m-input"
				style="width:100%"
				placeholder="예: 100"
				bind:value={store.newFoodGrams}
			/>
		</div>
	</div>
	<button type="button" class="soft-cta" onclick={() => store.addFoodItem()}>목록에 추가</button>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'targets'}
	label="회원 일일 목표 설정"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title wrap" style="font-size:1.0625rem;flex:1 1 160px">
			{store.activeMemberObj().name} 회원 일일 목표
		</h2>
		<button type="button" class="text-btn" style="flex-shrink:0" onclick={() => store.closeSheet()}>
			닫기
		</button>
	</div>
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
	<button type="button" class="soft-cta" onclick={() => store.saveTargets()}>목표 저장</button>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'profile'}
	label="프로필 수정"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">프로필 수정</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>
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
	<button type="button" class="soft-cta" onclick={() => store.closeSheet()}>저장</button>
</BottomSheet>

<BottomSheet
	open={store.sheet === 'roleSwitch'}
	label="사용 화면 전환"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">사용 화면 전환</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>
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
	open={store.sheet === 'devFeedback'}
	label="개발자에게 피드백 보내기"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">개발자에게 피드백 보내기</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>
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
	<button type="button" class="soft-cta" onclick={() => store.submitDevFeedback()}>
		개발자에게 보내기
	</button>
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
