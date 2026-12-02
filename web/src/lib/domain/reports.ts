import type { MemberReportDataset, ReportPoint } from './types';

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
	proteinHitCount: number;
	loggedDaysCount: number;
	loggedMealsCount: number;
	avgScore: string;
	carbPct: number;
	protPct: number;
	fatPct: number;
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

export function summarizeReport(
	dataset: MemberReportDataset,
	points: ReportPoint[],
	goalKcal: number,
	goalProtein: number
): ReportSummary {
	const bandLow = Math.round(goalKcal * 0.85);
	const bandHigh = Math.round(goalKcal * 1.08);
	const logged = points.filter((p) => p.kcal > 0);
	const n = logged.length || 1;
	const totalKcal = logged.reduce((sum, p) => sum + p.kcal, 0);
	const totalProt = logged.reduce((sum, p) => sum + p.protein, 0);
	const totalCarb = logged.reduce((sum, p) => sum + p.carb, 0);
	const totalFat = logged.reduce((sum, p) => sum + p.fat, 0);

	const scores = logged.map((p) => p.score).filter((s): s is number => s !== null);
	const avgScoreNum = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

	const kcals = logged.map((p) => p.kcal);
	const macroCal = Math.max(1, totalCarb * 4 + totalProt * 4 + totalFat * 9);
	const carbPct = Math.round(((totalCarb * 4) / macroCal) * 100);
	const protPct = Math.round(((totalProt * 4) / macroCal) * 100);
	const fatPct = Math.max(0, 100 - carbPct - protPct);
	const loggedMealsCount = points.reduce(
		(sum, p) => sum + p.slots.filter((slotState) => slotState !== 'none').length,
		0
	);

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
		proteinHitCount: logged.filter((p) => p.protein >= goalProtein * 0.9).length,
		loggedDaysCount: logged.length,
		loggedMealsCount,
		avgScore: scores.length > 0 ? avgScoreNum.toFixed(1) : '-',
		carbPct: dataset.photoAnalyzedCount + dataset.textOnlyCount > 0 ? carbPct : 0,
		protPct: dataset.photoAnalyzedCount + dataset.textOnlyCount > 0 ? protPct : 0,
		fatPct: dataset.photoAnalyzedCount + dataset.textOnlyCount > 0 ? fatPct : 0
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
