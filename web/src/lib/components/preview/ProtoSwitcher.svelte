<script lang="ts">
import { onMount } from 'svelte';
import type { SwitcherSelection } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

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
let activeAxisIdx = $state(0);

const AXES: AxisConfig[] = [
	{
		key: 'role',
		label: '화면 역할 (회원 / 트레이너 / admin / 인증)',
		options: [
			{ code: 'R1', label: '회원', note: '일반 사용자 오늘 식단·리포트·내 정보' },
			{ code: 'R2', label: '트레이너 · 회원목록', note: '담당 회원 3명 현황 (P1~P8 연동)' },
			{ code: 'R3', label: '트레이너 · 회원상세', note: '박지훈 회원 식단 열람·목표 수정·코멘트' },
			{ code: 'R4', label: 'admin · 운영', note: '예산·모델·오류 코드만 표시(식단 비공개)' },
			{ code: 'R5', label: '로그인 화면', note: '초대 기반 패스키 · Google · Kakao 로그인' },
			{ code: 'R6', label: '초대 링크 수락', note: '1회용 초대 링크 수단 선택 또는 기존 계정 연결' }
		]
	},
	{
		key: 'combo',
		label: '프로토타입 8종 (회원 + 트레이너)',
		options: [
			{ code: 'P1', label: 'P1 · 4링+4타일' },
			{ code: 'P2', label: 'P2 · 토스 리스트' },
			{ code: 'P3', label: 'P3 · 밀리그램 피드' },
			{ code: 'P4', label: 'P4 · 코치/큐 피드' },
			{ code: 'P5', label: 'P5 · 잔여 게이지' },
			{ code: 'P6', label: 'P6 · 고밀도 매트릭스' },
			{ code: 'P7', label: 'P7 · 에디토리얼 저널' },
			{ code: 'P8', label: 'P8 · 포켓 원스크린' }
		]
	},
	{
		key: 'report',
		label: '리포트 시안 (4종)',
		options: [
			{ code: 'D3', label: 'D3 · 영역 추세선', note: '선택 시 리포트 탭으로 바로 이동' },
			{ code: 'D1', label: 'D1 · 목표 대역 막대' },
			{ code: 'D2', label: 'D2 · 탄단지 균형' },
			{ code: 'D4', label: 'D4 · 4식사 습관 매트릭스' }
		]
	},
	{
		key: 'tone',
		label: '컬러 팔레트 (10종)',
		options: [
			{ code: 'T1', label: '딥 틸' },
			{ code: 'T2', label: '토스 블루' },
			{ code: 'T3', label: '당근 웜' },
			{ code: 'T4', label: '모스 세이지' },
			{ code: 'T5', label: '딥 바이올렛' },
			{ code: 'T6', label: '다크 슬레이트' },
			{ code: 'T7', label: '올리브 린넨' },
			{ code: 'T8', label: '에스프레소 오트' },
			{ code: 'T9', label: '스틸 네이비' },
			{ code: 'T10', label: '소프트 테라' }
		]
	},
	{
		key: 'toast',
		label: '알림 팝업 (6종)',
		options: [
			{ code: 'N1', label: '상단 배너' },
			{ code: 'N2', label: '하단 스낵바' },
			{ code: 'N3', label: '상단 컴팩트 알약' },
			{ code: 'N4', label: '상단 포인트 라인' },
			{ code: 'N5', label: '하단 플로팅 미니 알약' },
			{ code: 'N6', label: '상단 라이트 캡슐' }
		]
	},
	{
		key: 'safari',
		label: '브라우저 하단바 (Safari 시뮬)',
		options: [
			{ code: 'S1', label: 'iOS Safari 기본 (94px 하단바)' },
			{ code: 'S2', label: 'iOS Safari 축소 (50px 하단바)' },
			{ code: 'S3', label: 'iOS Safari 자동 (스크롤 시 축소)' },
			{ code: 'S0', label: '앱 단독 (PWA / 바 없음)' }
		]
	},
	{
		key: 'nav',
		label: '내비게이션 위치 (4종)',
		options: [
			{ code: 'B1', label: 'B1 · 하단 3탭바' },
			{ code: 'B2', label: 'B2 · 상단 2탭(오늘|리포트)+프로필' },
			{ code: 'B3', label: 'B3 · 상단 드롭다운 메뉴 ▾' },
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
		? `${store.sel.role} · ${store.sel.report} · ${store.sel.tone}`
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
								<kbd>{optIdx + 1}</kbd>
							</button>
						{/each}
					</div>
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
