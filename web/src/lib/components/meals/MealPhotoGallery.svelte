<script lang="ts">
interface Props {
	photos: string[];
	label: string;
	/** 사진 위에 얹는 상태(예: 분석 대기). 분석이 끝난 식사는 비운다 */
	overlay?: string;
}

let { photos, label, overlay = '' }: Props = $props();

let index = $state(0);
let track = $state<HTMLDivElement>();

function showNext(): void {
	if (!track) {
		return;
	}
	const next = (index + 1) % photos.length;
	track.scrollTo({ left: next * track.clientWidth });
}

function onScroll(event: Event): void {
	const el = event.currentTarget as HTMLElement;
	index = Math.round(el.scrollLeft / el.clientWidth);
}
</script>

<div class="gallery" data-photo-gallery>
	<div
		class="track"
		role="region"
		aria-label="{label} 사진 {photos.length}장"
		bind:this={track}
		onscroll={onScroll}
	>
		{#each photos as src, i (src)}
			<img class="slide" {src} alt="{label} 사진 {photos.length}장 중 {i + 1}" />
		{/each}
	</div>
	{#if photos.length > 1}
		<button type="button" class="counter tnum" aria-label="{label} 다음 사진 보기, 지금 {index + 1}/{photos.length}" onclick={showNext}>
			<span>{index + 1}/{photos.length}</span>
		</button>
	{/if}
	{#if overlay}
		<span class="overlay">{overlay}</span>
	{/if}
</div>

<style>
	.gallery {
		position: relative;
		border-radius: 12px;
		overflow: hidden;
		background: var(--tile);
	}
	.track {
		display: flex;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	.track::-webkit-scrollbar {
		display: none;
	}
	.slide {
		flex: 0 0 100%;
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		display: block;
		scroll-snap-align: start;
	}
	.counter span,
	.overlay {
		padding: 2px 8px;
		border-radius: 999px;
		background: rgba(16, 18, 20, 0.72);
		color: #ffffff;
		font-size: 0.75rem;
		font-weight: 700;
	}
	/* 보이는 알약은 작게, 누르는 영역은 44px */
	.counter {
		position: absolute;
		right: 0;
		bottom: 0;
		min-width: 44px;
		min-height: 44px;
		padding: 8px;
		display: flex;
		align-items: flex-end;
		justify-content: flex-end;
		border: 0;
		background: transparent;
		cursor: pointer;
	}
	.counter:focus-visible {
		outline: none;
	}
	.counter:focus-visible span {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.overlay {
		position: absolute;
		left: 8px;
		top: 8px;
		max-width: calc(100% - 16px);
		overflow-wrap: anywhere;
	}
</style>
