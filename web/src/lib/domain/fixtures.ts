import cafeLunchImg from '#lib/assets/cafe-lunch.jpg';
import dinnerSaladImg from '#lib/assets/dinner-salad.jpg';
import salmonBowlImg from '#lib/assets/salmon-bowl.jpg';
import { diffDaysIso, parseIsoParts, TODAY_ISO } from './dates';
import type {
	AlertItem,
	Comment,
	Meal,
	MealItem,
	MealSlot,
	MealStatus,
	MemberSummary,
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
			img: salmonBowlImg,
			kcal: 620,
			carb: 54,
			protein: 38,
			fat: 22,
			score: 3,
			tags: '한식 · 채소',
			comments: (commentSet.breakfast ?? []).map((c) => ({ ...c }))
		},
		{
			key: 'lunch',
			label: '점심',
			time: '12:40',
			status: lSt,
			title: '치킨 샌드위치 세트',
			img: cafeLunchImg,
			kcal: 540,
			carb: 52,
			protein: 30,
			fat: 18,
			score: 3,
			tags: '외식 · 카페식',
			comments: (commentSet.lunch ?? []).map((c) => ({ ...c }))
		},
		{
			key: 'dinner',
			label: '저녁',
			time: '19:15',
			status: dSt,
			title: '닭가슴살 샐러드',
			img: dinnerSaladImg,
			kcal: 490,
			carb: 28,
			protein: 46,
			fat: 19,
			score: 4,
			tags: '한식 · 고단백',
			comments: (commentSet.dinner ?? []).map((c) => ({ ...c }))
		},
		{
			key: 'snack',
			label: '간식',
			time: '15:30',
			status: sSt,
			title: '그릭요거트 · 아몬드',
			img: '',
			kcal: 210,
			carb: 14,
			protein: 16,
			fat: 10,
			score: 3,
			tags: '고단백',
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

export function createInitialBreakfastItems(): MealItem[] {
	return [
		{ id: 'salmon', name: '연어 구이', g: 150, aiG: 150, kcalPerG: 2.08, protPerG: 0.2 },
		{ id: 'rice', name: '현미잡곡밥', g: 160, aiG: 160, kcalPerG: 1.45, protPerG: 0.03 },
		{ id: 'veg', name: '아보카도·브로콜리', g: 100, aiG: 100, kcalPerG: 0.76, protPerG: 0.032 }
	];
}

export const INITIAL_ALERTS_TRAINEE: AlertItem[] = [
	{
		id: 1,
		title: '김트레이너님의 댓글',
		body: '아침 식단에 코멘트를 남겼습니다.',
		time: '09:10',
		read: false,
		target: 'detail'
	},
	{
		id: 2,
		title: '점심 사진 확인 필요',
		body: '음식 사진이 맞는지 확인해 주세요.',
		time: '12:41',
		read: false,
		target: 'lunch'
	},
	{
		id: 3,
		title: '어제 저녁 분석 완료',
		body: '680 kcal · 점수 3/4로 기록됐습니다.',
		time: '어제',
		read: true,
		target: 'today'
	}
];

export const INITIAL_ALERTS_TRAINER: AlertItem[] = [
	{
		id: 11,
		title: '박지훈 회원 아침 답글',
		body: '"네! 브로콜리랑 샐러드로 맞출게요."',
		time: '09:24',
		read: false,
		target: 'detail'
	},
	{
		id: 12,
		title: '이수진 회원 저녁 업로드',
		body: '닭가슴살 샐러드 분석 완료 · 코멘트 대기',
		time: '19:20',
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

export const TAG_STATS = [
	{ label: '한식 · 균형식', count: 11 },
	{ label: '외식 · 카페식', count: 5 },
	{ label: '고단백', count: 9 }
] as const;

export const REPORT_CALENDAR = [
	{ d: '19', iso: '2026-11-19', label: '11월 19일', cnt: 2, lvl: 1 },
	{ d: '20', iso: '2026-11-20', label: '11월 20일', cnt: 4, lvl: 3 },
	{ d: '21', iso: '2026-11-21', label: '11월 21일', cnt: 2, lvl: 1 },
	{ d: '22', iso: '2026-11-22', label: '11월 22일', cnt: 1, lvl: 1 },
	{ d: '23', iso: '2026-11-23', label: '11월 23일', cnt: 0, lvl: 0 },
	{ d: '24', iso: '2026-11-24', label: '11월 24일', cnt: 3, lvl: 2 },
	{ d: '25', iso: '2026-11-25', label: '11월 25일', cnt: 4, lvl: 3 },
	{ d: '26', iso: '2026-11-26', label: '11월 26일', cnt: 1, lvl: 1 },
	{ d: '27', iso: '2026-11-27', label: '11월 27일', cnt: 1, lvl: 1 },
	{ d: '28', iso: '2026-11-28', label: '11월 28일', cnt: 1, lvl: 1 },
	{ d: '29', iso: '2026-11-29', label: '11월 29일', cnt: 0, lvl: 0 },
	{ d: '30', iso: '2026-11-30', label: '11월 30일', cnt: 2, lvl: 1 },
	{ d: '1', iso: '2026-12-01', label: '12월 1일', cnt: 4, lvl: 3 },
	{ d: '2', iso: '2026-12-02', label: '12월 2일', cnt: 2, lvl: 1 }
] as const;

export const STATIC_MEMBERS: MemberSummary[] = [
	{
		id: 'lsj',
		name: '이수진',
		kcal: 1860,
		goal: 1800,
		protein: 112,
		score: '3.5/4',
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
				badge: '620',
				dotClass: 'logged',
				dotSym: '●'
			},
			{
				key: 'lunch',
				label: '점심',
				hasPhoto: true,
				img: cafeLunchImg,
				badge: '540',
				dotClass: 'logged',
				dotSym: '●'
			},
			{
				key: 'dinner',
				label: '저녁',
				hasPhoto: true,
				img: dinnerSaladImg,
				badge: '490',
				dotClass: 'logged',
				dotSym: '●'
			},
			{
				key: 'snack',
				label: '간식',
				hasPhoto: false,
				img: '',
				badge: '210',
				dotClass: 'logged',
				dotSym: '●'
			}
		]
	},
	{
		id: 'cma',
		name: '최민아',
		kcal: 620,
		goal: 1750,
		protein: 38,
		score: '3.0/4',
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
				badge: '620',
				dotClass: 'logged',
				dotSym: '●'
			},
			{
				key: 'lunch',
				label: '점심',
				hasPhoto: false,
				img: '',
				badge: '미기록',
				dotClass: 'none',
				dotSym: '-'
			},
			{
				key: 'dinner',
				label: '저녁',
				hasPhoto: true,
				img: dinnerSaladImg,
				badge: '실패',
				dotClass: 'err',
				dotSym: '!'
			},
			{
				key: 'snack',
				label: '간식',
				hasPhoto: false,
				img: '',
				badge: '보류',
				dotClass: 'wait',
				dotSym: '○'
			}
		]
	}
];
