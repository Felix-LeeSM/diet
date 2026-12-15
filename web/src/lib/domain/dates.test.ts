import { describe, expect, it } from 'vitest';
import {
	addDaysIso,
	buildMonthCalendarCells,
	buildWeeksWindowEnding,
	dayMetaForIso,
	diffDaysIso,
	idToIso,
	isoToId,
	MAX_WEEK_MONDAY_ISO,
	TODAY_ISO
} from './dates';

describe('날짜·주간 창 유틸리티', () => {
	it('오늘 기준 지난 7일만 편집 가능하고 미래 날짜는 차단한다', () => {
		expect(dayMetaForIso(TODAY_ISO).editable).toBe(true);
		expect(dayMetaForIso(addDaysIso(TODAY_ISO, -6)).editable).toBe(true);
		expect(dayMetaForIso(addDaysIso(TODAY_ISO, -7)).editable).toBe(false);
		expect(dayMetaForIso(addDaysIso(TODAY_ISO, 1)).future).toBe(true);
	});

	it('고정 id(d1~d21)와 ISO 날짜를 상호 변환한다', () => {
		expect(idToIso('d17')).toBe(TODAY_ISO);
		expect(isoToId(TODAY_ISO)).toBe('d17');
		expect(isoToId('2026-10-14')).toBe('2026-10-14');
		expect(idToIso('2026-10-14')).toBe('2026-10-14');
	});

	it('월 달력 셀은 앞 공백을 포함해 월요일부터 정렬되고 미래 날짜를 표시한다', () => {
		const cells = buildMonthCalendarCells(2026, 12);
		expect(cells[0]?.blank).toBe(true);
		const dec2 = cells.find((c) => c.iso === '2026-12-02');
		const dec3 = cells.find((c) => c.iso === '2026-12-03');
		expect(dec2?.future).toBe(false);
		expect(dec3?.future).toBe(true);
	});

	it('월 달력은 달마다 주 수가 달라도 항상 6주(42칸)로 그려 높이가 같다', () => {
		// Given: 4주로 끝나는 달(2021-02, 1일 월요일·28일)과 6주가 필요한 달(2026-08, 1일 토요일·31일)
		// When: 각 달의 셀을 만들면
		const feb2021 = buildMonthCalendarCells(2021, 2);
		const aug2026 = buildMonthCalendarCells(2026, 8);
		// Then: 둘 다 42칸이고, 날짜 칸 수는 그 달의 일수와 같다
		expect(feb2021).toHaveLength(42);
		expect(aug2026).toHaveLength(42);
		expect(feb2021.filter((c) => !c.blank)).toHaveLength(28);
		expect(aug2026.filter((c) => !c.blank)).toHaveLength(31);
		expect(aug2026.findIndex((c) => c.iso === '2026-08-01')).toBe(5);
	});

	it('주간 창은 최대 현재 주를 넘기지 않고 3주 연속으로 구성한다', () => {
		const weeks = buildWeeksWindowEnding('2026-12-14');
		expect(weeks).toHaveLength(3);
		expect(weeks[2]?.mondayIso).toBe(MAX_WEEK_MONDAY_ISO);
		expect(diffDaysIso(weeks[0]?.mondayIso ?? '', weeks[2]?.mondayIso ?? '')).toBe(14);
	});
});
