export type RoleViewCode = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6';
export type LayoutCode = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8';
export type ReportVariant = 'D1' | 'D2' | 'D3' | 'D4';
export type PaletteCode = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'T8' | 'T9' | 'T10';
export type ToastVariant = 'N1' | 'N2' | 'N3' | 'N4' | 'N5' | 'N6';
export type SafariMode = 'S0' | 'S1' | 'S2' | 'S3';
export type NavMode = 'B1' | 'B2' | 'B3' | 'B4';

export type AccountRole = 'trainee' | 'trainer' | 'admin';
export type AuthView = 'app' | 'login' | 'invite';
export type NavTab = 'today' | 'report' | 'my';
export type SubView = 'main' | 'detail' | 'alerts';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type MealStatus =
	| 'empty'
	| 'queued'
	| 'needs_confirmation'
	| 'analyzed'
	| 'failed'
	| 'budget_hold';

export type SheetKind =
	| null
	| 'upload'
	| 'mealActions'
	| 'editGrams'
	| 'addItem'
	| 'targets'
	| 'profile'
	| 'authMethods'
	| 'createInvite'
	| 'calendar'
	| 'roleSwitch'
	| 'devFeedback';

export interface Comment {
	id: number;
	author: string;
	isTrainer: boolean;
	time: string;
	body: string;
}

export interface Meal {
	key: MealSlot;
	label: string;
	time: string;
	status: MealStatus;
	title: string;
	img: string;
	kcal: number;
	carb: number;
	protein: number;
	fat: number;
	score: number;
	tags: string;
	comments: Comment[];
}

export interface MealItem {
	id: string;
	name: string;
	g: number;
	aiG: number | null;
	kcalPerG: number;
	protPerG: number;
}

export interface Targets {
	kcal: number;
	carb: number;
	protein: number;
	fat: number;
}

export interface DayMeta {
	id: string;
	iso: string;
	w: string;
	n: string;
	label: string;
	editable: boolean;
	future: boolean;
}

export interface WeekWindow {
	id: string;
	idx: number;
	mondayIso: string;
	days: DayMeta[];
}

export interface CalendarCell {
	key: string;
	blank: boolean;
	iso: string;
	d: string;
	dayId: string;
	label: string;
	future: boolean;
}

export interface SlotBadge {
	key: MealSlot;
	label: string;
	hasPhoto: boolean;
	img: string;
	badge: string;
	dotClass: 'logged' | 'err' | 'none' | 'wait';
	dotSym: string;
}

export interface MemberSummary {
	id: string;
	name: string;
	kcal: number;
	goal: number;
	protein: number;
	score: string;
	statusKind: 'need' | 'done';
	statusLabel: string;
	timeLabel: string;
	avatarImg: string;
	lastNote: string;
	commentPreviewAuthor: string;
	commentPreviewBody: string;
	fixedSlots?: SlotBadge[];
	slotBadges?: SlotBadge[];
}

export interface AlertItem {
	id: number;
	role: AccountRole;
	memberId?: string;
	title: string;
	body: string;
	time: string;
	read: boolean;
	target: 'detail' | 'lunch' | 'today';
}

export interface ToastSample {
	kind: 'info' | 'ok' | 'confirm' | 'error';
	title: string;
	body: string;
	cta: string;
	target: 'detail' | 'lunch' | 'today';
}

export interface PasskeyMethod {
	id: string;
	label: string;
	addedAt: string;
}

export interface OauthLinks {
	google: string;
	kakao: string;
}

export interface SwitcherSelection {
	role: RoleViewCode;
	combo: LayoutCode;
	report: ReportVariant;
	tone: PaletteCode;
	toast: ToastVariant;
	safari: SafariMode;
	nav: NavMode;
}

export interface ReportPoint {
	id: string;
	shortLabel: string;
	fullLabel: string;
	iso?: string;
	kcal: number;
	carb: number;
	protein: number;
	fat: number;
	score: number | null;
	slots: ('logged' | 'warn' | 'err' | 'none')[];
}

export interface TagStatRow {
	label: string;
	count: number;
	avgScore: number;
	kind: 'ok' | 'warn' | 'neutral';
}

export interface MemberReportDataset {
	week: ReportPoint[];
	month: ReportPoint[];
	photoAnalyzedCount: number;
	textOnlyCount: number;
	tagStats: TagStatRow[];
}

export interface DevReportEntry {
	id: string;
	kind: string;
	sender: string;
	context: string;
	time: string;
	body: string;
	component?: string;
}

export interface HistorySnapshot {
	authView: AuthView;
	inviteUsed: boolean;
	inviteExistingLoggedIn: boolean;
	role: AccountRole;
	displayName: string;
	trainerViewingMember: boolean;
	activeMember: string;
	navTab: NavTab;
	subView: SubView;
	detailMealKey: MealSlot;
	selectedDay: string;
	weekIdx: number;
}
