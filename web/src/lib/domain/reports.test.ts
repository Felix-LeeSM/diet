import { describe, expect, it } from 'vitest';
import { REPORT_PERIOD_START, REPORT_SERIES } from './fixtures';
import {
	buildChartGeometry,
	buildPatternInsights,
	buildPeriodCalendar,
	buildReportInsights,
	calendarInsight,
	classifyKcalPoint,
	countBySlot,
	countByWeekday,
	dayGlyphs,
	decorateLayer,
	effectiveAlcohol,
	effectivePlace,
	formatGoalDiffCompact,
	insightSupportMeals,
	kcalInsight,
	listDayMeals,
	mealContextSummary,
	mealsFrom,
	mealsWithFood,
	pickSummaryInsights,
	proteinInsight,
	type ReportSummary,
	rankFoodTags,
	summarizeAlcohol,
	summarizeCalendarRow,
	summarizePlaces,
	summarizeReport,
	topFoodTags,
	weeklyAveragePoints
} from './reports';
import type { FoodTag, TaggedMeal } from './types';

describe('reports', () => {
	it('ignores zero-kcal unlogged days when computing averages and min/max', () => {
		// Given: 최민아 주간 데이터(토요일 0kcal 미기록 포함)
		const cma = REPORT_SERIES.cma;
		expect(cma).toBeDefined();
		if (!cma) {
			return;
		}

		// When: 목표 1750 kcal 기준으로 요약 계산
		const summary = summarizeReport(cma.week, 1750);

		// Then: 미기록 1일과 목표 하한(1488) 미만(1440, 620)을 제외한 4일 달성
		expect(summary.loggedDaysCount).toBe(6);
		expect(summary.minKcal).toBe(620);
		expect(summary.maxKcal).toBe(1710);
		expect(summary.avgKcal).toBe(Math.round((1520 + 1680 + 1440 + 1710 + 1640 + 620) / 6));
		expect(summary.kcalHitCount).toBe(4);
	});

	it('classifies daily intake against goal tolerance band and builds smooth trend geometry', () => {
		// Given: 박지훈 주간 데이터와 목표 2000 kcal
		const pjh = REPORT_SERIES.pjh;
		expect(pjh).toBeDefined();
		if (!pjh) {
			return;
		}

		// When: 각 일자의 상태 판정 및 SVG 기하 정보 생성
		const friday = pjh.week[1];
		const wednesday = pjh.week[6];
		expect(friday && wednesday).toBeTruthy();
		if (!friday || !wednesday) {
			return;
		}
		const geom = buildChartGeometry(pjh.week, 2000);

		// Then: 금요일 초과(over), 수요일 저섭취(low), 간결 차이 라벨 및 유효한 베지어 패스 생성
		expect(classifyKcalPoint(friday.kcal, 2000)).toBe('over');
		expect(classifyKcalPoint(wednesday.kcal, 2000)).toBe('low');
		expect(classifyKcalPoint(0, 2000)).toBe('empty');
		expect(formatGoalDiffCompact(1990, 2000)).toBe('적정');
		expect(formatGoalDiffCompact(2240, 2000)).toBe('+240');
		expect(formatGoalDiffCompact(0, 2000)).toBe('미기록');
		expect(geom.xCenters).toHaveLength(7);
		expect(geom.smoothLinePath.startsWith('M')).toBe(true);
		expect(geom.smoothAreaPath.endsWith('Z')).toBe(true);
	});

	describe('식사 패턴 3가지(장소·음주·자주 먹은 음식)', () => {
		const pjhMeals: TaggedMeal[] = REPORT_SERIES.pjh?.taggedMeals ?? [];
		const pjhWeek = mealsFrom(pjhMeals, REPORT_PERIOD_START.week);
		const pjhMonth = mealsFrom(pjhMeals, REPORT_PERIOD_START.month);

		it('장소·음주는 사용자가 고른 값이 자동 추정보다 우선한다', () => {
			// Given: 추정은 모름이지만 사용자가 집밥을 고른 끼니, 추정만 있는 끼니, 음주 추정을 사용자가 아니라고 바꾼 끼니
			const userPicked = pjhWeek.find((meal) => meal.iso === '2026-12-02');
			const guessOnly = pjhWeek.find((meal) => meal.iso === '2026-11-27' && meal.slot === 'lunch');
			expect(userPicked && guessOnly).toBeTruthy();
			if (!userPicked || !guessOnly) {
				return;
			}
			const corrected = { ...guessOnly, alcoholGuess: true, alcoholUser: false };

			// When: 실제로 쓰는 값을 구하면
			// Then
			expect(effectivePlace(userPicked)).toEqual({ value: '집밥', source: 'user' });
			expect(effectivePlace(guessOnly)).toEqual({ value: '포장', source: 'guess' });
			expect(effectiveAlcohol(corrected)).toEqual({ value: false, source: 'user' });
			expect(effectiveAlcohol(guessOnly)).toEqual({ value: false, source: 'guess' });
		});

		it('장소 비율은 모름 3끼를 빼고 13끼로 나누며 합이 100이다', () => {
			// Given: 주간 16끼 = 집밥 6·외식 2·포장 4·배달 1·모름 3, 사용자 입력 5끼
			// When: 장소 비율을 내면
			const summary = summarizePlaces(pjhWeek);

			// Then: 46.15/15.38/30.77/7.69% → 내림 98, 나머지 큰 포장·배달이 1씩 받아 46·15·31·8
			expect(summary.known).toBe(13);
			expect(summary.unknown).toBe(3);
			expect(summary.guessed).toBe(8);
			expect(summary.shares).toEqual([
				{ place: '집밥', count: 6, guessed: 3, pct: 46 },
				{ place: '외식', count: 2, guessed: 2, pct: 15 },
				{ place: '포장', count: 4, guessed: 2, pct: 31 },
				{ place: '배달', count: 1, guessed: 1, pct: 8 }
			]);
		});

		it('음주는 토 간식(사용자 입력)·일 저녁(추정) 2회, 모두 주말이다', () => {
			// Given: 주간 기록
			// When: 음주를 세면
			const alcohol = summarizeAlcohol(pjhWeek);

			// Then
			expect(alcohol).toEqual({ count: 2, weekend: 2, days: [0, 0, 0, 0, 0, 1, 1] });
		});

		it('자주 먹은 음식은 주간 2회·월간 4회 이상만, 많은 순(같으면 목록 순)으로 5개까지 낸다', () => {
			// Given: 주간 16끼 — 밥 8, 국물/찌개 6, 달걀/두부·채소/나물 4, 면/떡·고기·가공육 3
			//        월간 43끼(앞선 3주 복제분 포함) — 밥 22, 국물/찌개 18, 채소/나물 12, 고기 10, 면/떡·달걀/두부 9
			// When: 기간별 상위 태그를 구하면
			const week = topFoodTags(pjhWeek, 'week');
			const month = topFoodTags(pjhMonth, 'month');

			// Then: 같은 횟수는 태그 목록 순(면/떡 → 고기 → 달걀/두부 → 채소/나물 → 가공육)
			expect(pjhMonth).toHaveLength(43);
			expect(week).toEqual([
				{ tag: '밥', count: 8 },
				{ tag: '국물/찌개', count: 6 },
				{ tag: '달걀/두부', count: 4 },
				{ tag: '채소/나물', count: 4 },
				{ tag: '면/떡', count: 3 }
			]);
			expect(month).toEqual([
				{ tag: '밥', count: 22 },
				{ tag: '국물/찌개', count: 18 },
				{ tag: '채소/나물', count: 12 },
				{ tag: '고기', count: 10 },
				{ tag: '면/떡', count: 9 }
			]);
		});

		it('태그는 붙은 끼니마다 한 번씩 세고, 태그 없는 끼니(기타)는 순위에 나오지 않는다', () => {
			// Given: 밥·고기 한 끼, 밥 한 끼, 태그 없는 끼니 두 끼
			const base = pjhWeek[0];
			if (!base) {
				throw new Error('기준 끼니가 없다');
			}
			const meals = [
				{ ...base, foodTags: ['밥', '고기'] as FoodTag[] },
				{ ...base, foodTags: ['밥'] as FoodTag[] },
				{ ...base, foodTags: [] },
				{ ...base, foodTags: [] }
			];

			// When
			const ranked = rankFoodTags(meals);
			const top = topFoodTags(meals, 'week');

			// Then: 밥 2, 고기 1 만 나오고 주간 기준(2회)을 넘는 건 밥뿐
			expect(ranked).toEqual([
				{ tag: '밥', count: 2 },
				{ tag: '고기', count: 1 }
			]);
			expect(top).toEqual([{ tag: '밥', count: 2 }]);
		});

		it('인사이트는 끼니별 장소 치우침·음주·가장 많이 먹은 음식 순으로 만든다', () => {
			// Given: 점심 6끼 중 포장 4(67%, 전체 31%), 저녁 집밥 3/5(60%, 전체 46%) → 점심 치우침이 더 크다
			// When: 인사이트를 만들면
			const insights = buildPatternInsights(pjhWeek, 'week');
			const placeInsight = insights[0];
			if (!placeInsight) {
				throw new Error('장소 인사이트가 없다');
			}
			const lunchDays = [...new Set(insightSupportMeals(pjhWeek, placeInsight).map((m) => m.iso))];

			// Then
			expect(insights.map((insight) => insight.text)).toEqual([
				'점심은 주로 포장이에요',
				'최근 7일 음주 2회, 모두 주말이에요',
				'밥이 8번 있었어요'
			]);
			expect(lunchDays).toEqual(['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-30']);
		});
	});

	describe('리포트 페이지 기간 달력', () => {
		const pjh = REPORT_SERIES.pjh;
		const pjhWeekMeals = mealsFrom(pjh?.taggedMeals ?? [], REPORT_PERIOD_START.week);

		it('주간은 기간 7일 한 줄, 월간은 월요일부터 4주 격자로 칸을 만든다', () => {
			// Given: 박지훈 일별 기록과 목표 2000 kcal(적정 1700~2160)
			const days = pjh?.days ?? [];

			// When: 주간·월간 달력을 만들면
			const week = buildPeriodCalendar(days, REPORT_PERIOD_START.week, '2026-12-02', 2000, 'week');
			const month = buildPeriodCalendar(
				days,
				REPORT_PERIOD_START.month,
				'2026-12-02',
				2000,
				'month'
			);

			// Then: 주간은 11/26(목)~12/02 7칸, 금 2240 초과·오늘 1300 일부(기록 3칸), 월간은 11/09~12/06 28칸
			expect(week.map((cell) => cell.tone)).toEqual(['ok', 'over', 'ok', 'ok', 'ok', 'ok', 'low']);
			expect(week[0]).toMatchObject({ iso: '2026-11-26', weekdayIdx: 3, inPeriod: true });
			expect(week[6]).toMatchObject({ isToday: true, mealCount: 3 });
			expect(month).toHaveLength(28);
			expect(month[0]).toMatchObject({
				iso: '2026-11-09',
				inPeriod: false,
				kcal: 0,
				tone: 'empty'
			});
			expect(month[1]).toMatchObject({ iso: '2026-11-10', inPeriod: true, kcal: 1970 });
		});

		it('한 줄 요약은 기록한 날 기준 적정·초과 일수와 일평균을 낸다', () => {
			// Given: 주간 7칸(적정 5, 초과 1, 일부 1)
			const week = buildPeriodCalendar(
				pjh?.days ?? [],
				REPORT_PERIOD_START.week,
				'2026-12-02',
				2000,
				'week'
			);

			// When: 요약하면
			const summary = summarizeCalendarRow(week);

			// Then: 13140 kcal / 7일 = 1877
			expect(summary).toEqual({ loggedDays: 7, hitDays: 5, overDays: 1, avgKcal: 1877 });
		});

		it('월간 추이는 월요일 기준 주로 묶고 마지막 주는 기록한 3일 평균이다', () => {
			// Given: 11/10~12/02 일별 기록 23일
			const days = pjh?.days ?? [];

			// When: 주별 평균을 내면
			const weeks = weeklyAveragePoints(days);

			// Then: 11/10~, 11/16~, 11/23~, 11/30~ 4주, 마지막 주는 (1990+2050+1300)/3 = 1780
			expect(days).toHaveLength(23);
			expect(weeks.map((point) => point.shortLabel)).toEqual([
				'11/10~',
				'11/16~',
				'11/23~',
				'11/30~'
			]);
			expect(weeks[3]?.kcal).toBe(1780);
		});

		it('달력 층은 음식·음주를 끼니 수로, 장소는 글자로 표시하고 기본 글자에는 음주를 덧붙인다', () => {
			// Given: 인스턴트는 일 점심·화 저녁, 11/29는 모름·집밥·외식(음주), 12/01은 배달·집밥·모름
			// When: 층 표시와 날짜 글자를 만들면
			const instant = decorateLayer(pjhWeekMeals, { kind: 'food', tag: '인스턴트' });
			const glyphs = dayGlyphs(pjhWeekMeals);

			// Then: 장소 글자는 집·외·포·배 순서, 음주한 날은 끝에 '술'
			expect([...(instant.marks ?? new Map()).entries()]).toEqual([
				['2026-11-29', 1],
				['2026-12-01', 1]
			]);
			expect(instant.label).toBe('인스턴트 있는 날');
			expect(glyphs.get('2026-11-29')).toEqual(['집', '외', '술']);
			expect(glyphs.get('2026-12-01')).toEqual(['집', '배']);
		});

		it('요일·끼니별 끼니 수를 센다', () => {
			// Given: 인스턴트 2끼(일·화), 주간 사진 16끼
			// When
			const weekday = countByWeekday(mealsWithFood(pjhWeekMeals, '인스턴트'));
			const slots = countBySlot(pjhWeekMeals).map((row) => row.count);

			// Then: 월~일 [0,1,0,0,0,0,1], 아침 3·점심 6·저녁 5·간식 2
			expect(weekday).toEqual([0, 1, 0, 0, 0, 0, 1]);
			expect(slots).toEqual([3, 6, 5, 2]);
		});

		it('날짜별 끼니 목록은 사진 끼니를 우선하고 나머지 칸 상태를 사용자 말로 나눈다', () => {
			// Given: 12/02 칸 상태 [기록, 확인 필요, 실패, 없음], 아침만 사진 태그 있음
			const today = pjh?.week[6];
			expect(today).toBeDefined();
			if (!today) {
				return;
			}

			// When: 그날 끼니 목록을 만들면
			const rows = listDayMeals(today, pjhWeekMeals);

			// Then: 아침 사진(샐러드), 점심 확인 필요, 저녁 실패, 간식은 빠진다
			expect(rows.map((row) => [row.label, row.state])).toEqual([
				['아침', 'photo'],
				['점심', 'check'],
				['저녁', 'failed']
			]);
			expect(rows[0]?.meal).toMatchObject({
				foodTags: ['밥', '생선/해산물', '채소/나물'],
				kcal: 470
			});
		});
	});

	describe('L0 요약 문장', () => {
		// 하루 평균 1,840kcal · 단백질 98g, 기록 5일
		const summary: ReportSummary = {
			avgKcal: 1840,
			avgProtein: 98,
			avgCarb: 220,
			avgFat: 60,
			minKcal: 1500,
			maxKcal: 2200,
			bandLow: 1700,
			bandHigh: 2160,
			kcalHitCount: 3,
			loggedDaysCount: 5
		};

		it('열량·단백질 문장은 목표와의 차이를 말하고, ±5% 안이면 거의 같다고 한다', () => {
			// Given: 목표 2,000kcal(±100), 단백질 130g(±7)
			// When
			const week = kcalInsight(summary, 2000, 'week');
			const monthNear = kcalInsight({ ...summary, avgKcal: 2060 }, 2000, 'month');
			const protein = proteinInsight(summary, 130, 'week');
			const empty = kcalInsight({ ...summary, loggedDaysCount: 0 }, 2000, 'week');

			// Then: 1,840 은 160 적음, 2,060 은 60 차이라 거의 같음, 단백질 98 은 32 적음, 기록 없으면 문장 없음
			expect(week?.text).toBe('최근 7일 하루 평균 1,840kcal로 목표보다 160kcal 적어요');
			expect(monthNear?.text).toBe('최근 4주 하루 평균 2,060kcal로 목표와 거의 같아요');
			expect(protein?.text).toBe('최근 7일 단백질은 하루 평균 98g으로 목표보다 32g 적어요');
			expect(empty).toBeNull();
		});

		it('달력 문장은 기록한 날 중 적정 범위(목표 85%~108%)였던 날을 센다', () => {
			// Given: 기록 없음 1일, 1,900(적정)·2,300(초과)·1,500(부족)·2,000(적정)
			// When
			const insight = calendarInsight([0, 1900, 2300, 1500, 2000], 2000, '최근 3주');

			// Then
			expect(insight?.text).toBe('최근 3주 기록한 4일 중 2일이 적정했어요');
		});

		it('요약은 앞에서부터 3개를 고르되 패턴 슬롯이 문장형(K4)이면 장소·음주·음식 문장을 뺀다', () => {
			// Given: 열량, 장소, 음주, (없음), 단백질, 달력
			const candidates = [
				{ kind: 'kcal' as const, text: 'k' },
				{ kind: 'place' as const, text: 'p' },
				{ kind: 'alcohol' as const, text: 'a' },
				null,
				{ kind: 'protein' as const, text: 'pr' },
				{ kind: 'calendar' as const, text: 'c' }
			];

			// When
			const normal = pickSummaryInsights(candidates, false).map((insight) => insight.kind);
			const withK4 = pickSummaryInsights(candidates, true).map((insight) => insight.kind);

			// Then
			expect(normal).toEqual(['kcal', 'place', 'alcohol']);
			expect(withK4).toEqual(['kcal', 'protein', 'calendar']);
		});

		describe('인사이트 축 I0~I3 (L0·L5 공용)', () => {
			// 박지훈 최근 7일: 장소·음주·음식 문장 3개가 모두 있다
			const pjhWeek = mealsFrom(REPORT_SERIES.pjh?.taggedMeals ?? [], REPORT_PERIOD_START.week);
			const base = {
				period: 'week' as const,
				goalKcal: 2000,
				goalProtein: 130,
				trendSummary: summary,
				macroSummary: { ...summary, avgProtein: 126 },
				patternMeals: pjhWeek,
				hidePattern: false,
				calendar: { scope: '최근 4주', dayKcals: [0, 1900, 2300] }
			};

			it('I2 는 카드마다 한 줄을 주고, 단백질은 영양 균형 카드의 요약 값을 쓴다', () => {
				// When
				const set = buildReportInsights({ ...base, variant: 'I2' });

				// Then: 열량 1,840 은 160 적음, 단백질 126 은 130 의 ±7 안, 달력 기록 2일 중 1,900 만 적정
				expect(set.summary).toEqual([]);
				expect(set.lead).toEqual({
					trend: '최근 7일 하루 평균 1,840kcal로 목표보다 160kcal 적어요',
					macro: '최근 7일 단백질은 하루 평균 126g으로 목표와 거의 같아요',
					pattern: '점심은 주로 포장이에요',
					calendar: '최근 4주 기록한 2일 중 1일이 적정했어요'
				});
			});

			it('패턴 슬롯이 K4 면 I2 패턴 한 줄과 요약의 패턴 문장을 뺀다', () => {
				// When
				const lead = buildReportInsights({ ...base, variant: 'I2', hidePattern: true }).lead;
				const summaryKinds = buildReportInsights({
					...base,
					variant: 'I3',
					hidePattern: true
				}).summary.map((insight) => insight.kind);

				// Then
				expect(lead.pattern).toBeNull();
				expect(summaryKinds).toEqual(['kcal', 'protein', 'calendar']);
			});

			it.each([
				{ variant: 'I0' as const, kinds: [] },
				{ variant: 'I1' as const, kinds: ['kcal', 'place', 'alcohol'] },
				{
					variant: 'I3' as const,
					kinds: ['kcal', 'place', 'alcohol', 'food', 'protein', 'calendar']
				}
			])('$variant 요약은 $kinds 이고 카드 한 줄은 없다', ({ variant, kinds }) => {
				const set = buildReportInsights({ ...base, variant });
				expect(set.summary.map((insight) => insight.kind)).toEqual(kinds);
				expect(Object.values(set.lead).every((text) => text === null)).toBe(true);
			});

			it('달력이 없는 화면(L5 주간)은 달력 문장을 만들지 않는다', () => {
				const set = buildReportInsights({ ...base, variant: 'I2', calendar: null });
				expect(set.lead.calendar).toBeNull();
			});
		});
	});
});

describe('접힌 태그·장소·음주 한 줄', () => {
	it.each([
		{
			fields: {
				foodTags: ['밥', '생선/해산물'],
				placeUser: '포장',
				placeGuess: '외식',
				alcoholUser: null,
				alcoholGuess: false
			},
			line: '밥, 생선/해산물 · 포장 · 안 마심'
		},
		{
			fields: {
				foodTags: [],
				placeUser: null,
				placeGuess: '모름',
				alcoholUser: true,
				alcoholGuess: false
			},
			line: '기타 · 장소 모름 · 마심'
		}
	] as const)('$line', ({ fields, line }) => {
		expect(mealContextSummary({ ...fields, foodTags: [...fields.foodTags] })).toBe(line);
	});
});
