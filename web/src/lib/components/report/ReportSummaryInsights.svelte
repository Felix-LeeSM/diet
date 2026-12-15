<script lang="ts">
import { slide } from 'svelte/transition';
import type { ReportInsight } from '#lib/domain/reports.ts';

interface Props {
	variant: 'I1' | 'I3';
	insights: ReportInsight[];
	title: string;
}

let { variant, insights, title }: Props = $props();

let open = $state(false);
const reducedMotion =
	typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const headline = $derived(insights[0]);
const lineItem =
	"relative pl-3.5 text-sm font-bold break-keep text-ink-1 [overflow-wrap:anywhere] before:absolute before:top-[0.55em] before:left-0 before:size-1.5 before:rounded-full before:bg-accent before:content-['']";
</script>

{#if insights.length > 0}
	<section class="w-card report-card gap-2!" data-fb="리포트 · L0 요약 문장 ({variant})" data-insight-variant={variant}>
		{#if variant === 'I1'}
			<h2 class="card-title">{title}</h2>
			<ul class="m-0 grid list-none gap-1.5 p-0">
				{#each insights as insight (insight.kind)}
					<li class={lineItem}>{insight.text}</li>
				{/each}
			</ul>
		{:else}
			<button
				type="button"
				class="flex min-h-11 cursor-pointer items-center justify-between gap-2.5 bg-transparent p-0 text-left text-ink-1 focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
				aria-expanded={open}
				aria-controls="report-summary-list"
				onclick={() => (open = !open)}
			>
				<span class="grid min-w-0 gap-0.5">
					<span class="text-xs font-bold text-ink-3">{title}</span>
					{#if headline && !open}<span class="text-sm font-bold break-keep [overflow-wrap:anywhere]">{headline.text}</span>{/if}
				</span>
				<span class="inline-block shrink-0 transition-transform duration-180 ease-[ease] motion-reduce:transition-none {open ? '-rotate-90' : 'rotate-90'}" aria-hidden="true">›</span>
			</button>
			{#if open}
				<ul id="report-summary-list" class="m-0 grid list-none gap-1.5 p-0" transition:slide={{ duration: reducedMotion ? 0 : 200 }}>
					{#each insights as insight (insight.kind)}
						<li class={lineItem}>{insight.text}</li>
					{/each}
				</ul>
			{/if}
		{/if}
	</section>
{/if}

