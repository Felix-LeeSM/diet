<script lang="ts">
import {
	BarChart3,
	Calendar,
	Check,
	HelpCircle,
	MessageCircle,
	User,
	X,
	XCircle
} from '@lucide/svelte';
import { fly, scale } from 'svelte/transition';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import { motionDuration } from '#lib/ui/motion.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const firstTabLabel = $derived(
	store.role === 'trainer' ? '회원' : store.role === 'admin' ? '운영' : '오늘'
);
const islandOpen = $derived(store.toastVisible && store.sel.toast === 'N7');
</script>

{#snippet kindIcon(size: number)}
	{#if store.activeToast.kind === 'ok'}
		<Check {size} strokeWidth={2.5} aria-hidden="true" />
	{:else if store.activeToast.kind === 'confirm'}
		<HelpCircle {size} strokeWidth={2.3} aria-hidden="true" />
	{:else if store.activeToast.kind === 'info'}
		<MessageCircle {size} strokeWidth={2.3} aria-hidden="true" />
	{:else}
		<XCircle {size} strokeWidth={2.3} aria-hidden="true" />
	{/if}
{/snippet}

{#snippet notice()}
	<div
		class="notice-row"
		role="group"
		aria-label="알림"
		onmouseenter={() => store.pauseToast()}
		onmouseleave={() => store.resumeToast()}
		onfocusin={() => store.pauseToast()}
		onfocusout={() => store.resumeToast()}
	>
		<span class="notice-icon {store.activeToast.kind}" aria-hidden="true">
			{@render kindIcon(16)}
		</span>
		<!-- 낭독은 ToastHost 의 live region 이 가장 최근 알림 하나만 맡는다. 섬은 내용만 바꿔 크기를 유지한다 -->
		{#key store.toastShownSeq}
			<div class="notice-copy" in:fly={{ y: 6, duration: motionDuration(180), opacity: 0 }}>
				<span class="notice-title trunc" title={store.activeToast.title}>{store.activeToast.title}</span>
				<span class="notice-body trunc" title={store.activeToast.body}>{store.activeToast.body}</span>
			</div>
		{/key}
		{#if store.toastMore > 0}
			<span class="notice-more tnum"
				><span aria-hidden="true">+{store.toastMore}</span><span class="sr-only">알림 {store.toastMore}건 더</span></span
			>
		{/if}
		<button type="button" class="notice-act" onclick={() => store.actOnToast()}>
			{store.toastCtaLabel()}
		</button>
		<button
			type="button"
			class="notice-close"
			aria-label="알림 닫기"
			onclick={() => store.dismissToast()}
		>
			<X size={15} strokeWidth={2.2} aria-hidden="true" />
		</button>
	</div>
{/snippet}

{#snippet dockButtons()}
	<button
		type="button"
		class="dock-btn"
		aria-current={store.navTab === 'today' && store.subView === 'main' ? 'page' : undefined}
		onclick={() => store.goTab('today')}
	>
		<span>{firstTabLabel}</span>
	</button>
	{#if store.role !== 'admin'}
		<button
			type="button"
			class="dock-btn"
			aria-current={store.navTab === 'report' && store.subView === 'main' ? 'page' : undefined}
			onclick={() => store.goTab('report')}
		>
			리포트
		</button>
	{/if}
	<button
		type="button"
		class="dock-btn"
		aria-current={store.navTab === 'my' && store.subView === 'main' ? 'page' : undefined}
		onclick={() => store.goTab('my')}
	>
		내 정보
	</button>
{/snippet}

{#if store.authView === 'app' && store.sel.nav === 'B1'}
	<div class="tabbar-wrap">
		{#if islandOpen}
			<div
				class="tabbar-island-layer"
				data-fb="탭바 위 아일랜드 (Toast N7)"
				in:scale={{ start: 0.7, duration: motionDuration(240), opacity: 0 }}
				out:scale={{ start: 0.8, duration: motionDuration(160), opacity: 0 }}
			>
				<div class="island-surface">{@render notice()}</div>
			</div>
		{/if}
		<nav
			class="m-tabbar {store.role === 'admin' ? 'is-admin' : ''}"
			aria-label="주요 화면"
			data-fb={store.role === 'admin'
				? '하단 2탭바 (운영 · 내 정보)'
				: '하단 3탭바 (오늘 · 리포트 · 내 정보)'}
		>
			<button
				type="button"
				class="m-tab"
				aria-current={store.navTab === 'today' && store.subView === 'main' ? 'page' : undefined}
				onclick={() => store.goTab('today')}
			>
				<Calendar size={20} strokeWidth={2} aria-hidden="true" />
				<span>{firstTabLabel}</span>
			</button>
			{#if store.role !== 'admin'}
				<button
					type="button"
					class="m-tab"
					aria-current={store.navTab === 'report' && store.subView === 'main' ? 'page' : undefined}
					onclick={() => store.goTab('report')}
				>
					<BarChart3 size={20} strokeWidth={2} aria-hidden="true" />
					<span>리포트</span>
				</button>
			{/if}
			<button
				type="button"
				class="m-tab"
				aria-current={store.navTab === 'my' && store.subView === 'main' ? 'page' : undefined}
				onclick={() => store.goTab('my')}
			>
				<User size={20} strokeWidth={2} aria-hidden="true" />
				<span>내 정보</span>
			</button>
		</nav>
	</div>
{/if}

{#if store.authView === 'app' && store.sel.nav === 'B4'}
	<div class="floating-dock-wrap">
		{#if islandOpen}
			<div
				class="island-surface dock-island"
				data-fb="독 아일랜드 (Toast N7)"
				in:scale={{ start: 0.55, duration: motionDuration(260), opacity: 0 }}
				out:scale={{ start: 0.6, duration: motionDuration(180), opacity: 0 }}
			>
				{@render notice()}
			</div>
		{:else}
			<nav
				class="floating-dock"
				aria-label="플로팅 화면 전환"
				data-fb="하단 플로팅 알약 독"
				in:scale={{ start: 0.85, duration: motionDuration(200), opacity: 0 }}
			>
				{@render dockButtons()}
			</nav>
		{/if}
	</div>
{/if}

<style>
	.tabbar-wrap {
		position: relative;
		flex-shrink: 0;
	}
	.m-tabbar {
		flex-shrink: 0;
		height: 58px;
		background: var(--card);
		border-top: 1px solid var(--hairline);
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.m-tabbar.is-admin {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.m-tab {
		border: 0;
		background: transparent;
		color: var(--ink-3);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
	}
	.m-tab[aria-current="page"] {
		color: var(--accent);
	}
	.tabbar-island-layer {
		position: absolute;
		bottom: calc(100% + 8px);
		left: 12px;
		right: 12px;
		z-index: 80;
		display: flex;
		justify-content: center;
		transform-origin: 50% 100%;
	}
	.floating-dock-wrap {
		position: absolute;
		bottom: 10px;
		left: 12px;
		right: 12px;
		z-index: 60;
		display: grid;
		justify-items: center;
		align-items: end;
		pointer-events: none;
	}
	/* 닫힘 전환 중 아일랜드와 독이 같은 칸에 겹쳐야 서로 밀어내지 않는다 */
	.floating-dock-wrap > * {
		grid-area: 1 / 1;
	}
	.floating-dock {
		pointer-events: auto;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		background: var(--card);
		color: var(--ink-1);
		border: 1px solid var(--hairline);
		padding: 4px;
		border-radius: 999px;
		box-shadow: var(--toast-card-shadow);
	}
	.dock-btn {
		position: relative;
		min-height: 40px;
		padding: 0 16px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--ink-2);
		font-size: 0.8125rem;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
	}
	.dock-btn::after {
		content: "";
		position: absolute;
		inset: -4px 0;
	}
	.dock-btn:hover {
		background: var(--tile);
		color: var(--ink-1);
	}
	.dock-btn[aria-current="page"] {
		background: var(--accent);
		color: var(--on-accent);
	}
	.island-surface {
		pointer-events: auto;
		width: min(100%, 360px);
		min-width: 0;
		background: var(--toast-card-bg);
		color: var(--toast-card-ink);
		border: 1px solid var(--hairline);
		border-radius: 26px;
		padding: 6px 6px 6px 8px;
		box-shadow: var(--toast-card-shadow);
	}
	.dock-island {
		transform-origin: 50% 100%;
	}
	.notice-row {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		min-height: 44px;
	}
	.notice-icon {
		width: 32px;
		height: 32px;
		border-radius: 999px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}
	.notice-icon.ok {
		background: var(--ok-bg);
		color: var(--ok-ink);
	}
	.notice-icon.confirm {
		background: var(--confirm-bg);
		color: var(--confirm-ink);
	}
	.notice-icon.info {
		background: var(--info-bg);
		color: var(--info-ink);
	}
	.notice-icon.error {
		background: var(--error-bg);
		color: var(--error-ink);
	}
	.notice-copy {
		flex: 1 1 auto;
		min-width: 0;
		display: grid;
		gap: 1px;
	}
	.notice-more {
		flex-shrink: 0;
		min-width: 22px;
		padding: 0 6px;
		border-radius: 999px;
		background: var(--toast-card-ink);
		color: var(--toast-card-bg);
		font-size: 0.6875rem;
		font-weight: 800;
		line-height: 20px;
		text-align: center;
	}
	.notice-title {
		font-size: 0.8125rem;
		font-weight: 700;
		line-height: 1.3;
	}
	.notice-body {
		font-size: 0.75rem;
		line-height: 1.3;
		color: var(--toast-card-sub);
	}
	.notice-act {
		position: relative;
		height: 32px;
		padding: 0 12px;
		border: 0;
		border-radius: 999px;
		background: var(--accent-soft);
		color: var(--accent);
		font-size: 0.75rem;
		font-weight: 700;
		white-space: nowrap;
		flex-shrink: 0;
		cursor: pointer;
	}
	.notice-act::after {
		content: "";
		position: absolute;
		inset: -6px -2px;
	}
	.notice-close {
		position: relative;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--toast-card-sub);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		cursor: pointer;
	}
	.notice-close::after {
		content: "";
		position: absolute;
		inset: -6px;
	}
</style>
