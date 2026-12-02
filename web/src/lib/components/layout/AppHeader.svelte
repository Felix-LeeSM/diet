<script lang="ts">
import { Bell, Calendar, ChevronDown, ChevronLeft, MoreVertical, User } from '@lucide/svelte';
import { scale } from 'svelte/transition';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import { motionDuration } from '#lib/ui/motion.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const b3Title = $derived(
	store.navTab === 'report'
		? '리포트'
		: store.navTab === 'my'
			? '내 정보'
			: store.role === 'trainer'
				? '담당 회원'
				: store.role === 'admin'
					? '운영 현황'
					: store.selectedDateTitle()
);

const topBorderStyle = $derived(
	store.sel.nav !== 'B2' &&
		(store.navTab !== 'today' ||
			(store.role === 'trainer' && !store.trainerViewingMember) ||
			store.role === 'admin')
		? 'border-bottom:1px solid var(--hairline)'
		: ''
);
</script>

{#if store.authView === 'app' && store.subView === 'main'}
	<div style="position:relative">
		<header class="m-topbar" style={topBorderStyle}>
			{#if store.sel.nav === 'B3' && !(store.navTab === 'today' && store.role === 'trainer' && store.trainerViewingMember)}
				<button
					type="button"
					class="text-btn"
					style="padding:0 4px;font-size:1.0625rem;color:var(--ink-1)"
					aria-expanded={store.navMenuOpen}
					onclick={() => {
						store.navMenuOpen = !store.navMenuOpen;
					}}
				>
					<span>{b3Title}</span>
					<ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
				</button>
			{:else if store.navTab === 'today' && store.role === 'trainee'}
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
				{#if store.sel.nav === 'B2'}
					<button
						type="button"
						class="icon-btn"
						style={store.navTab === 'my' ? 'color:var(--accent);background:var(--accent-soft)' : ''}
						aria-label="내 정보 열기"
						onclick={() => store.goTab(store.navTab === 'my' ? 'today' : 'my')}
					>
						<User size={20} strokeWidth={2} aria-hidden="true" />
					</button>
				{/if}
			</div>
		</header>

		{#if store.sel.nav === 'B2' && store.navTab !== 'my' && store.role !== 'admin'}
			<div class="top-seg-strip" data-fb="B2 · 상단 2탭 전환 (오늘 | 리포트)">
				<div class="seg-control" role="tablist" aria-label="화면 전환">
					<button
						type="button"
						class="seg-btn"
						style="min-height:36px;height:36px"
						role="tab"
						aria-selected={store.navTab === 'today'}
						onclick={() => store.goTab('today')}
					>
						<span>
							{store.role === 'trainer' ? '회원' : '오늘'}
						</span>
					</button>
					<button
						type="button"
						class="seg-btn"
						style="min-height:36px;height:36px"
						role="tab"
						aria-selected={store.navTab === 'report'}
						onclick={() => store.goTab('report')}
					>
						리포트
					</button>
				</div>
			</div>
		{/if}

		{#if store.sel.nav === 'B3' && store.navMenuOpen}
			<nav
				class="nav-dropdown"
				aria-label="화면 이동 메뉴"
				in:scale={{ start: 0.94, duration: motionDuration(180), opacity: 0 }}
				out:scale={{ start: 0.96, duration: motionDuration(140), opacity: 0 }}
			>
				<button
					type="button"
					class="nav-drop-btn"
					aria-current={store.navTab === 'today' ? 'page' : undefined}
					onclick={() => store.goTab('today')}
				>
					<span>
						{store.role === 'trainer' ? '담당 회원' : store.role === 'admin' ? '운영 현황' : '오늘 식사'}
					</span>
					{#if store.navTab === 'today'}
						<span class="card-sub">현재</span>
					{/if}
				</button>
				{#if store.role !== 'admin'}
					<button
						type="button"
						class="nav-drop-btn"
						aria-current={store.navTab === 'report' ? 'page' : undefined}
						onclick={() => store.goTab('report')}
					>
						<span>리포트</span>
						{#if store.navTab === 'report'}
							<span class="card-sub">현재</span>
						{/if}
					</button>
				{/if}
				<button
					type="button"
					class="nav-drop-btn"
					aria-current={store.navTab === 'my' ? 'page' : undefined}
					onclick={() => store.goTab('my')}
				>
					<span>내 정보</span>
					{#if store.navTab === 'my'}
						<span class="card-sub">현재</span>
					{/if}
				</button>
			</nav>
		{/if}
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
		{#if store.canTraineeEdit()}
			<button
				type="button"
				class="icon-btn"
				style="flex-shrink:0"
				aria-label="식사 관리"
				onclick={() => {
					store.sheet = 'mealActions';
				}}
			>
				<MoreVertical size={18} strokeWidth={2} aria-hidden="true" />
			</button>
		{:else}
			<span style="width:44px;flex-shrink:0"></span>
		{/if}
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
	.top-seg-strip {
		flex-shrink: 0;
		background: var(--card);
		padding: 4px 16px 8px;
		border-bottom: 1px solid var(--hairline);
	}
	.seg-control {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		background: var(--tile);
		padding: 4px;
		border-radius: 12px;
		gap: 4px;
	}
	.seg-btn {
		min-width: 44px;
		min-height: 44px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: var(--ink-2);
		font-size: 0.875rem;
		cursor: pointer;
	}
	.seg-btn[aria-selected="true"] {
		background: var(--card);
		color: var(--ink-1);
		font-weight: 700;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
	}
	.nav-dropdown {
		position: absolute;
		top: 48px;
		left: 12px;
		right: 12px;
		z-index: 65;
		background: var(--card);
		border-radius: 16px;
		padding: 6px;
		box-shadow: var(--toast-card-shadow);
		display: grid;
		gap: 4px;
	}
	.nav-drop-btn {
		width: 100%;
		min-height: 44px;
		padding: 0 12px;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: var(--ink-1);
		font-size: 0.9375rem;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: space-between;
		cursor: pointer;
		text-align: left;
	}
	.nav-drop-btn:hover {
		background: var(--tile);
	}
	.nav-drop-btn[aria-current="page"] {
		background: var(--accent-soft);
		color: var(--accent);
	}
</style>
