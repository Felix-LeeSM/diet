import { addDaysIso, isoWeekdayIdx, mondayOfIso, parseIsoParts } from './dates';
import type {
	FoodTag,
	InsightVariant,
	MealPlace,
	MealSlot,
	MealTagFields,
	PlaceGuess,
	ReportPoint,
	TaggedMeal
} from './types';

export interface ReportSummary {
	avgKcal: number;
	avgProtein: number;
	avgCarb: number;
	avgFat: number;
	minKcal: number;
	maxKcal: number;
	bandLow: number;
	bandHigh: number;
	kcalHitCount: number;
	loggedDaysCount: number;
}

export interface ChartGeometry {
	maxY: number;
	ticks: number[];
	goalY: number;
	bandTop: number;
	bandHeight: number;
	yFor: (kcal: number) => number;
	barWidth: number;
	xCenters: number[];
	smoothLinePath: string;
	smoothAreaPath: string;
}

const CHART_LEFT = 36;
const CHART_RIGHT = 312;
const CHART_TOP = 14;
const CHART_BOTTOM = 132;

export type PointTone = 'ok' | 'over' | 'low' | 'empty';

export function classifyKcalPoint(kcal: number, goal: number): PointTone {
	if (kcal <= 0) {
		return 'empty';
	}
	if (kcal > goal * 1.08) {
		return 'over';
	}
	if (kcal < goal * 0.85) {
		return 'low';
	}
	return 'ok';
}

export function formatGoalDiffCompact(kcal: number, goal: number): string {
	if (kcal <= 0) {
		return '미기록';
	}
	const diff = kcal - goal;
	if (Math.abs(diff) <= Math.round(goal * 0.05)) {
		return '적정';
	}
	return diff > 0 ? `+${diff.toLocaleString('en-US')}` : diff.toLocaleString('en-US');
}

export function summarizeReport(points: ReportPoint[], goalKcal: number): ReportSummary {
	const bandLow = Math.round(goalKcal * 0.85);
	const bandHigh = Math.round(goalKcal * 1.08);
	const logged = points.filter((p) => p.kcal > 0);
	const n = logged.length || 1;
	const totalKcal = logged.reduce((sum, p) => sum + p.kcal, 0);
	const totalProt = logged.reduce((sum, p) => sum + p.protein, 0);
	const totalCarb = logged.reduce((sum, p) => sum + p.carb, 0);
	const totalFat = logged.reduce((sum, p) => sum + p.fat, 0);

	const kcals = logged.map((p) => p.kcal);

	return {
		avgKcal: Math.round(totalKcal / n),
		avgProtein: Math.round(totalProt / n),
		avgCarb: Math.round(totalCarb / n),
		avgFat: Math.round(totalFat / n),
		minKcal: kcals.length > 0 ? Math.min(...kcals) : 0,
		maxKcal: kcals.length > 0 ? Math.max(...kcals) : 0,
		bandLow,
		bandHigh,
		kcalHitCount: logged.filter((p) => p.kcal >= bandLow && p.kcal <= bandHigh).length,
		loggedDaysCount: logged.length
	};
}

function buildSmoothCurve(coords: { x: number; y: number }[]): string {
	if (coords.length === 0) {
		return '';
	}
	if (coords.length === 1) {
		const p = coords[0];
		return p ? `M${p.x},${p.y}` : '';
	}
	const first = coords[0];
	if (!first) {
		return '';
	}
	const parts: string[] = [`M${first.x.toFixed(1)},${first.y.toFixed(1)}`];
	for (let i = 0; i < coords.length - 1; i += 1) {
		const p0 = coords[Math.max(0, i - 1)] ?? coords[i];
		const p1 = coords[i];
		const p2 = coords[i + 1];
		const p3 = coords[Math.min(coords.length - 1, i + 2)] ?? p2;
		if (!p0 || !p1 || !p2 || !p3) {
			continue;
		}
		const cp1x = p1.x + (p2.x - p0.x) / 6;
		const cp1y = Math.max(CHART_TOP, Math.min(CHART_BOTTOM, p1.y + (p2.y - p0.y) / 6));
		const cp2x = p2.x - (p3.x - p1.x) / 6;
		const cp2y = Math.max(CHART_TOP, Math.min(CHART_BOTTOM, p2.y - (p3.y - p1.y) / 6));
		parts.push(
			`C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
		);
	}
	return parts.join(' ');
}

export function buildChartGeometry(points: ReportPoint[], goalKcal: number): ChartGeometry {
	const peakKcal = Math.max(goalKcal * 1.25, ...points.map((p) => p.kcal), 2400);
	const maxY = Math.ceil(peakKcal / 400) * 400;
	const height = CHART_BOTTOM - CHART_TOP;
	const width = CHART_RIGHT - CHART_LEFT;

	const yFor = (kcal: number): number => {
		const ratio = Math.max(0, Math.min(1, kcal / maxY));
		return CHART_BOTTOM - ratio * height;
	};

	const step = points.length > 0 ? width / points.length : width;
	const barWidth = Math.min(28, Math.max(14, step * 0.56));
	const xCenters = points.map((_, idx) => CHART_LEFT + step * (idx + 0.5));

	const loggedCoords = points
		.map((p, idx) => ({ kcal: p.kcal, x: xCenters[idx] ?? CHART_LEFT, y: yFor(p.kcal) }))
		.filter((pt) => pt.kcal > 0);
	const smoothLinePath = buildSmoothCurve(loggedCoords);
	const firstCoord = loggedCoords[0];
	const lastCoord = loggedCoords[loggedCoords.length - 1];
	const smoothAreaPath =
		smoothLinePath && firstCoord && lastCoord
			? `${smoothLinePath} L${lastCoord.x.toFixed(1)},${CHART_BOTTOM} L${firstCoord.x.toFixed(1)},${CHART_BOTTOM} Z`
			: '';

	const bandLow = Math.round(goalKcal * 0.85);
	const bandHigh = Math.round(goalKcal * 1.08);
	const bandTop = yFor(bandHigh);
	const bandHeight = Math.max(2, yFor(bandLow) - bandTop);

	return {
		maxY,
		ticks: [maxY, Math.round(maxY / 2), 0],
		goalY: yFor(goalKcal),
		bandTop,
		bandHeight,
		yFor,
		barWidth,
		xCenters,
		smoothLinePath,
		smoothAreaPath
	};
}

export const FOOD_TAGS: readonly FoodTag[] = [
	'밥',
	'면/떡',
	'빵',
	'구황작물',
	'고기',
	'생선/해산물',
	'달걀/두부',
	'채소/나물',
	'샐러드',
	'과일',
	'유제품',
	'국물/찌개',
	'튀김',
	'가공육',
	'인스턴트',
	'패스트푸드',
	'디저트/과자',
	'단 음료'
];
export const PLACES: readonly MealPlace[] = ['집밥', '외식', '포장', '배달'];
export const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const;
export const SLOT_LABELS: Record<MealSlot, string> = {
	breakfast: '아침',
	lunch: '점심',
	dinner: '저녁',
	snack: '간식'
};
const SLOT_ORDER: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
// 자주 먹은 음식 기준(잠정): 주간 2회 이상, 월간 4회 이상
export const FOOD_MIN_COUNT = { week: 2, month: 4 } as const;
export const PLACE_GLYPHS = new Map<MealPlace, string>([
	['집밥', '집'],
	['외식', '외'],
	['포장', '포'],
	['배달', '배']
]);
export const ALCOHOL_GLYPH = '술';

export type ReportPeriod = 'week' | 'month';

export interface Sourced<T> {
	value: T;
	source: 'user' | 'guess';
}

export interface PlaceShare {
	place: MealPlace;
	count: number;
	guessed: number;
	pct: number;
}

export interface PlaceSummary {
	shares: PlaceShare[];
	known: number;
	unknown: number;
	guessed: number;
}

export interface AlcoholSummary {
	count: number;
	weekend: number;
	days: number[];
}

export interface FoodCount {
	tag: FoodTag;
	count: number;
}

export type PatternInsight =
	| { kind: 'place'; text: string; slot: MealSlot; place: MealPlace; shares: PlaceShare[] }
	| { kind: 'alcohol'; text: string; days: number[] }
	| { kind: 'food'; text: string; tag: FoodTag; count: number; total: number };

export type CalendarLayer =
	| { kind: 'kcal' }
	| { kind: 'place' }
	| { kind: 'alcohol' }
	| { kind: 'food'; tag: FoodTag };

export interface LayerDecoration {
	marks: Map<string, number> | null;
	glyphs: Map<string, string[]> | null;
	label: string;
}

function roundedAverage(values: number[]): number {
	if (values.length === 0) {
		return 0;
	}
	return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

function hasBatchim(word: string): boolean {
	const code = word.charCodeAt(word.length - 1) - 0xac_00;
	return code >= 0 && code <= 11_171 && code % 28 !== 0;
}

// 최대 나머지 방식으로 반올림해 비율 합계가 항상 100이 되게 한다
function roundedPercents(counts: number[], total: number): number[] {
	if (total === 0) {
		return counts.map(() => 0);
	}
	const raw = counts.map((count) => (count * 100) / total);
	const floors = raw.map((v) => Math.floor(v));
	const missing = 100 - floors.reduce((sum, v) => sum + v, 0);
	const bonusIdx = new Set(
		raw
			.map((v, idx) => ({ idx, frac: v - Math.floor(v) }))
			.sort((a, b) => b.frac - a.frac)
			.slice(0, missing)
			.map((entry) => entry.idx)
	);
	return floors.map((v, idx) => v + (bonusIdx.has(idx) ? 1 : 0));
}

export function mealsFrom(meals: TaggedMeal[], startIso: string): TaggedMeal[] {
	return meals.filter((meal) => meal.iso >= startIso);
}

export function effectivePlace(meal: MealTagFields): Sourced<PlaceGuess> {
	return meal.placeUser
		? { value: meal.placeUser, source: 'user' }
		: { value: meal.placeGuess, source: 'guess' };
}

export function effectiveAlcohol(meal: MealTagFields): Sourced<boolean> {
	return meal.alcoholUser === null
		? { value: meal.alcoholGuess, source: 'guess' }
		: { value: meal.alcoholUser, source: 'user' };
}

// 장소 비율은 장소를 아는 끼니(사용자 입력 또는 추정, '모름' 제외)만으로 낸다
export function summarizePlaces(meals: TaggedMeal[]): PlaceSummary {
	const resolved = meals.map((meal) => effectivePlace(meal));
	const known = resolved.filter((p) => p.value !== '모름');
	const counts = PLACES.map((place) => known.filter((p) => p.value === place).length);
	const pcts = roundedPercents(counts, known.length);
	return {
		shares: PLACES.map((place, idx) => ({
			place,
			count: counts[idx] ?? 0,
			guessed: known.filter((p) => p.value === place && p.source === 'guess').length,
			pct: pcts[idx] ?? 0
		})),
		known: known.length,
		unknown: resolved.length - known.length,
		guessed: known.filter((p) => p.source === 'guess').length
	};
}

// 태그가 하나도 없으면 '기타'로 보여준다
export function foodTagsLabel(tags: readonly FoodTag[]): string {
	return tags.length > 0 ? tags.join(', ') : '기타';
}

/** 접힌 태그·장소·음주 한 줄: '밥, 생선/해산물 · 포장 · 안 마심' */
export function mealContextSummary(meal: MealTagFields): string {
	const place = effectivePlace(meal).value;
	const alcohol = effectiveAlcohol(meal).value;
	return `${foodTagsLabel(meal.foodTags)} · ${place === '모름' ? '장소 모름' : place} · ${alcohol ? '마심' : '안 마심'}`;
}

export function mealsWithAlcohol(meals: TaggedMeal[]): TaggedMeal[] {
	return meals.filter((meal) => effectiveAlcohol(meal).value);
}

export function mealsWithFood(meals: TaggedMeal[], tag: FoodTag): TaggedMeal[] {
	return meals.filter((meal) => meal.foodTags.includes(tag));
}

export function summarizeAlcohol(meals: TaggedMeal[]): AlcoholSummary {
	const drinking = mealsWithAlcohol(meals);
	const days = countByWeekday(drinking);
	return { count: drinking.length, weekend: (days[5] ?? 0) + (days[6] ?? 0), days };
}

// 태그가 붙은 끼니 수가 많은 순(같으면 목록 순). 태그 없는 끼니('기타')는 세지 않는다
export function rankFoodTags(meals: TaggedMeal[]): FoodCount[] {
	return FOOD_TAGS.map((tag) => ({ tag, count: mealsWithFood(meals, tag).length }))
		.filter((row) => row.count > 0)
		.sort((a, b) => b.count - a.count);
}

// 자주 먹은 음식: 기간 기준 횟수 이상만 5개까지
export function topFoodTags(meals: TaggedMeal[], period: ReportPeriod, limit = 5): FoodCount[] {
	return rankFoodTags(meals)
		.filter((row) => row.count >= FOOD_MIN_COUNT[period])
		.slice(0, limit);
}

// 전체 장소 비율보다 특정 끼니에서 가장 크게 치우친 장소를 고른다
function placeInsight(meals: TaggedMeal[]): PatternInsight | null {
	const overall = summarizePlaces(meals);
	const candidates = SLOT_ORDER.flatMap((slot) => {
		const summary = summarizePlaces(meals.filter((meal) => meal.slot === slot));
		const top = [...summary.shares].sort((a, b) => b.count - a.count)[0];
		if (!top || summary.known < 3) {
			return [];
		}
		const share = top.count / summary.known;
		const overallCount = overall.shares.find((row) => row.place === top.place)?.count ?? 0;
		const lift = share - overallCount / Math.max(1, overall.known);
		return share >= 0.6 ? [{ slot, top, share, lift, shares: summary.shares }] : [];
	}).sort((a, b) => b.lift - a.lift);
	const best = candidates[0];
	if (!best) {
		return null;
	}
	const slotLabel = SLOT_LABELS[best.slot];
	return {
		kind: 'place',
		text: `${slotLabel}${hasBatchim(slotLabel) ? '은' : '는'} ${best.share >= 0.75 ? '대부분' : '주로'} ${best.top.place}${hasBatchim(best.top.place) ? '이에요' : '예요'}`,
		slot: best.slot,
		place: best.top.place,
		shares: best.shares
	};
}

function alcoholInsight(meals: TaggedMeal[], period: ReportPeriod): PatternInsight {
	const { count, weekend, days } = summarizeAlcohol(meals);
	const word = period === 'week' ? '최근 7일' : '최근 4주';
	if (count === 0) {
		return { kind: 'alcohol', text: `${word} 음주 기록이 없어요`, days };
	}
	const tail = weekend === count ? '모두 주말이에요' : `주말 ${weekend}회예요`;
	return { kind: 'alcohol', text: `${word} 음주 ${count}회, ${tail}`, days };
}

function foodInsight(meals: TaggedMeal[], period: ReportPeriod): PatternInsight | null {
	const top = topFoodTags(meals, period, 1)[0];
	if (!top) {
		return null;
	}
	return {
		kind: 'food',
		text: `${top.tag}${hasBatchim(top.tag) ? '이' : '가'} ${top.count}번 있었어요`,
		tag: top.tag,
		count: top.count,
		total: meals.length
	};
}

export function buildPatternInsights(meals: TaggedMeal[], period: ReportPeriod): PatternInsight[] {
	if (meals.length === 0) {
		return [];
	}
	return [placeInsight(meals), alcoholInsight(meals, period), foodInsight(meals, period)].filter(
		(insight): insight is PatternInsight => insight !== null
	);
}

export interface ReportInsight {
	kind: 'kcal' | 'protein' | 'calendar' | PatternInsight['kind'];
	text: string;
}

const PATTERN_KINDS: ReadonlySet<ReportInsight['kind']> = new Set(['place', 'alcohol', 'food']);

function periodWordOf(period: ReportPeriod): string {
	return period === 'week' ? '최근 7일' : '최근 4주';
}

function goalTail(diff: number, unit: string, nearBand: number): string {
	if (Math.abs(diff) <= nearBand) {
		return '목표와 거의 같아요';
	}
	return `목표보다 ${Math.abs(diff).toLocaleString('ko-KR')}${unit} ${diff > 0 ? '많아요' : '적어요'}`;
}

// 하루 평균 열량 대 목표. 목표의 ±5% 안이면 '거의 같아요'
export function kcalInsight(
	summary: ReportSummary,
	goalKcal: number,
	period: ReportPeriod
): ReportInsight | null {
	if (summary.loggedDaysCount === 0) {
		return null;
	}
	const diff = summary.avgKcal - goalKcal;
	return {
		kind: 'kcal',
		text: `${periodWordOf(period)} 하루 평균 ${summary.avgKcal.toLocaleString('ko-KR')}kcal로 ${goalTail(diff, 'kcal', Math.round(goalKcal * 0.05))}`
	};
}

// 단백질 하루 평균 대 목표. 목표의 ±5% 안이면 '거의 같아요'
export function proteinInsight(
	summary: ReportSummary,
	goalProtein: number,
	period: ReportPeriod
): ReportInsight | null {
	if (summary.loggedDaysCount === 0 || goalProtein <= 0) {
		return null;
	}
	const diff = summary.avgProtein - goalProtein;
	return {
		kind: 'protein',
		text: `${periodWordOf(period)} 단백질은 하루 평균 ${summary.avgProtein}g으로 ${goalTail(diff, 'g', Math.round(goalProtein * 0.05))}`
	};
}

// 달력: 기록한 날 중 적정 범위였던 날. scope 는 달력이 덮는 기간('최근 3주', '최근 4주')
export function calendarInsight(
	dayKcals: number[],
	goalKcal: number,
	scope: string
): ReportInsight | null {
	const logged = dayKcals.filter((kcal) => kcal > 0);
	if (logged.length === 0) {
		return null;
	}
	const hits = logged.filter((kcal) => classifyKcalPoint(kcal, goalKcal) === 'ok').length;
	return { kind: 'calendar', text: `${scope} 기록한 ${logged.length}일 중 ${hits}일이 적정했어요` };
}

// 요약 문장 고르기: 없는 문장은 빼고, 패턴 슬롯이 이미 문장(K4)을 보여주면 패턴 문장을 뺀다
export function pickSummaryInsights(
	candidates: (ReportInsight | null)[],
	hidePattern: boolean,
	limit = 3
): ReportInsight[] {
	return candidates
		.filter((insight): insight is ReportInsight => insight !== null)
		.filter((insight) => !(hidePattern && PATTERN_KINDS.has(insight.kind)))
		.slice(0, limit);
}

export interface ReportInsightInput {
	variant: InsightVariant;
	period: ReportPeriod;
	goalKcal: number;
	goalProtein: number;
	// 문장 숫자는 그 문장이 붙는 카드가 보여주는 요약과 같아야 한다: 열량은 추이 카드, 단백질은 영양 균형 카드
	trendSummary: ReportSummary;
	macroSummary: ReportSummary;
	patternMeals: TaggedMeal[];
	// 패턴 슬롯이 이미 문장(K4)을 보여주면 장소·음주·음식 문장을 다시 말하지 않는다
	hidePattern: boolean;
	calendar: { scope: string; dayKcals: number[] } | null;
}

export interface ReportInsightSet {
	summary: ReportInsight[];
	lead: {
		trend: string | null;
		macro: string | null;
		pattern: string | null;
		calendar: string | null;
	};
}

const NO_LEAD: ReportInsightSet['lead'] = {
	trend: null,
	macro: null,
	pattern: null,
	calendar: null
};

// 인사이트 축(I0~I3): I1·I3 은 상단 요약 문장(I1 은 3개까지), I2 는 카드마다 한 줄
export function buildReportInsights(input: ReportInsightInput): ReportInsightSet {
	if (input.variant === 'I0') {
		return { summary: [], lead: NO_LEAD };
	}
	const kcal = kcalInsight(input.trendSummary, input.goalKcal, input.period);
	const protein = proteinInsight(input.macroSummary, input.goalProtein, input.period);
	const pattern = buildPatternInsights(input.patternMeals, input.period);
	const calendar = input.calendar
		? calendarInsight(input.calendar.dayKcals, input.goalKcal, input.calendar.scope)
		: null;
	if (input.variant === 'I2') {
		return {
			summary: [],
			lead: {
				trend: kcal?.text ?? null,
				macro: protein?.text ?? null,
				pattern: input.hidePattern ? null : (pattern[0]?.text ?? null),
				calendar: calendar?.text ?? null
			}
		};
	}
	return {
		summary: pickSummaryInsights(
			[kcal, ...pattern, protein, calendar],
			input.hidePattern,
			input.variant === 'I1' ? 3 : 6
		),
		lead: NO_LEAD
	};
}

export interface PeriodDayCell {
	iso: string;
	day: number;
	weekdayIdx: number;
	inPeriod: boolean;
	isToday: boolean;
	kcal: number;
	tone: PointTone;
	mealCount: number;
}

export interface CalendarRowSummary {
	loggedDays: number;
	hitDays: number;
	overDays: number;
	avgKcal: number;
}

export interface DayMealRow {
	slot: MealSlot;
	label: string;
	state: 'photo' | 'text' | 'check' | 'failed';
	meal: TaggedMeal | null;
}

const SLOT_STATE: Record<'logged' | 'warn' | 'err', DayMealRow['state']> = {
	logged: 'text',
	warn: 'check',
	err: 'failed'
};

// 주간은 기간 7일을 한 줄로, 월간은 월요일 시작 격자로 앞뒤 칸을 채운다
export function buildPeriodCalendar(
	days: ReportPoint[],
	startIso: string,
	todayIso: string,
	goalKcal: number,
	mode: 'week' | 'month'
): PeriodDayCell[] {
	const firstIso = mode === 'week' ? startIso : mondayOfIso(startIso);
	const lastIso = mode === 'week' ? todayIso : addDaysIso(mondayOfIso(todayIso), 6);
	const cells: PeriodDayCell[] = [];
	for (let iso = firstIso; iso <= lastIso; iso = addDaysIso(iso, 1)) {
		const inPeriod = iso >= startIso && iso <= todayIso;
		const point = inPeriod ? days.find((p) => p.iso === iso) : undefined;
		const kcal = point?.kcal ?? 0;
		cells.push({
			iso,
			day: parseIsoParts(iso)[2],
			weekdayIdx: isoWeekdayIdx(iso),
			inPeriod,
			isToday: iso === todayIso,
			kcal,
			tone: classifyKcalPoint(kcal, goalKcal),
			mealCount: point ? point.slots.filter((slot) => slot !== 'none').length : 0
		});
	}
	return cells;
}

export function chunkWeeks<T>(cells: T[]): T[][] {
	return Array.from({ length: Math.ceil(cells.length / 7) }, (_, idx) =>
		cells.slice(idx * 7, idx * 7 + 7)
	);
}

export function countByDay(meals: TaggedMeal[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const meal of meals) {
		counts.set(meal.iso, (counts.get(meal.iso) ?? 0) + 1);
	}
	return counts;
}

export function countByWeekday(meals: TaggedMeal[]): number[] {
	return WEEKDAY_LABELS.map(
		(_, idx) => meals.filter((meal) => isoWeekdayIdx(meal.iso) === idx).length
	);
}

export function countBySlot(
	meals: TaggedMeal[]
): { slot: MealSlot; label: string; count: number }[] {
	return SLOT_ORDER.map((slot) => ({
		slot,
		label: SLOT_LABELS[slot],
		count: meals.filter((meal) => meal.slot === slot).length
	}));
}

export function placeGlyphsByDay(meals: TaggedMeal[]): Map<string, string[]> {
	const byDay = new Map<string, string[]>();
	for (const iso of new Set(meals.map((meal) => meal.iso))) {
		const places = new Set(
			meals.filter((meal) => meal.iso === iso).map((meal) => effectivePlace(meal).value)
		);
		byDay.set(
			iso,
			PLACES.filter((place) => places.has(place)).map((place) => PLACE_GLYPHS.get(place) ?? place)
		);
	}
	return byDay;
}

// 날짜 칸 아래 한 글자 표시: 장소 글자 뒤에 음주가 있으면 '술'을 붙인다
export function dayGlyphs(meals: TaggedMeal[]): Map<string, string[]> {
	const drinkingDays = new Set(mealsWithAlcohol(meals).map((meal) => meal.iso));
	const byDay = placeGlyphsByDay(meals);
	for (const iso of drinkingDays) {
		byDay.set(iso, [...(byDay.get(iso) ?? []), ALCOHOL_GLYPH]);
	}
	return byDay;
}

export function layerMeals(meals: TaggedMeal[], layer: CalendarLayer): TaggedMeal[] {
	if (layer.kind === 'alcohol') {
		return mealsWithAlcohol(meals);
	}
	return layer.kind === 'food' ? mealsWithFood(meals, layer.tag) : meals;
}

export function decorateLayer(meals: TaggedMeal[], layer: CalendarLayer): LayerDecoration {
	if (layer.kind === 'place') {
		return { marks: null, glyphs: placeGlyphsByDay(meals), label: '장소' };
	}
	if (layer.kind === 'alcohol') {
		return { marks: countByDay(mealsWithAlcohol(meals)), glyphs: null, label: '음주한 날' };
	}
	if (layer.kind === 'food') {
		return {
			marks: countByDay(mealsWithFood(meals, layer.tag)),
			glyphs: null,
			label: `${layer.tag} 있는 날`
		};
	}
	return { marks: null, glyphs: null, label: '' };
}

// 인사이트 문장을 뒷받침하는 끼니
export function insightSupportMeals(meals: TaggedMeal[], insight: PatternInsight): TaggedMeal[] {
	if (insight.kind === 'place') {
		return meals.filter(
			(meal) => meal.slot === insight.slot && effectivePlace(meal).value === insight.place
		);
	}
	if (insight.kind === 'alcohol') {
		return mealsWithAlcohol(meals);
	}
	return mealsWithFood(meals, insight.tag);
}

export function summarizeCalendarRow(cells: PeriodDayCell[]): CalendarRowSummary {
	const logged = cells.filter((cell) => cell.inPeriod && cell.kcal > 0);
	return {
		loggedDays: logged.length,
		hitDays: logged.filter((cell) => cell.tone === 'ok').length,
		overDays: logged.filter((cell) => cell.tone === 'over').length,
		avgKcal: roundedAverage(logged.map((cell) => cell.kcal))
	};
}

// 월간 추이용: 일별 기록을 월요일 기준 주로 묶어 기록한 날의 일평균을 낸다
export function weeklyAveragePoints(days: ReportPoint[]): ReportPoint[] {
	const groups = new Map<string, ReportPoint[]>();
	for (const day of days) {
		if (!day.iso) {
			throw new Error(`day point ${day.id} has no iso`);
		}
		const monday = mondayOfIso(day.iso);
		groups.set(monday, [...(groups.get(monday) ?? []), day]);
	}
	return [...groups.entries()].map(([monday, group]) => {
		const logged = group.filter((day) => day.kcal > 0);
		const firstIso = group[0]?.iso ?? monday;
		const [, m, d] = parseIsoParts(firstIso);
		return {
			id: `wk-${monday}`,
			shortLabel: `${m}/${d}~`,
			fullLabel: `${m}월 ${d}일부터 ${group.length}일 일평균`,
			kcal: roundedAverage(logged.map((day) => day.kcal)),
			carb: roundedAverage(logged.map((day) => day.carb)),
			protein: roundedAverage(logged.map((day) => day.protein)),
			fat: roundedAverage(logged.map((day) => day.fat)),
			slots: []
		};
	});
}

export function listDayMeals(day: ReportPoint, meals: TaggedMeal[]): DayMealRow[] {
	return SLOT_ORDER.flatMap((slot, idx): DayMealRow[] => {
		const status = day.slots[idx] ?? 'none';
		const meal = meals.find((m) => m.iso === day.iso && m.slot === slot) ?? null;
		if (meal) {
			return [{ slot, label: SLOT_LABELS[slot], state: 'photo', meal }];
		}
		if (status === 'none') {
			return [];
		}
		return [{ slot, label: SLOT_LABELS[slot], state: SLOT_STATE[status], meal: null }];
	});
}
