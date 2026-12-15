<script lang="ts">
import type { CalendarLayer, PeriodDayCell, ReportPeriod } from '#lib/domain/reports.ts';
import type { PatternVariant, TaggedMeal } from '#lib/domain/types.ts';
import MealPatternBody from './MealPatternBody.svelte';

interface Props {
	meals: TaggedMeal[];
	period: ReportPeriod;
	variant: PatternVariant;
	layer: CalendarLayer;
	onLayerChange: (layer: CalendarLayer) => void;
	calendarCells: PeriodDayCell[] | null;
	lead?: string | null;
}

let { meals, period, variant, layer, onLayerChange, calendarCells, lead = null }: Props = $props();
</script>

<section class="w-card report-card" data-fb="리포트 · 식사 패턴 ({variant})">
	<div class="report-card-head">
		<h2 class="card-title whitespace-nowrap">식사 패턴</h2>
		<span class="card-sub tnum whitespace-nowrap">사진 기록 {meals.length}끼 기준</span>
	</div>
	{#if lead}<p class="card-lead">{lead}</p>{/if}
	<MealPatternBody {meals} {period} {variant} {layer} {onLayerChange} {calendarCells} insightPick={null} />
</section>
