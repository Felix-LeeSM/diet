<script lang="ts">
import { BarChart3, Calendar, User } from '@lucide/svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const firstTabLabel = $derived(
	store.role === 'trainer' ? '회원' : store.role === 'admin' ? '운영' : '오늘'
);
</script>

{#if store.authView === 'app' && store.sel.nav === 'B1'}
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
{/if}

{#if store.authView === 'app' && store.sel.nav === 'B4'}
	<div class="floating-dock-wrap">
		<nav class="floating-dock" aria-label="플로팅 화면 전환" data-fb="하단 플로팅 알약 독">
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
		</nav>
	</div>
{/if}

<style>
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
	.floating-dock-wrap {
		position: absolute;
		bottom: 10px;
		left: 0;
		right: 0;
		z-index: 60;
		display: flex;
		justify-content: center;
		pointer-events: none;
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
</style>
