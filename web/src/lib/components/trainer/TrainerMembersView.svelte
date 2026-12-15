<script lang="ts">
import { formatNum } from '#lib/domain/meals.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const combo = $derived(store.sel.combo);
const members = $derived(store.trainerMembers());
const activeMember = $derived(store.activeMemberObj());
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px" data-proto-target>
	<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 2px">
		<span class="card-sub">담당 회원 3명 · 초대 링크로 새 회원 추가</span>
		<button type="button" class="t-mini-btn soft" onclick={() => store.openInviteSheet('trainer')}>
			+ 새 회원 초대
		</button>
	</div>

	{#if combo === 'P1' || combo === 'P9' || combo === 'P10'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" style="padding:14px 18px" data-fb="트레이너 P1 · 오늘 피드백 요약">
				<div class="card-head">
					<div>
						<span class="card-sub">12월 2일 오늘 · 연결 회원 3명</span>
						<div style="font-size:1.125rem;font-weight:700;margin-top:2px">피드백 대기 2건</div>
					</div>
					<span class="status-chip need">4타일 카드</span>
				</div>
			</section>
			{#each members as m (m.id)}
				<button
					type="button"
					class="member-card"
					data-fb="트레이너 P1 · 회원 4타일 카드"
					onclick={() => store.openMemberAsTrainer(m.id)}
				>
					<div class="card-head">
						<div class="wrap" style="flex:1 1 160px">
							<strong class="wrap" style="font-size:1rem">{m.name} 회원</strong>
							<div class="card-sub tnum">
								{formatNum(m.kcal)} / {formatNum(m.goal)} kcal
							</div>
						</div>
						<span class="status-chip {m.statusKind}">{m.statusLabel}</span>
					</div>
					<div class="mini-thumbs">
						{#each m.slotBadges ?? [] as slot (slot.key)}
							<div class="mini-thumb-box">
								{#if slot.hasPhoto}
									<img src={slot.img} alt={slot.label} />
									{#if slot.badge}
										<span class="slot-scrim">{slot.badge}</span>
									{/if}
								{:else}
									<span>{slot.badge}</span>
								{/if}
							</div>
						{/each}
					</div>
					<div
						style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0;font-size:0.8125rem;color:var(--ink-2)"
					>
						<span class="wrap" style="flex:1 1 auto">{m.lastNote}</span>
						<span style="color:var(--accent);font-weight:700;white-space:nowrap;flex-shrink:0">열람 ›</span>
					</div>
				</button>
			{/each}
		</div>
	{:else if combo === 'P3' || combo === 'P11'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" style="padding:14px 16px" data-fb="트레이너 P3 · 시간순 활동 요약">
				<div class="card-head">
					<h2 class="card-title">오늘 회원 타임라인</h2>
					<span class="card-sub tnum">최근 업데이트 순</span>
				</div>
			</section>
			{#each members as m (m.id)}
				<article class="w-card" style="padding:14px 16px" data-fb="트레이너 P3 · 회원 타임라인 카드">
					<div class="card-head">
						<div class="wrap" style="display:flex;align-items:center;gap:6px;flex:1 1 160px">
							{#if m.statusKind === 'need'}
								<span class="pulse-dot" aria-hidden="true"></span>
							{/if}
							<strong class="wrap">{m.timeLabel} · {m.name} 회원</strong>
						</div>
						<span class="status-chip {m.statusKind}">{m.statusLabel}</span>
					</div>
					<div class="mg-row">
						<img class="thumb-76" src={m.avatarImg} alt="{m.name} 식사 사진" />
						<div style="min-width:0;display:grid;gap:6px">
							<div class="mg-chips tnum">
								<span class="mg-chip" style="color:var(--accent)">{formatNum(m.kcal)} kcal</span>
								<span class="mg-chip">단백 {m.protein}g</span>
							</div>
							<p class="card-sub wrap" style="color:var(--ink-2)">{m.lastNote}</p>
							<button
								type="button"
								class="t-mini-btn soft"
								style="width:fit-content"
								onclick={() => store.openMemberAsTrainer(m.id)}
							>
								식단·코멘트
							</button>
						</div>
					</div>
				</article>
			{/each}
		</div>
	{:else if combo === 'P4'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" style="padding:12px 16px" data-fb="트레이너 P4 · 피드백 필터 칩">
				<div class="filter-chips" role="group" aria-label="회원 필터">
					<button
						type="button"
						class="member-chip-btn"
						aria-pressed={store.trainerFilter === 'all'}
						onclick={() => {
							store.trainerFilter = 'all';
						}}
					>
						전체 (3)
					</button>
					<button
						type="button"
						class="member-chip-btn"
						aria-pressed={store.trainerFilter === 'need'}
						onclick={() => {
							store.trainerFilter = 'need';
						}}
					>
						피드백 대기 (2)
					</button>
					<button
						type="button"
						class="member-chip-btn"
						aria-pressed={store.trainerFilter === 'done'}
						onclick={() => {
							store.trainerFilter = 'done';
						}}
					>
						완료 (1)
					</button>
				</div>
			</section>
			{#each store.filteredMembers() as m (m.id)}
				<section class="w-card" data-fb="트레이너 P4 · 코멘트 중심 카드">
					<div class="card-head">
						<div class="wrap" style="flex:1 1 160px">
							<strong class="wrap">{m.name} 회원</strong>
							<span class="card-sub tnum" style="display:block">
								{formatNum(m.kcal)} / {formatNum(m.goal)} kcal
							</span>
						</div>
						<span class="status-chip {m.statusKind}">{m.statusLabel}</span>
					</div>
					<div class="comment-bubble {m.statusKind === 'need' ? 'is-trainer' : ''}">
						<div style="display:flex;justify-content:space-between;gap:8px;min-width:0;font-size:0.75rem">
							<strong class="wrap">{m.commentPreviewAuthor}</strong>
							<span class="card-sub tnum" style="flex-shrink:0">{m.timeLabel}</span>
						</div>
						<p class="wrap" style="color:var(--ink-2)">{m.commentPreviewBody}</p>
					</div>
					<div style="display:flex;justify-content:flex-end;gap:8px">
						<button
							type="button"
							class="t-mini-btn"
							onclick={() => {
								store.activeMember = m.id;
								store.sheet = 'targets';
							}}
						>
							목표 수정
						</button>
						<button
							type="button"
							class="t-mini-btn soft"
							onclick={() => store.openMemberAsTrainer(m.id)}
						>
							답글·식단 보기
						</button>
					</div>
				</section>
			{/each}
		</div>
	{:else if combo === 'P7'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<div class="filter-chips" data-fb="트레이너 P7 · 회원 선택 칩">
				{#each members as m (m.id)}
					<button
						type="button"
						class="member-chip-btn"
						style="max-width:100%;min-width:0"
						aria-pressed={store.activeMember === m.id}
						onclick={() => {
							store.activeMember = m.id;
						}}
					>
						<span class="trunc" title={m.name}>{m.name}</span>
					</button>
				{/each}
			</div>
			<section class="w-card" data-fb="트레이너 P7 · 선택 회원 저널 포커스">
				<div class="card-head">
					<div class="wrap" style="flex:1 1 160px">
						<h2 class="card-title wrap" style="font-size:1.0625rem">{activeMember.name} 회원의 오늘</h2>
						<span class="card-sub tnum">
							{formatNum(activeMember.kcal)} / {formatNum(activeMember.goal)} kcal
						</span>
					</div>
					<span class="status-chip {activeMember.statusKind}">{activeMember.statusLabel}</span>
				</div>
				<div class="mini-thumbs">
					{#each activeMember.slotBadges ?? [] as slot (slot.key)}
						<div class="mini-thumb-box">
							{#if slot.hasPhoto}
								<img src={slot.img} alt={slot.label} />
								{#if slot.badge}
									<span class="slot-scrim">{slot.badge}</span>
								{/if}
							{:else}
								<span>{slot.badge}</span>
							{/if}
						</div>
					{/each}
				</div>
				<div class="comment-bubble is-trainer">
					<p class="wrap" style="color:var(--ink-2)">{activeMember.commentPreviewBody}</p>
				</div>
				<button
					type="button"
					class="soft-cta"
					onclick={() => store.openMemberAsTrainer(activeMember.id)}
				>
					전체 식사·댓글 열기
				</button>
			</section>
		</div>
	{/if}
</div>

<style>
	.member-card {
		width: 100%;
		border: 0;
		text-align: left;
		color: inherit;
		cursor: pointer;
		background: var(--card);
		border-radius: 20px;
		padding: 12px;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 8px;
	}
	.member-card:hover {
		filter: brightness(0.99);
	}
	.mini-thumbs {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	.mini-thumb-box {
		aspect-ratio: 1 / 1;
		border-radius: 8px;
		overflow: hidden;
		background: var(--tile);
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--ink-3);
		font-size: 0.75rem;
		font-weight: 700;
		position: relative;
	}
	.mini-thumb-box img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.slot-scrim {
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, rgba(16, 18, 20, 0.78) 0%, rgba(16, 18, 20, 0) 60%);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 4px;
		color: #ffffff;
		font-size: 0.6875rem;
		font-weight: 700;
	}
	.mg-row {
		display: grid;
		grid-template-columns: 68px minmax(0, 1fr);
		gap: 10px;
		align-items: start;
		min-width: 0;
	}
	@media (max-width: 330px) {
		.mg-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.thumb-76 {
		width: 68px;
		height: 68px;
		border-radius: 8px;
		object-fit: cover;
		display: block;
		background: var(--tile);
	}
	.mg-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.mg-chip {
		padding: 2px 6px;
		border-radius: 6px;
		background: var(--tile);
		color: var(--ink-2);
		font-size: 0.75rem;
		font-weight: 700;
	}
	.filter-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.member-chip-btn {
		position: relative;
		height: 32px;
		padding: 0 12px;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--card);
		color: var(--ink-2);
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
	}
	.member-chip-btn::after {
		content: "";
		position: absolute;
		inset: -7px 0;
	}
	.member-chip-btn[aria-pressed="true"] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
</style>
