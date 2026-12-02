<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px" data-proto-target>
	<section class="w-card" data-fb="admin · 월 예산 및 모델 현황">
		<div class="card-head">
			<h2 class="card-title">이번 달 Gemini 예산</h2>
			<span class="status-chip warn">비공개 원칙</span>
		</div>
		<div class="kcal-hero-row tnum">
			<div><span class="kcal-big">$6.42</span><span class="kcal-goal"> / $10.00 상한</span></div>
			<span class="card-sub" style="color:var(--accent);font-weight:700">64%</span>
		</div>
		<div class="ratio-bar" style="height:8px">
			<div style="width:64%;background:var(--accent)"></div>
		</div>
		<p class="card-sub wrap">
			admin 화면에는 식사 사진·설명·댓글을 표시하지 않습니다. 현재 모델:
			<strong style="color:var(--ink-1)">gemini-3.8-flash</strong>
		</p>
	</section>

	<section class="w-card" data-fb="admin · 작업 상태 및 오류 코드">
		<h2 class="card-title">작업 상태 (최근 24시간)</h2>
		<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px" class="tnum">
			<div style="background:var(--tile);border-radius:12px;padding:10px">
				<span class="card-sub" style="display:block;font-size:0.75rem">성공</span>
				<strong style="font-size:1.125rem">48</strong>
			</div>
			<div style="background:var(--tile);border-radius:12px;padding:10px">
				<span class="card-sub" style="display:block;font-size:0.75rem">대기·보류</span>
				<strong style="font-size:1.125rem">2</strong>
			</div>
			<div style="background:var(--error-bg);color:var(--error-ink);border-radius:12px;padding:10px">
				<span style="display:block;font-size:0.75rem;font-weight:700">실패</span>
				<strong style="font-size:1.125rem">1</strong>
			</div>
		</div>
		<div class="card-sub tnum">
			최근 오류 코드: <strong>E_GEMINI_503</strong> (표준 등급 폴백 후 완료)
		</div>
	</section>

	<section class="w-card" data-fb="admin · 계정 및 트레이너 연결">
		<div class="card-head">
			<h2 class="card-title">계정 · 트레이너 연결</h2>
			<button
				type="button"
				class="t-mini-btn soft"
				onclick={() => store.openInviteSheet('admin')}
			>
				+ 초대·복구 링크
			</button>
		</div>
		<div class="toss-rows">
			<div class="toss-row" style="grid-template-columns:minmax(0,1fr) auto">
				<div class="toss-mid">
					<span class="toss-val trunc" title="김트레이너">김트레이너</span>
					<span class="toss-lbl">트레이너 · 연결 회원 3명</span>
				</div>
				<span class="status-chip done">정상</span>
			</div>
			<div class="toss-row" style="grid-template-columns:minmax(0,1fr) auto">
				<div class="toss-mid">
					<span class="toss-val trunc" title="박지훈 외 2명">박지훈 외 2명</span>
					<span class="toss-lbl">회원</span>
				</div>
				<span class="status-chip done">정상</span>
			</div>
		</div>
	</section>
</div>

<style>
	.toss-rows {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 4px;
		margin: 0 -4px;
	}
	.toss-row {
		display: grid;
		align-items: center;
		gap: 8px;
		padding: 6px 4px;
		border-radius: 8px;
		min-width: 0;
	}
	.toss-mid {
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.toss-val {
		font-size: 0.875rem;
		font-weight: 700;
		color: var(--ink-1);
		line-height: 1.3;
	}
	.toss-lbl {
		font-size: 0.75rem;
		color: var(--ink-2);
		line-height: 1.3;
	}
</style>
