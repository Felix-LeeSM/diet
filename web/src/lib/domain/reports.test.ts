import { describe, expect, it } from 'vitest';
import { REPORT_SERIES } from './fixtures';
import {
	buildChartGeometry,
	classifyKcalPoint,
	formatGoalDiffCompact,
	summarizeReport
} from './reports';

describe('reports', () => {
	it('ignores zero-kcal unlogged days when computing averages and min/max', () => {
		// Given: 최민아 주간 데이터(토요일 0kcal 미기록 포함)
		const cma = REPORT_SERIES.cma;
		expect(cma).toBeDefined();
		if (!cma) {
			return;
		}

		// When: 목표 1750 kcal, 단백질 90g 기준으로 요약 계산
		const summary = summarizeReport(cma, cma.week, 1750, 90);

		// Then: 미기록 1일과 목표 하한(1488) 미만(1440, 620)을 제외한 4일 달성
		expect(summary.loggedDaysCount).toBe(6);
		expect(summary.loggedMealsCount).toBe(17);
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
});
