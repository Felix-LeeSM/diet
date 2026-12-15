import { describe, expect, it } from 'vitest';
import { formatTokenPrice, isRegisteredModel, priceOn } from './models';

describe('분석 모델 기간 단가표', () => {
	it.each([
		{ iso: '2026-12-03', standard: '$0.75 / $3.75', flex: '$0.375 / $1.875' },
		{ iso: '2026-12-31', standard: '$0.75 / $3.75', flex: '$0.375 / $1.875' },
		{ iso: '2027-01-01', standard: '$1.5 / $7.5', flex: '$0.75 / $3.75' }
	])('gemini-3.8-flash $iso → 표준 $standard · Flex $flex', ({ iso, standard, flex }) => {
		const period = priceOn('gemini-3.8-flash', iso);
		expect(period && [formatTokenPrice(period.standard), formatTokenPrice(period.flex)]).toEqual([
			standard,
			flex
		]);
	});

	it('등록되지 않은 모델과 시작 전 날짜는 단가가 없다', () => {
		expect(isRegisteredModel('gemini-9-ultra')).toBe(false);
		expect(priceOn('gemini-9-ultra', '2026-12-03')).toBeNull();
		expect(priceOn('gemini-3.8-flash', '2026-11-30')).toBeNull();
	});
});
