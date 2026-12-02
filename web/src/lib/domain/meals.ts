import type { Meal, MealItem, MealStatus, SlotBadge } from './types';

export function formatNum(n: number): string {
	return Number(n).toLocaleString('ko-KR');
}

export function hasMealPhoto(meal: Meal): boolean {
	return (
		Boolean(meal.img) &&
		(meal.status === 'analyzed' ||
			meal.status === 'needs_confirmation' ||
			meal.status === 'queued' ||
			meal.status === 'failed' ||
			meal.status === 'budget_hold')
	);
}

export function computeBreakfastKcal(items: MealItem[]): number {
	return Math.round(items.reduce((sum, it) => sum + it.g * it.kcalPerG, 0));
}

export function computeBreakfastProt(items: MealItem[]): number {
	return Math.round(items.reduce((sum, it) => sum + it.g * it.protPerG, 0));
}

export function mealKcal(meal: Meal, items: MealItem[]): number {
	return meal.key === 'breakfast' ? computeBreakfastKcal(items) : meal.kcal;
}

export function mealProt(meal: Meal, items: MealItem[]): number {
	return meal.key === 'breakfast' ? computeBreakfastProt(items) : meal.protein;
}

export function mealStatusLabel(meal: Meal, items: MealItem[]): string {
	if (meal.status === 'empty') {
		return '미기록';
	}
	if (meal.status === 'queued') {
		return '분석 중';
	}
	if (meal.status === 'needs_confirmation') {
		return '확인 필요';
	}
	if (meal.status === 'failed') {
		return '분석 실패';
	}
	if (meal.status === 'budget_hold') {
		return '한도 대기';
	}
	return `${formatNum(mealKcal(meal, items))} kcal`;
}

export function mealScrimLabel(meal: Meal, items: MealItem[]): string {
	if (meal.status === 'analyzed') {
		return formatNum(mealKcal(meal, items));
	}
	if (meal.status === 'needs_confirmation') {
		return '확인';
	}
	if (meal.status === 'queued') {
		return '대기';
	}
	if (meal.status === 'failed') {
		return '실패';
	}
	if (meal.status === 'budget_hold') {
		return '한도';
	}
	return '미기록';
}

export function mealStatusKind(meal: Meal): 'done' | 'warn' | 'need' | 'err' {
	if (meal.status === 'analyzed') {
		return 'done';
	}
	if (meal.status === 'needs_confirmation' || meal.status === 'budget_hold') {
		return 'warn';
	}
	if (meal.status === 'queued') {
		return 'need';
	}
	if (meal.status === 'failed') {
		return 'err';
	}
	return 'done';
}

export function mealHeadline(meal: Meal, items: MealItem[]): string {
	if (meal.status === 'analyzed') {
		return `${formatNum(mealKcal(meal, items))} kcal`;
	}
	if (meal.status === 'needs_confirmation') {
		return '음식 사진이 맞나요?';
	}
	if (meal.status === 'queued') {
		return '영양 계산 중';
	}
	if (meal.status === 'failed') {
		return '분석 실패';
	}
	if (meal.status === 'budget_hold') {
		return '이번 달 한도 도달';
	}
	return `${meal.label} 미기록`;
}

export function mealSubline(meal: Meal): string {
	const cmt = meal.comments.length > 0 ? ` · 댓글 ${meal.comments.length}` : '';
	if (meal.status === 'analyzed') {
		return `${meal.label} · ${meal.title} · 점수 ${meal.score}/4${cmt}`;
	}
	if (meal.status === 'needs_confirmation') {
		return `${meal.label} · 음식 사진 확인 필요${cmt}`;
	}
	if (meal.status === 'queued') {
		return `${meal.label} · 보통 15분 이내 완료${cmt}`;
	}
	if (meal.status === 'failed') {
		return `${meal.label} · 분석 실패 · 다시 시도해 주세요${cmt}`;
	}
	if (meal.status === 'budget_hold') {
		return `${meal.label} · 다음 달 1일부터 자동 재개${cmt}`;
	}
	return `${meal.label} · 기록 없음${cmt}`;
}

export function dayDotClass(meals: Meal[]): '' | 'is-warn' | 'is-off' {
	const warnStatuses: MealStatus[] = ['failed', 'budget_hold', 'needs_confirmation', 'queued'];
	if (meals.some((m) => warnStatuses.includes(m.status))) {
		return 'is-warn';
	}
	return meals.some((m) => m.status === 'analyzed') ? '' : 'is-off';
}

export function ringDash(ratio: number): string {
	const circumference = 2 * Math.PI * 21;
	if (!ratio || ratio <= 0) {
		return `0 ${circumference.toFixed(1)}`;
	}
	const clamped = Math.max(0.03, Math.min(1, ratio));
	return `${(circumference * clamped).toFixed(1)} ${circumference.toFixed(1)}`;
}

export function slotBadgeForMeal(meal: Meal, items: MealItem[]): SlotBadge {
	let dotClass: SlotBadge['dotClass'] = 'wait';
	let dotSym = '○';
	if (meal.status === 'analyzed') {
		dotClass = 'logged';
		dotSym = '●';
	} else if (meal.status === 'failed') {
		dotClass = 'err';
		dotSym = '!';
	} else if (meal.status === 'empty') {
		dotClass = 'none';
		dotSym = '-';
	}
	return {
		key: meal.key,
		label: meal.label,
		hasPhoto: hasMealPhoto(meal),
		img: meal.img,
		badge: mealScrimLabel(meal, items),
		dotClass,
		dotSym
	};
}
