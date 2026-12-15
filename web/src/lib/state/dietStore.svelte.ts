import salmonBowlImg from '#lib/assets/salmon-bowl.jpg';
import {
	addDaysIso,
	buildMonthCalendarCells,
	buildWeeksWindowEnding,
	dayMetaForIso,
	diffDaysIso,
	idToIso,
	MAX_WEEK_MONDAY_ISO,
	mondayOfIso,
	parseIsoParts,
	TODAY_ISO,
	windowEndForIso
} from '../domain/dates';
import {
	createInitialBreakfastItems,
	createInitialDayMeals,
	INITIAL_ALERTS_ADMIN,
	INITIAL_ALERTS_TRAINEE,
	INITIAL_ALERTS_TRAINER,
	STATIC_MEMBERS,
	seedPastMeals,
	TOAST_SAMPLES
} from '../domain/fixtures';
import {
	acceptedPhotoCount,
	computeBreakfastKcal,
	computeBreakfastProt,
	dayDotClass,
	estimateAddedFood,
	isAnalysisPending,
	latestMealSlot,
	mealKcal,
	photoLimit,
	setItemGrams,
	setItemKcal,
	slotBadgeForMeal
} from '../domain/meals';
import { isRegisteredModel } from '../domain/models';
import type {
	AccountRole,
	AlertItem,
	AuthView,
	CalendarCell,
	DayMeta,
	DevReportEntry,
	FoodTag,
	HistorySnapshot,
	Meal,
	MealEditDraft,
	MealEditScope,
	MealItem,
	MealPlace,
	MealSlot,
	MealStatus,
	MemberSummary,
	NavTab,
	OauthLinks,
	PasskeyMethod,
	RoleViewCode,
	SheetKind,
	SubView,
	SwitcherSelection,
	Targets,
	ToastSample,
	WeekWindow
} from '../domain/types';

const DEV_STORAGE_KEY = 'diet-proto-dev-reports-v1';

// 사용자가 확정한 시안. 다른 시안도 전환기에서 계속 고를 수 있다
export const DEFAULT_SELECTION: SwitcherSelection = {
	role: 'R1',
	combo: 'P10',
	report: 'D1',
	tone: 'T1',
	toast: 'N7',
	safari: 'S1',
	nav: 'B4',
	pattern2: 'K0',
	reportPage: 'L5',
	insight: 'I2',
	uploadExtra: 'U3',
	button: 'Q0',
	detail: 'V2'
};

function readStoredList<T>(key: string): T[] {
	if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
		return [];
	}
	try {
		const raw = window.localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T[]) : [];
	} catch {
		return [];
	}
}

function writeStoredList<T>(key: string, items: T[]): void {
	if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
		return;
	}
	try {
		window.localStorage.setItem(key, JSON.stringify(items));
	} catch {
		// ignore storage quota failures
	}
}

export class DietStore {
	sel = $state<SwitcherSelection>({ ...DEFAULT_SELECTION });
	navTab = $state<NavTab>('today');
	subView = $state<SubView>('main');
	role = $state<AccountRole>('trainee');
	accountRoles = $state<AccountRole[]>(['trainee']);
	displayName = $state('박지훈');
	// 역할별 데모 계정의 프로필 사진(blob: URL). 브라우저 안에서만 보여 주고 서버로 보내지 않는다
	profilePhotos = $state<Partial<Record<AccountRole, string>>>({});
	// admin 이 고르는 분석 모델. 단가표에 등록된 모델만 받는다
	analysisModel = $state('gemini-3.8-flash');
	modelNotice = $state('');
	trainerViewingMember = $state(false);
	trainerFilter = $state<'all' | 'need' | 'done'>('all');
	activeMember = $state('pjh');

	weeks = $state<WeekWindow[]>(buildWeeksWindowEnding(MAX_WEEK_MONDAY_ISO));
	weekIdx = $state(2);
	selectedDay = $state('d17');
	dayMeals = $state<Record<string, Meal[]>>(createInitialDayMeals());
	meals = $state<Meal[]>([]);

	p1Focus = $state<MealSlot>('breakfast');
	detailMealKey = $state<MealSlot>('breakfast');
	uploadSlot = $state<MealSlot>('snack');
	uploadDraft = $state('');
	// 시트에 담아 둔 사진. 브라우저 안에서만 blob: URL 로 보여 주고 서버로 보내지 않는다
	uploadPhotos = $state<{ id: string; url: string }[]>([]);
	private photoSeq = 0;
	// 열린 시트가 뒤쪽 알림을 가리므로 한도 안내를 시트 안에도 둔다
	uploadPhotoNotice = $state('');
	uploadError = $state('');
	// 업로드 때 고르는 장소·음주(선택). 비우면 저장 후 자동 추정값을 쓴다
	uploadPlace = $state<MealPlace | null>(null);
	uploadAlcohol = $state(false);
	reportPeriod = $state<'week' | 'month'>('week');

	sheet = $state<SheetKind>(null);
	sheetDragY = $state(0);
	editingItemId = $state<string | null>(null);
	// 음식 추가 시트의 여러 줄 입력. 한 번에 제출해 묶음 하나로 계산한다
	addDrafts = $state<{ id: number; name: string; grams: string }[]>([]);
	addError = $state('');
	private addSeq = 0;
	draft = $state('');

	authView = $state<AuthView>('app');
	authNotice = $state('');
	authStepUpVerified = $state(false);
	passkeys = $state<PasskeyMethod[]>([
		{ id: 'pk-1', label: 'iPhone · Face ID', addedAt: '2026-11-20' }
	]);
	oauth = $state<OauthLinks>({ google: 'jihoon.park@gmail.com', kakao: '' });
	newPasskeyLabel = $state('');
	inviteUsed = $state(false);
	inviteExistingLoggedIn = $state(false);
	inviteInviterRole = $state<'trainer' | 'admin'>('trainer');
	inviteNameDraft = $state('정민우');
	inviteIssuer = $state<'trainer' | 'admin'>('trainer');
	inviteAdminType = $state<'trainee' | 'trainer' | 'recovery'>('trainee');
	inviteCreateName = $state('');
	generatedInviteUrl = $state('');

	toastVisible = $state(false);
	toastIdx = $state(0);
	// 화면에 보이는 알림. 연속 도착 중에는 오류가 우선해 가장 최근 알림과 다를 수 있다
	activeToast = $state<ToastSample>({
		kind: 'info',
		title: '',
		body: '',
		cta: '보기',
		target: 'detail'
	});
	// 화면 낭독기에 읽어 줄 가장 최근 알림과, 보이는 알림 뒤에 쌓인 개수(+N)
	toastNewest = $state<ToastSample>({
		kind: 'info',
		title: '',
		body: '',
		cta: '보기',
		target: 'detail'
	});
	toastMore = $state(0);
	toastNewestSeq = $state(0);
	toastShownSeq = $state(0);

	targets = $state<Targets>({ kcal: 2000, carb: 220, protein: 130, fat: 60 });
	items = $state<MealItem[]>(createInitialBreakfastItems());
	alertsTrainee = $state<AlertItem[]>(INITIAL_ALERTS_TRAINEE.map((a) => ({ ...a })));
	alertsTrainer = $state<AlertItem[]>(INITIAL_ALERTS_TRAINER.map((a) => ({ ...a })));
	alertsAdmin = $state<AlertItem[]>(INITIAL_ALERTS_ADMIN.map((a) => ({ ...a })));
	alertsFilter = $state<'all' | AccountRole>('all');
	members = $state<MemberSummary[]>(STATIC_MEMBERS.map((m) => ({ ...m })));

	safariCollapsed = $state(false);
	safariLoading = $state(false);
	historyStack = $state<HistorySnapshot[]>([]);
	historyIdx = $state(-1);
	calYear = $state(2026);
	calMonth = $state(12);

	testDockOpen = $state(false);
	switcherOpen = $state(false);
	fbMode = $state(false);
	fbTarget = $state<string | null>(null);
	fbKind = $state('개선');
	fbAuthor = $state('');
	fbText = $state('');
	devKind = $state('버그/오류');
	devDraft = $state('');
	devIncludeCtx = $state(true);
	devReports = $state<DevReportEntry[]>([]);
	devHistoryOpen = $state(false);

	scrollResetSignal = $state(0);
	weekScrollSignal = $state<{ idx: number; smooth: boolean; seq: number }>({
		idx: 2,
		smooth: false,
		seq: 0
	});

	private toastTimer: ReturnType<typeof setTimeout> | null = null;
	private toastHeld = false;
	private burstTimers: ReturnType<typeof setTimeout>[] = [];
	private loadTimer: ReturnType<typeof setTimeout> | null = null;
	// 프로토타입에서 추가 음식 묶음 계산을 흉내 내는 시간
	private static readonly ADD_CALC_MS = 1200;
	private lockScrollSyncUntil = 0;

	constructor() {
		this.meals = this.dayMeals.d17 ?? [];
		this.focusLatestMeal();
		this.devReports = readStoredList<DevReportEntry>(DEV_STORAGE_KEY);
		if (typeof window !== 'undefined') {
			const wide = window.innerWidth > 1080;
			this.testDockOpen = wide;
			this.switcherOpen = wide;
		}
		this.resetHistory();
	}

	applyQueryParamRole(code: string | null): void {
		const valid: RoleViewCode[] = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'];
		if (code && valid.includes(code as RoleViewCode)) {
			this.selectSwitcher('role', code as RoleViewCode);
		}
	}

	selectSwitcher<K extends keyof SwitcherSelection>(axis: K, code: SwitcherSelection[K]): void {
		this.sel = { ...this.sel, [axis]: code };
		this.lockScrollSyncUntil = Date.now() + 300;
		if (axis === 'safari') {
			this.safariCollapsed = false;
		}
		if (axis === 'detail') {
			this.openDetailPreview();
		}
		if (axis === 'role') {
			this.applyRoleCode(code as RoleViewCode, true);
			this.closeSheet();
			this.recordHistory();
			this.triggerWeekScroll(this.weekIdx, false);
		}
		if (axis === 'combo') {
			this.subView = 'main';
			this.closeSheet();
			this.triggerWeekScroll(this.weekIdx, false);
		}
		if (axis === 'uploadExtra') {
			if (this.authView !== 'app' || this.role !== 'trainee') {
				this.applyRoleCode('R1', true);
			}
			this.navTab = 'today';
			this.subView = 'main';
			this.recordHistory();
			this.openUploadFor('lunch');
		}
		// L0 인사이트는 L0 에만 붙으므로 고르면 L0 으로 맞춘다
		if (axis === 'insight') {
			this.sel = { ...this.sel, reportPage: 'L0' };
		}
		if (axis === 'report' || axis === 'pattern2' || axis === 'reportPage' || axis === 'insight') {
			if (this.authView !== 'app' || this.role === 'admin') {
				this.applyRoleCode('R1', false);
			}
			this.navTab = 'report';
			this.subView = 'main';
			this.closeSheet();
			this.recordHistory();
		}
		if (axis === 'toast') {
			this.triggerToast(this.toastIdx);
		}
	}

	// 상세 구성은 회원의 아침 상세에서 바로 비교한다
	private openDetailPreview(): void {
		if (this.authView !== 'app' || this.role !== 'trainee') {
			this.applyRoleCode('R1', true);
		}
		this.closeSheet();
		this.navTab = 'today';
		this.detailMealKey = 'breakfast';
		this.goSubView('detail');
	}

	applyRoleCode(code: RoleViewCode, forceToday: boolean): void {
		this.authNotice = '';
		if (code === 'R5') {
			this.authView = 'login';
			return;
		}
		if (code === 'R6') {
			this.authView = 'invite';
			this.inviteUsed = false;
			this.inviteExistingLoggedIn = false;
			return;
		}
		this.authView = 'app';
		if (code === 'R2') {
			this.role = 'trainer';
			this.displayName = '김트레이너';
			this.trainerViewingMember = false;
			this.accountRoles = ['trainer', 'trainee'];
		} else if (code === 'R3') {
			this.role = 'trainer';
			this.displayName = '김트레이너';
			this.trainerViewingMember = true;
			this.accountRoles = ['trainer', 'trainee'];
		} else if (code === 'R4') {
			this.role = 'admin';
			this.displayName = '운영자';
			this.trainerViewingMember = false;
			this.accountRoles = ['admin', 'trainer', 'trainee'];
		} else {
			this.role = 'trainee';
			this.displayName = '박지훈';
			this.trainerViewingMember = false;
			this.accountRoles = ['trainee'];
		}
		if (
			forceToday ||
			(this.role === 'admin' && (this.navTab === 'report' || this.subView === 'detail'))
		) {
			this.navTab = 'today';
			this.subView = 'main';
		}
		if (this.role === 'admin') {
			this.dismissToast();
		}
		this.alertsFilter = 'all';
	}

	setRole(role: AccountRole, keepTab: boolean): void {
		this.role = role;
		this.trainerViewingMember = false;
		if (!keepTab || (role === 'admin' && (this.navTab === 'report' || this.subView === 'detail'))) {
			this.navTab = 'today';
			this.subView = 'main';
		}
		if (role === 'admin') {
			this.dismissToast();
		}
		const code: RoleViewCode = role === 'trainer' ? 'R2' : role === 'admin' ? 'R4' : 'R1';
		this.sel = { ...this.sel, role: code };
		this.recordHistory();
	}

	roleLabel(role: AccountRole): string {
		if (role === 'trainer') {
			return '트레이너';
		}
		if (role === 'admin') {
			return '운영자';
		}
		return '내 식단 (회원)';
	}

	effectiveSafariBar(): 'none' | 'full' | 'compact' {
		if (this.sel.safari === 'S0') {
			return 'none';
		}
		if (this.sel.safari === 'S1') {
			return 'full';
		}
		if (this.sel.safari === 'S2') {
			return 'compact';
		}
		return this.safariCollapsed ? 'compact' : 'full';
	}

	safariUrl(): string {
		if (this.authView === 'login') {
			return 'diet.makana.cc/login';
		}
		if (this.authView === 'invite') {
			return 'diet.makana.cc/invite/k9p2m7';
		}
		if (this.subView === 'alerts') {
			return 'diet.makana.cc/notifications';
		}
		if (this.subView === 'detail') {
			return `diet.makana.cc/meals/${this.detailMealKey}`;
		}
		if (this.navTab === 'report') {
			return this.role === 'trainer'
				? `diet.makana.cc/members/${this.activeMember}/report`
				: 'diet.makana.cc/report';
		}
		if (this.navTab === 'my') {
			return 'diet.makana.cc/settings';
		}
		if (this.role === 'admin') {
			return 'diet.makana.cc/admin';
		}
		if (this.role === 'trainer') {
			if (!this.trainerViewingMember) {
				return 'diet.makana.cc/members';
			}
			const daySuffix = this.selectedDay === 'd17' ? '' : `?day=${idToIso(this.selectedDay)}`;
			return `diet.makana.cc/members/${this.activeMember}${daySuffix}`;
		}
		return this.selectedDay === 'd17'
			? 'diet.makana.cc'
			: `diet.makana.cc/days/${idToIso(this.selectedDay)}`;
	}

	canSafariBack(): boolean {
		return this.historyIdx > 0;
	}

	canSafariForward(): boolean {
		return this.historyIdx >= 0 && this.historyIdx < this.historyStack.length - 1;
	}

	safariBack(): void {
		if (this.canSafariBack()) {
			this.historyIdx -= 1;
			const snap = this.historyStack[this.historyIdx];
			if (snap) {
				this.restoreSnapshot(snap);
			}
		}
	}

	safariForward(): void {
		if (this.canSafariForward()) {
			this.historyIdx += 1;
			const snap = this.historyStack[this.historyIdx];
			if (snap) {
				this.restoreSnapshot(snap);
			}
		}
	}

	safariReload(): void {
		this.safariCollapsed = false;
		this.scrollResetSignal += 1;
		this.pulseSafariLoad();
	}

	tapSafariCompact(): void {
		if (this.sel.safari === 'S3') {
			this.safariCollapsed = false;
		} else if (this.sel.safari === 'S2') {
			this.selectSwitcher('safari', 'S1');
		}
	}

	pulseSafariLoad(): void {
		if (this.loadTimer) {
			clearTimeout(this.loadTimer);
		}
		this.safariLoading = true;
		this.loadTimer = setTimeout(() => {
			this.safariLoading = false;
		}, 380);
	}

	snapshotScreen(): HistorySnapshot {
		return {
			authView: this.authView,
			inviteUsed: this.inviteUsed,
			inviteExistingLoggedIn: this.inviteExistingLoggedIn,
			role: this.role,
			displayName: this.displayName,
			trainerViewingMember: this.trainerViewingMember,
			activeMember: this.activeMember,
			navTab: this.navTab,
			subView: this.subView,
			detailMealKey: this.detailMealKey,
			selectedDay: this.selectedDay,
			weekIdx: this.weekIdx
		};
	}

	resetHistory(): void {
		this.historyStack = [this.snapshotScreen()];
		this.historyIdx = 0;
	}

	recordHistory(): void {
		const snap = this.snapshotScreen();
		const cur = this.historyStack[this.historyIdx];
		if (cur && JSON.stringify(cur) === JSON.stringify(snap)) {
			return;
		}
		if (this.historyIdx < this.historyStack.length - 1) {
			this.historyStack = this.historyStack.slice(0, this.historyIdx + 1);
		}
		this.historyStack = [...this.historyStack, snap];
		this.historyIdx = this.historyStack.length - 1;
		this.pulseSafariLoad();
	}

	private restoreSnapshot(snap: HistorySnapshot): void {
		this.closeSheet();
		this.dayMeals[this.selectedDay] = this.meals;
		this.authView = snap.authView;
		this.inviteUsed = snap.inviteUsed;
		this.inviteExistingLoggedIn = snap.inviteExistingLoggedIn;
		this.role = snap.role;
		this.displayName = snap.displayName;
		this.trainerViewingMember = snap.trainerViewingMember;
		this.activeMember = snap.activeMember;
		this.navTab = snap.navTab;
		this.subView = snap.subView;
		this.detailMealKey = snap.detailMealKey;
		this.selectedDay = snap.selectedDay;
		this.weeks = buildWeeksWindowEnding(windowEndForIso(idToIso(snap.selectedDay)));
		this.weekIdx = snap.weekIdx;
		this.meals = this.ensureDayMeals(snap.selectedDay);
		this.focusLatestMeal();
		this.safariCollapsed = false;
		let code: RoleViewCode = 'R1';
		if (this.authView === 'login') {
			code = 'R5';
		} else if (this.authView === 'invite') {
			code = 'R6';
		} else if (snap.role === 'trainer') {
			code = snap.trainerViewingMember ? 'R3' : 'R2';
		} else if (snap.role === 'admin') {
			code = 'R4';
		}
		this.sel = { ...this.sel, role: code };
		this.pulseSafariLoad();
		this.scrollResetSignal += 1;
		this.triggerWeekScroll(this.weekIdx, false);
	}

	private triggerWeekScroll(idx: number, smooth: boolean): void {
		this.weekScrollSignal = { idx, smooth, seq: this.weekScrollSignal.seq + 1 };
	}

	canSyncWeekScroll(): boolean {
		return Date.now() >= this.lockScrollSyncUntil;
	}

	goTab(tab: NavTab): void {
		const nextTab: NavTab = this.role === 'admin' && tab === 'report' ? 'today' : tab;
		this.navTab = nextTab;
		this.subView = 'main';
		this.safariCollapsed = false;
		this.scrollResetSignal += 1;
		this.recordHistory();
		if (nextTab === 'today') {
			this.triggerWeekScroll(this.weekIdx, false);
		}
	}

	goSubView(view: SubView): void {
		this.subView = view;
		this.safariCollapsed = false;
		this.scrollResetSignal += 1;
		this.recordHistory();
		if (view === 'main' && this.navTab === 'today') {
			this.triggerWeekScroll(this.weekIdx, false);
		}
	}

	findDayObj(id: string): DayMeta {
		for (const wk of this.weeks) {
			const hit = wk.days.find((d) => d.id === id);
			if (hit) {
				return hit;
			}
		}
		return dayMetaForIso(idToIso(id));
	}

	ensureDayMeals(dayId: string): Meal[] {
		const existing = this.dayMeals[dayId];
		if (existing) {
			return existing;
		}
		const seeded = seedPastMeals(idToIso(dayId));
		this.dayMeals = { ...this.dayMeals, [dayId]: seeded };
		return seeded;
	}

	selectedDateTitle(): string {
		return this.findDayObj(this.selectedDay).label;
	}

	selectedWeekMonthLabel(): string {
		const wk = this.weeks[this.weekIdx] ?? this.weeks[2];
		const midDay = wk?.days[2]?.iso ?? idToIso(this.selectedDay);
		const [y, m] = parseIsoParts(midDay);
		return `${y}년 ${m}월`;
	}

	isAtCurrentWeek(): boolean {
		const wk = this.weeks[this.weekIdx];
		return Boolean(wk && wk.mondayIso === MAX_WEEK_MONDAY_ISO);
	}

	canShiftNextWeek(): boolean {
		const wk = this.weeks[this.weekIdx];
		return Boolean(wk && diffDaysIso(wk.mondayIso, MAX_WEEK_MONDAY_ISO) > 0);
	}

	canEditDay(): boolean {
		return this.findDayObj(this.selectedDay).editable;
	}

	canTraineeEdit(): boolean {
		return this.role === 'trainee' && this.canEditDay();
	}

	// 화면에 보이지만 지금 사용자가 할 수 없는 동작의 이유. null 이면 할 수 있다
	uploadBlockReason(): string | null {
		if (!this.canEditDay()) {
			return '7일이 지난 날짜에는 식사를 올릴 수 없어요';
		}
		return this.role === 'trainee' || this.role === 'trainer'
			? null
			: '식사 올리기는 회원과 트레이너만 할 수 있어요';
	}

	correctionBlockReason(): string | null {
		if (this.role !== 'trainee') {
			return '숫자·태그 정정은 회원만 할 수 있어요';
		}
		return this.canEditDay() ? null : '7일이 지난 기록은 고칠 수 없어요';
	}

	// 음식 목록·태그 정정: 회원 본인·7일 안 규칙에 더해, 분석이 끝나기 전에는 막는다
	foodEditBlockReason(): string | null {
		const base = this.correctionBlockReason();
		if (base) {
			return base;
		}
		return isAnalysisPending(this.activeDetailMeal().status)
			? '분석이 끝나면 고칠 수 있어요'
			: null;
	}

	// 식사 삭제와 실패한 식사의 설명 수정은 회원 본인만 한다 (decisions.md '기간'·'댓글·분석 권한')
	traineeOnlyBlockReason(action: string): string | null {
		if (this.role !== 'trainee') {
			return `${action}는 회원만 할 수 있어요`;
		}
		return this.canEditDay() ? null : '7일이 지난 기록은 고칠 수 없어요';
	}

	analyzeBlockReason(): string | null {
		if (!this.canEditDay()) {
			return '7일이 지난 기록은 다시 분석할 수 없어요';
		}
		return this.canAnalyzeDay() ? null : '분석 요청은 회원과 트레이너만 할 수 있어요';
	}

	showBlocked(reason: string): void {
		this.showCustomToast({ kind: 'info', title: reason, body: '', cta: '확인', target: 'none' });
	}

	canAnalyzeDay(): boolean {
		return (this.role === 'trainee' || this.role === 'trainer') && this.canEditDay();
	}

	dayDotClassForId(dayId: string): '' | 'is-warn' | 'is-off' {
		const list = this.dayMeals[dayId] ?? seedPastMeals(idToIso(dayId));
		return dayDotClass(list);
	}

	selectDay(dayId: string, weekIndex?: number): void {
		this.dayMeals = { ...this.dayMeals, [this.selectedDay]: this.meals };
		this.selectedDay = dayId;
		this.meals = this.ensureDayMeals(dayId);
		this.focusLatestMeal();
		if (typeof weekIndex === 'number') {
			this.weekIdx = weekIndex;
		}
		this.recordHistory();
	}

	jumpToDate(iso: string): void {
		if (diffDaysIso(TODAY_ISO, iso) > 0) {
			return;
		}
		this.closeSheet();
		this.navTab = 'today';
		this.subView = 'main';
		const mon = mondayOfIso(iso);
		let foundIdx = this.weeks.findIndex((w) => w.mondayIso === mon);
		if (foundIdx === -1) {
			this.weeks = buildWeeksWindowEnding(windowEndForIso(iso));
			foundIdx = this.weeks.findIndex((w) => w.mondayIso === mon);
			if (foundIdx === -1) {
				foundIdx = 1;
			}
		}
		const meta = dayMetaForIso(iso);
		this.selectDay(meta.id, foundIdx);
		this.scrollResetSignal += 1;
		this.triggerWeekScroll(foundIdx, true);
	}

	shiftWeek(delta: number): void {
		const curWk = this.weeks[this.weekIdx];
		if (!curWk) {
			return;
		}
		const targetMon = addDaysIso(curWk.mondayIso, delta * 7);
		if (diffDaysIso(targetMon, MAX_WEEK_MONDAY_ISO) < 0) {
			return;
		}
		const next = this.weekIdx + delta;
		if (next >= 0 && next < this.weeks.length) {
			const wk = this.weeks[next];
			if (!wk) {
				return;
			}
			const pick = wk.mondayIso === MAX_WEEK_MONDAY_ISO ? 'd17' : (wk.days[0]?.id ?? 'd17');
			this.selectDay(pick, next);
			this.triggerWeekScroll(next, true);
			return;
		}
		const newEnd = delta < 0 ? addDaysIso(targetMon, 14) : targetMon;
		this.weeks = buildWeeksWindowEnding(newEnd);
		const idx = delta < 0 ? 0 : 2;
		const wk = this.weeks[idx];
		if (!wk) {
			return;
		}
		const pick = wk.mondayIso === MAX_WEEK_MONDAY_ISO ? 'd17' : (wk.days[0]?.id ?? 'd17');
		this.selectDay(pick, idx);
		this.triggerWeekScroll(idx, false);
	}

	jumpToToday(): void {
		this.jumpToDate(TODAY_ISO);
	}

	openCalendarSheet(): void {
		const [y, m] = parseIsoParts(idToIso(this.selectedDay));
		this.calYear = y;
		this.calMonth = m;
		this.sheetDragY = 0;
		this.sheet = 'calendar';
	}

	shiftCalMonth(delta: number): void {
		let y = this.calYear;
		let m = this.calMonth + delta;
		if (m < 1) {
			m = 12;
			y -= 1;
		}
		if (m > 12) {
			m = 1;
			y += 1;
		}
		if (y > 2026 || (y === 2026 && m > 12)) {
			y = 2026;
			m = 12;
		}
		this.calYear = y;
		this.calMonth = m;
	}

	calGridCells(): CalendarCell[] {
		return buildMonthCalendarCells(this.calYear, this.calMonth);
	}

	closeSheet(): void {
		if (this.sheet === 'upload') {
			this.discardUploadPhotos();
		}
		this.sheet = null;
		this.sheetDragY = 0;
	}

	// 기록이 없는 날은 첫 빈 끼니(아침)를 고른다
	private focusLatestMeal(): void {
		this.p1Focus = latestMealSlot(this.meals) ?? this.meals[0]?.key ?? 'breakfast';
	}

	focusedMeal(): Meal {
		return this.meals.find((m) => m.key === this.p1Focus) ?? this.meals[0];
	}

	activeDetailMeal(): Meal {
		return this.meals.find((m) => m.key === this.detailMealKey) ?? this.meals[0];
	}

	uploadMealObj(): Meal {
		return this.meals.find((m) => m.key === this.uploadSlot) ?? this.meals[3];
	}

	mealsWithComments(): Meal[] {
		return this.meals.filter((m) => m.comments.length > 0);
	}

	setMealStatus(key: MealSlot, status: MealStatus): void {
		const meal = this.meals.find((x) => x.key === key);
		if (meal) {
			meal.status = status;
		}
	}

	// 장소·음주 정정은 회원 본인만 한다. null 이면 사용자 입력을 지우고 자동 추정으로 돌아간다
	setMealPlace(key: MealSlot, place: MealPlace | null): void {
		const meal = this.meals.find((x) => x.key === key);
		if (!meal || !this.canTraineeEdit()) {
			return;
		}
		meal.placeUser = place;
	}

	// 음식 태그는 회원 본인이 지우기만 한다. 다 지우면 '기타'가 된다
	removeMealTag(key: MealSlot, tag: FoodTag): void {
		const meal = this.meals.find((x) => x.key === key);
		if (!meal || this.foodEditBlockReason() !== null) {
			return;
		}
		meal.foodTags = meal.foodTags.filter((t) => t !== tag);
	}

	// 리포트의 오늘 끼니 태그는 오늘 식단의 분석 끝난 끼니 상태를 따른다
	todayFoodTags(): Map<MealSlot, FoodTag[]> {
		const list = this.selectedDay === 'd17' ? this.meals : (this.dayMeals.d17 ?? []);
		return new Map(
			list.filter((meal) => meal.status === 'analyzed').map((meal) => [meal.key, meal.foodTags])
		);
	}

	setMealAlcohol(key: MealSlot, alcohol: boolean | null): void {
		const meal = this.meals.find((x) => x.key === key);
		if (!meal || !this.canTraineeEdit()) {
			return;
		}
		meal.alcoholUser = alcohol;
	}

	openMealDetail(key: MealSlot): void {
		this.detailMealKey = key;
		this.goSubView('detail');
	}

	mealsNeedingConfirmation(): Meal[] {
		return this.meals.filter((m) => m.status === 'needs_confirmation');
	}

	openUploadFor(key: MealSlot): void {
		this.uploadSlot = key;
		this.uploadDraft = '';
		this.discardUploadPhotos();
		this.uploadError = '';
		this.uploadPlace = null;
		this.uploadAlcohol = false;
		this.sheetDragY = 0;
		this.sheet = 'upload';
	}

	addUploadFiles(files: File[]): void {
		const limit = photoLimit(this.uploadSlot);
		const accepted = acceptedPhotoCount(this.uploadPhotos.length, files.length, limit);
		const added = files.slice(0, accepted).map((file) => {
			this.photoSeq += 1;
			return { id: `photo-${this.photoSeq}`, url: URL.createObjectURL(file) };
		});
		this.uploadPhotos = [...this.uploadPhotos, ...added];
		this.uploadError = '';
		this.uploadPhotoNotice = '';
		if (accepted < files.length) {
			const title = `${this.uploadSlot === 'snack' ? '간식' : '식사'} 사진은 ${limit}장까지 올릴 수 있어요`;
			const body =
				accepted > 0
					? `고른 사진 중 앞의 ${accepted}장만 담았어요.`
					: '담긴 사진을 지운 뒤 다시 골라 주세요.';
			this.uploadPhotoNotice = `${title}. ${body}`;
			this.showCustomToast({
				kind: 'info',
				title,
				body,
				cta: '확인',
				target: 'none'
			});
		}
	}

	removeUploadPhoto(id: string): void {
		const photo = this.uploadPhotos.find((p) => p.id === id);
		if (!photo) {
			return;
		}
		URL.revokeObjectURL(photo.url);
		this.uploadPhotos = this.uploadPhotos.filter((p) => p.id !== id);
		this.uploadPhotoNotice = '';
	}

	private discardUploadPhotos(): void {
		for (const photo of this.uploadPhotos) {
			URL.revokeObjectURL(photo.url);
		}
		this.uploadPhotos = [];
		this.uploadPhotoNotice = '';
	}

	submitUpload(nextStatus: 'queued' | 'analyzed'): void {
		const desc = this.uploadDraft.trim();
		const hasPhoto = this.uploadPhotos.length > 0;
		if (!hasPhoto && !desc) {
			this.uploadError = '사진이나 식사 설명 중 하나를 입력해 주세요.';
			return;
		}
		const meal = this.uploadMealObj();
		if (desc) {
			meal.title = desc;
		}
		// 다시 올리면 이전에 올린 blob 사진을 놓아 주고, 시트의 사진은 식사로 넘긴다
		for (const url of meal.photos) {
			if (url.startsWith('blob:')) {
				URL.revokeObjectURL(url);
			}
		}
		meal.photos = this.uploadPhotos.map((p) => p.url);
		this.uploadPhotos = [];
		meal.status = nextStatus;
		meal.time = '방금';
		this.p1Focus = meal.key;
		meal.placeUser = this.uploadPlace;
		meal.alcoholUser = this.uploadAlcohol ? true : null;
		this.uploadError = '';
		this.closeSheet();
		const actor = this.role === 'trainer' ? '트레이너 요청 · ' : '';
		if (hasPhoto) {
			this.triggerToast(1);
		} else {
			this.showCustomToast({
				kind: 'ok',
				title: nextStatus === 'queued' ? `${meal.label} 분석 요청됨` : `${meal.label} 기록 완료`,
				body: `${actor}${desc || meal.title} · 설명만으로 계산됨`,
				cta: '보기',
				target: 'today'
			});
		}
	}

	confirmMeal(key: MealSlot): void {
		this.setMealStatus(key, 'queued');
		this.triggerToast(1);
	}

	retryMeal(key: MealSlot): void {
		this.setMealStatus(key, 'queued');
	}

	hasQueuedToday(): boolean {
		return this.meals.some((m) => m.status === 'queued' || m.status === 'needs_confirmation');
	}

	finishAllQueuedToday(): void {
		let changed = 0;
		for (const meal of this.meals) {
			if (meal.status === 'queued' || meal.status === 'needs_confirmation') {
				meal.status = 'analyzed';
				changed += 1;
			}
		}
		if (changed > 0) {
			this.triggerToast(1);
		}
	}

	analyzedCount(): number {
		return this.meals.filter((m) => m.status === 'analyzed').length;
	}

	pendingCount(): number {
		return this.meals.filter(
			(m) =>
				m.status === 'queued' ||
				m.status === 'needs_confirmation' ||
				m.status === 'failed' ||
				m.status === 'budget_hold'
		).length;
	}

	todaySummaryLine(): string {
		const done = this.analyzedCount();
		const pend = this.pendingCount();
		if (done === 0 && pend === 0) {
			return '기록 없음 · 첫 식사 대기';
		}
		if (done === 0) {
			return `진행·대기 ${pend}건`;
		}
		return pend > 0 ? `식사 ${done}건 완료 · 대기 ${pend}건` : `식사 ${done}건 기록 완료`;
	}

	breakfastKcal(): number {
		return computeBreakfastKcal(this.items);
	}

	breakfastProt(): number {
		return computeBreakfastProt(this.items);
	}

	todayKcal(): number {
		return this.meals
			.filter((m) => m.status === 'analyzed')
			.reduce((sum, m) => sum + mealKcal(m, this.items), 0);
	}

	todayCarb(): number {
		return this.meals.filter((m) => m.status === 'analyzed').reduce((sum, m) => sum + m.carb, 0);
	}

	todayProt(): number {
		return this.meals
			.filter((m) => m.status === 'analyzed')
			.reduce((sum, m) => sum + (m.key === 'breakfast' ? this.breakfastProt() : m.protein), 0);
	}

	todayFat(): number {
		return this.meals.filter((m) => m.status === 'analyzed').reduce((sum, m) => sum + m.fat, 0);
	}

	macroPct(kind: 'carb' | 'prot' | 'fat'): number {
		const c = this.todayCarb() * 4;
		const p = this.todayProt() * 4;
		const f = this.todayFat() * 9;
		const total = c + p + f;
		if (!total) {
			return 0;
		}
		if (kind === 'carb') {
			return Math.round((c / total) * 100);
		}
		if (kind === 'prot') {
			return Math.round((p / total) * 100);
		}
		return Math.max(0, 100 - Math.round((c / total) * 100) - Math.round((p / total) * 100));
	}

	isEdited(): boolean {
		return this.items.some((it) => !it.aiG || it.g !== it.aiG || it.kcalEdited);
	}

	resetAi(): void {
		this.items = createInitialBreakfastItems();
	}

	openGramsEditor(item: MealItem): void {
		if (this.foodEditBlockReason() !== null || item.pending) {
			return;
		}
		this.editingItemId = item.id;
		this.sheet = 'editGrams';
	}

	editingItemObj(): MealItem | undefined {
		return this.items.find((item) => item.id === this.editingItemId);
	}

	// g 과 kcal 을 함께 받아 g 먼저, 바꾼 kcal 이 있으면 그 다음에 적용한다. AI 는 다시 부르지 않는다
	saveItemEdit(id: string, grams: number, kcal: number | null): void {
		if (this.foodEditBlockReason() !== null) {
			return;
		}
		this.items = this.items.map((item) => {
			if (item.id !== id) {
				return item;
			}
			const resized = setItemGrams(item, grams);
			return kcal === null ? resized : setItemKcal(resized, kcal);
		});
		this.closeSheet();
	}

	private newAddDraft(): { id: number; name: string; grams: string } {
		this.addSeq += 1;
		return { id: this.addSeq, name: '', grams: '' };
	}

	openAddFood(): void {
		if (this.foodEditBlockReason() !== null) {
			return;
		}
		this.addDrafts = [this.newAddDraft()];
		this.addError = '';
		this.sheet = 'addItem';
	}

	addDraftRow(): void {
		this.addDrafts = [...this.addDrafts, this.newAddDraft()];
	}

	removeDraftRow(id: number): void {
		if (this.addDrafts.length <= 1) {
			return;
		}
		this.addDrafts = this.addDrafts.filter((row) => row.id !== id);
	}

	// 적은 음식 전부를 한 묶음으로 올려 함께 '계산 중' → 함께 준비. 기존 항목 값은 건드리지 않는다
	submitAddFoods(): void {
		if (this.foodEditBlockReason() !== null) {
			return;
		}
		const rows = this.addDrafts.map((row) => ({ name: row.name.trim(), grams: Number(row.grams) }));
		if (rows.some((row) => !row.name || !(row.grams > 0))) {
			this.addError = '모든 줄에 음식 이름과 0보다 큰 중량(g)을 적어 주세요.';
			return;
		}
		this.addError = '';
		this.closeSheet();
		this.startFoodBatch(rows);
	}

	// 추가 음식 묶음을 '계산 중'으로 넣고, 계산을 흉내 낸 뒤 함께 준비 상태로 바꾸며 태그를 더한다
	private startFoodBatch(rows: { name: string; grams: number }[]): void {
		const batch = `add${Date.now()}`;
		const mealKey = this.activeDetailMeal().key;
		const estimates = rows.map((row) => estimateAddedFood(row.name));
		const added: MealItem[] = rows.map((row, idx) => {
			const perG = estimates[idx]?.perG ?? estimateAddedFood('').perG;
			return {
				id: `${batch}-${idx}`,
				name: row.name,
				g: row.grams,
				aiG: null,
				kcalPerG: perG.kcal,
				carbPerG: perG.carb,
				protPerG: perG.prot,
				fatPerG: perG.fat,
				kcalEdited: false,
				pending: true
			};
		});
		this.items = [...this.items, ...added];
		setTimeout(() => {
			this.items = this.items.map((item) =>
				item.id.startsWith(`${batch}-`) ? { ...item, pending: false } : item
			);
			const meal = this.meals.find((m) => m.key === mealKey);
			const tags = estimates.flatMap((estimate) => estimate.tags);
			if (meal) {
				meal.foodTags = [...new Set([...meal.foodTags, ...tags])];
			}
		}, DietStore.ADD_CALC_MS);
	}

	openMealEditSheet(): void {
		const block = this.correctionBlockReason();
		if (block) {
			this.showBlocked(block);
			return;
		}
		this.sheet = 'mealEdit';
	}

	// 수정 모드의 초안을 한 번에 반영한다. 분석 전에는 장소·음주만 반영하고 음식 목록·태그는 그대로 둔다
	saveMealEdit(draft: MealEditDraft, scope: MealEditScope): boolean {
		const block = this.correctionBlockReason();
		if (block) {
			this.showBlocked(block);
			return false;
		}
		const meal = this.activeDetailMeal();
		const foodLocked = this.foodEditBlockReason() !== null;
		if (scope !== 'food') {
			meal.placeUser = draft.placeUser;
			meal.alcoholUser = draft.alcoholUser;
			if (!foodLocked) {
				meal.foodTags = [...draft.foodTags];
			}
		}
		if (scope !== 'context' && !foodLocked) {
			const changes = new Map(draft.items.map((change) => [change.id, change]));
			this.items = this.items.map((item) => {
				const change = changes.get(item.id);
				if (!change) {
					return item;
				}
				const resized = setItemGrams(item, change.grams);
				return change.kcal === null ? resized : setItemKcal(resized, change.kcal);
			});
			if (draft.added.length > 0) {
				this.startFoodBatch(draft.added);
			}
		}
		if (this.sheet === 'mealEdit') {
			this.closeSheet();
		}
		this.showCustomToast({
			kind: 'ok',
			title: '수정한 내용을 저장했어요',
			body: '',
			cta: '확인',
			target: 'none'
		});
		return true;
	}

	// 실패한 식사의 설명을 고쳐 다시 분석한다. 회원 본인만, 7일 안에서만
	reanalyzeWithDescription(description: string): boolean {
		const block = this.traineeOnlyBlockReason('설명 수정');
		if (block) {
			this.showBlocked(block);
			return false;
		}
		const desc = description.trim();
		if (!desc) {
			return false;
		}
		const meal = this.activeDetailMeal();
		meal.title = desc;
		meal.status = 'queued';
		this.showCustomToast({
			kind: 'ok',
			title: `${meal.label} 다시 분석 요청됨`,
			body: '고친 설명으로 다시 계산해요',
			cta: '확인',
			target: 'none'
		});
		return true;
	}

	profilePhoto(): string | null {
		return this.profilePhotos[this.role] ?? null;
	}

	setProfilePhoto(file: File): void {
		if (!file.type.startsWith('image/')) {
			this.showBlocked('사진 파일만 올릴 수 있어요');
			return;
		}
		this.removeProfilePhoto();
		this.profilePhotos = { ...this.profilePhotos, [this.role]: URL.createObjectURL(file) };
	}

	removeProfilePhoto(): void {
		const url = this.profilePhotos[this.role];
		if (url) {
			URL.revokeObjectURL(url);
		}
		const { [this.role]: _removed, ...rest } = this.profilePhotos;
		this.profilePhotos = rest;
	}

	// 바꾼 모델은 진행 중인 분석에는 쓰지 않고 다음 분석부터 쓴다
	setAnalysisModel(id: string): boolean {
		if (!isRegisteredModel(id) || this.role !== 'admin') {
			return false;
		}
		this.analysisModel = id;
		this.modelNotice = `다음 분석부터 ${id} 적용`;
		return true;
	}

	saveTargets(): void {
		this.closeSheet();
		this.showCustomToast({
			kind: 'ok',
			title: '목표 저장됨',
			body: `${this.activeMemberObj().name} 회원 목표가 반영됐습니다`,
			cta: '확인',
			target: 'today'
		});
	}

	addComment(): void {
		const text = this.draft.trim();
		if (!text) {
			return;
		}
		const isTrainer = this.role === 'trainer';
		const meal = this.activeDetailMeal();
		meal.comments = [
			...meal.comments,
			{
				id: Date.now(),
				author: isTrainer ? '김트레이너' : this.displayName,
				isTrainer,
				time: '방금',
				body: text
			}
		];
		this.draft = '';
	}

	trainerMembers(): MemberSummary[] {
		const pjhSlots = this.meals.map((m) => slotBadgeForMeal(m, this.items));
		const pend = this.pendingCount();
		const done = this.analyzedCount();
		const pjh: MemberSummary = {
			id: 'pjh',
			name: '박지훈',
			kcal: this.todayKcal(),
			goal: this.targets.kcal,
			protein: this.todayProt(),
			statusKind: pend > 0 ? 'need' : 'done',
			statusLabel: pend > 0 ? '새 답글' : done > 0 ? '완료' : '미기록',
			timeLabel: '09:24',
			avatarImg: salmonBowlImg,
			lastNote: this.todaySummaryLine(),
			commentPreviewAuthor: '박지훈 회원',
			commentPreviewBody: '"네! 브로콜리랑 샐러드로 맞출게요."',
			slotBadges: pjhSlots
		};
		return [pjh, ...this.members.map((m) => ({ ...m, slotBadges: m.fixedSlots ?? [] }))];
	}

	filteredMembers(): MemberSummary[] {
		const list = this.trainerMembers();
		if (this.trainerFilter === 'all') {
			return list;
		}
		return list.filter((m) => m.statusKind === this.trainerFilter);
	}

	activeMemberObj(): MemberSummary {
		const list = this.trainerMembers();
		return list.find((m) => m.id === this.activeMember) ?? list[0];
	}

	openMemberAsTrainer(id: string): void {
		this.activeMember = id;
		this.trainerViewingMember = true;
		this.navTab = 'today';
		this.subView = 'main';
		this.focusLatestMeal();
		this.sel = { ...this.sel, role: 'R3' };
		this.recordHistory();
	}

	backToTrainerList(): void {
		this.trainerViewingMember = false;
		this.subView = 'main';
		this.sel = { ...this.sel, role: 'R2' };
		this.recordHistory();
	}

	alertsForRole(role: AccountRole): AlertItem[] {
		if (role === 'trainer') {
			return this.alertsTrainer;
		}
		if (role === 'admin') {
			return this.alertsAdmin;
		}
		return this.alertsTrainee;
	}

	orderedAccountRoles(): AccountRole[] {
		const roles = this.accountRoles.length > 0 ? this.accountRoles : [this.role];
		return [this.role, ...roles.filter((r) => r !== this.role)].filter(
			(r, i, arr) => arr.indexOf(r) === i
		);
	}

	accessibleAlerts(roleFilter: 'all' | AccountRole = 'all'): AlertItem[] {
		if (roleFilter !== 'all') {
			return this.accountRoles.includes(roleFilter) || roleFilter === this.role
				? this.alertsForRole(roleFilter)
				: [];
		}
		return this.orderedAccountRoles().flatMap((r) => this.alertsForRole(r));
	}

	currentAlerts(): AlertItem[] {
		const filter =
			this.alertsFilter !== 'all' && this.accountRoles.includes(this.alertsFilter)
				? this.alertsFilter
				: 'all';
		return this.accessibleAlerts(filter);
	}

	unreadCount(role?: AccountRole): number {
		return this.accessibleAlerts(role ?? 'all').filter((a) => !a.read).length;
	}

	markAllRead(): void {
		for (const alert of this.currentAlerts()) {
			alert.read = true;
		}
	}

	private applyTrainerAlertTarget(memberId?: string, target?: AlertItem['target']): void {
		const validMember = memberId ? this.members.find((m) => m.id === memberId) : undefined;
		if (validMember) {
			this.activeMember = validMember.id;
		}
		this.trainerViewingMember = target === 'detail' || Boolean(memberId);
		this.sel = { ...this.sel, role: this.trainerViewingMember ? 'R3' : 'R2' };
	}

	openAlert(alert: AlertItem): void {
		alert.read = true;
		if (alert.role !== this.role && this.accountRoles.includes(alert.role)) {
			this.role = alert.role;
		}
		if (this.role === 'trainer') {
			this.applyTrainerAlertTarget(alert.memberId, alert.target);
		} else {
			this.trainerViewingMember = false;
			this.sel = { ...this.sel, role: this.role === 'admin' ? 'R4' : 'R1' };
			if (this.role === 'trainee' && alert.target === 'lunch') {
				this.p1Focus = 'lunch';
			}
		}
		if (alert.target === 'detail') {
			this.detailMealKey = 'breakfast';
		}
		this.navTab = 'today';
		this.subView = alert.target === 'detail' ? 'detail' : 'main';
		this.recordHistory();
	}

	totalAuthMethods(): number {
		return this.passkeys.length + (this.oauth.google ? 1 : 0) + (this.oauth.kakao ? 1 : 0);
	}

	authSummaryText(): string {
		const parts: string[] = [];
		if (this.passkeys.length > 0) {
			parts.push(`패스키 ${this.passkeys.length}개`);
		}
		const social: string[] = [];
		if (this.oauth.google) {
			social.push('Google');
		}
		if (this.oauth.kakao) {
			social.push('Kakao');
		}
		if (social.length > 0) {
			parts.push(`${social.join('·')} 연결`);
		}
		return parts.length > 0 ? parts.join(' · ') : '등록된 수단 없음';
	}

	openAuthMethodsSheet(): void {
		this.authStepUpVerified = false;
		this.newPasskeyLabel = '';
		this.sheet = 'authMethods';
	}

	addPasskey(): void {
		this.authStepUpVerified = true;
		const label = this.newPasskeyLabel.trim() || `기기 패스키 ${this.passkeys.length + 1}`;
		this.passkeys = [...this.passkeys, { id: `pk-${Date.now()}`, label, addedAt: TODAY_ISO }];
		this.newPasskeyLabel = '';
		this.showCustomToast({
			kind: 'ok',
			title: '패스키 추가됨',
			body: `${label} 등록이 완료됐습니다`,
			cta: '확인',
			target: 'today'
		});
	}

	removePasskey(id: string): void {
		if (this.totalAuthMethods() <= 1) {
			return;
		}
		this.authStepUpVerified = true;
		this.passkeys = this.passkeys.filter((p) => p.id !== id);
	}

	toggleOauthLink(provider: 'google' | 'kakao'): void {
		const linked = Boolean(this.oauth[provider]);
		if (linked && this.totalAuthMethods() <= 1) {
			return;
		}
		this.authStepUpVerified = true;
		const name = provider === 'google' ? 'Google' : 'Kakao';
		if (linked) {
			this.oauth = { ...this.oauth, [provider]: '' };
			this.showCustomToast({
				kind: 'info',
				title: '소셜 연결 해제',
				body: `${name} 연결을 해제했습니다`,
				cta: '확인',
				target: 'today'
			});
		} else {
			this.oauth = {
				...this.oauth,
				[provider]: provider === 'google' ? 'jihoon.park@gmail.com' : 'Kakao 계정 연결됨'
			};
			this.showCustomToast({
				kind: 'ok',
				title: '소셜 계정 연결됨',
				body: `${name} 로그인을 함께 쓸 수 있습니다`,
				cta: '확인',
				target: 'today'
			});
		}
	}

	logoutToLogin(): void {
		this.closeSheet();
		this.authView = 'login';
		this.authNotice = '';
		this.sel = { ...this.sel, role: 'R5' };
		this.recordHistory();
		this.showCustomToast({
			kind: 'info',
			title: '로그아웃했습니다',
			body: '초대로 등록·연결한 패스키 또는 소셜 계정으로 다시 로그인하세요',
			cta: '확인',
			target: 'today'
		});
	}

	completeAuthLogin(method: 'passkey' | 'google' | 'kakao'): boolean {
		const hasLinked =
			(method === 'passkey' && this.passkeys.length > 0) ||
			(method === 'google' && Boolean(this.oauth.google)) ||
			(method === 'kakao' && Boolean(this.oauth.kakao));

		if (!hasLinked) {
			this.authNotice =
				'초대 링크로 먼저 등록·연결한 계정만 로그인할 수 있습니다. 받은 1회용 초대 링크를 먼저 열어주세요.';
			return false;
		}
		this.authNotice = '';
		this.authView = 'app';
		this.role = 'trainee';
		this.accountRoles = ['trainee'];
		this.trainerViewingMember = false;
		this.navTab = 'today';
		this.subView = 'main';
		this.sel = { ...this.sel, role: 'R1' };
		this.recordHistory();
		const label = method === 'passkey' ? '패스키' : method === 'google' ? 'Google' : 'Kakao';
		this.showCustomToast({
			kind: 'ok',
			title: `${label}로 로그인했습니다`,
			body: '내 정보 → 로그인 수단 관리에서 다른 수단도 연결할 수 있어요',
			cta: '확인',
			target: 'today'
		});
		return true;
	}

	openInviteSheet(issuer: 'trainer' | 'admin'): void {
		this.inviteIssuer = issuer;
		this.inviteCreateName = '';
		this.generatedInviteUrl = '';
		this.sheet = 'createInvite';
	}

	generateInviteLink(): void {
		const token = Math.random().toString(36).slice(2, 10);
		this.generatedInviteUrl = `https://diet.makana.cc/invite/${token}`;
	}

	copyGeneratedInvite(): void {
		if (!this.generatedInviteUrl) {
			return;
		}
		if (typeof navigator !== 'undefined' && navigator.clipboard) {
			navigator.clipboard.writeText(this.generatedInviteUrl).catch(() => undefined);
		}
		this.showCustomToast({
			kind: 'ok',
			title: '초대 링크 복사됨',
			body: '1회용 링크가 클립보드에 복사됐습니다',
			cta: '확인',
			target: 'today'
		});
	}

	openInvitePreview(
		name: string,
		inviterRole: 'trainer' | 'admin',
		existingLoggedIn: boolean
	): void {
		this.closeSheet();
		this.authView = 'invite';
		this.inviteUsed = false;
		this.inviteExistingLoggedIn = existingLoggedIn;
		this.inviteInviterRole = inviterRole;
		this.inviteNameDraft = name.trim() || '새 회원';
		this.sel = { ...this.sel, role: 'R6' };
		this.recordHistory();
	}

	acceptInviteNew(method: 'passkey' | 'google' | 'kakao'): void {
		this.inviteUsed = true;
		const cleanName = this.inviteNameDraft.trim() || '새 회원';
		this.displayName = cleanName;
		this.role = 'trainee';
		this.accountRoles = ['trainee'];
		this.trainerViewingMember = false;
		this.passkeys =
			method === 'passkey'
				? [{ id: `pk-${Date.now()}`, label: '내 기기 · 패스키', addedAt: TODAY_ISO }]
				: [];
		this.oauth = {
			google: method === 'google' ? 'linked.google@gmail.com' : '',
			kakao: method === 'kakao' ? 'Kakao 계정 연결됨' : ''
		};
		this.authView = 'app';
		this.navTab = 'today';
		this.subView = 'main';
		this.sel = { ...this.sel, role: 'R1' };
		this.recordHistory();
		const label = method === 'passkey' ? '패스키' : method === 'google' ? 'Google' : 'Kakao';
		this.showCustomToast({
			kind: 'ok',
			title: '초대 수락 및 가입 완료',
			body: `${label} 수단으로 시작했습니다. 내 정보에서 다른 수단도 연결할 수 있어요`,
			cta: '확인',
			target: 'today'
		});
	}

	acceptInviteExisting(): void {
		this.inviteUsed = true;
		this.authView = 'app';
		this.role = 'trainee';
		this.trainerViewingMember = false;
		this.navTab = 'today';
		this.subView = 'main';
		this.sel = { ...this.sel, role: 'R1' };
		this.recordHistory();
		this.showCustomToast({
			kind: 'ok',
			title: '담당 트레이너 연결됨',
			body: '기존 계정에 김트레이너 연결이 추가됐습니다',
			cta: '확인',
			target: 'today'
		});
	}

	testUnlinkedSocial(): void {
		this.closeSheet();
		this.authView = 'login';
		this.authNotice =
			'초대 링크로 먼저 등록·연결한 계정만 로그인할 수 있습니다. 받은 1회용 초대 링크를 먼저 열어주세요.';
		this.sel = { ...this.sel, role: 'R5' };
		this.recordHistory();
	}

	testExpiredInvite(): void {
		this.closeSheet();
		this.authView = 'invite';
		this.inviteUsed = true;
		this.inviteExistingLoggedIn = false;
		this.sel = { ...this.sel, role: 'R6' };
		this.recordHistory();
	}

	testExistingInvite(): void {
		this.openInvitePreview('박지훈', 'trainer', true);
	}

	triggerToast(idx: number): void {
		this.toastIdx = idx % TOAST_SAMPLES.length;
		const sample = TOAST_SAMPLES[this.toastIdx];
		if (sample) {
			this.showCustomToast(sample);
		}
	}

	// 떠 있는 알림 위로 새 알림이 오면 내용을 바꾸고 개수를 센다. 오류는 일반 알림에 덮이지 않는다
	showCustomToast(toast: ToastSample): void {
		const inBurst = this.toastVisible;
		const keepError = inBurst && this.activeToast.kind === 'error' && toast.kind !== 'error';
		this.toastMore = inBurst ? this.toastMore + 1 : 0;
		if (!keepError) {
			this.activeToast = toast;
			this.toastShownSeq += 1;
		}
		this.toastNewest = toast;
		this.toastNewestSeq += 1;
		this.toastVisible = true;
		// 자동 닫힘은 가장 최근 도착부터 다시 센다. 포인터·포커스가 머무는 동안은 멈춘 채로 둔다
		if (!this.toastHeld) {
			this.startToastTimer();
		}
	}

	toastCtaLabel(): string {
		return this.toastMore > 0 ? '알림함' : this.activeToast.cta;
	}

	// 시안 확인용: 0.7초 간격으로 세 개, 가운데는 오류
	playToastBurst(): void {
		for (const timer of this.burstTimers) {
			clearTimeout(timer);
		}
		this.dismissToast();
		const samples = TOAST_SAMPLES.filter((t) => t.kind !== 'error');
		const error = TOAST_SAMPLES.find((t) => t.kind === 'error');
		const sequence = [samples[0], error, samples[1]].filter((t): t is ToastSample => Boolean(t));
		this.burstTimers = sequence.map((toast, i) =>
			setTimeout(() => this.showCustomToast(toast), i * 700)
		);
	}

	private startToastTimer(): void {
		this.clearToastTimer();
		this.toastTimer = setTimeout(() => this.dismissToast(), 5500);
	}

	private clearToastTimer(): void {
		if (this.toastTimer) {
			clearTimeout(this.toastTimer);
			this.toastTimer = null;
		}
	}

	pauseToast(): void {
		this.toastHeld = true;
		this.clearToastTimer();
	}

	resumeToast(): void {
		this.toastHeld = false;
		this.startToastTimer();
	}

	dismissToast(): void {
		this.clearToastTimer();
		this.toastHeld = false;
		this.toastVisible = false;
		this.toastMore = 0;
	}

	actOnToast(): void {
		const target = this.activeToast.target;
		const isBurst = this.toastMore > 0;
		this.dismissToast();
		if (this.authView !== 'app') {
			return;
		}
		if (isBurst) {
			this.goSubView('alerts');
			return;
		}
		if (target === 'none') {
			return;
		}
		if (target === 'detail' && this.role !== 'admin') {
			if (this.role === 'trainer') {
				this.trainerViewingMember = true;
			}
			this.navTab = 'today';
			this.subView = 'detail';
		} else if (target === 'lunch' && this.role !== 'admin') {
			this.navTab = 'today';
			this.subView = 'main';
			this.p1Focus = 'lunch';
		} else {
			this.navTab = 'today';
			this.subView = 'main';
		}
		this.recordHistory();
	}

	sendComponentFeedback(): void {
		const body = this.fbText.trim();
		if (!body || !this.fbTarget) {
			return;
		}
		const ctx = [this.sel.role, this.sel.combo, this.selectedDateTitle(), this.sel.tone].join(
			' / '
		);
		this.devReports = [
			...this.devReports,
			{
				id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
				component: this.fbTarget,
				kind: this.fbKind,
				sender: this.fbAuthor.trim() || this.displayName,
				context: ctx,
				time: '방금',
				body
			}
		];
		writeStoredList(DEV_STORAGE_KEY, this.devReports);
		this.fbTarget = null;
		this.fbText = '';
		this.showCustomToast({
			kind: 'ok',
			title: `개발자에게 전달됨 (총 ${this.devReports.length}건)`,
			body: '보낸 의견은 [보낸 피드백]과 [내 정보]에서 확인할 수 있어요',
			cta: '확인',
			target: 'today'
		});
	}

	feedbacksForTarget(): DevReportEntry[] {
		return this.devReports.filter((r) => r.component === this.fbTarget);
	}

	removeDevReport(id: string): void {
		this.devReports = this.devReports.filter((r) => r.id !== id);
		writeStoredList(DEV_STORAGE_KEY, this.devReports);
	}

	clearDevReports(): void {
		this.devReports = [];
		writeStoredList(DEV_STORAGE_KEY, this.devReports);
	}

	submitDevFeedback(): void {
		const body = this.devDraft.trim();
		if (!body) {
			return;
		}
		const ctx = this.devIncludeCtx
			? [this.sel.role, this.sel.combo, this.selectedDateTitle(), this.sel.tone].join(' / ')
			: '화면정보 미첨부';
		this.devReports = [
			...this.devReports,
			{
				id: `dev-${Date.now()}`,
				kind: this.devKind,
				sender: this.displayName,
				context: ctx,
				time: '방금',
				body
			}
		];
		writeStoredList(DEV_STORAGE_KEY, this.devReports);
		this.devDraft = '';
		this.closeSheet();
		this.showCustomToast({
			kind: 'ok',
			title: '개발자에게 전달됐습니다',
			body: '보낸 의견은 [내 정보]와 [보낸 피드백]에서 확인할 수 있어요',
			cta: '확인',
			target: 'today'
		});
	}

	resetAllState(): void {
		this.dayMeals = createInitialDayMeals();
		this.selectedDay = 'd17';
		this.meals = this.dayMeals.d17 ?? [];
		this.focusLatestMeal();
		this.weeks = buildWeeksWindowEnding(MAX_WEEK_MONDAY_ISO);
		this.weekIdx = 2;
		this.items = createInitialBreakfastItems();
		this.targets = { kcal: 2000, carb: 220, protein: 130, fat: 60 };
		this.passkeys = [{ id: 'pk-1', label: 'iPhone · Face ID', addedAt: '2026-11-20' }];
		this.oauth = { google: 'jihoon.park@gmail.com', kakao: '' };
		this.alertsTrainee = INITIAL_ALERTS_TRAINEE.map((a) => ({ ...a }));
		this.alertsTrainer = INITIAL_ALERTS_TRAINER.map((a) => ({ ...a }));
		this.alertsAdmin = INITIAL_ALERTS_ADMIN.map((a) => ({ ...a }));
		this.alertsFilter = 'all';
		this.safariCollapsed = false;
		this.safariLoading = false;
		this.historyStack = [];
		this.historyIdx = -1;
		this.applyRoleCode(this.sel.role, true);
		this.resetHistory();
		this.scrollResetSignal += 1;
		this.triggerWeekScroll(this.weekIdx, false);
		this.showCustomToast({
			kind: 'ok',
			title: '상태 초기화 완료',
			body: '모든 식사·날짜·정정·댓글·알림을 처음 상태로 되돌렸습니다',
			cta: '확인',
			target: 'today'
		});
	}
}
