<script lang="ts">
import { untrack } from 'svelte';
import { scale } from 'svelte/transition';
import ModalDialog from '#lib/components/ui/ModalDialog.svelte';
import { formatTokenPrice, MODEL_PRICE_TABLE } from '#lib/domain/models.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import { motionDuration } from '#lib/ui/motion.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

// 단가표에 등록된 모델만 고를 수 있다. 바꾸기 전에 확인 창을 띄운다
let picked = $state(untrack(() => store.analysisModel));
let confirming = $state(false);
const changed = $derived(picked !== store.analysisModel);
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px" data-proto-target>
	<section class="w-card" data-fb="admin · 월 예산 및 모델 현황">
		<div class="card-head">
			<h2 class="card-title">이번 달 Gemini 예산</h2>
			<span class="status-chip warn">비공개 원칙</span>
		</div>
		<div class="kcal-hero-row tnum">
			<div><span class="kcal-big">$6.42</span><span class="kcal-goal"> / $10.00 상한</span></div>
			<span class="card-sub" style="color:var(--accent);font-weight:700">64%</span>
		</div>
		<div class="ratio-bar" style="height:8px">
			<div style="width:64%;background:var(--accent)"></div>
		</div>
		<p class="card-sub wrap">
			admin 화면에는 식사 사진·설명·댓글을 표시하지 않습니다. 현재 모델:
			<strong style="color:var(--ink-1)">{store.analysisModel}</strong>
		</p>
	</section>

	<section class="w-card" aria-labelledby="admin-model-title" data-fb="admin · 분석 모델 선택">
		<div class="card-head">
			<h2 id="admin-model-title" class="card-title">분석 모델</h2>
		</div>
		<div class="model-current">
			<span class="card-sub">현재 영양 분석 모델</span>
			<strong data-current-model>{store.analysisModel}</strong>
			{#if store.modelNotice}
				<span class="status-chip need" role="status">{store.modelNotice}</span>
			{/if}
		</div>
		<div class="model-list" role="radiogroup" aria-labelledby="admin-model-title">
			{#each MODEL_PRICE_TABLE as model (model.id)}
				<button
					type="button"
					role="radio"
					class="model-opt"
					aria-checked={picked === model.id}
					onclick={() => (picked = model.id)}
				>
					<span class="model-id">
						{model.id}{#if model.id === store.analysisModel}<span class="model-tag">사용 중</span>{/if}
					</span>
					{#each model.periods as period (period.effectiveFrom)}
						<span class="model-price tnum">
							{period.effectiveFrom}부터 · Flex {formatTokenPrice(period.flex)} · 표준 {formatTokenPrice(period.standard)}
						</span>
					{/each}
				</button>
			{/each}
		</div>
		<p class="card-sub wrap">값은 1M 토큰당 입력 / 출력 달러입니다. 단가표에 없는 모델은 고를 수 없어요.</p>
		<button
			type="button"
			class="soft-cta"
			style="justify-self:start"
			aria-disabled={changed ? undefined : 'true'}
			onclick={() => {
				if (changed) {
					confirming = true;
				}
			}}
		>
			모델 바꾸기
		</button>
		<div class="model-current">
			<span class="card-sub">사진 판별 모델</span>
			<strong>jev-1.14.0</strong>
			<span class="status-chip done">고정 · 바꿀 수 없음</span>
		</div>
	</section>

	<section class="w-card" data-fb="admin · 작업 상태 및 오류 코드">
		<h2 class="card-title">작업 상태 (최근 24시간)</h2>
		<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px" class="tnum">
			<div style="background:var(--tile);border-radius:12px;padding:10px">
				<span class="card-sub" style="display:block;font-size:0.75rem">성공</span>
				<strong style="font-size:1.125rem">48</strong>
			</div>
			<div style="background:var(--tile);border-radius:12px;padding:10px">
				<span class="card-sub" style="display:block;font-size:0.75rem">대기·보류</span>
				<strong style="font-size:1.125rem">2</strong>
			</div>
			<div style="background:var(--error-bg);color:var(--error-ink);border-radius:12px;padding:10px">
				<span style="display:block;font-size:0.75rem;font-weight:700">실패</span>
				<strong style="font-size:1.125rem">1</strong>
			</div>
		</div>
		<div class="card-sub tnum">
			최근 오류 코드: <strong>E_GEMINI_503</strong> (표준 등급 폴백 후 완료)
		</div>
	</section>

	<section class="w-card" data-fb="admin · 계정 및 트레이너 연결">
		<div class="card-head">
			<h2 class="card-title">계정 · 트레이너 연결</h2>
			<button
				type="button"
				class="t-mini-btn soft"
				onclick={() => store.openInviteSheet('admin')}
			>
				+ 초대·복구 링크
			</button>
		</div>
		<div class="toss-rows">
			<div class="toss-row" style="grid-template-columns:minmax(0,1fr) auto">
				<div class="toss-mid">
					<span class="toss-val trunc" title="김트레이너">김트레이너</span>
					<span class="toss-lbl">트레이너 · 연결 회원 3명</span>
				</div>
				<span class="status-chip done">정상</span>
			</div>
			<div class="toss-row" style="grid-template-columns:minmax(0,1fr) auto">
				<div class="toss-mid">
					<span class="toss-val trunc" title="박지훈 외 2명">박지훈 외 2명</span>
					<span class="toss-lbl">회원</span>
				</div>
				<span class="status-chip done">정상</span>
			</div>
		</div>
	</section>
</div>

<ModalDialog open={confirming} label="분석 모델 바꾸기 확인" onClose={() => (confirming = false)} placement="center">
	<div
		class="confirm-card"
		role="document"
		aria-labelledby="model-confirm-title"
		in:scale={{ start: 0.94, duration: motionDuration(200), opacity: 0 }}
		out:scale={{ start: 0.96, duration: motionDuration(140), opacity: 0 }}
	>
		<h2 id="model-confirm-title" class="card-title" style="font-size:1.0625rem">{picked}로 바꿀까요?</h2>
		<p class="card-sub wrap">
			진행 중인 분석은 지금 모델({store.analysisModel})로 끝나고, 다음 분석부터 새 모델을 씁니다.
		</p>
		<div class="confirm-actions">
			<button type="button" class="t-mini-btn confirm-cancel" onclick={() => (confirming = false)}>취소</button>
			<button
				type="button"
				class="soft-cta"
				onclick={() => {
					store.setAnalysisModel(picked);
					confirming = false;
				}}
			>
				바꾸기
			</button>
		</div>
	</div>
</ModalDialog>

<style>
	.model-current {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 8px;
		min-width: 0;
		font-size: 0.875rem;
	}
	.model-list {
		display: grid;
		gap: 8px;
	}
	.model-opt {
		display: grid;
		gap: 2px;
		min-height: 44px;
		padding: 10px 12px;
		border: 0;
		border-radius: 12px;
		background: var(--tile);
		color: var(--ink-1);
		font: inherit;
		text-align: left;
		cursor: pointer;
		box-shadow: inset 0 0 0 1.5px transparent;
	}
	.model-opt[aria-checked="true"] {
		box-shadow: inset 0 0 0 1.5px var(--ink-1);
		background: var(--card);
	}
	.model-opt:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.model-id {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		font-size: 0.875rem;
		font-weight: 800;
		overflow-wrap: anywhere;
	}
	.model-opt[aria-checked="true"] .model-id::before {
		content: "✓";
	}
	.model-tag {
		padding: 0 6px;
		border-radius: 6px;
		background: var(--accent-soft);
		color: var(--accent);
		font-size: 0.6875rem;
	}
	.model-price {
		font-size: 0.75rem;
		color: var(--ink-2);
		overflow-wrap: anywhere;
	}
	.confirm-card {
		width: 100%;
		max-width: 400px;
		background: var(--card);
		color: var(--ink-1);
		border-radius: 20px;
		padding: 16px;
		box-shadow: 0 20px 56px rgba(0, 0, 0, 0.25);
		display: grid;
		gap: 12px;
	}
	.confirm-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
	.confirm-cancel {
		min-height: 44px;
		padding: 0 16px;
	}
	.toss-rows {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 4px;
		margin: 0 -4px;
	}
	.toss-row {
		display: grid;
		align-items: center;
		gap: 8px;
		padding: 6px 4px;
		border-radius: 8px;
		min-width: 0;
	}
	.toss-mid {
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.toss-val {
		font-size: 0.875rem;
		font-weight: 700;
		color: var(--ink-1);
		line-height: 1.3;
	}
	.toss-lbl {
		font-size: 0.75rem;
		color: var(--ink-2);
		line-height: 1.3;
	}
</style>
