<script lang="ts">
import { TriangleAlert, XCircle } from '@lucide/svelte';

interface Props {
	/** confirm: 사진 확인 필요 · failed: 분석 실패 */
	kind?: 'confirm' | 'failed';
}

let { kind = 'confirm' }: Props = $props();
</script>

<!-- 타일·행에 붙는 작은 상태 표시. 아이콘 + 글자로 색이 아닌 단서도 준다 -->
{#if kind === 'confirm'}
	<span class="confirm-badge" data-confirm-badge>
		<TriangleAlert size={11} strokeWidth={2.6} aria-hidden="true" />확인
	</span>
{:else}
	<span class="confirm-badge is-failed" data-failed-badge>
		<XCircle size={11} strokeWidth={2.6} aria-hidden="true" />실패
	</span>
{/if}

<style>
	.confirm-badge {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		padding: 1px 6px;
		border-radius: 999px;
		background: var(--confirm-bg);
		color: var(--confirm-ink);
		font-size: 0.6875rem;
		font-weight: 800;
		line-height: 1.4;
		white-space: nowrap;
		box-shadow: 0 0 0 1.5px var(--card);
	}
	.confirm-badge.is-failed {
		background: var(--error-bg);
		color: var(--error-ink);
	}
</style>
