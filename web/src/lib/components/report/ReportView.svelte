<script lang="ts">
import { REPORT_CALENDAR, TAG_STATS } from '#lib/domain/fixtures.ts';
import { formatNum } from '#lib/domain/meals.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
	{#if store.role === 'trainer'}
		<section class="w-card" style="padding:12px 16px" data-fb="트레이너 · 리포트 회원 선택 및 목표">
			<div class="card-head">
				<div style="display:flex;gap:6px;flex-wrap:wrap;min-width:0;flex:1 1 auto">
					{#each store.members as member (member.id)}
						<button
							type="button"
							class="t-mini-btn {store.activeMember === member.id ? 'soft' : ''}"
							style="max-width:100%;min-width:0"
							onclick={() => {
								store.activeMember = member.id;
							}}
						>
							<span class="trunc" title={member.name}>{member.name}</span>
						</button>
					{/each}
				</div>
				<button
					type="button"
					class="t-mini-btn soft"
					onclick={() => {
						store.sheet = 'targets';
					}}
				>
					목표 수정
				</button>
			</div>
		</section>
	{/if}

	<section class="w-card" data-fb="리포트 · 주간/월간 목표 대역 그래프">
		<div class="seg-control" role="group" aria-label="기간 선택">
			<button
				type="button"
				class="seg-btn"
				aria-pressed={store.reportPeriod === 'week'}
				onclick={() => {
					store.reportPeriod = 'week';
				}}
			>
				주간
			</button>
			<button
				type="button"
				class="seg-btn"
				aria-pressed={store.reportPeriod === 'month'}
				onclick={() => {
					store.reportPeriod = 'month';
				}}
			>
				월간
			</button>
		</div>
		<div class="kcal-hero-row tnum">
			<div>
				<span class="card-sub" style="display:block">
					{store.reportPeriod === 'week' ? '최근 7일 평균' : '이번 달 평균'}
				</span>
				<span class="kcal-big">{store.reportPeriod === 'week' ? '1,840' : '1,895'}</span>
				<span class="kcal-goal"> kcal / 목표 {formatNum(store.targets.kcal)}</span>
			</div>
			<span class="card-sub" style="color:var(--accent);font-weight:700">
				목표 대역 1,700~2,100
			</span>
		</div>
		<svg viewBox="0 0 320 88" style="width:100%;height:auto;display:block" aria-label="주간 열량 추이 그래프">
			<rect x="0" y="16" width="320" height="36" rx="8" fill="var(--accent-soft)" />
			<polyline
				fill="none"
				stroke="var(--accent)"
				stroke-width="2.5"
				stroke-linecap="round"
				stroke-linejoin="round"
				points="20,40 68,26 116,20 164,44 212,36 260,40 304,60"
			/>
			<circle cx="20" cy="40" r="3.5" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
			<circle cx="68" cy="26" r="3.5" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
			<circle cx="116" cy="20" r="3.5" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
			<circle cx="164" cy="44" r="3.5" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
			<circle cx="212" cy="36" r="3.5" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
			<circle cx="260" cy="40" r="3.5" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
			<circle cx="304" cy="60" r="4.5" fill="var(--accent)" />
		</svg>
	</section>

	<section class="w-card" data-fb="리포트 · 점수 및 태그 통계">
		<div class="card-head">
			<h2 class="card-title">점수 · 태그 통계</h2>
			<span class="card-sub tnum" style="color:var(--accent);font-weight:700">평균 3.1 / 4</span>
		</div>
		{#each TAG_STATS as tag (tag.label)}
			<div style="display:grid;gap:4px">
				<div style="display:flex;justify-content:space-between;font-size:0.8125rem">
					<span>{tag.label}</span>
					<strong class="tnum">{tag.count}회</strong>
				</div>
				<div class="ratio-bar" style="height:6px">
					<div style="width:{Math.round((tag.count / 14) * 100)}%;background:var(--accent)"></div>
				</div>
			</div>
		{/each}
	</section>

	<section class="w-card" data-fb="리포트 · 14일 식사 캘린더">
		<div class="card-head">
			<h2 class="card-title">식사 캘린더 (14일)</h2>
			<span class="card-sub">날짜를 누르면 해당 날로 이동</span>
		</div>
		<div class="cal-grid tnum">
			{#each REPORT_CALENDAR as cell (cell.iso)}
				<button
					type="button"
					class="cal-cell cal-btn h-{cell.lvl}"
					aria-label="{cell.label} · 기록 {cell.cnt}건 보기"
					onclick={() => store.jumpToDate(cell.iso)}
				>
					<span style="font-size:0.75rem;opacity:0.88">{cell.d}</span>
					<strong style="font-size:0.8125rem">{cell.cnt}</strong>
				</button>
			{/each}
		</div>
	</section>
</div>

<style>
	.seg-control {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		background: var(--tile);
		padding: 4px;
		border-radius: 12px;
		gap: 4px;
	}
	.seg-btn {
		min-width: 44px;
		min-height: 44px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: var(--ink-2);
		font-size: 0.875rem;
		cursor: pointer;
	}
	.seg-btn[aria-pressed="true"] {
		background: var(--card);
		color: var(--ink-1);
		font-weight: 700;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
	}
	.cal-grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
	}
	.cal-cell {
		border-radius: 8px;
		padding: 8px 4px;
		text-align: center;
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.cal-btn {
		min-height: 44px;
		border: 0;
		cursor: pointer;
		justify-items: center;
		align-content: center;
		font: inherit;
	}
	.cal-btn:hover {
		filter: brightness(0.96);
	}
	.h-0 {
		background: var(--tile);
		color: var(--ink-3);
	}
	.h-1 {
		background: var(--heat-1-bg);
		color: var(--heat-1-ink);
	}
	.h-2 {
		background: var(--heat-2-bg);
		color: var(--heat-2-ink);
	}
	.h-3 {
		background: var(--accent);
		color: var(--on-accent);
	}
</style>
