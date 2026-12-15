<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const fbTotal = $derived(store.devReports.length);

// 시안 리뷰 도구라 톤(T1~T10)과 무관하게 같은 밝은 색을 쓴다
const CHIP_BASE =
	'inline-flex cursor-pointer items-center gap-1 rounded-lg border text-xs font-bold enabled:hover:border-[#166b5b] enabled:hover:bg-[#f1f7f5] enabled:hover:text-[#166b5b] disabled:cursor-default disabled:opacity-40';
const CHIP_IDLE = 'border-[#e5e8eb] bg-[#ffffff] text-[#191f28]';
const CHIP = `${CHIP_BASE} ${CHIP_IDLE} min-h-7.5 px-2 py-1`;
const SECTION = 'grid gap-1.5 rounded-tile bg-[#f7f8fa] px-2 py-1.5';
const LABEL = 'text-xs font-bold text-[#4e5968]';
const ROW = 'flex flex-wrap gap-1.25';
</script>

<aside
	class="fixed bottom-4 left-4 z-[2147482900] grid max-h-[64vh] gap-2 border border-[#e5e8eb] bg-[#ffffff] text-xs text-[#191f28] shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.14)] max-[67.5rem]:static max-[67.5rem]:max-h-none {store.testDockOpen
		? 'w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-panel px-3 py-2.5 max-[67.5rem]:w-[24.375rem] max-[67.5rem]:max-w-[calc(100vw-1.5rem)]'
		: 'w-auto max-w-[calc(100vw-2rem)] overflow-visible rounded-full p-0 max-[67.5rem]:ml-3 max-[67.5rem]:max-w-[calc(100vw-1.5rem)] max-[67.5rem]:self-start'}"
	role="region"
	aria-label="일시 테스트 도구"
>
	{#if !store.testDockOpen}
		<button
			type="button"
			class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-bold whitespace-nowrap text-[#191f28]"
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
		<div class="grid gap-2">
			<div class="flex items-center justify-between gap-2">
				<strong class="text-caption">일시 테스트 · 리뷰</strong>
				<div class="flex items-center gap-1.5">
					<span class="tnum text-[#616c79]">
						{store.sel.role} · {store.sel.combo} · {store.sel.safari} · {store.sel.nav}
					</span>
					<button
						type="button"
						class="{CHIP_BASE} {CHIP_IDLE} min-h-6.5 px-2"
						aria-label="일시 테스트 패널 접기"
						onclick={() => {
							store.testDockOpen = false;
						}}
					>
						–
					</button>
				</div>
			</div>

			<div class={SECTION}>
				<span class={LABEL}>알림 팝업 일시 테스트</span>
				<div class={ROW}>
					<button type="button" class={CHIP} onclick={() => store.triggerToast(0)}>새 댓글</button>
					<button type="button" class={CHIP} onclick={() => store.triggerToast(1)}>
						분석 완료
					</button>
					<button type="button" class={CHIP} onclick={() => store.triggerToast(2)}>
						음식 확인
					</button>
					<button type="button" class={CHIP} onclick={() => store.triggerToast(3)}>
						분석 실패
					</button>
				</div>
			</div>

			<div class={SECTION}>
				<span class={LABEL}>진행 상태 일시 트리거</span>
				<div class={ROW}>
					<button
						type="button"
						class={CHIP}
						disabled={!store.hasQueuedToday() || store.authView !== 'app'}
						onclick={() => store.finishAllQueuedToday()}
					>
						대기 식사 → 완료
					</button>
					<button type="button" class={CHIP} onclick={() => store.resetAllState()}>
						↺ 상태 초기화
					</button>
				</div>
			</div>

			<div class={SECTION}>
				<span class={LABEL}>로그인·초대 일시 테스트</span>
				<div class={ROW}>
					<button type="button" class={CHIP} onclick={() => store.testUnlinkedSocial()}>
						미연결 수단 거부
					</button>
					<button type="button" class={CHIP} onclick={() => store.testExpiredInvite()}>
						만료 초대 링크
					</button>
					<button type="button" class={CHIP} onclick={() => store.testExistingInvite()}>
						기존 계정 초대 수락
					</button>
				</div>
			</div>

			<div class={SECTION}>
				<span class={LABEL}>시안 리뷰</span>
				<div class={ROW}>
					<button
						type="button"
						class="{CHIP_BASE} min-h-7.5 px-2 py-1 {store.fbMode
							? 'border-[#166b5b] bg-[#166b5b] text-[#ffffff]'
							: CHIP_IDLE}"
						aria-pressed={store.fbMode}
						onclick={() => {
							store.fbMode = !store.fbMode;
						}}
					>
						<span>{store.fbMode ? '피드백 모드 켜짐' : '컴포넌트 피드백'}</span>
					</button>
					<button
						type="button"
						class={CHIP}
						onclick={() => {
							store.devHistoryOpen = true;
						}}
					>
						<span>보낸 피드백</span>
						{#if fbTotal > 0}
							<span
								class="tnum inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#166b5b] px-1 text-xs font-bold text-[#ffffff]"
								>{fbTotal}</span
							>
						{/if}
					</button>
				</div>
			</div>
		</div>
	{/if}
</aside>
