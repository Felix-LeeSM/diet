<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
	<section class="w-card" data-fb="알림함 · 최근 알림 목록">
		<h2 class="card-title">{store.role === 'trainer' ? '트레이너 알림함' : '회원 알림함'}</h2>
		<div>
			{#each store.currentAlerts() as alert (alert.id)}
				<button type="button" class="food-edit-row" onclick={() => store.openAlert(alert)}>
					<div class="wrap">
						<div style="display:flex;align-items:center;gap:6px">
							{#if !alert.read}
								<span class="unread-dot" aria-hidden="true"></span>
							{/if}
							<strong>{alert.title}</strong>
						</div>
						<div class="card-sub wrap">{alert.body}</div>
					</div>
					<span class="card-sub tnum" style="flex-shrink:0">{alert.time}</span>
				</button>
			{/each}
		</div>
	</section>
</div>

<style>
	.unread-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--accent);
		flex-shrink: 0;
	}
</style>
