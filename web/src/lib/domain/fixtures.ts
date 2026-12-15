import cafeLunchImg from '#lib/assets/cafe-lunch.jpg';
import dinnerSaladImg from '#lib/assets/dinner-salad.jpg';
import salmonBowlImg from '#lib/assets/salmon-bowl.jpg';
import { addDaysIso, diffDaysIso, isoWeekdayIdx, parseIsoParts, TODAY_ISO } from './dates';
import type {
	AlertItem,
	Comment,
	FoodTag,
	Meal,
	MealItem,
	MealPlace,
	MealSlot,
	MealStatus,
	MemberReportDataset,
	MemberSummary,
	PlaceGuess,
	ReportPoint,
	TaggedMeal,
	ToastSample
} from './types';

type CommentSeed = Partial<Record<MealSlot, Comment[]>>;

export function makeMeals(
	bSt: MealStatus,
	lSt: MealStatus,
	dSt: MealStatus,
	sSt: MealStatus,
	commentSet: CommentSeed = {}
): Meal[] {
	return [
		{
			key: 'breakfast',
			label: '아침',
			time: '08:30',
			status: bSt,
			title: '연어 포케 현미볼',
			photos: [salmonBowlImg],
			kcal: 620,
			carb: 54,
			protein: 38,
			fat: 22,
			foodTags: ['밥', '생선/해산물', '채소/나물'],
			placeUser: null,
			placeGuess: '포장',
			alcoholUser: null,
			alcoholGuess: false,
			comments: (commentSet.breakfast ?? []).map((c) => ({ ...c }))
		},
		{
			key: 'lunch',
			label: '점심',
			time: '12:40',
			status: lSt,
			title: '치킨 샌드위치 세트',
			photos: [cafeLunchImg],
			kcal: 540,
			carb: 52,
			protein: 30,
			fat: 18,
			foodTags: ['빵', '고기', '튀김'],
			placeUser: null,
			placeGuess: '외식',
			alcoholUser: null,
			alcoholGuess: false,
			comments: (commentSet.lunch ?? []).map((c) => ({ ...c }))
		},
		{
			key: 'dinner',
			label: '저녁',
			time: '19:15',
			status: dSt,
			title: '닭가슴살 샐러드',
			photos: [dinnerSaladImg],
			kcal: 490,
			carb: 28,
			protein: 46,
			fat: 19,
			foodTags: ['샐러드', '고기'],
			placeUser: '집밥',
			placeGuess: '집밥',
			alcoholUser: null,
			alcoholGuess: false,
			comments: (commentSet.dinner ?? []).map((c) => ({ ...c }))
		},
		{
			key: 'snack',
			label: '간식',
			time: '15:30',
			status: sSt,
			title: '그릭요거트 · 아몬드',
			photos: [],
			kcal: 210,
			carb: 14,
			protein: 16,
			fat: 10,
			foodTags: ['유제품'],
			placeUser: null,
			placeGuess: '모름',
			alcoholUser: null,
			alcoholGuess: false,
			comments: (commentSet.snack ?? []).map((c) => ({ ...c }))
		}
	];
}

export function seedPastMeals(iso: string): Meal[] {
	if (diffDaysIso(TODAY_ISO, iso) > 0) {
		return makeMeals('empty', 'empty', 'empty', 'empty');
	}
	const [y, m, d] = parseIsoParts(iso);
	const seed = (y * 13 + m * 31 + d * 7) % 5;
	if (seed === 0) {
		return makeMeals('empty', 'empty', 'empty', 'empty');
	}
	if (seed === 1) {
		return makeMeals('analyzed', 'empty', 'analyzed', 'empty');
	}
	if (seed === 2) {
		return makeMeals('analyzed', 'analyzed', 'empty', 'analyzed');
	}
	if (seed === 3) {
		return makeMeals('analyzed', 'analyzed', 'analyzed', 'empty');
	}
	return makeMeals('analyzed', 'analyzed', 'analyzed', 'analyzed');
}

export function createInitialDayMeals(): Record<string, Meal[]> {
	return {
		d1: makeMeals('analyzed', 'analyzed', 'analyzed', 'empty'),
		d2: makeMeals('analyzed', 'empty', 'analyzed', 'empty'),
		d3: makeMeals('empty', 'empty', 'empty', 'empty'),
		d4: makeMeals('analyzed', 'failed', 'analyzed', 'empty'),
		d5: makeMeals('analyzed', 'analyzed', 'analyzed', 'analyzed'),
		d6: makeMeals('empty', 'analyzed', 'empty', 'empty'),
		d7: makeMeals('empty', 'analyzed', 'analyzed', 'empty'),
		d8: makeMeals('analyzed', 'failed', 'analyzed', 'empty'),
		d9: makeMeals('analyzed', 'analyzed', 'analyzed', 'analyzed'),
		d10: makeMeals('analyzed', 'empty', 'analyzed', 'empty'),
		d11: makeMeals('empty', 'analyzed', 'queued', 'empty', {
			lunch: [
				{
					id: 111,
					author: '김트레이너',
					isTrainer: true,
					time: '13:15',
					body: '점심 샌드위치 단백질 구성이 좋네요!'
				},
				{
					id: 112,
					author: '박지훈',
					isTrainer: false,
					time: '13:40',
					body: '소스만 절반 덜어서 먹었어요.'
				}
			]
		}),
		d12: makeMeals('analyzed', 'empty', 'empty', 'empty', {
			breakfast: [
				{
					id: 121,
					author: '김트레이너',
					isTrainer: true,
					time: '09:05',
					body: '아침 식사 잘 챙기셨네요. 점심도 가능하면 사진 올려주세요.'
				},
				{
					id: 122,
					author: '박지훈',
					isTrainer: false,
					time: '14:20',
					body: '오늘은 바빠서 점심을 놓쳤어요 ㅠ'
				}
			]
		}),
		d13: makeMeals('analyzed', 'needs_confirmation', 'failed', 'budget_hold', {
			breakfast: [
				{
					id: 131,
					author: '김트레이너',
					isTrainer: true,
					time: '09:20',
					body: '아침 연어 포케 좋았습니다!'
				}
			],
			dinner: [
				{
					id: 132,
					author: '박지훈',
					isTrainer: false,
					time: '19:50',
					body: '저녁 사진이 오류 나서 다시 시도할게요.'
				}
			]
		}),
		d14: makeMeals('empty', 'empty', 'empty', 'empty'),
		d15: makeMeals('empty', 'analyzed', 'analyzed', 'empty', {
			lunch: [
				{
					id: 151,
					author: '김트레이너',
					isTrainer: true,
					time: '13:10',
					body: '점심 탄수화물 양이 딱 좋아요.'
				},
				{
					id: 152,
					author: '박지훈',
					isTrainer: false,
					time: '13:32',
					body: '네 공복감 없이 괜찮았어요!'
				}
			],
			dinner: [
				{
					id: 153,
					author: '김트레이너',
					isTrainer: true,
					time: '20:00',
					body: '저녁 단백질 46g 최고예요.'
				},
				{
					id: 154,
					author: '박지훈',
					isTrainer: false,
					time: '20:14',
					body: '드레싱 없이 레몬즙만 뿌렸습니다.'
				},
				{
					id: 155,
					author: '김트레이너',
					isTrainer: true,
					time: '20:22',
					body: '좋은 선택입니다! 수분도 충분히 드세요.'
				}
			]
		}),
		d16: makeMeals('analyzed', 'analyzed', 'analyzed', 'analyzed', {
			breakfast: [
				{
					id: 161,
					author: '김트레이너',
					isTrainer: true,
					time: '09:10',
					body: '아침 식단 균형이 아주 좋네요.'
				},
				{
					id: 162,
					author: '박지훈',
					isTrainer: false,
					time: '09:28',
					body: '밥 양을 160g으로 맞췄어요!'
				},
				{
					id: 163,
					author: '김트레이너',
					isTrainer: true,
					time: '09:35',
					body: '정정 기록 확인했습니다. 유지해보세요.'
				}
			],
			lunch: [
				{
					id: 164,
					author: '김트레이너',
					isTrainer: true,
					time: '13:15',
					body: '빵은 반쪽만 드셨나요?'
				},
				{
					id: 165,
					author: '박지훈',
					isTrainer: false,
					time: '13:30',
					body: '네 곡물빵 한쪽 남겼어요!'
				},
				{
					id: 166,
					author: '김트레이너',
					isTrainer: true,
					time: '13:42',
					body: '그럼 탄수화물 비율이 목표에 딱 맞습니다.'
				}
			],
			dinner: [
				{
					id: 167,
					author: '김트레이너',
					isTrainer: true,
					time: '19:55',
					body: '저녁 샐러드 볼 단백질·채소 모두 훌륭해요.'
				},
				{ id: 168, author: '박지훈', isTrainer: false, time: '20:10', body: '감사합니다 코치님!' }
			],
			snack: [
				{
					id: 169,
					author: '김트레이너',
					isTrainer: true,
					time: '16:05',
					body: '무가당 그릭요거트 선택 좋아요.'
				},
				{
					id: 170,
					author: '박지훈',
					isTrainer: false,
					time: '16:20',
					body: '아몬드는 10알만 곁들였습니다.'
				}
			]
		}),
		d17: makeMeals('analyzed', 'needs_confirmation', 'queued', 'empty', {
			breakfast: [
				{
					id: 171,
					author: '김트레이너',
					isTrainer: true,
					time: '09:10',
					body: '연어·아보카도 조합 좋아요. 저녁에 채소만 조금 더 챙겨 보세요.'
				},
				{
					id: 172,
					author: '박지훈',
					isTrainer: false,
					time: '09:24',
					body: '네! 브로콜리랑 샐러드로 맞출게요.'
				},
				{
					id: 173,
					author: '김트레이너',
					isTrainer: true,
					time: '09:31',
					body: '현미밥 160g 양이 적당합니다. 드레싱만 반 스푼 줄여볼까요?'
				},
				{
					id: 174,
					author: '박지훈',
					isTrainer: false,
					time: '09:40',
					body: '네, 오리엔탈 소스로 1큰술만 덜어 먹겠습니다!'
				}
			],
			lunch: [
				{
					id: 175,
					author: '김트레이너',
					isTrainer: true,
					time: '12:48',
					body: '카페식이면 아메리카노 무가당 맞는지 확인 후 분석 눌러주세요!'
				}
			],
			dinner: [
				{
					id: 176,
					author: '박지훈',
					isTrainer: false,
					time: '19:16',
					body: '방금 올렸는데 드레싱은 따로 뺐어요.'
				},
				{
					id: 177,
					author: '김트레이너',
					isTrainer: true,
					time: '19:20',
					body: '좋아요! 분석 끝나면 바로 다시 볼게요.'
				}
			]
		}),
		d18: makeMeals('empty', 'empty', 'empty', 'empty'),
		d19: makeMeals('empty', 'empty', 'empty', 'empty'),
		d20: makeMeals('empty', 'empty', 'empty', 'empty'),
		d21: makeMeals('empty', 'empty', 'empty', 'empty')
	};
}

function aiItem(
	id: string,
	name: string,
	g: number,
	perG: { kcal: number; carb: number; prot: number; fat: number }
): MealItem {
	return {
		id,
		name,
		g,
		aiG: g,
		kcalPerG: perG.kcal,
		carbPerG: perG.carb,
		protPerG: perG.prot,
		fatPerG: perG.fat,
		kcalEdited: false,
		pending: false
	};
}

export function createInitialBreakfastItems(): MealItem[] {
	return [
		aiItem('salmon', '연어 구이', 150, { kcal: 2.08, carb: 0, prot: 0.2, fat: 0.13 }),
		aiItem('rice', '현미잡곡밥', 160, { kcal: 1.45, carb: 0.32, prot: 0.03, fat: 0.006 }),
		aiItem('veg', '아보카도·브로콜리', 100, { kcal: 0.76, carb: 0.03, prot: 0.032, fat: 0.015 })
	];
}

export const INITIAL_ALERTS_TRAINEE: AlertItem[] = [
	{
		id: 1,
		role: 'trainee',
		title: '김트레이너님의 댓글',
		body: '아침 식단에 코멘트를 남겼습니다.',
		time: '09:10',
		read: false,
		target: 'detail'
	},
	{
		id: 2,
		role: 'trainee',
		title: '점심 사진 확인 필요',
		body: '음식 사진이 맞는지 확인해 주세요.',
		time: '12:41',
		read: false,
		target: 'lunch'
	},
	{
		id: 3,
		role: 'trainee',
		title: '어제 저녁 분석 완료',
		body: '680 kcal로 기록됐습니다.',
		time: '어제',
		read: true,
		target: 'today'
	}
];

export const INITIAL_ALERTS_TRAINER: AlertItem[] = [
	{
		id: 11,
		role: 'trainer',
		memberId: 'pjh',
		title: '박지훈 회원 아침 답글',
		body: '"네! 브로콜리랑 샐러드로 맞출게요."',
		time: '09:24',
		read: false,
		target: 'detail'
	},
	{
		id: 12,
		role: 'trainer',
		memberId: 'lsj',
		title: '이수진 회원 저녁 업로드',
		body: '닭가슴살 샐러드 분석 완료 · 코멘트 대기',
		time: '19:20',
		read: false,
		target: 'today'
	}
];

export const INITIAL_ALERTS_ADMIN: AlertItem[] = [
	{
		id: 21,
		role: 'admin',
		title: '운영 현황 · 모델 작업 복구 완료',
		body: '일시 지연된 분석 1건이 폴백 후 정상 처리됐습니다.',
		time: '14:15',
		read: false,
		target: 'today'
	}
];

export const TOAST_SAMPLES: ToastSample[] = [
	{
		kind: 'info',
		title: '김트레이너님의 새 댓글',
		body: '아침 식단에 코멘트를 남겼어요',
		cta: '보기',
		target: 'detail'
	},
	{
		kind: 'ok',
		title: '영양 분석 완료',
		body: '입력하신 식사의 열량·탄단지가 계산됐어요',
		cta: '열기',
		target: 'detail'
	},
	{
		kind: 'confirm',
		title: '사진 확인이 필요해요',
		body: '음식 사진이 맞는지 한 번 눌러주세요',
		cta: '확인하기',
		target: 'lunch'
	},
	{
		kind: 'error',
		title: '분석에 실패했어요',
		body: '일시적인 연결 오류입니다. 다시 시도해 주세요',
		cta: '확인',
		target: 'today'
	}
];

export const REPORT_PERIOD_START = { week: '2026-11-26', month: '2026-11-10' } as const;

interface TagOverrides {
	placeUser?: MealPlace;
	alcoholGuess?: boolean;
	alcoholUser?: boolean;
}

function tagged(
	iso: string,
	slot: MealSlot,
	kcal: number,
	protein: number,
	foodTags: FoodTag[],
	placeGuess: PlaceGuess,
	overrides: TagOverrides = {}
): TaggedMeal {
	return {
		iso,
		slot,
		kcal,
		protein,
		foodTags,
		placeGuess,
		placeUser: overrides.placeUser ?? null,
		alcoholGuess: overrides.alcoholGuess ?? false,
		alcoholUser: overrides.alcoholUser ?? null
	};
}

// 월간 시안용: 최근 7일 사진 끼니를 같은 요일로 앞선 3주에 복제하고 4끼 중 1끼를 비워 주별 차이를 만든다
function withEarlierWeeks(week: TaggedMeal[]): TaggedMeal[] {
	const earlier = [3, 2, 1].flatMap((weeksBack) =>
		week
			.filter((_, idx) => (idx + weeksBack) % 4 !== 0)
			.map((meal) => ({ ...meal, iso: addDaysIso(meal.iso, -7 * weeksBack) }))
			.filter((meal) => meal.iso >= REPORT_PERIOD_START.month)
	);
	return [...earlier, ...week];
}

const WEEKDAY_SHORT = ['월', '화', '수', '목', '금', '토', '일'];

// 월간 일별 기록: 최근 7일 일별 값을 같은 요일로 앞선 3주에 복제하고 열량을 ±8% 안에서 규칙적으로 흔든다
function withEarlierDays(week: ReportPoint[]): ReportPoint[] {
	const earlier = [3, 2, 1].flatMap((weeksBack) =>
		week
			.map((point, idx) => {
				if (!point.iso) {
					throw new Error(`week point ${point.id} has no iso`);
				}
				const iso = addDaysIso(point.iso, -7 * weeksBack);
				const [, m, d] = parseIsoParts(iso);
				const weekday = WEEKDAY_SHORT[isoWeekdayIdx(iso)] ?? '';
				const factor = 1 + (((idx + weeksBack * 2) % 5) - 2) * 0.04;
				const scale = (v: number): number => Math.round(v * factor);
				return {
					...point,
					id: `day-${iso}`,
					iso,
					shortLabel: weekday,
					fullLabel: `${m}월 ${d}일 (${weekday})`,
					kcal: Math.round((point.kcal * factor) / 10) * 10,
					carb: scale(point.carb),
					protein: scale(point.protein),
					fat: scale(point.fat),
					slots: point.slots.map((slot) => (slot === 'none' ? 'none' : 'logged'))
				} satisfies ReportPoint;
			})
			.filter((point) => (point.iso ?? '') >= REPORT_PERIOD_START.month)
	);
	return [...earlier, ...week];
}

// 박지훈: 평일 점심 포장(김밥·샌드위치·국밥), 주말 외식 고기구이와 음주, 집에서 라면(면/떡·국물/찌개·인스턴트)
const PJH_WEEK_MEALS: TaggedMeal[] = [
	tagged('2026-11-26', 'lunch', 620, 28, ['빵', '가공육'], '포장', { placeUser: '포장' }),
	tagged('2026-11-26', 'dinner', 640, 38, ['밥', '국물/찌개', '채소/나물'], '집밥'),
	tagged('2026-11-27', 'breakfast', 480, 26, ['빵', '유제품'], '집밥', { placeUser: '집밥' }),
	tagged('2026-11-27', 'lunch', 820, 22, ['밥', '가공육', '달걀/두부'], '포장'),
	tagged('2026-11-27', 'dinner', 690, 36, ['고기', '밥', '채소/나물'], '외식'),
	tagged('2026-11-28', 'lunch', 610, 30, ['면/떡', '국물/찌개'], '포장'),
	tagged('2026-11-28', 'snack', 380, 6, ['튀김'], '모름', {
		alcoholGuess: true,
		alcoholUser: true
	}),
	tagged('2026-11-29', 'breakfast', 450, 24, ['과일', '유제품'], '모름'),
	tagged('2026-11-29', 'lunch', 960, 18, ['면/떡', '국물/찌개', '인스턴트', '달걀/두부'], '집밥', {
		placeUser: '집밥'
	}),
	tagged('2026-11-29', 'dinner', 620, 34, ['고기', '밥', '채소/나물'], '외식', {
		alcoholGuess: true
	}),
	tagged('2026-11-30', 'lunch', 640, 30, ['밥', '가공육', '달걀/두부'], '포장', {
		placeUser: '포장'
	}),
	tagged('2026-11-30', 'dinner', 660, 40, ['밥', '국물/찌개', '달걀/두부'], '집밥'),
	tagged('2026-12-01', 'lunch', 860, 20, ['밥', '국물/찌개', '고기'], '배달'),
	tagged('2026-12-01', 'dinner', 600, 36, ['면/떡', '국물/찌개', '인스턴트'], '집밥'),
	tagged('2026-12-01', 'snack', 220, 12, ['단 음료'], '모름'),
	tagged('2026-12-02', 'breakfast', 470, 26, ['밥', '생선/해산물', '채소/나물'], '모름', {
		placeUser: '집밥'
	})
];

// 이서준: 집밥 위주, 평일 점심 포장, 토요일 저녁 외식 파스타와 음주 1회
const LSJ_WEEK_MEALS: TaggedMeal[] = [
	tagged('2026-11-26', 'breakfast', 420, 28, ['밥', '국물/찌개', '달걀/두부'], '집밥'),
	tagged('2026-11-26', 'lunch', 680, 30, ['밥', '고기', '채소/나물'], '포장', {
		placeUser: '포장'
	}),
	tagged('2026-11-26', 'dinner', 560, 38, ['밥', '국물/찌개', '달걀/두부'], '집밥'),
	tagged('2026-11-26', 'snack', 180, 24, [], '모름'),
	tagged('2026-11-27', 'lunch', 640, 28, ['빵', '달걀/두부'], '포장'),
	tagged('2026-11-27', 'dinner', 600, 34, ['밥', '국물/찌개', '생선/해산물'], '집밥', {
		placeUser: '집밥'
	}),
	tagged('2026-11-28', 'breakfast', 520, 26, ['빵', '유제품'], '집밥'),
	tagged('2026-11-28', 'lunch', 590, 32, ['밥', '채소/나물', '달걀/두부'], '외식'),
	tagged('2026-11-28', 'dinner', 880, 30, ['면/떡', '유제품'], '외식', { alcoholGuess: true }),
	tagged('2026-11-29', 'breakfast', 460, 24, ['빵', '과일'], '집밥'),
	tagged('2026-11-29', 'lunch', 650, 24, ['밥', '가공육', '달걀/두부'], '포장'),
	tagged('2026-11-29', 'dinner', 620, 36, ['밥', '국물/찌개', '고기'], '집밥'),
	tagged('2026-11-30', 'lunch', 700, 26, ['밥', '고기'], '포장'),
	tagged('2026-11-30', 'dinner', 570, 40, ['밥', '국물/찌개', '채소/나물'], '집밥'),
	tagged('2026-11-30', 'snack', 200, 22, ['과일'], '집밥'),
	tagged('2026-12-01', 'breakfast', 430, 30, ['밥', '국물/찌개'], '집밥'),
	tagged('2026-12-01', 'lunch', 660, 30, ['밥', '가공육'], '포장', { placeUser: '포장' }),
	tagged('2026-12-01', 'dinner', 740, 32, ['고기', '밥', '채소/나물'], '외식'),
	tagged('2026-12-02', 'breakfast', 400, 26, ['샐러드', '달걀/두부'], '집밥'),
	tagged('2026-12-02', 'lunch', 690, 28, ['밥', '고기'], '포장'),
	tagged('2026-12-02', 'dinner', 580, 38, ['밥', '국물/찌개', '달걀/두부'], '집밥'),
	tagged('2026-12-02', 'snack', 190, 20, ['단 음료'], '모름')
];

// 최민아: 배달 위주(떡볶이·치킨), 금요일 저녁 치킨과 음주
const CMA_WEEK_MEALS: TaggedMeal[] = [
	tagged('2026-11-26', 'lunch', 680, 22, ['밥', '가공육'], '포장'),
	tagged('2026-11-26', 'snack', 410, 8, ['면/떡', '가공육'], '배달', { placeUser: '배달' }),
	tagged('2026-11-27', 'lunch', 760, 20, ['빵', '고기', '패스트푸드', '튀김'], '포장'),
	tagged('2026-11-27', 'dinner', 920, 18, ['고기', '튀김', '패스트푸드'], '배달', {
		alcoholGuess: true,
		alcoholUser: true
	}),
	tagged('2026-11-29', 'lunch', 860, 16, ['면/떡', '가공육', '튀김'], '배달'),
	tagged('2026-11-30', 'lunch', 700, 24, ['밥', '가공육', '달걀/두부'], '포장'),
	tagged('2026-11-30', 'dinner', 560, 32, ['밥', '국물/찌개', '채소/나물'], '집밥'),
	tagged('2026-12-01', 'breakfast', 280, 14, ['빵', '단 음료'], '모름'),
	tagged('2026-12-01', 'lunch', 540, 28, ['밥', '채소/나물', '달걀/두부'], '외식')
];

const REPORT_SERIES_BASE: Record<string, Omit<MemberReportDataset, 'days'>> = {
	pjh: {
		textOnlyCount: 4,
		taggedMeals: withEarlierWeeks(PJH_WEEK_MEALS),
		week: [
			{
				id: 'w-1126',
				shortLabel: '목',
				fullLabel: '11월 26일 (목)',
				iso: '2026-11-26',
				kcal: 1920,
				carb: 215,
				protein: 132,
				fat: 58,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'w-1127',
				shortLabel: '금',
				fullLabel: '11월 27일 (금)',
				iso: '2026-11-27',
				kcal: 2240,
				carb: 248,
				protein: 116,
				fat: 82,
				slots: ['logged', 'logged', 'logged', 'warn']
			},
			{
				id: 'w-1128',
				shortLabel: '토',
				fullLabel: '11월 28일 (토)',
				iso: '2026-11-28',
				kcal: 1780,
				carb: 192,
				protein: 124,
				fat: 54,
				slots: ['logged', 'logged', 'none', 'logged']
			},
			{
				id: 'w-1129',
				shortLabel: '일',
				fullLabel: '11월 29일 (일)',
				iso: '2026-11-29',
				kcal: 1860,
				carb: 204,
				protein: 134,
				fat: 55,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'w-1130',
				shortLabel: '월',
				fullLabel: '11월 30일 (월)',
				iso: '2026-11-30',
				kcal: 1990,
				carb: 210,
				protein: 138,
				fat: 60,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'w-1201',
				shortLabel: '화',
				fullLabel: '12월 1일 (화)',
				iso: '2026-12-01',
				kcal: 2050,
				carb: 222,
				protein: 136,
				fat: 62,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'w-1202',
				shortLabel: '수',
				fullLabel: '12월 2일 (오늘)',
				iso: '2026-12-02',
				kcal: 1300,
				carb: 138,
				protein: 96,
				fat: 42,
				slots: ['logged', 'warn', 'err', 'none']
			}
		],
		month: [
			{
				id: 'm-w1',
				shortLabel: '11/2주',
				fullLabel: '11월 2주차 일평균',
				kcal: 2090,
				carb: 238,
				protein: 118,
				fat: 72,
				slots: ['logged', 'logged', 'logged', 'warn']
			},
			{
				id: 'm-w2',
				shortLabel: '11/3주',
				fullLabel: '11월 3주차 일평균',
				kcal: 1960,
				carb: 214,
				protein: 128,
				fat: 62,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'm-w3',
				shortLabel: '11/4주',
				fullLabel: '11월 4주차 일평균',
				kcal: 1890,
				carb: 202,
				protein: 134,
				fat: 57,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'm-w4',
				shortLabel: '12/1주',
				fullLabel: '이번 주 (11/30~12/2)',
				kcal: 1780,
				carb: 190,
				protein: 123,
				fat: 55,
				slots: ['logged', 'logged', 'warn', 'none']
			}
		]
	},
	lsj: {
		textOnlyCount: 2,
		taggedMeals: withEarlierWeeks(LSJ_WEEK_MEALS),
		week: [
			{
				id: 'lsj-1',
				shortLabel: '목',
				fullLabel: '11월 26일 (목)',
				iso: '2026-11-26',
				kcal: 1760,
				carb: 182,
				protein: 118,
				fat: 56,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'lsj-2',
				shortLabel: '금',
				fullLabel: '11월 27일 (금)',
				iso: '2026-11-27',
				kcal: 1840,
				carb: 190,
				protein: 124,
				fat: 58,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'lsj-3',
				shortLabel: '토',
				fullLabel: '11월 28일 (토)',
				iso: '2026-11-28',
				kcal: 1980,
				carb: 215,
				protein: 110,
				fat: 68,
				slots: ['logged', 'logged', 'logged', 'warn']
			},
			{
				id: 'lsj-4',
				shortLabel: '일',
				fullLabel: '11월 29일 (일)',
				iso: '2026-11-29',
				kcal: 1690,
				carb: 175,
				protein: 112,
				fat: 52,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'lsj-5',
				shortLabel: '월',
				fullLabel: '11월 30일 (월)',
				iso: '2026-11-30',
				kcal: 1810,
				carb: 188,
				protein: 120,
				fat: 55,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'lsj-6',
				shortLabel: '화',
				fullLabel: '12월 1일 (화)',
				iso: '2026-12-01',
				kcal: 1790,
				carb: 184,
				protein: 116,
				fat: 57,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'lsj-7',
				shortLabel: '수',
				fullLabel: '12월 2일 (오늘)',
				iso: '2026-12-02',
				kcal: 1860,
				carb: 196,
				protein: 112,
				fat: 60,
				slots: ['logged', 'logged', 'logged', 'logged']
			}
		],
		month: [
			{
				id: 'lsj-m1',
				shortLabel: '11/2주',
				fullLabel: '11월 2주차 일평균',
				kcal: 1850,
				carb: 192,
				protein: 115,
				fat: 60,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'lsj-m2',
				shortLabel: '11/3주',
				fullLabel: '11월 3주차 일평균',
				kcal: 1790,
				carb: 186,
				protein: 118,
				fat: 55,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'lsj-m3',
				shortLabel: '11/4주',
				fullLabel: '11월 4주차 일평균',
				kcal: 1815,
				carb: 190,
				protein: 116,
				fat: 58,
				slots: ['logged', 'logged', 'logged', 'logged']
			},
			{
				id: 'lsj-m4',
				shortLabel: '12/1주',
				fullLabel: '이번 주 (11/30~12/2)',
				kcal: 1820,
				carb: 189,
				protein: 116,
				fat: 57,
				slots: ['logged', 'logged', 'logged', 'logged']
			}
		]
	},
	cma: {
		textOnlyCount: 3,
		taggedMeals: withEarlierWeeks(CMA_WEEK_MEALS),
		week: [
			{
				id: 'cma-1',
				shortLabel: '목',
				fullLabel: '11월 26일 (목)',
				iso: '2026-11-26',
				kcal: 1520,
				carb: 178,
				protein: 78,
				fat: 52,
				slots: ['logged', 'logged', 'none', 'logged']
			},
			{
				id: 'cma-2',
				shortLabel: '금',
				fullLabel: '11월 27일 (금)',
				iso: '2026-11-27',
				kcal: 1680,
				carb: 194,
				protein: 84,
				fat: 60,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'cma-3',
				shortLabel: '토',
				fullLabel: '11월 28일 (토)',
				iso: '2026-11-28',
				kcal: 0,
				carb: 0,
				protein: 0,
				fat: 0,
				slots: ['none', 'none', 'none', 'none']
			},
			{
				id: 'cma-4',
				shortLabel: '일',
				fullLabel: '11월 29일 (일)',
				iso: '2026-11-29',
				kcal: 1440,
				carb: 162,
				protein: 74,
				fat: 48,
				slots: ['logged', 'logged', 'none', 'none']
			},
			{
				id: 'cma-5',
				shortLabel: '월',
				fullLabel: '11월 30일 (월)',
				iso: '2026-11-30',
				kcal: 1710,
				carb: 190,
				protein: 92,
				fat: 58,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'cma-6',
				shortLabel: '화',
				fullLabel: '12월 1일 (화)',
				iso: '2026-12-01',
				kcal: 1640,
				carb: 180,
				protein: 88,
				fat: 56,
				slots: ['logged', 'logged', 'none', 'logged']
			},
			{
				id: 'cma-7',
				shortLabel: '수',
				fullLabel: '12월 2일 (오늘)',
				iso: '2026-12-02',
				kcal: 620,
				carb: 68,
				protein: 38,
				fat: 20,
				slots: ['logged', 'none', 'err', 'warn']
			}
		],
		month: [
			{
				id: 'cma-m1',
				shortLabel: '11/2주',
				fullLabel: '11월 2주차 일평균',
				kcal: 1580,
				carb: 180,
				protein: 82,
				fat: 54,
				slots: ['logged', 'logged', 'none', 'logged']
			},
			{
				id: 'cma-m2',
				shortLabel: '11/3주',
				fullLabel: '11월 3주차 일평균',
				kcal: 1620,
				carb: 184,
				protein: 86,
				fat: 55,
				slots: ['logged', 'logged', 'logged', 'none']
			},
			{
				id: 'cma-m3',
				shortLabel: '11/4주',
				fullLabel: '11월 4주차 일평균',
				kcal: 1545,
				carb: 176,
				protein: 80,
				fat: 52,
				slots: ['logged', 'logged', 'none', 'logged']
			},
			{
				id: 'cma-m4',
				shortLabel: '12/1주',
				fullLabel: '이번 주 (11/30~12/2)',
				kcal: 1325,
				carb: 146,
				protein: 72,
				fat: 45,
				slots: ['logged', 'warn', 'err', 'none']
			}
		]
	}
};

export const REPORT_SERIES: Record<string, MemberReportDataset> = Object.fromEntries(
	Object.entries(REPORT_SERIES_BASE).map(([key, base]) => [
		key,
		{ ...base, days: withEarlierDays(base.week) }
	])
);

export interface ReportCalendarCell {
	d: string;
	iso: string;
	label: string;
	cnt: number;
	kcal: number;
	future: boolean;
	isToday: boolean;
	slots: ('logged' | 'warn' | 'err' | 'none')[];
}

export const REPORT_CALENDAR: ReportCalendarCell[] = [
	{
		d: '16',
		iso: '2026-11-16',
		label: '11월 16일 (월)',
		cnt: 3,
		kcal: 1840,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'none']
	},
	{
		d: '17',
		iso: '2026-11-17',
		label: '11월 17일 (화)',
		cnt: 4,
		kcal: 1960,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'logged']
	},
	{
		d: '18',
		iso: '2026-11-18',
		label: '11월 18일 (수)',
		cnt: 2,
		kcal: 1380,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'none', 'none']
	},
	{
		d: '19',
		iso: '2026-11-19',
		label: '11월 19일 (목)',
		cnt: 2,
		kcal: 1520,
		future: false,
		isToday: false,
		slots: ['logged', 'none', 'logged', 'none']
	},
	{
		d: '20',
		iso: '2026-11-20',
		label: '11월 20일 (금)',
		cnt: 4,
		kcal: 2290,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'logged']
	},
	{
		d: '21',
		iso: '2026-11-21',
		label: '11월 21일 (토)',
		cnt: 2,
		kcal: 1490,
		future: false,
		isToday: false,
		slots: ['none', 'logged', 'logged', 'none']
	},
	{
		d: '22',
		iso: '2026-11-22',
		label: '11월 22일 (일)',
		cnt: 1,
		kcal: 820,
		future: false,
		isToday: false,
		slots: ['none', 'logged', 'none', 'none']
	},
	{
		d: '23',
		iso: '2026-11-23',
		label: '11월 23일 (월)',
		cnt: 0,
		kcal: 0,
		future: false,
		isToday: false,
		slots: ['none', 'none', 'none', 'none']
	},
	{
		d: '24',
		iso: '2026-11-24',
		label: '11월 24일 (화)',
		cnt: 3,
		kcal: 1910,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'none']
	},
	{
		d: '25',
		iso: '2026-11-25',
		label: '11월 25일 (수)',
		cnt: 4,
		kcal: 2040,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'logged']
	},
	{
		d: '26',
		iso: '2026-11-26',
		label: '11월 26일 (목)',
		cnt: 3,
		kcal: 1920,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'none']
	},
	{
		d: '27',
		iso: '2026-11-27',
		label: '11월 27일 (금)',
		cnt: 4,
		kcal: 2240,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'warn']
	},
	{
		d: '28',
		iso: '2026-11-28',
		label: '11월 28일 (토)',
		cnt: 3,
		kcal: 1780,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'none', 'logged']
	},
	{
		d: '29',
		iso: '2026-11-29',
		label: '11월 29일 (일)',
		cnt: 3,
		kcal: 1860,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'none']
	},
	{
		d: '30',
		iso: '2026-11-30',
		label: '11월 30일 (월)',
		cnt: 4,
		kcal: 1990,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'logged']
	},
	{
		d: '1',
		iso: '2026-12-01',
		label: '12월 1일 (화)',
		cnt: 4,
		kcal: 2050,
		future: false,
		isToday: false,
		slots: ['logged', 'logged', 'logged', 'logged']
	},
	{
		d: '2',
		iso: '2026-12-02',
		label: '12월 2일 (오늘)',
		cnt: 2,
		kcal: 1300,
		future: false,
		isToday: true,
		slots: ['logged', 'warn', 'err', 'none']
	},
	{
		d: '3',
		iso: '2026-12-03',
		label: '12월 3일 (목)',
		cnt: 0,
		kcal: 0,
		future: true,
		isToday: false,
		slots: ['none', 'none', 'none', 'none']
	},
	{
		d: '4',
		iso: '2026-12-04',
		label: '12월 4일 (금)',
		cnt: 0,
		kcal: 0,
		future: true,
		isToday: false,
		slots: ['none', 'none', 'none', 'none']
	},
	{
		d: '5',
		iso: '2026-12-05',
		label: '12월 5일 (토)',
		cnt: 0,
		kcal: 0,
		future: true,
		isToday: false,
		slots: ['none', 'none', 'none', 'none']
	},
	{
		d: '6',
		iso: '2026-12-06',
		label: '12월 6일 (일)',
		cnt: 0,
		kcal: 0,
		future: true,
		isToday: false,
		slots: ['none', 'none', 'none', 'none']
	}
];

export const STATIC_MEMBERS: MemberSummary[] = [
	{
		id: 'lsj',
		name: '이수진',
		kcal: 1860,
		goal: 1800,
		protein: 112,
		statusKind: 'need',
		statusLabel: '코멘트 대기',
		timeLabel: '19:20',
		avatarImg: dinnerSaladImg,
		lastNote: '4식사 모두 분석 완료 · 코멘트 대기',
		commentPreviewAuthor: '시스템',
		commentPreviewBody: '닭가슴살 샐러드 분석이 완료되어 코멘트를 기다리고 있어요.',
		fixedSlots: [
			{
				key: 'breakfast',
				label: '아침',
				hasPhoto: true,
				img: salmonBowlImg,
				badge: '620'
			},
			{
				key: 'lunch',
				label: '점심',
				hasPhoto: true,
				img: cafeLunchImg,
				badge: '540'
			},
			{
				key: 'dinner',
				label: '저녁',
				hasPhoto: true,
				img: dinnerSaladImg,
				badge: '490'
			},
			{
				key: 'snack',
				label: '간식',
				hasPhoto: false,
				img: '',
				badge: '210'
			}
		]
	},
	{
		id: 'cma',
		name: '최민아',
		kcal: 620,
		goal: 1750,
		protein: 38,
		statusKind: 'done',
		statusLabel: '피드백 완료',
		timeLabel: '14:05',
		avatarImg: cafeLunchImg,
		lastNote: '아침 완료 · 점심 미기록 · 저녁 실패 · 간식 보류',
		commentPreviewAuthor: '김트레이너',
		commentPreviewBody: '저녁 재시도 후 수분 섭취도 함께 늘려보세요.',
		fixedSlots: [
			{
				key: 'breakfast',
				label: '아침',
				hasPhoto: true,
				img: salmonBowlImg,
				badge: '620'
			},
			{
				key: 'lunch',
				label: '점심',
				hasPhoto: false,
				img: '',
				badge: '미기록'
			},
			{
				key: 'dinner',
				label: '저녁',
				hasPhoto: true,
				img: dinnerSaladImg,
				badge: '실패'
			},
			{
				key: 'snack',
				label: '간식',
				hasPhoto: false,
				img: '',
				badge: '보류'
			}
		]
	}
];
