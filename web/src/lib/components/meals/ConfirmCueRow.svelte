<script lang="ts">
import { TriangleAlert } from '@lucide/svelte';
import type { Meal } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
	meal: Meal;
}

let { store, meal }: Props = $props();

const text = $derived(`${meal.label} 사진 확인이 필요해요`);
</script>

<!-- C1 한 줄 띠: '확인'은 바로 확정하지 않고 상세의 확인 필요 화면을 연다(사진을 보고 고르게) -->
<div class="cue-row" data-confirm-cue-row={meal.key}>
	<TriangleAlert size={16} strokeWidth={2.3} aria-hidden="true" />
	<span class="cue-text trunc" title={text}>{text}</span>
	<button
		type="button"
		class="t-mini-btn soft cue-btn"
		aria-label="{meal.label} 사진 확인하기"
		onclick={() => store.openMealDetail(meal.key)}
	>
		확인
	</button>
</div>

<style>
	.cue-row {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		min-width: 0;
		padding: 0 4px 0 10px;
		border-radius: 10px;
		background: var(--tile);
		color: var(--confirm-ink);
	}
	.cue-text {
		flex: 1 1 auto;
		min-width: 0;
		font-size: 0.8125rem;
		font-weight: 700;
		color: var(--ink-1);
	}
	.cue-btn {
		flex-shrink: 0;
		min-height: 36px;
		padding: 0 12px;
	}
</style>
