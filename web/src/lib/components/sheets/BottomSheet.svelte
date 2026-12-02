<script lang="ts">
import type { Snippet } from 'svelte';
import { fade, fly } from 'svelte/transition';
import { motionDuration } from '#lib/ui/motion.ts';

interface Props {
	open: boolean;
	label: string;
	onClose: () => void;
	children: Snippet;
}

let { open, label, onClose, children }: Props = $props();

let dragY = $state(0);
let startY: number | null = null;
let atTop = true;

function handleStart(event: TouchEvent | PointerEvent): void {
	if ('pointerType' in event && event.pointerType === 'touch') {
		return;
	}
	if ('button' in event && event.button > 0) {
		return;
	}
	const target = event.target as HTMLElement | null;
	if (target?.closest('input, textarea, select')) {
		return;
	}
	const panel = event.currentTarget as HTMLElement;
	atTop = (panel.scrollTop || 0) <= 2;
	const pt = 'touches' in event && event.touches[0] ? event.touches[0] : (event as PointerEvent);
	startY = pt.clientY;
}

function handleMove(event: TouchEvent | PointerEvent): void {
	if ('pointerType' in event && event.pointerType === 'touch') {
		return;
	}
	if (startY === null || !atTop) {
		return;
	}
	const pt = 'touches' in event && event.touches[0] ? event.touches[0] : (event as PointerEvent);
	const dy = pt.clientY - startY;
	if (dy > 6) {
		dragY = Math.min(340, dy);
		if (event.cancelable) {
			event.preventDefault();
		}
	} else if (dy <= 0 && dragY > 0) {
		dragY = 0;
	}
}

function handleEnd(): void {
	if (startY === null) {
		return;
	}
	if (dragY > 72) {
		dragY = 0;
		startY = null;
		onClose();
	} else {
		dragY = 0;
		startY = null;
	}
}

function handleBackdropClick(event: MouseEvent): void {
	if (event.target === event.currentTarget) {
		onClose();
	}
}
</script>

{#if open}
	<div
		class="sheet-backdrop"
		in:fade={{ duration: motionDuration(200) }}
		out:fade={{ duration: motionDuration(160) }}
		onclick={handleBackdropClick}
		role="presentation"
	>
		<div
			class="sheet-panel"
			role="dialog"
			aria-modal="true"
			aria-label={label}
			tabindex="-1"
			in:fly={{ y: 120, duration: motionDuration(240), opacity: 1 }}
			out:fly={{ y: 120, duration: motionDuration(180), opacity: 0.4 }}
			style={dragY > 0 ? `transform:translateY(${dragY}px);transition:none` : ''}
			ontouchstart={handleStart}
			ontouchmove={handleMove}
			ontouchend={handleEnd}
			onpointerdown={handleStart}
			onpointermove={handleMove}
			onpointerup={handleEnd}
			onpointercancel={handleEnd}
		>
			<div class="sheet-handle" aria-hidden="true"></div>
			{@render children()}
		</div>
	</div>
{/if}

<style>
	.sheet-backdrop {
		position: absolute;
		inset: 0;
		z-index: 90;
		background: rgba(16, 18, 20, 0.46);
		display: flex;
		align-items: flex-end;
	}
	.sheet-panel {
		width: 100%;
		min-width: 0;
		background: var(--card);
		border-radius: 24px 24px 0 0;
		padding: 12px 16px 24px;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: 12px;
		max-height: 78%;
		overflow-y: auto;
		overflow-x: hidden;
		overscroll-behavior: contain;
		touch-action: pan-y;
	}
	.sheet-handle {
		width: 36px;
		height: 4px;
		border-radius: 999px;
		background: var(--hairline);
		margin: 0 auto 2px;
	}
</style>
