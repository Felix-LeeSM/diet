<script lang="ts">
import { Check, HelpCircle, MessageCircle, X, XCircle } from '@lucide/svelte';
import { fly } from 'svelte/transition';
import type { NavMode, ToastSample, ToastVariant } from '#lib/domain/types.ts';
import { motionDuration } from '#lib/ui/motion.ts';

interface Props {
	visible: boolean;
	variant: ToastVariant;
	nav: NavMode;
	toast: ToastSample;
	onAct: () => void;
	onDismiss: () => void;
	onPause: () => void;
	onResume: () => void;
}

let { visible, variant, nav, toast, onAct, onDismiss, onPause, onResume }: Props = $props();

const bottomClass = $derived(
	nav === 'B2' || nav === 'B3' ? 'is-low' : nav === 'B4' ? 'is-dock' : ''
);
</script>

{#if visible && variant === 'N1'}
	<div
		class="toast-top-layer"
		data-fb="상단 알림 배너 (Toast N1)"
		in:fly={{ y: -18, duration: motionDuration(220), opacity: 0 }}
		out:fly={{ y: -14, duration: motionDuration(160), opacity: 0 }}
	>
		<div
			class="toast-top-card"
			role="status"
			aria-live="polite"
			onmouseenter={onPause}
			onmouseleave={onResume}
		>
			<span class="toast-badge-icon {toast.kind}" aria-hidden="true">
				{#if toast.kind === 'ok'}
					<Check size={18} strokeWidth={2.4} aria-hidden="true" />
				{:else if toast.kind === 'confirm'}
					<HelpCircle size={18} strokeWidth={2.2} aria-hidden="true" />
				{:else if toast.kind === 'info'}
					<MessageCircle size={18} strokeWidth={2.2} aria-hidden="true" />
				{:else}
					<XCircle size={18} strokeWidth={2.2} aria-hidden="true" />
				{/if}
			</span>
			<div class="toast-copy wrap">
				<div class="toast-title">{toast.title}</div>
				<div class="toast-body wrap">{toast.body}</div>
			</div>
			<button type="button" class="toast-act-btn" onclick={onAct}>{toast.cta}</button>
			<button type="button" class="toast-close-btn" aria-label="알림 닫기" onclick={onDismiss}>
				<X size={15} strokeWidth={2.2} aria-hidden="true" />
			</button>
		</div>
	</div>
{/if}

{#if visible && variant === 'N2'}
	<div
		class="toast-bottom-layer {bottomClass}"
		data-fb="하단 스낵바 (Toast N2)"
		in:fly={{ y: 14, duration: motionDuration(220), opacity: 0 }}
		out:fly={{ y: 12, duration: motionDuration(160), opacity: 0 }}
	>
		<div
			class="snackbar-pill"
			role="status"
			aria-live="polite"
			onmouseenter={onPause}
			onmouseleave={onResume}
		>
			<div class="toast-copy wrap">
				<div class="toast-title">{toast.title}</div>
				<div class="toast-body wrap" style="color:var(--snack-sub)">{toast.body}</div>
			</div>
			<button type="button" class="snack-act-btn" onclick={onAct}>{toast.cta}</button>
			<button
				type="button"
				class="toast-close-btn"
				style="color:var(--snack-sub)"
				aria-label="알림 닫기"
				onclick={onDismiss}
			>
				<X size={15} strokeWidth={2.2} aria-hidden="true" />
			</button>
		</div>
	</div>
{/if}

{#if visible && variant === 'N3'}
	<div
		class="toast-pill-layer"
		data-fb="상단 컴팩트 알약 토스트 (Toast N3)"
		in:fly={{ y: -16, duration: motionDuration(200), opacity: 0 }}
		out:fly={{ y: -12, duration: motionDuration(150), opacity: 0 }}
	>
		<div
			class="toast-pill-card"
			role="status"
			aria-live="polite"
			onmouseenter={onPause}
			onmouseleave={onResume}
		>
			<span class="pulse-dot" style="background:var(--snack-act)" aria-hidden="true"></span>
			<span class="toast-title trunc" title={toast.title}>{toast.title}</span>
			<button type="button" class="snack-act-btn" style="padding:4px 10px" onclick={onAct}>
				{toast.cta}
			</button>
			<button
				type="button"
				class="toast-close-btn"
				style="color:var(--snack-sub)"
				aria-label="알림 닫기"
				onclick={onDismiss}
			>
				<X size={14} strokeWidth={2.2} aria-hidden="true" />
			</button>
		</div>
	</div>
{/if}

{#if visible && variant === 'N4'}
	<div
		class="toast-top-layer"
		data-fb="상단 포인트 라인 알림 (Toast N4)"
		in:fly={{ y: -18, duration: motionDuration(220), opacity: 0 }}
		out:fly={{ y: -14, duration: motionDuration(160), opacity: 0 }}
	>
		<div
			class="toast-top-card"
			role="status"
			aria-live="polite"
			onmouseenter={onPause}
			onmouseleave={onResume}
		>
			<span class="toast-stripe {toast.kind}" aria-hidden="true"></span>
			<div class="toast-copy wrap">
				<div class="toast-title">{toast.title}</div>
				<div class="toast-body wrap">{toast.body}</div>
			</div>
			<button type="button" class="toast-act-btn" onclick={onAct}>{toast.cta}</button>
			<button type="button" class="toast-close-btn" aria-label="알림 닫기" onclick={onDismiss}>
				<X size={15} strokeWidth={2.2} aria-hidden="true" />
			</button>
		</div>
	</div>
{/if}

{#if visible && variant === 'N5'}
	<div
		class="toast-bottom-layer {bottomClass}"
		style="display:flex;justify-content:center"
		data-fb="하단 플로팅 미니 알약 (Toast N5)"
		in:fly={{ y: 14, duration: motionDuration(200), opacity: 0 }}
		out:fly={{ y: 10, duration: motionDuration(150), opacity: 0 }}
	>
		<div
			class="toast-light-pill"
			role="status"
			aria-live="polite"
			onmouseenter={onPause}
			onmouseleave={onResume}
		>
			<span class="toast-status-dot {toast.kind}" aria-hidden="true"></span>
			<span class="toast-title trunc" title={toast.title}>{toast.title}</span>
			<button type="button" class="toast-act-btn" style="border-radius:999px" onclick={onAct}>
				{toast.cta}
			</button>
			<button type="button" class="toast-close-btn" aria-label="알림 닫기" onclick={onDismiss}>
				<X size={14} strokeWidth={2.2} aria-hidden="true" />
			</button>
		</div>
	</div>
{/if}

{#if visible && variant === 'N6'}
	<div
		class="toast-top-layer"
		style="display:flex;justify-content:center"
		data-fb="상단 라이트 캡슐 알림 (Toast N6)"
		in:fly={{ y: -16, duration: motionDuration(200), opacity: 0 }}
		out:fly={{ y: -12, duration: motionDuration(150), opacity: 0 }}
	>
		<div
			class="toast-light-pill"
			role="status"
			aria-live="polite"
			onmouseenter={onPause}
			onmouseleave={onResume}
		>
			<span class="toast-mini-icon {toast.kind}" aria-hidden="true">
				{#if toast.kind === 'ok'}
					<Check size={14} strokeWidth={2.5} aria-hidden="true" />
				{:else if toast.kind === 'confirm'}
					<HelpCircle size={14} strokeWidth={2.3} aria-hidden="true" />
				{:else if toast.kind === 'info'}
					<MessageCircle size={14} strokeWidth={2.3} aria-hidden="true" />
				{:else}
					<XCircle size={14} strokeWidth={2.3} aria-hidden="true" />
				{/if}
			</span>
			<span class="toast-title trunc" title={toast.title}>{toast.title}</span>
			<button type="button" class="toast-act-btn" style="border-radius:999px" onclick={onAct}>
				{toast.cta}
			</button>
			<button type="button" class="toast-close-btn" aria-label="알림 닫기" onclick={onDismiss}>
				<X size={14} strokeWidth={2.2} aria-hidden="true" />
			</button>
		</div>
	</div>
{/if}

<style>
	.toast-top-layer {
		position: absolute;
		top: 12px;
		left: 12px;
		right: 12px;
		z-index: 80;
		pointer-events: none;
	}
	.toast-top-card {
		pointer-events: auto;
		background: var(--toast-card-bg);
		color: var(--toast-card-ink);
		border-radius: 16px;
		padding: 8px 12px;
		box-shadow: var(--toast-card-shadow);
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.toast-pill-layer {
		position: absolute;
		top: 12px;
		left: 12px;
		right: 64px;
		z-index: 80;
		pointer-events: none;
		display: flex;
		justify-content: flex-start;
	}
	.toast-pill-card {
		pointer-events: auto;
		background: var(--snack-bg);
		color: var(--snack-ink);
		border-radius: 999px;
		padding: 4px 8px 4px 12px;
		box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);
		display: inline-flex;
		align-items: center;
		gap: 4px;
		max-width: 100%;
		min-width: 0;
	}
	.toast-badge-icon {
		width: 36px;
		height: 36px;
		border-radius: 8px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}
	.toast-badge-icon.ok {
		background: var(--ok-bg);
		color: var(--ok-ink);
	}
	.toast-badge-icon.confirm {
		background: var(--confirm-bg);
		color: var(--confirm-ink);
	}
	.toast-badge-icon.info {
		background: var(--info-bg);
		color: var(--info-ink);
	}
	.toast-badge-icon.error {
		background: var(--error-bg);
		color: var(--error-ink);
	}
	.toast-copy {
		flex: 1 1 auto;
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.toast-title {
		font-size: 0.8125rem;
		font-weight: 700;
		line-height: 1.3;
	}
	.toast-body {
		font-size: 0.75rem;
		color: var(--toast-card-sub);
		line-height: 1.35;
	}
	.toast-act-btn {
		position: relative;
		height: 30px;
		padding: 0 10px;
		border: 0;
		border-radius: 8px;
		background: var(--accent-soft);
		color: var(--accent);
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
		flex-shrink: 0;
		white-space: nowrap;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.toast-act-btn::after {
		content: "";
		position: absolute;
		inset: -7px -4px;
	}
	.toast-close-btn {
		position: relative;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: var(--toast-card-sub);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		flex-shrink: 0;
	}
	.toast-close-btn::after {
		content: "";
		position: absolute;
		inset: -6px;
	}
	.toast-close-btn:hover {
		background: var(--tile);
	}
	.toast-bottom-layer {
		position: absolute;
		bottom: 68px;
		left: 12px;
		right: 12px;
		z-index: 80;
		pointer-events: none;
	}
	.toast-bottom-layer.is-low {
		bottom: 16px;
	}
	.toast-bottom-layer.is-dock {
		bottom: 66px;
	}
	.toast-stripe {
		width: 4px;
		align-self: stretch;
		min-height: 32px;
		border-radius: 999px;
		flex-shrink: 0;
	}
	.toast-stripe.ok {
		background: var(--ok-ink);
	}
	.toast-stripe.confirm {
		background: var(--confirm-ink);
	}
	.toast-stripe.info {
		background: var(--info-ink);
	}
	.toast-stripe.error {
		background: var(--error-ink);
	}
	.toast-light-pill {
		pointer-events: auto;
		background: var(--toast-card-bg);
		color: var(--toast-card-ink);
		border: 1px solid var(--hairline);
		border-radius: 999px;
		padding: 4px 6px 4px 12px;
		box-shadow: var(--toast-card-shadow);
		display: inline-flex;
		align-items: center;
		gap: 6px;
		max-width: 100%;
		min-width: 0;
	}
	.toast-status-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		flex-shrink: 0;
	}
	.toast-status-dot.ok {
		background: var(--ok-ink);
	}
	.toast-status-dot.confirm {
		background: var(--confirm-ink);
	}
	.toast-status-dot.info {
		background: var(--info-ink);
	}
	.toast-status-dot.error {
		background: var(--error-ink);
	}
	.toast-mini-icon {
		width: 24px;
		height: 24px;
		border-radius: 999px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}
	.toast-mini-icon.ok {
		background: var(--ok-bg);
		color: var(--ok-ink);
	}
	.toast-mini-icon.confirm {
		background: var(--confirm-bg);
		color: var(--confirm-ink);
	}
	.toast-mini-icon.info {
		background: var(--info-bg);
		color: var(--info-ink);
	}
	.toast-mini-icon.error {
		background: var(--error-bg);
		color: var(--error-ink);
	}
	.snackbar-pill {
		pointer-events: auto;
		background: var(--snack-bg);
		color: var(--snack-ink);
		border-radius: 16px;
		padding: 8px 12px;
		box-shadow: 0 10px 26px rgba(0, 0, 0, 0.24);
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.snack-act-btn {
		position: relative;
		height: 30px;
		padding: 0 10px;
		border: 0;
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.14);
		color: var(--snack-act);
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
		flex-shrink: 0;
		white-space: nowrap;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.snack-act-btn::after {
		content: "";
		position: absolute;
		inset: -7px -4px;
	}
</style>
