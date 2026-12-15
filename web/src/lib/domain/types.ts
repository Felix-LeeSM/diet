export type RoleViewCode = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6';
export type LayoutCode = 'P1' | 'P3' | 'P4' | 'P7' | 'P9' | 'P10' | 'P11';
export type ReportVariant = 'D1' | 'D3';
export type PaletteCode = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'T8' | 'T9' | 'T10';
export type ToastVariant = 'N1' | 'N2' | 'N3' | 'N5' | 'N6' | 'N7';
export type SafariMode = 'S0' | 'S1' | 'S2' | 'S3';
export type NavMode = 'B1' | 'B4';
export type InsightVariant = 'I0' | 'I1' | 'I2' | 'I3';
export type ReportPageCode = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
export type PatternVariant = 'K0' | 'K1' | 'K2' | 'K3' | 'K4' | 'K5';
export type UploadExtraVariant = 'U1' | 'U3';
// 주 버튼 강도: 모든 .soft-cta 가 함께 바뀐다
export type ButtonVariant = 'Q0' | 'Q1' | 'Q2' | 'Q3';
export type DetailVariant = 'V0' | 'V1' | 'V2';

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
	| 'devFeedback'
	| 'mealEdit';

export interface Comment {
	id: number;
	author: string;
	isTrainer: boolean;
	time: string;
	body: string;
}

export interface Meal extends MealTagFields {
	key: MealSlot;
	label: string;
	time: string;
	status: MealStatus;
	title: string;
	/** 표지는 첫 장. 프로토타입에서 올린 사진은 blob: URL 이다 */
	photos: string[];
	kcal: number;
	carb: number;
	protein: number;
	fat: number;
	comments: Comment[];
}

export interface MealItem {
	id: string;
	name: string;
	g: number;
	aiG: number | null;
	kcalPerG: number;
	carbPerG: number;
	protPerG: number;
	fatPerG: number;
	// 사용자가 kcal 을 직접 고쳤으면 true (화면에 '직접 수정' 표시)
	kcalEdited: boolean;
	// 추가 음식이 계산 중이면 true, 합계에서 뺀다
	pending: boolean;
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
}

export interface MemberSummary {
	id: string;
	name: string;
	kcal: number;
	goal: number;
	protein: number;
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
	// none: 버튼을 눌러도 이동하지 않고 닫기만 한다
	target: 'detail' | 'lunch' | 'today' | 'none';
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
	pattern2: PatternVariant;
	uploadExtra: UploadExtraVariant;
	reportPage: ReportPageCode;
	insight: InsightVariant;
	button: ButtonVariant;
	detail: DetailVariant;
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
	slots: ('logged' | 'warn' | 'err' | 'none')[];
}

// 한 끼에 여러 개가 붙는다. 빈 배열이면 '기타'
export type FoodTag =
	| '밥'
	| '면/떡'
	| '빵'
	| '구황작물'
	| '고기'
	| '생선/해산물'
	| '달걀/두부'
	| '채소/나물'
	| '샐러드'
	| '과일'
	| '유제품'
	| '국물/찌개'
	| '튀김'
	| '가공육'
	| '인스턴트'
	| '패스트푸드'
	| '디저트/과자'
	| '단 음료';
export type MealPlace = '집밥' | '외식' | '포장' | '배달';
export type PlaceGuess = MealPlace | '모름';

// 장소·음주는 사용자가 고른 값(null 이면 안 고름)이 자동 추정보다 우선한다
export interface MealTagFields {
	foodTags: FoodTag[];
	placeUser: MealPlace | null;
	placeGuess: PlaceGuess;
	alcoholUser: boolean | null;
	alcoholGuess: boolean;
}

export interface TaggedMeal extends MealTagFields {
	iso: string;
	slot: MealSlot;
	kcal: number;
	protein: number;
}

export interface MemberReportDataset {
	week: ReportPoint[];
	month: ReportPoint[];
	textOnlyCount: number;
	taggedMeals: TaggedMeal[];
	days: ReportPoint[];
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

/** 식사 상세 수정 초안. 저장을 누르기 전에는 식사에 반영하지 않는다 */
export interface MealEditDraft {
	foodTags: FoodTag[];
	placeUser: MealPlace | null;
	alcoholUser: boolean | null;
	/** 바꾼 음식만. kcal 이 null 이면 g 비례로 다시 계산한다 */
	items: { id: string; grams: number; kcal: number | null }[];
	added: { name: string; grams: number }[];
}

export type MealEditScope = 'context' | 'food' | 'all';
