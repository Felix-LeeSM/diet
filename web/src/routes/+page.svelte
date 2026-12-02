<script lang="ts">
import { onMount } from 'svelte';
import AdminView from '#lib/components/admin/AdminView.svelte';
import AlertsView from '#lib/components/alerts/AlertsView.svelte';
import InviteView from '#lib/components/auth/InviteView.svelte';
import LoginView from '#lib/components/auth/LoginView.svelte';
import AppBottomNav from '#lib/components/layout/AppBottomNav.svelte';
import AppHeader from '#lib/components/layout/AppHeader.svelte';
import WeekStrip from '#lib/components/layout/WeekStrip.svelte';
import MealDetailView from '#lib/components/meals/MealDetailView.svelte';
import MealTodayView from '#lib/components/meals/MealTodayView.svelte';
import MyInfoView from '#lib/components/my/MyInfoView.svelte';
import PreviewModals from '#lib/components/preview/PreviewModals.svelte';
import ProtoSwitcher from '#lib/components/preview/ProtoSwitcher.svelte';
import SafariChrome from '#lib/components/preview/SafariChrome.svelte';
import TestDock from '#lib/components/preview/TestDock.svelte';
import ReportView from '#lib/components/report/ReportView.svelte';
import AuthMethodsSheet from '#lib/components/sheets/AuthMethodsSheet.svelte';
import CalendarSheet from '#lib/components/sheets/CalendarSheet.svelte';
import CommonSheets from '#lib/components/sheets/CommonSheets.svelte';
import CreateInviteSheet from '#lib/components/sheets/CreateInviteSheet.svelte';
import UploadSheet from '#lib/components/sheets/UploadSheet.svelte';
import TrainerMembersView from '#lib/components/trainer/TrainerMembersView.svelte';
import ToastHost from '#lib/components/ui/ToastHost.svelte';
import { DietStore } from '#lib/state/dietStore.svelte.ts';

const store = new DietStore();

let mainScrollEl: HTMLElement | undefined = $state();
let lastScrollTop = 0;
let safariLockUntil = 0;

$effect(() => {
	const _sig = store.scrollResetSignal;
	if (_sig > 0 && mainScrollEl) {
		mainScrollEl.scrollTop = 0;
	}
});

onMount(() => {
	const params = new URLSearchParams(window.location.search);
	store.applyQueryParamRole(params.get('role'));
	const timer = setTimeout(() => {
		if (store.authView === 'app' && store.role !== 'admin') {
			store.triggerToast(0);
		}
	}, 500);
	const onKey = (event: KeyboardEvent): void => {
		if (event.key !== 'Escape') {
			return;
		}
		if (store.fbTarget) {
			store.fbTarget = null;
		} else if (store.devHistoryOpen) {
			store.devHistoryOpen = false;
		} else if (store.sheet) {
			store.closeSheet();
		} else if (store.navMenuOpen) {
			store.navMenuOpen = false;
		}
	};
	const onDocClick = (event: MouseEvent): void => {
		if (!store.navMenuOpen) {
			return;
		}
		const target = event.target as HTMLElement | null;
		if (!target?.closest('.nav-dropdown, .m-topbar')) {
			store.navMenuOpen = false;
		}
	};
	window.addEventListener('keydown', onKey);
	window.addEventListener('click', onDocClick);
	return () => {
		clearTimeout(timer);
		window.removeEventListener('keydown', onKey);
		window.removeEventListener('click', onDocClick);
	};
});

function handleBodyScroll(event: Event): void {
	const el = event.currentTarget as HTMLElement;
	const st = el.scrollTop || 0;
	const dy = st - lastScrollTop;
	lastScrollTop = st;
	if (store.sel.safari !== 'S3') {
		return;
	}
	if (Date.now() < safariLockUntil) {
		return;
	}
	if (!store.safariCollapsed && st > 18 && dy > 4) {
		safariLockUntil = Date.now() + 200;
		store.safariCollapsed = true;
	} else if (store.safariCollapsed && (dy < -10 || (st <= 4 && dy < -2))) {
		safariLockUntil = Date.now() + 200;
		store.safariCollapsed = false;
	}
}

function handleInterceptClick(event: MouseEvent): void {
	if (!store.fbMode) {
		return;
	}
	const target = event.target as HTMLElement | null;
	const hit = target?.closest<HTMLElement>('[data-fb]');
	if (!hit) {
		return;
	}
	event.preventDefault();
	event.stopPropagation();
	store.fbTarget = hit.getAttribute('data-fb');
	store.fbKind = '개선';
	store.fbText = '';
}
</script>

<div class="desk-stage" data-tone={store.sel.tone}>
	<TestDock {store} />

	<SafariChrome {store} onInterceptClick={handleInterceptClick}>
		<ToastHost
			visible={store.toastVisible}
			variant={store.sel.toast}
			nav={store.sel.nav}
			toast={store.activeToast}
			onAct={() => store.actOnToast()}
			onDismiss={() => store.dismissToast()}
			onPause={() => store.pauseToast()}
			onResume={() => store.resumeToast()}
		/>

		<AppHeader {store} />
		<WeekStrip {store} />

		<main
			bind:this={mainScrollEl}
			class="m-scroll"
			style={store.authView === 'app' && store.sel.nav === 'B4' ? 'padding-bottom:64px' : ''}
			onscroll={handleBodyScroll}
		>
			{#if store.authView === 'login'}
				<LoginView {store} />
			{:else if store.authView === 'invite'}
				<InviteView {store} />
			{:else if store.subView === 'alerts'}
				<AlertsView {store} />
			{:else if store.subView === 'detail' && store.role !== 'admin'}
				<MealDetailView {store} />
			{:else if store.navTab === 'report' && store.role !== 'admin'}
				<ReportView {store} />
			{:else if store.navTab === 'my'}
				<MyInfoView {store} />
			{:else if store.role === 'admin'}
				<AdminView {store} />
			{:else if store.role === 'trainer' && !store.trainerViewingMember}
				<TrainerMembersView {store} />
			{:else}
				<MealTodayView {store} />
			{/if}
		</main>

		<UploadSheet {store} />
		<AuthMethodsSheet {store} />
		<CreateInviteSheet {store} />
		<CalendarSheet {store} />
		<CommonSheets {store} />

		<AppBottomNav {store} />
	</SafariChrome>

	<ProtoSwitcher {store} />
	<PreviewModals {store} />
</div>
