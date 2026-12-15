<script lang="ts">
import { BookOpen, ChevronLeft, ChevronRight, Copy, Lock, RotateCw, Share } from '@lucide/svelte';
import type { Snippet } from 'svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	onInterceptClick: (event: MouseEvent) => void;
	children: Snippet;
}

let { store, onInterceptClick, children }: Props = $props();

const barMode = $derived(store.effectiveSafariBar());
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class="phone-frame {store.fbMode ? 'is-fb-mode' : ''}"
	role="application"
	aria-label="diet 모바일 앱 시안"
	data-modal-frame
	onclickcapture={onInterceptClick}
>
	{#if store.sel.safari !== 'S0'}
		<div class="ios-statusbar" aria-hidden="true">
			<span class="tnum">9:41</span>
			<span class="ios-island"></span>
			<span style="display:inline-flex;align-items:center;gap:4px">
				<svg width="14" height="10" viewBox="0 0 18 12" fill="currentColor" aria-hidden="true">
					<rect x="1" y="7" width="3" height="5" rx="0.8" />
					<rect x="6" y="5" width="3" height="7" rx="0.8" />
					<rect x="11" y="3" width="3" height="9" rx="0.8" />
					<rect x="15" y="1" width="2.5" height="11" rx="0.8" />
				</svg>
				<svg
					width="18"
					height="10"
					viewBox="0 0 22 12"
					fill="none"
					stroke="currentColor"
					stroke-width="1.4"
					aria-hidden="true"
				>
					<rect x="1" y="1.5" width="17" height="9" rx="2.2" />
					<rect x="3" y="3.5" width="11" height="5" rx="1" fill="currentColor" />
					<rect x="19" y="4" width="2" height="4" rx="0.8" fill="currentColor" />
				</svg>
			</span>
		</div>
	{/if}

	<div class="app-shell" data-modal-area>
		{#if store.safariLoading}
			<div class="safari-load-bar" aria-hidden="true"></div>
		{/if}
		{@render children()}
	</div>

	{#if barMode === 'full'}
		<div class="safari-bottom" role="region" aria-label="Safari 하단 탐색 바">
			<div class="safari-url-pill">
				<span style="font-size:0.75rem;color:var(--ink-3);font-weight:700" aria-hidden="true">
					가
				</span>
				<span class="safari-url-text tnum">{store.safariUrl()}</span>
				<button
					type="button"
					class="safari-reload-btn {store.safariLoading ? 'is-spinning' : ''}"
					aria-label="Safari 새로고침"
					onclick={() => store.safariReload()}
				>
					<RotateCw size={14} strokeWidth={2.2} aria-hidden="true" />
				</button>
			</div>
			<div class="safari-icons-row">
				<button
					type="button"
					class="safari-nav-btn"
					disabled={!store.canSafariBack()}
					aria-label="Safari 뒤로 가기"
					onclick={() => store.safariBack()}
				>
					<ChevronLeft size={16} strokeWidth={2.2} aria-hidden="true" />
				</button>
				<button
					type="button"
					class="safari-nav-btn"
					disabled={!store.canSafariForward()}
					aria-label="Safari 앞으로 가기"
					onclick={() => store.safariForward()}
				>
					<ChevronRight size={16} strokeWidth={2.2} aria-hidden="true" />
				</button>
				<span aria-hidden="true" style="display:inline-flex;opacity:0.65">
					<Share size={15} strokeWidth={2} aria-hidden="true" />
				</span>
				<span aria-hidden="true" style="display:inline-flex;opacity:0.65">
					<BookOpen size={15} strokeWidth={2} aria-hidden="true" />
				</span>
				<span aria-hidden="true" style="display:inline-flex;opacity:0.65">
					<Copy size={15} strokeWidth={2} aria-hidden="true" />
				</span>
			</div>
			<div class="ios-home-bar" aria-hidden="true"></div>
		</div>
	{:else if barMode === 'compact'}
		<div class="safari-compact" role="region" aria-label="Safari 축소 주소창">
			<button
				type="button"
				class="safari-compact-pill tnum"
				aria-label="Safari 도구 막대 펼치기"
				onclick={() => store.tapSafariCompact()}
			>
				<Lock size={11} strokeWidth={2.4} aria-hidden="true" />
				<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
					{store.safariUrl()}
				</span>
			</button>
			<div class="ios-home-bar" aria-hidden="true"></div>
		</div>
	{/if}
</div>

<style>
	.ios-statusbar {
		flex-shrink: 0;
		height: 40px;
		padding: 0 20px;
		background: var(--card);
		color: var(--ink-1);
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 0.75rem;
		font-weight: 700;
		user-select: none;
	}
	.ios-island {
		width: 88px;
		height: 22px;
		border-radius: 999px;
		background: #191f28;
	}
	:global([data-tone="T6"]) .ios-island {
		background: #0b0d0f;
	}
	.safari-bottom {
		flex-shrink: 0;
		background: var(--card);
		border-top: 1px solid var(--hairline);
		padding: 8px 14px 6px;
		display: grid;
		gap: 8px;
		user-select: none;
		color: var(--ink-1);
	}
	.safari-url-pill {
		height: 36px;
		border-radius: 12px;
		background: var(--tile);
		padding: 0 10px 0 12px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		font-size: 0.8125rem;
		color: var(--ink-1);
	}
	.safari-url-text {
		flex: 1 1 auto;
		min-width: 0;
		text-align: center;
		font-weight: 700;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.safari-reload-btn {
		position: relative;
		border: 0;
		background: transparent;
		color: var(--ink-2);
		padding: 2px;
		border-radius: 6px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		flex-shrink: 0;
	}
	.safari-reload-btn::after {
		content: "";
		position: absolute;
		inset: -10px;
	}
	.safari-reload-btn.is-spinning {
		animation: safariSpin 360ms linear;
	}
	@keyframes safariSpin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}
	.safari-icons-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 10px;
		color: var(--accent);
		height: 22px;
	}
	.safari-nav-btn {
		position: relative;
		border: 0;
		background: transparent;
		color: var(--accent);
		padding: 2px;
		border-radius: 6px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
	}
	.safari-nav-btn::after {
		content: "";
		position: absolute;
		inset: -10px -12px;
	}
	.safari-nav-btn:disabled {
		opacity: 0.28;
		cursor: default;
	}
	.safari-compact {
		flex-shrink: 0;
		background: var(--card);
		border-top: 1px solid var(--hairline);
		padding: 6px 14px 4px;
		display: grid;
		gap: 6px;
		justify-items: center;
		user-select: none;
	}
	.safari-compact-pill {
		position: relative;
		height: 24px;
		max-width: 240px;
		padding: 0 14px;
		border: 0;
		border-radius: 999px;
		background: var(--tile);
		color: var(--ink-2);
		font-size: 0.75rem;
		font-weight: 700;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		cursor: pointer;
	}
	.safari-compact-pill::after {
		content: "";
		position: absolute;
		inset: -10px -8px;
	}
	.ios-home-bar {
		width: 112px;
		height: 4px;
		border-radius: 999px;
		background: var(--ink-1);
		opacity: 0.22;
		margin: 0 auto;
	}
	.safari-load-bar {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 2.5px;
		background: var(--accent);
		z-index: 95;
		transform-origin: left center;
		animation: safariLoad 380ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
	}
	@keyframes safariLoad {
		0% {
			transform: scaleX(0.08);
			opacity: 1;
		}
		70% {
			transform: scaleX(0.86);
			opacity: 1;
		}
		100% {
			transform: scaleX(1);
			opacity: 0;
		}
	}
</style>
