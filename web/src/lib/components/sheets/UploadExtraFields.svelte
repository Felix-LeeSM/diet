<script lang="ts">
import { PLACES } from '#lib/domain/reports.ts';
import type { MealPlace, UploadExtraVariant } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	variant: UploadExtraVariant;
}

let { store, variant }: Props = $props();

let radios = $state<HTMLButtonElement[]>([]);

// 이미 고른 장소를 다시 누르면 선택을 지워 자동 추정으로 돌린다
function togglePlace(place: MealPlace): void {
	store.uploadPlace = store.uploadPlace === place ? null : place;
}

function onRadioKey(event: KeyboardEvent, idx: number): void {
	const step =
		event.key === 'ArrowRight' || event.key === 'ArrowDown'
			? 1
			: event.key === 'ArrowLeft' || event.key === 'ArrowUp'
				? -1
				: 0;
	if (step === 0) {
		return;
	}
	event.preventDefault();
	const next = (idx + step + PLACES.length) % PLACES.length;
	const place = PLACES[next];
	if (place) {
		store.uploadPlace = place;
	}
	radios[next]?.focus();
}

function tabStop(idx: number): number {
	const checkedIdx = store.uploadPlace ? PLACES.indexOf(store.uploadPlace) : 0;
	return idx === checkedIdx ? 0 : -1;
}
</script>

{#snippet placeIcon(place: MealPlace)}
	<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
		{#if place === '집밥'}
			<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />
		{:else if place === '외식'}
			<path d="M7 4v7m-2-7v4a2 2 0 0 0 4 0V4M7 11v9M16.5 4c-1.7 1-2.5 3-2.5 6h2.5v10" />
		{:else if place === '포장'}
			<path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8" />
		{:else}
			<path d="M4 16.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M15 16.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M9 16.5h6l-2-7h-3M13 9.5h3l2 7M6.5 9.5H10" />
		{/if}
	</svg>
{/snippet}

{#snippet placeGroup(style: 'chips' | 'segment')}
	<div class="place-group {style}" role="radiogroup" aria-labelledby="upload-place-label">
		{#each PLACES as place, idx (place)}
			<button
				bind:this={radios[idx]}
				type="button"
				role="radio"
				class="place-opt"
				aria-checked={store.uploadPlace === place}
				tabindex={tabStop(idx)}
				onclick={() => togglePlace(place)}
				onkeydown={(event) => onRadioKey(event, idx)}
			>
				{#if style === 'segment'}{@render placeIcon(place)}{/if}
				<span>{place}</span>
			</button>
		{/each}
	</div>
{/snippet}

{#snippet alcoholToggle(style: 'chip' | 'switch')}
	<button
		type="button"
		class="alcohol {style}"
		aria-pressed={store.uploadAlcohol}
		onclick={() => (store.uploadAlcohol = !store.uploadAlcohol)}
	>
		{#if style === 'switch'}
			<span class="switch-track" aria-hidden="true"><span class="switch-knob"></span></span>
		{:else}
			<span class="check" aria-hidden="true">{store.uploadAlcohol ? '✓' : '+'}</span>
		{/if}
		<span>술 마셨어요</span>
	</button>
{/snippet}

{#snippet fields(style: 'chips' | 'segment')}
	<div class="fields">
		<div class="field">
			<span id="upload-place-label" class="field-label">장소 <span class="opt">(선택)</span></span>
			{@render placeGroup(style)}
		</div>
		{@render alcoholToggle(style === 'segment' ? 'switch' : 'chip')}
		<p class="hint">고르지 않으면 사진과 설명으로 자동 추정해요. 다시 누르면 선택이 풀려요.</p>
	</div>
{/snippet}

<div class="extra" data-upload-extra={variant}>
	{#if variant === 'U1'}
		{@render fields('chips')}
	{:else}
		{@render fields('segment')}
	{/if}
</div>

<style>
	.extra {
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	.fields {
		display: grid;
		gap: 10px;
		min-width: 0;
	}
	.field {
		display: grid;
		gap: 6px;
		min-width: 0;
	}
	.field-label {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-2);
	}
	.opt {
		font-weight: 500;
		color: var(--ink-3);
	}
	.hint {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ink-3);
		overflow-wrap: anywhere;
		word-break: keep-all;
	}
	.place-group.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.place-group.chips .place-opt {
		min-height: 44px;
		padding: 0 16px;
		border-radius: 22px;
		background: var(--tile);
		color: var(--ink-2);
	}
	.place-group.chips .place-opt[aria-checked="true"] {
		background: var(--day-active-bg);
		color: var(--day-active-fg);
	}
	.place-group.chips .place-opt[aria-checked="true"]::before {
		content: "✓";
		margin-right: 4px;
	}
	.place-group.segment {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 2px;
		padding: 3px;
		border-radius: 12px;
		background: var(--tile);
	}
	.place-group.segment .place-opt {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 2px;
		min-height: 52px;
		min-width: 0;
		padding: 4px 2px;
		border-radius: 9px;
		background: transparent;
		color: var(--ink-2);
	}
	.place-group.segment .place-opt[aria-checked="true"] {
		background: var(--card);
		color: var(--ink-1);
		box-shadow: inset 0 0 0 1.5px var(--ink-1);
	}
	.place-opt {
		border: 0;
		font: inherit;
		font-size: 0.8125rem;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
	}
	.place-opt:focus-visible,
	.alcohol:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.icon {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.alcohol {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		justify-self: start;
		min-height: 44px;
		padding: 0 14px 0 10px;
		border: 0;
		border-radius: 22px;
		background: var(--tile);
		color: var(--ink-2);
		font: inherit;
		font-size: 0.8125rem;
		font-weight: 700;
		cursor: pointer;
	}
	.alcohol.chip[aria-pressed="true"] {
		background: var(--day-active-bg);
		color: var(--day-active-fg);
	}
	.check {
		display: inline-grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--card);
		color: var(--ink-1);
		font-size: 0.75rem;
	}
	.alcohol.switch {
		background: transparent;
		padding-left: 0;
		color: var(--ink-1);
	}
	.switch-track {
		position: relative;
		width: 40px;
		height: 24px;
		border-radius: 12px;
		background: var(--tile);
		box-shadow: inset 0 0 0 1px var(--hairline);
		transition: background-color 160ms ease;
	}
	.switch-knob {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--card);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
		transition: transform 160ms ease;
	}
	.alcohol.switch[aria-pressed="true"] .switch-track {
		background: var(--accent);
	}
	.alcohol.switch[aria-pressed="true"] .switch-knob {
		transform: translateX(16px);
	}
	@media (prefers-reduced-motion: reduce) {
		.switch-track,
		.switch-knob {
			transition: none;
		}
	}
</style>
