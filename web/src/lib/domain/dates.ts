import type { CalendarCell, DayMeta, WeekWindow } from './types';

export const TODAY_ISO = '2026-12-02';
export const FIXED_START_ISO = '2026-11-16';
export const MAX_WEEK_MONDAY_ISO = '2026-11-30';

const WEEKDAY_NAMES_KO = ['월', '화', '수', '목', '금', '토', '일'] as const;
const FIXED_LABELS: Record<string, string> = {
	d14: '11월 29일 일 (미기록)',
	d16: '12월 1일 화 (전체 완료)',
	d17: '12월 2일 오늘'
};

export function parseIsoParts(iso: string): [number, number, number] {
	const parts = String(iso).split('-');
	return [
		Number.parseInt(parts[0] ?? '2026', 10),
		Number.parseInt(parts[1] ?? '1', 10),
		Number.parseInt(parts[2] ?? '1', 10)
	];
}

export function formatIsoParts(year: number, month: number, day: number): string {
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function addDaysIso(iso: string, delta: number): string {
	const [y, m, d] = parseIsoParts(iso);
	const dt = new Date(Date.UTC(y, m - 1, d + delta));
	return formatIsoParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDaysIso(fromIso: string, toIso: string): number {
	const [y1, m1, d1] = parseIsoParts(fromIso);
	const [y2, m2, d2] = parseIsoParts(toIso);
	return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

export function isoWeekdayIdx(iso: string): number {
	const [y, m, d] = parseIsoParts(iso);
	const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
	return dow === 0 ? 6 : dow - 1;
}

export function mondayOfIso(iso: string): string {
	return addDaysIso(iso, -isoWeekdayIdx(iso));
}

export function idToIso(id: string): string {
	const match = /^d(\d+)$/.exec(String(id));
	if (match) {
		return addDaysIso(FIXED_START_ISO, Number.parseInt(match[1], 10) - 1);
	}
	return /^\d{4}-\d{2}-\d{2}$/.test(String(id)) ? String(id) : TODAY_ISO;
}

export function isoToId(iso: string): string {
	const diff = diffDaysIso(FIXED_START_ISO, iso);
	return diff >= 0 && diff <= 20 ? `d${diff + 1}` : iso;
}

export function dayMetaForIso(iso: string): DayMeta {
	const id = isoToId(iso);
	const [, m, d] = parseIsoParts(iso);
	const w = WEEKDAY_NAMES_KO[isoWeekdayIdx(iso)] ?? '월';
	const ago = diffDaysIso(iso, TODAY_ISO);
	const future = ago < 0;
	const editable = ago >= 0 && ago <= 6;
	const baseLabel = `${m}월 ${d}일 ${w}`;
	let label = FIXED_LABELS[id];
	if (!label) {
		label = future ? `${baseLabel} (미래)` : baseLabel;
	}
	return { id, iso, w, n: String(d), label, editable, future };
}

export function buildWeekObj(mondayIso: string, idx: number): WeekWindow {
	const days: DayMeta[] = [];
	for (let i = 0; i < 7; i += 1) {
		days.push(dayMetaForIso(addDaysIso(mondayIso, i)));
	}
	return { id: `w_${mondayIso}`, idx, mondayIso, days };
}

export function buildWeeksWindowEnding(lastMondayIso: string): WeekWindow[] {
	const clampedLast =
		diffDaysIso(lastMondayIso, MAX_WEEK_MONDAY_ISO) < 0 ? MAX_WEEK_MONDAY_ISO : lastMondayIso;
	return [
		buildWeekObj(addDaysIso(clampedLast, -14), 0),
		buildWeekObj(addDaysIso(clampedLast, -7), 1),
		buildWeekObj(clampedLast, 2)
	];
}

export function windowEndForIso(iso: string): string {
	const mon = mondayOfIso(iso);
	const diffMax = diffDaysIso(mon, MAX_WEEK_MONDAY_ISO);
	if (diffMax <= 14) {
		return MAX_WEEK_MONDAY_ISO;
	}
	return addDaysIso(mon, 7);
}

export function buildMonthCalendarCells(year: number, month: number): CalendarCell[] {
	const firstIso = formatIsoParts(year, month, 1);
	const leadBlanks = isoWeekdayIdx(firstIso);
	const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
	const cells: CalendarCell[] = [];
	for (let i = 0; i < leadBlanks; i += 1) {
		cells.push({
			key: `b_${year}_${month}_${i}`,
			blank: true,
			iso: '',
			d: '',
			dayId: '',
			label: '',
			future: false
		});
	}
	for (let d = 1; d <= daysInMonth; d += 1) {
		const iso = formatIsoParts(year, month, d);
		const meta = dayMetaForIso(iso);
		cells.push({
			key: iso,
			blank: false,
			iso,
			d: String(d),
			dayId: meta.id,
			label: meta.label,
			future: meta.future
		});
	}
	// 달을 넘겨도 시트 높이와 이전·다음 버튼 위치가 그대로이도록 항상 6주로 채운다
	for (let i = cells.length; i < 42; i += 1) {
		cells.push({
			key: `t_${year}_${month}_${i}`,
			blank: true,
			iso: '',
			d: '',
			dayId: '',
			label: '',
			future: false
		});
	}
	return cells;
}
