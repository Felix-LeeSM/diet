<script lang="ts">
import { Bell, Calendar, ChevronLeft, MoreVertical } from '@lucide/svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const topBorderStyle = $derived(
	store.navTab !== 'today' ||
		(store.role === 'trainer' && !store.trainerViewingMember) ||
		store.role === 'admin'
		? 'border-bottom:1px solid var(--hairline)'
		: ''
);
</script>

{#if store.authView === 'app' && store.subView === 'main'}
	<div style="position:relative">
		<header class="m-topbar" style={topBorderStyle}>
			{#if store.navTab === 'today' && store.role === 'trainee'}
				<button
					type="button"
					class="date-title-btn"
					aria-label="달력에서 날짜 선택"
					onclick={() => store.openCalendarSheet()}
				>
					<h1 class="m-month-title">{store.selectedDateTitle()}</h1>
					<Calendar
						size={16}
						strokeWidth={2.1}
						style="color:var(--ink-3);flex-shrink:0"
						aria-hidden="true"
					/>
				</button>
			{:else if store.navTab === 'today' && store.role === 'trainer' && !store.trainerViewingMember}
				<h1 class="m-month-title">담당 회원 (김트레이너)</h1>
			{:else if store.navTab === 'today' && store.role === 'trainer' && store.trainerViewingMember}
				<button
					type="button"
					class="text-btn"
					style="min-width:0;flex:1 1 auto;justify-content:flex-start"
					onclick={() => store.backToTrainerList()}
				>
					<ChevronLeft size={18} strokeWidth={2.2} style="flex-shrink:0" aria-hidden="true" />
					<span class="trunc" title="{store.activeMemberObj().name} 회원">
						{store.activeMemberObj().name} 회원
					</span>
				</button>
			{:else if store.navTab === 'today' && store.role === 'admin'}
				<h1 class="m-month-title">운영 현황</h1>
			{:else if store.navTab === 'report'}
				<h1
					class="m-month-title trunc"
					title={store.role === 'trainer' ? `${store.activeMemberObj().name} 리포트` : '리포트'}
				>
					{store.role === 'trainer' ? `${store.activeMemberObj().name} 리포트` : '리포트'}
				</h1>
			{:else if store.navTab === 'my'}
				<h1 class="m-month-title">내 정보</h1>
			{/if}

			<div style="display:flex;align-items:center;gap:2px;flex-shrink:0">
				<button
					type="button"
					class="bell-btn"
					aria-label={store.unreadCount() > 0
						? `알림함 열기 (안 읽은 알림 ${store.unreadCount()}건)`
						: '알림함 열기'}
					data-fb="상단 알림함 버튼"
					onclick={() => store.goSubView('alerts')}
				>
					<span class="bell-icon-box">
						<Bell size={22} strokeWidth={1.9} aria-hidden="true" />
						{#if store.unreadCount() > 0}
							<span class="bell-badge-dot" aria-hidden="true"></span>
						{/if}
					</span>
				</button>
			</div>
		</header>

	</div>
{:else if store.authView === 'app' && store.subView === 'alerts'}
	<header class="m-topbar" style="border-bottom:1px solid var(--hairline)">
		<button type="button" class="text-btn" onclick={() => store.goSubView('main')}>
			<ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
			<span>뒤로</span>
		</button>
		<strong style="font-size:1rem">알림함</strong>
		{#if store.unreadCount() > 0}
			<button
				type="button"
				class="text-btn"
				style="color:var(--accent);min-width:44px"
				onclick={() => store.markAllRead()}
			>
				모두 읽음
			</button>
		{:else}
			<span style="min-width:44px"></span>
		{/if}
	</header>
{:else if store.authView === 'app' && store.subView === 'detail'}
	<header class="m-topbar" style="border-bottom:1px solid var(--hairline)">
		<button
			type="button"
			class="text-btn"
			style="min-width:0;max-width:42%;justify-content:flex-start"
			onclick={() => store.goSubView('main')}
		>
			<ChevronLeft size={18} strokeWidth={2.2} style="flex-shrink:0" aria-hidden="true" />
			<span class="trunc" title={store.role === 'trainer' ? store.activeMemberObj().name : '오늘'}>
				{store.role === 'trainer' ? store.activeMemberObj().name : '오늘'}
			</span>
		</button>
		<strong class="trunc" style="font-size:1rem">{store.activeDetailMeal().label} 상세</strong>
		<button
			type="button"
			class="icon-btn no-lock"
			style="flex-shrink:0"
			aria-label="식사 관리"
			aria-disabled={store.correctionBlockReason() ? 'true' : undefined}
			onclick={() => {
				const reason = store.correctionBlockReason();
				if (reason) {
					store.showBlocked(reason);
					return;
				}
				store.sheet = 'mealActions';
			}}
		>
			<MoreVertical size={18} strokeWidth={2} aria-hidden="true" />
		</button>
	</header>
{/if}

<style>
	.date-title-btn {
		min-height: 44px;
		padding: 0 6px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: var(--ink-1);
		display: inline-flex;
		align-items: center;
		gap: 6px;
		cursor: pointer;
		text-align: left;
	}
	.date-title-btn:hover {
		background: var(--tile);
	}
	.bell-btn {
		min-width: 44px;
		min-height: 44px;
		padding: 0;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: var(--ink-1);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		position: relative;
	}
	.bell-btn:hover {
		background: var(--tile);
	}
	.bell-icon-box {
		position: relative;
		width: 24px;
		height: 24px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.bell-badge-dot {
		position: absolute;
		top: 0;
		right: 1px;
		width: 9px;
		height: 9px;
		border-radius: 999px;
		background: var(--badge-dot);
		border: 2px solid var(--card);
		pointer-events: none;
	}
</style>
