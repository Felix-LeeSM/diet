<script lang="ts">
import type { Sourced } from '#lib/domain/reports.ts';
import type { PlaceGuess } from '#lib/domain/types.ts';

interface Props {
	place: Sourced<PlaceGuess>;
}

let { place }: Props = $props();

const text = $derived(place.value === '모름' ? '장소 모름' : place.value);
</script>

{#if place.source === 'guess'}
	<span class="underline decoration-ink-3 decoration-dotted decoration-[0.09375rem] underline-offset-3" title="자동으로 추정했어요">{text}<span class="sr-only"> (자동 추정)</span></span>
{:else}
	<span>{text}<span class="sr-only"> (사용자 입력)</span></span>
{/if}

