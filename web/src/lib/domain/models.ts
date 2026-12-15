// 분석 모델 단가표 (docs/plans/diet-mvp/architecture.md '모델별 기간 단가표'를 따른 프로토타입 값)
export interface TokenPrice {
	/** 1M 토큰당 달러: 입력 / 출력 */
	input: number;
	output: number;
}

export interface ModelPricePeriod {
	effectiveFrom: string;
	standard: TokenPrice;
	flex: TokenPrice;
}

export interface RegisteredModel {
	id: string;
	periods: ModelPricePeriod[];
}

// gemini-3.8-flash 의 첫 구간 시작일은 계획에 없어 2026-12-01 로 두었다. flash-lite 는 비교용 가상 등록 모델이다
export const MODEL_PRICE_TABLE: RegisteredModel[] = [
	{
		id: 'gemini-3.8-flash',
		periods: [
			{
				effectiveFrom: '2026-12-01',
				standard: { input: 0.75, output: 3.75 },
				flex: { input: 0.375, output: 1.875 }
			},
			{
				effectiveFrom: '2027-01-01',
				standard: { input: 1.5, output: 7.5 },
				flex: { input: 0.75, output: 3.75 }
			}
		]
	},
	{
		id: 'gemini-3.8-flash-lite',
		periods: [
			{
				effectiveFrom: '2026-12-01',
				standard: { input: 0.3, output: 1.5 },
				flex: { input: 0.15, output: 0.75 }
			}
		]
	}
];

export function isRegisteredModel(
	id: string,
	table: RegisteredModel[] = MODEL_PRICE_TABLE
): boolean {
	return table.some((model) => model.id === id);
}

/** 그 날짜에 적용되는 단가 구간. 등록되지 않았거나 아직 시작 전이면 null */
export function priceOn(
	id: string,
	iso: string,
	table: RegisteredModel[] = MODEL_PRICE_TABLE
): ModelPricePeriod | null {
	const model = table.find((m) => m.id === id);
	if (!model) {
		return null;
	}
	const started = model.periods.filter((period) => period.effectiveFrom <= iso);
	return started.at(-1) ?? null;
}

export function formatTokenPrice(price: TokenPrice): string {
	return `$${price.input} / $${price.output}`;
}
