<script lang="ts">
import type { AccountRole } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const multiRole = $derived(store.accountRoles.length > 1);
const orderedRoles = $derived(store.orderedAccountRoles());

function shortRoleLabel(role: AccountRole): string {
	if (role === 'trainer') {
		return '트레이너';
	}
	if (role === 'admin') {
		return '운영';
	}
	return '내 식단';
}
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
	<section class="w-card" data-fb="알림함 · 최근 알림 목록">
		<div class="card-head">
			<h2 class="card-title">
				{multiRole
					? '전체 알림함'
					: store.role === 'trainer'
						? '트레이너 알림함'
						: store.role === 'admin'
							? '운영 알림함'
							: '회원 알림함'}
			</h2>
			{#if multiRole && store.unreadCount() > 0}
				<span class="card-sub tnum">안 읽음 {store.unreadCount()}</span>
			{/if}
		</div>

		{#if multiRole}
			<div class="alert-filter-row" role="group" aria-label="역할별 알림 필터">
				<button
					type="button"
					class="alert-filter-btn tnum"
					aria-pressed={store.alertsFilter === 'all'}
					onclick={() => {
						store.alertsFilter = 'all';
					}}
				>
					전체{#if store.unreadCount() > 0}{' · '}{store.unreadCount()}{/if}
				</button>
				{#each orderedRoles as r (r)}
					<button
						type="button"
						class="alert-filter-btn tnum"
						aria-pressed={store.alertsFilter === r}
						onclick={() => {
							store.alertsFilter = r;
						}}
					>
						{shortRoleLabel(r)}{#if store.unreadCount(r) > 0}{' · '}{store.unreadCount(r)}{/if}
					</button>
				{/each}
			</div>
		{/if}

		<div>
			{#each store.currentAlerts() as alert (`${alert.role}-${alert.id}`)}
				<button type="button" class="food-edit-row" onclick={() => store.openAlert(alert)}>
					<div class="wrap" style="min-width:0">
						<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">
							{#if !alert.read}
								<span class="unread-dot" aria-hidden="true"></span>
							{/if}
							{#if multiRole}
								<span class="role-badge {alert.role === store.role ? 'is-current' : ''}">
									{shortRoleLabel(alert.role)}
								</span>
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
	.alert-filter-row {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 4px;
	}
	.alert-filter-btn {
		min-width: 44px;
		min-height: 44px;
		padding: 4px 10px;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--card);
		color: var(--ink-2);
		font-size: 0.8125rem;
		font-weight: 700;
		cursor: pointer;
	}
	.alert-filter-btn[aria-pressed="true"] {
		background: var(--accent-soft);
		border-color: var(--accent);
		color: var(--accent);
	}
	.role-badge {
		display: inline-flex;
		align-items: center;
		padding: 1px 7px;
		border-radius: 999px;
		background: var(--tile);
		color: var(--ink-2);
		font-size: 0.75rem;
		font-weight: 700;
		flex-shrink: 0;
	}
	.role-badge.is-current {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.unread-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--accent);
		flex-shrink: 0;
	}
</style>
