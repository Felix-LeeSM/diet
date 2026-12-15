<script lang="ts">
interface Props {
	marksLabel: string | null;
	withGlyphs: boolean;
}

let { marksLabel, withGlyphs }: Props = $props();

const item = 'inline-flex items-center gap-1 whitespace-nowrap';
const swatch = 'size-3 shrink-0 rounded-full';
const pip = 'size-1 shrink-0 rounded-full bg-ink-1';
</script>

<div class="tnum flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
	{#if marksLabel}
		<span class={item}
			><span class="{swatch} bg-heat-2-bg inset-ring-2 inset-ring-accent" aria-hidden="true"></span>{marksLabel}</span
		>
		<span class={item}><span class={pip} aria-hidden="true"></span>끼니 수</span>
	{:else}
		<span class={item}><span class="{swatch} bg-heat-2-bg" aria-hidden="true"></span>적정</span>
		<span class={item}
			><span
				class="{swatch} bg-tile outline-[0.09375rem] -outline-offset-[0.09375rem] outline-ink-3 outline-dashed"
				aria-hidden="true"
			></span>일부</span
		>
		<span class={item}
			><span class="{swatch} bg-tile" aria-hidden="true"></span><span class={pip} aria-hidden="true"></span>초과</span
		>
	{/if}
	{#if withGlyphs}
		<span class="inline-flex items-center gap-1 break-keep whitespace-normal [overflow-wrap:anywhere]"
			>집 집밥 · 외 외식 · 포 포장 · 배 배달 · 술 음주</span
		>
	{/if}
</div>
