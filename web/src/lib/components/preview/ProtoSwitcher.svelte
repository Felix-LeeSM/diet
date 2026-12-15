<script lang="ts">
import { onMount } from 'svelte';
import type { SwitcherSelection } from '#lib/domain/types.ts';
import { DEFAULT_SELECTION, type DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

interface AxisOpt<K extends keyof SwitcherSelection = keyof SwitcherSelection> {
	code: SwitcherSelection[K];
	label: string;
	note?: string;
}

interface AxisConfig<K extends keyof SwitcherSelection = keyof SwitcherSelection> {
	key: K;
	label: string;
	options: AxisOpt<K>[];
}

let { store }: Props = $props();

// 화면 역할과 브라우저 하단바는 확정할 시안이 아니라 보기 조건이라 '확정' 표시를 하지 않는다
const CONFIRMED_AXES = new Set<keyof SwitcherSelection>([
	'combo',
	'report',
	'reportPage',
	'insight',
	'pattern2',
	'uploadExtra',
	'button',
	'detail',
	'tone',
	'toast',
	'nav'
]);
let activeAxisIdx = $state(0);

const AXES: AxisConfig[] = [
	{
		key: 'role',
		label: '화면 역할 (회원 / 트레이너 / admin / 인증)',
		options: [
			{ code: 'R1', label: '회원', note: '일반 사용자 오늘 식단·리포트·내 정보' },
			{
				code: 'R2',
				label: '트레이너 · 회원목록',
				note: '담당 회원 3명 현황 (P1·P3·P4·P7·P9·P10·P11 연동)'
			},
			{ code: 'R3', label: '트레이너 · 회원상세', note: '박지훈 회원 식단 열람·목표 수정·코멘트' },
			{ code: 'R4', label: 'admin · 운영', note: '예산·모델·오류 코드만 표시(식단 비공개)' },
			{ code: 'R5', label: '로그인 화면', note: '초대 기반 패스키 · Google · Kakao 로그인' },
			{ code: 'R6', label: '초대 링크 수락', note: '1회용 초대 링크 수단 선택 또는 기존 계정 연결' }
		]
	},
	{
		key: 'combo',
		label: '프로토타입 7종 (회원 + 트레이너)',
		options: [
			{ code: 'P1', label: 'P1 · 4링+4타일' },
			{ code: 'P3', label: 'P3 · 밀리그램 피드' },
			{ code: 'P4', label: 'P4 · 코치/큐 피드' },
			{ code: 'P7', label: 'P7 · 에디토리얼 저널' },
			{ code: 'P9', label: 'P9 · 토스 클린 업로드' },
			{ code: 'P10', label: 'P10 · 4링+통합 식사 카드' },
			{ code: 'P11', label: 'P11 · 밀리그램 피드 + 4링' }
		]
	},
	{
		key: 'report',
		label: '리포트 시안 (2종)',
		options: [
			{ code: 'D3', label: 'D3 · 영역 추세선', note: '선택 시 리포트 탭으로 바로 이동' },
			{ code: 'D1', label: 'D1 · 목표 대역 막대' }
		]
	},
	{
		key: 'reportPage',
		label: '리포트 페이지 구성 (6종)',
		options: [
			{
				code: 'L0',
				label: 'L0 · 현재 카드 나열',
				note: '추이 → 영양 균형 → 식사 패턴 카드(K) → 고정 3주 캘린더. K3 이면 패턴 카드 안 기간 달력이 고정 캘린더를 대신함'
			},
			{
				code: 'L1',
				label: 'L1 · 캘린더 중심',
				note: '식사 기록 카드 맨 위에 K 슬롯 → [열량|장소|음주|음식] 층 달력 → 날짜별 끼니 → 추이 → 영양 균형. K3 이면 슬롯 칩이 달력 층을 고름'
			},
			{
				code: 'L2',
				label: 'L2 · 인사이트 우선',
				note: 'K 슬롯 아래 근거 문장(누르면 달력 표시) → 달력. K4 이면 근거 문장 목록이 곧 K4, K3 이면 문장 대신 층 칩이 달력을 고름'
			},
			{
				code: 'L3',
				label: 'L3 · 한 카드 탭 전환',
				note: '추이 → 식사 패턴 카드(K 슬롯 + [달력|요일|끼니] 탭) → 영양 균형. 탭의 요일·끼니 막대는 고른 층(음주·음식)만 셈'
			},
			{
				code: 'L4',
				label: 'L4 · 주 단위 타임라인',
				note: '맨 위 식사 패턴 카드(K) → 주별 7일 칸(날짜 아래 장소·음주 글자)·한 줄 요약 → 영양 균형. D 미적용, K3 칩이 주별 칸 표시를 바꿈'
			},
			{
				code: 'L5',
				label: 'L5 · 차트 통합',
				note: '추이(주간: 막대 아래 장소·음주 글자, 월간: 차트 아래 달력) → 식사 패턴 카드(K) → 영양 균형. K3 칩이 글자 대신 ● 표시로 바꿈'
			}
		]
	},
	{
		key: 'insight',
		label: 'L0 인사이트 (4종)',
		options: [
			{ code: 'I0', label: 'I0 · 없음', note: '현재 L0 그대로. 고르면 리포트 L0 으로 이동' },
			{
				code: 'I1',
				label: 'I1 · 상단 요약 문장',
				note: 'L0 맨 위 카드에 열량·장소·음주 등 문장 2~3개. K4 이면 패턴 문장은 빼고 고름'
			},
			{
				code: 'I2',
				label: 'I2 · 카드별 한 줄',
				note: '추이·영양·식사 패턴·캘린더 카드 제목 아래 한 문장씩. K4 이면 패턴 카드 문장은 생략'
			},
			{
				code: 'I3',
				label: "I3 · 접이식 '요약'",
				note: '맨 위 한 줄 문장을 누르면 전체 문장 목록이 펼쳐짐(움직임 줄이기 설정 존중)'
			}
		]
	},
	{
		key: 'pattern2',
		label: '식사 패턴 시안 (6종)',
		options: [
			{
				code: 'K0',
				label: 'K0 · 세 줄 요약',
				note: '장소 비율 · 음주 횟수 · 자주 먹은 음식을 글 세 줄로. 모든 L 의 패턴 자리에 표시, 기간 토글을 따름'
			},
			{
				code: 'K1',
				label: 'K1 · 막대 + 카운터 + 순위 칩',
				note: '장소 100% 막대(칸 안 글자) · 음주 횟수와 요일 점 · 음식 순위 칩'
			},
			{
				code: 'K2',
				label: 'K2 · 음식 순위 막대 중심',
				note: '자주 먹은 음식 가로 막대가 주인공, 장소·음주는 아래 한 줄씩'
			},
			{
				code: 'K3',
				label: 'K3 · 달력 층 칩',
				note: '[열량|장소|음주|음식] 칩이 페이지 달력 표시를 바꿈. L0 처럼 기간 달력이 없으면 칩 아래 자체 달력을 그림'
			},
			{
				code: 'K4',
				label: 'K4 · 인사이트 문장 3개',
				note: '장소·음주·음식 문장마다 작은 그림. L2 에선 근거 선택 버튼이 됨'
			},
			{
				code: 'K5',
				label: 'K5 · 카드 3장 가로 넘김',
				note: '장소·음주·음식 작은 카드 3장을 옆으로 넘김(넓은 화면에선 3열)'
			}
		]
	},
	{
		key: 'uploadExtra',
		label: '업로드 추가 입력 (2종)',
		options: [
			{
				code: 'U1',
				label: 'U1 · 설명 아래 칩 한 줄',
				note: '기본. 장소 칩 4개(다시 누르면 해제) + 음주 토글, 선택 시 점심 업로드 시트를 엶'
			},
			{
				code: 'U3',
				label: 'U3 · 아이콘 세그먼트',
				note: '아이콘 + 글자 4칸 세그먼트와 음주 스위치'
			}
		]
	},
	{
		key: 'button',
		label: '주 버튼 강도 (4종)',
		options: [
			{ code: 'Q0', label: 'Q0 · 현재 진한 채움' },
			{ code: 'Q1', label: 'Q1 · 연한 채움', note: '연한 강조 배경 + 강조색 글자' },
			{ code: 'Q2', label: 'Q2 · 테두리', note: '배경 없이 강조색 테두리와 글자' },
			{ code: 'Q3', label: 'Q3 · 무채색 채움', note: '회색 면 + 본문색 글자, 강조색 없음' }
		]
	},
	{
		key: 'detail',
		label: '식사 상세 구성 (3종)',
		options: [
			{ code: 'V0', label: 'V0 · 현재', note: '선택 시 회원 아침 상세를 엶' },
			{
				code: 'V1',
				label: 'V1 · 요약 먼저 + 접이식',
				note: '사진·열량·댓글 먼저, 태그·장소·음주와 음식 목록은 접힌 한 줄. 수정 → 저장/취소'
			},
			{
				code: 'V2',
				label: 'V2 · 읽기 전용 + 수정 시트',
				note: '화면은 모두 읽기 전용, 수정하기 → 시트에서 저장/취소'
			}
		]
	},
	{
		key: 'tone',
		label: '컬러 팔레트 (10종)',
		options: [
			{ code: 'T1', label: 'T1 · 딥 틸' },
			{ code: 'T2', label: 'T2 · 토스 블루' },
			{ code: 'T3', label: 'T3 · 당근 웜' },
			{ code: 'T4', label: 'T4 · 모스 세이지' },
			{ code: 'T5', label: 'T5 · 딥 바이올렛' },
			{ code: 'T6', label: 'T6 · 다크 슬레이트' },
			{ code: 'T7', label: 'T7 · 올리브 린넨' },
			{ code: 'T8', label: 'T8 · 에스프레소 오트' },
			{ code: 'T9', label: 'T9 · 스틸 네이비' },
			{ code: 'T10', label: 'T10 · 소프트 테라' }
		]
	},
	{
		key: 'toast',
		label: '알림 팝업 (6종)',
		options: [
			{ code: 'N1', label: 'N1 · 상단 배너' },
			{ code: 'N2', label: 'N2 · 하단 스낵바' },
			{ code: 'N3', label: 'N3 · 상단 컴팩트 알약' },
			{ code: 'N5', label: 'N5 · 하단 플로팅 미니 알약' },
			{ code: 'N6', label: 'N6 · 상단 라이트 캡슐' },
			{ code: 'N7', label: 'N7 · 독 아일랜드' }
		]
	},
	{
		key: 'safari',
		label: '브라우저 하단바 (Safari 시뮬)',
		options: [
			{ code: 'S1', label: 'S1 · iOS Safari 기본 (94px 하단바)' },
			{ code: 'S2', label: 'S2 · iOS Safari 축소 (50px 하단바)' },
			{ code: 'S3', label: 'S3 · iOS Safari 자동 (스크롤 시 축소)' },
			{ code: 'S0', label: 'S0 · 앱 단독 (PWA / 바 없음)' }
		]
	},
	{
		key: 'nav',
		label: '내비게이션 위치 (2종)',
		options: [
			{ code: 'B1', label: 'B1 · 하단 3탭바' },
			{ code: 'B4', label: 'B4 · 하단 플로팅 알약 독' }
		]
	}
];

function pickOption(
	axis: AxisConfig,
	code: SwitcherSelection[keyof SwitcherSelection],
	idx: number
): void {
	activeAxisIdx = idx;
	store.selectSwitcher(axis.key, code);
}

onMount(() => {
	const onKey = (event: KeyboardEvent): void => {
		const target = event.target as HTMLElement | null;
		if (
			event.metaKey ||
			event.ctrlKey ||
			event.altKey ||
			(target &&
				(target.tagName === 'INPUT' ||
					target.tagName === 'TEXTAREA' ||
					target.tagName === 'SELECT' ||
					target.isContentEditable))
		) {
			return;
		}
		if (event.key === '[') {
			activeAxisIdx = (activeAxisIdx - 1 + AXES.length) % AXES.length;
		} else if (event.key === ']') {
			activeAxisIdx = (activeAxisIdx + 1) % AXES.length;
		} else if (/^[1-9]$/.test(event.key)) {
			const axis = AXES[activeAxisIdx];
			const opt = axis?.options[Number(event.key) - 1];
			if (axis && opt) {
				store.selectSwitcher(axis.key, opt.code);
			}
		}
	};
	window.addEventListener('keydown', onKey);
	return () => window.removeEventListener('keydown', onKey);
});

const summaryPill = $derived(
	store.navTab === 'report'
		? `${store.sel.role} · ${store.sel.reportPage} · ${store.sel.report} · ${store.sel.pattern2} · ${store.sel.tone}`
		: `${store.sel.role} · ${store.sel.combo} · ${store.sel.tone}`
);
</script>

<aside class="switcher-host" role="region" aria-label="상태 · 시안 전환기">
	{#if !store.switcherOpen}
		<button
			type="button"
			class="sw-pill"
			aria-label="시안 전환 패널 펼치기"
			onclick={() => {
				store.switcherOpen = true;
			}}
		>
			<span class="sw-dot" aria-hidden="true"></span>
			<span>{summaryPill}</span>
		</button>
	{:else}
		<div class="sw-panel">
			<div class="sw-header">
				<strong>diet · 상태 · 시안 선택기</strong>
				<span class="sw-badge">svelte</span>
				<button
					type="button"
					class="sw-close-btn"
					aria-label="시안 전환 패널 접기"
					onclick={() => {
						store.switcherOpen = false;
					}}
				>
					–
				</button>
			</div>
			<p class="sw-note">
				상단 주간 날짜(&lt; 이전 주 / 다음 주 &gt;) 또는 달력을 눌러 날짜별 상태도 바로 확인할 수
				있습니다.
			</p>
			{#each AXES as axis, idx (axis.key)}
				<div class="sw-axis {activeAxisIdx === idx ? 'active' : ''}">
					<div class="sw-axis-label">{axis.label}</div>
					<div class="sw-opts">
						{#each axis.options as opt, optIdx (opt.code)}
							{@const selected = store.sel[axis.key] === opt.code}
							<button
								type="button"
								aria-pressed={selected}
								onclick={() => pickOption(axis, opt.code, idx)}
							>
								<span>{opt.label}</span>
								{#if CONFIRMED_AXES.has(axis.key) && DEFAULT_SELECTION[axis.key] === opt.code}
									<span class="sw-confirmed" data-confirmed-option>확정</span>
								{/if}
								<kbd>{optIdx + 1}</kbd>
							</button>
						{/each}
					</div>
					{#if axis.key === 'toast'}
						<button type="button" class="sw-action" onclick={() => store.playToastBurst()}>
							알림 3개 연속
						</button>
					{/if}
					{#if axis.options.find((o) => o.code === store.sel[axis.key])?.note}
						<p class="sw-opt-note">
							{axis.options.find((o) => o.code === store.sel[axis.key])?.note}
						</p>
					{/if}
				</div>
			{/each}
			<footer>단축키: <kbd>1</kbd>-<kbd>9</kbd> 선택 · <kbd>[</kbd> <kbd>]</kbd> 항목 이동</footer>
		</div>
	{/if}
</aside>

<style>
	.switcher-host {
		position: fixed;
		right: 16px;
		bottom: 16px;
		z-index: 2147483000;
		font-size: 12px;
		line-height: 1.45;
		color: #111827;
	}
	.sw-panel,
	.sw-pill {
		background: #ffffff;
		color: #111827;
		border: 1px solid #e5e7eb;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
	}
	.sw-panel {
		width: min(420px, calc(100vw - 32px));
		max-height: 60vh;
		overflow: auto;
		border-radius: 12px;
		padding: 10px 12px;
	}
	.sw-pill {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 6px 12px;
		border-radius: 999px;
		cursor: pointer;
		font-weight: 700;
	}
	.sw-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #2563eb;
	}
	.sw-header {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 6px;
	}
	.sw-header strong {
		flex: 1;
		min-width: 0;
		font-size: 13px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.sw-badge {
		font-size: 11px;
		padding: 1px 7px;
		border-radius: 999px;
		background: #eff6ff;
		color: #2563eb;
		white-space: nowrap;
		font-weight: 700;
	}
	.sw-close-btn {
		min-width: 28px;
		min-height: 28px;
		padding: 0 6px;
		border: 1px solid #e5e7eb;
		border-radius: 6px;
		background: #ffffff;
		color: #6b7280;
		cursor: pointer;
		font-size: 14px;
		line-height: 1;
	}
	.sw-note {
		margin: 0 0 6px;
		font-size: 11px;
		color: #b45309;
	}
	.sw-axis {
		margin-top: 4px;
		padding: 6px 8px;
		border: 1px solid transparent;
		border-radius: 8px;
	}
	.sw-axis.active {
		border-color: #e5e7eb;
		background: #eff6ff;
	}
	.sw-axis-label {
		margin-bottom: 4px;
		font-weight: 600;
		color: #6b7280;
	}
	.sw-opts {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.sw-opts button {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 8px;
		border: 1px solid #e5e7eb;
		border-radius: 6px;
		background: #ffffff;
		color: #111827;
		cursor: pointer;
		font: inherit;
	}
	.sw-action {
		margin-top: 6px;
		padding: 3px 8px;
		border: 1px dashed #2563eb;
		border-radius: 6px;
		background: #ffffff;
		color: #2563eb;
		cursor: pointer;
		font: inherit;
	}
	.sw-opts button[aria-pressed="true"] {
		border-color: #2563eb;
		color: #2563eb;
		background: #eff6ff;
		font-weight: 700;
	}
	.sw-opt-note {
		margin: 4px 0 0;
		font-size: 11px;
		color: #6b7280;
	}
	.sw-confirmed {
		padding: 0 5px;
		border-radius: 999px;
		background: #ecfdf3;
		color: #146c43;
		font-size: 10px;
		font-weight: 700;
	}
	kbd {
		font:
			10px ui-monospace,
			SFMono-Regular,
			Menlo,
			monospace;
		color: #6b7280;
		border: 1px solid #e5e7eb;
		border-radius: 3px;
		padding: 0 3px;
	}
	footer {
		margin-top: 8px;
		font-size: 11px;
		color: #6b7280;
	}
	@media (max-width: 1080px) {
		.switcher-host {
			top: 8px;
			right: 8px;
			bottom: auto;
		}
	}
</style>
