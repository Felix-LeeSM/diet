<script lang="ts">
import { Check, HelpCircle, MessageCircle, X, XCircle } from '@lucide/svelte';
import { fly } from 'svelte/transition';
import type { NavMode, ToastSample, ToastVariant } from '#lib/domain/types.ts';
import { motionDuration } from '#lib/ui/motion.ts';
import ToastLayer from './ToastLayer.svelte';

interface Props {
	visible: boolean;
	variant: ToastVariant;
	nav: NavMode;
	toast: ToastSample;
	onAct: () => void;
	onDismiss: () => void;
	onPause: () => void;
	onResume: () => void;
	/** 보이는 알림 뒤에 쌓인 개수 */
	more: number;
	cta: string;
	/** 보이는 내용이 바뀔 때마다 늘어, 바뀐 내용만 짧게 들어오게 한다 */
	shownSeq: number;
	/** 화면 낭독기에는 가장 최근 알림 하나만 읽어 준다 */
	announce: string;
	announceSeq: number;
}

let {
	visible,
	variant,
	nav,
	toast,
	onAct,
	onDismiss,
	onPause,
	onResume,
	more,
	cta,
	shownSeq,
	announce,
	announceSeq
}: Props = $props();

const bottomClass = $derived(nav === 'B4' ? 'is-dock' : '');
const swapIn = { y: 6, duration: motionDuration(180), opacity: 0 };
</script>

{#snippet moreBadge()}
	{#if more > 0}
		<span class="toast-more tnum"><span aria-hidden="true">+{more}</span><span class="sr-only">알림 {more}건 더</span></span>
	{/if}
{/snippet}

<div class="sr-only" role="status" aria-live="polite">
	{#key announceSeq}
		{#if visible && announce}<span>{announce}</span>{/if}
	{/key}
</div>

<ToastLayer raiseKey={visible ? announceSeq : null}>
	{#if visible && variant === 'N1'}
		<div
			class="toast-top-layer"
			data-fb="상단 알림 배너 (Toast N1)"
			in:fly={{ y: -18, duration: motionDuration(220), opacity: 0 }}
			out:fly={{ y: -14, duration: motionDuration(160), opacity: 0 }}
		>
			<div
				class="toast-top-card"
				role="group"
				aria-label="알림"
				onmouseenter={onPause}
				onmouseleave={onResume}
				onfocusin={onPause}
				onfocusout={onResume}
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
				{#key shownSeq}
					<div class="toast-copy wrap" in:fly={swapIn}>
						<div class="toast-title">{toast.title}</div>
						{#if toast.body}<div class="toast-body wrap">{toast.body}</div>{/if}
					</div>
				{/key}
				{@render moreBadge()}
				<button type="button" class="toast-act-btn" onclick={onAct}>{cta}</button>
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
				role="group"
				aria-label="알림"
				onmouseenter={onPause}
				onmouseleave={onResume}
				onfocusin={onPause}
				onfocusout={onResume}
			>
				{#key shownSeq}
					<div class="toast-copy wrap" in:fly={swapIn}>
						<div class="toast-title">{toast.title}</div>
						{#if toast.body}<div class="toast-body wrap">{toast.body}</div>{/if}
					</div>
				{/key}
				{@render moreBadge()}
				<button type="button" class="toast-act-btn" onclick={onAct}>{cta}</button>
				<button
					type="button"
					class="toast-close-btn"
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
				role="group"
				aria-label="알림"
				onmouseenter={onPause}
				onmouseleave={onResume}
				onfocusin={onPause}
				onfocusout={onResume}
			>
				<span class="toast-status-dot {toast.kind}" aria-hidden="true"></span>
				{#key shownSeq}
					<span class="toast-title trunc" title={toast.title} in:fly={swapIn}>{toast.title}</span>
				{/key}
				{@render moreBadge()}
				<button type="button" class="toast-act-btn" style="border-radius:999px" onclick={onAct}>
					{cta}
				</button>
				<button
					type="button"
					class="toast-close-btn"
					aria-label="알림 닫기"
					onclick={onDismiss}
				>
					<X size={14} strokeWidth={2.2} aria-hidden="true" />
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
				role="group"
				aria-label="알림"
				onmouseenter={onPause}
				onmouseleave={onResume}
				onfocusin={onPause}
				onfocusout={onResume}
			>
				<span class="toast-status-dot {toast.kind}" aria-hidden="true"></span>
				{#key shownSeq}
					<span class="toast-title trunc" title={toast.title} in:fly={swapIn}>{toast.title}</span>
				{/key}
				{@render moreBadge()}
				<button type="button" class="toast-act-btn" style="border-radius:999px" onclick={onAct}>
					{cta}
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
				role="group"
				aria-label="알림"
				onmouseenter={onPause}
				onmouseleave={onResume}
				onfocusin={onPause}
				onfocusout={onResume}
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
				{#key shownSeq}
					<span class="toast-title trunc" title={toast.title} in:fly={swapIn}>{toast.title}</span>
				{/key}
				{@render moreBadge()}
				<button type="button" class="toast-act-btn" style="border-radius:999px" onclick={onAct}>
					{cta}
				</button>
				<button type="button" class="toast-close-btn" aria-label="알림 닫기" onclick={onDismiss}>
					<X size={14} strokeWidth={2.2} aria-hidden="true" />
				</button>
			</div>
		</div>
	{/if}
</ToastLayer>

<style>
	.toast-more {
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
	/* 좌우 64px 은 상단 알림함 버튼(44px)을 가리지 않는 폭이다 */
	.toast-pill-layer {
		position: absolute;
		top: 12px;
		left: 64px;
		right: 64px;
		z-index: 80;
		pointer-events: none;
		display: flex;
		justify-content: center;
	}
	.toast-pill-card {
		pointer-events: auto;
		background: var(--toast-card-bg);
		color: var(--toast-card-ink);
		border: 1px solid var(--hairline);
		border-radius: 999px;
		padding: 4px 8px 4px 12px;
		box-shadow: var(--toast-card-shadow);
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
	.toast-bottom-layer.is-dock {
		bottom: 66px;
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
		background: var(--toast-card-bg);
		color: var(--toast-card-ink);
		border: 1px solid var(--hairline);
		border-radius: 16px;
		padding: 8px 12px;
		box-shadow: var(--toast-card-shadow);
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
</style>
