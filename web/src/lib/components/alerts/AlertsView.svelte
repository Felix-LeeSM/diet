<script lang="ts">
import type { AccountRole } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const multiRole = $derived(store.accountRoles.length > 1);
const orderedRoles = $derived(store.orderedAccountRoles());
const FILTER_BTN =
	'tnum min-h-11 min-w-11 cursor-pointer rounded-full border border-hairline bg-card px-2.5 py-1 text-caption font-bold text-ink-2 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent';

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

<div class="grid grid-cols-[minmax(0,1fr)] gap-3">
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
			<div class="mb-1 flex flex-wrap gap-1.5" role="group" aria-label="역할별 알림 필터">
				<button
					type="button"
					class="alert-filter-btn {FILTER_BTN}"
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
						class="alert-filter-btn {FILTER_BTN}"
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
					<div class="wrap min-w-0">
						<div class="flex flex-wrap items-center gap-1.5">
							{#if !alert.read}
								<span class="size-2 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>
							{/if}
							{#if multiRole}
								<span
									class="inline-flex shrink-0 items-center rounded-full px-1.75 py-px text-xs font-bold {alert.role ===
									store.role
										? 'bg-accent-soft text-accent'
										: 'bg-tile text-ink-2'}"
								>
									{shortRoleLabel(alert.role)}
								</span>
							{/if}
							<strong>{alert.title}</strong>
						</div>
						<div class="card-sub wrap">{alert.body}</div>
					</div>
					<span class="card-sub tnum shrink-0">{alert.time}</span>
				</button>
			{/each}
		</div>
	</section>
</div>
