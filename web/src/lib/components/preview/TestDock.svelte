<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const fbTotal = $derived(store.feedbacks.length + store.devReports.length);
</script>

<aside
	class="test-dock {!store.testDockOpen ? 'is-collapsed' : ''}"
	role="region"
	aria-label="일시 테스트 도구"
>
	{#if !store.testDockOpen}
		<button
			type="button"
			class="test-dock-pill"
			aria-label="일시 테스트 패널 펼치기"
			onclick={() => {
				store.testDockOpen = true;
			}}
		>
			<span class="pulse-dot" aria-hidden="true"></span>
			<span>일시 테스트</span>
			{#if fbTotal > 0}
				<span class="card-sub tnum">({fbTotal})</span>
			{/if}
		</button>
	{:else}
		<div style="display:grid;gap:8px">
			<div class="test-dock-head">
				<strong style="font-size:0.8125rem">일시 테스트 · 리뷰</strong>
				<div style="display:flex;align-items:center;gap:6px">
					<span class="tnum" style="color:#616c79">
						{store.sel.role} · {store.sel.combo} · {store.sel.safari} · {store.sel.nav}
					</span>
					<button
						type="button"
						class="test-chip-btn"
						style="min-height:26px;padding:0 8px"
						aria-label="일시 테스트 패널 접기"
						onclick={() => {
							store.testDockOpen = false;
						}}
					>
						–
					</button>
				</div>
			</div>

			<div class="test-dock-section">
				<span class="test-dock-lbl">알림 팝업 일시 테스트</span>
				<div class="test-btn-row">
					<button type="button" class="test-chip-btn" onclick={() => store.triggerToast(0)}>
						새 댓글
					</button>
					<button type="button" class="test-chip-btn" onclick={() => store.triggerToast(1)}>
						분석 완료
					</button>
					<button type="button" class="test-chip-btn" onclick={() => store.triggerToast(2)}>
						음식 확인
					</button>
					<button type="button" class="test-chip-btn" onclick={() => store.triggerToast(3)}>
						분석 실패
					</button>
				</div>
			</div>

			<div class="test-dock-section">
				<span class="test-dock-lbl">진행 상태 일시 트리거</span>
				<div class="test-btn-row">
					<button
						type="button"
						class="test-chip-btn"
						disabled={!store.hasQueuedToday() || store.authView !== 'app'}
						onclick={() => store.finishAllQueuedToday()}
					>
						대기 식사 → 완료
					</button>
					<button type="button" class="test-chip-btn" onclick={() => store.resetAllState()}>
						↺ 상태 초기화
					</button>
				</div>
			</div>

			<div class="test-dock-section">
				<span class="test-dock-lbl">로그인·초대 일시 테스트</span>
				<div class="test-btn-row">
					<button type="button" class="test-chip-btn" onclick={() => store.testUnlinkedSocial()}>
						미연결 수단 거부
					</button>
					<button type="button" class="test-chip-btn" onclick={() => store.testExpiredInvite()}>
						만료 초대 링크
					</button>
					<button type="button" class="test-chip-btn" onclick={() => store.testExistingInvite()}>
						기존 계정 초대 수락
					</button>
				</div>
			</div>

			<div class="test-dock-section">
				<span class="test-dock-lbl">시안 리뷰</span>
				<div class="test-btn-row">
					<button
						type="button"
						class="test-chip-btn {store.fbMode ? 'is-active' : ''}"
						aria-pressed={store.fbMode}
						onclick={() => {
							store.fbMode = !store.fbMode;
						}}
					>
						<span>{store.fbMode ? '피드백 모드 켜짐' : '컴포넌트 피드백'}</span>
					</button>
					<button
						type="button"
						class="test-chip-btn"
						onclick={() => {
							store.exportOpen = true;
						}}
					>
						<span>Export</span>
						{#if fbTotal > 0}
							<span class="fb-count-pill tnum">{fbTotal}</span>
						{/if}
					</button>
				</div>
			</div>
		</div>
	{/if}
</aside>

<style>
	.test-dock {
		position: fixed;
		left: 16px;
		bottom: 16px;
		z-index: 2147482900;
		width: 288px;
		max-width: calc(100vw - 32px);
		max-height: 64vh;
		overflow-y: auto;
		background: #ffffff;
		color: #191f28;
		border: 1px solid #e5e8eb;
		border-radius: 14px;
		padding: 10px 12px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
		display: grid;
		gap: 8px;
		font-size: 0.75rem;
	}
	.test-dock.is-collapsed {
		width: auto;
		padding: 0;
		border-radius: 999px;
		overflow: visible;
	}
	.test-dock-pill {
		height: 36px;
		padding: 0 14px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: #191f28;
		font-size: 0.75rem;
		font-weight: 700;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		cursor: pointer;
		white-space: nowrap;
	}
	.test-dock-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.test-dock-section {
		padding: 6px 8px;
		border-radius: 10px;
		background: #f7f8fa;
		display: grid;
		gap: 6px;
	}
	.test-dock-lbl {
		font-weight: 700;
		color: #4e5968;
		font-size: 0.75rem;
	}
	.test-btn-row {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
	}
	.test-chip-btn {
		min-height: 30px;
		padding: 4px 8px;
		border: 1px solid #e5e8eb;
		border-radius: 8px;
		background: #ffffff;
		color: #191f28;
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.test-chip-btn:hover:not(:disabled) {
		background: #f1f7f5;
		border-color: #166b5b;
		color: #166b5b;
	}
	.test-chip-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.test-chip-btn.is-active {
		background: #166b5b;
		border-color: #166b5b;
		color: #ffffff;
	}
	.fb-count-pill {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 18px;
		height: 18px;
		padding: 0 4px;
		border-radius: 999px;
		background: #166b5b;
		color: #ffffff;
		font-size: 0.75rem;
		font-weight: 700;
	}
	@media (max-width: 1080px) {
		.test-dock {
			position: static;
			width: 390px;
			max-width: calc(100vw - 24px);
			max-height: none;
		}
		.test-dock.is-collapsed {
			width: auto;
			align-self: flex-start;
			margin-left: 12px;
		}
	}
</style>
