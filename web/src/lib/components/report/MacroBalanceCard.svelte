<script lang="ts">
import { ringDash } from '#lib/domain/meals.ts';

interface MacroTarget {
	label: string;
	avg: number;
	goal: number;
	color: string;
}

interface Props {
	macroTargets: MacroTarget[];
	lead?: string | null;
}

let { macroTargets, lead = null }: Props = $props();
</script>

<section class="w-card report-card" data-fb="리포트 · 목표 영양 균형">
	<div class="report-card-head">
		<h2 class="card-title whitespace-nowrap">영양 균형</h2>
		<span class="card-sub tnum whitespace-nowrap">일평균 / 목표</span>
	</div>
	{#if lead}<p class="card-lead">{lead}</p>{/if}
	<div class="grid grid-cols-3 gap-2 py-0.5">
		{#each macroTargets as macro (macro.label)}
			{@const ratio = macro.goal > 0 ? macro.avg / macro.goal : 0}
			{@const pct = Math.round(ratio * 100)}
			<div class="grid min-w-0 justify-items-center gap-1">
				<div class="relative grid size-14 place-items-center">
					<svg class="size-14" width="56" height="56" viewBox="0 0 52 52" aria-hidden="true">
						<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
						<circle
							cx="26"
							cy="26"
							r="21"
							fill="none"
							stroke={macro.color}
							stroke-width="5"
							stroke-linecap="round"
							stroke-dasharray={ringDash(ratio)}
							transform="rotate(-90 26 26)"
						/>
					</svg>
					<span class="tnum absolute text-xs font-bold text-ink-1">{pct}%</span>
				</div>
				<span class="text-caption font-bold whitespace-nowrap text-ink-1">{macro.label}</span>
				<span class="tnum text-xs whitespace-nowrap text-ink-3">{macro.avg}/{macro.goal}g</span>
			</div>
		{/each}
	</div>
</section>

