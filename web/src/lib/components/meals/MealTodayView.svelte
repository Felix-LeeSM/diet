<script lang="ts">
import { Plus } from '@lucide/svelte';
import {
	formatNum,
	hasMealPhoto,
	mealHeadline,
	mealKcal,
	mealProt,
	mealScrimLabel,
	mealStatusKind,
	mealStatusLabel,
	mealSubline,
	ringDash
} from '#lib/domain/meals.ts';
import type { Meal } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const focused = $derived(store.focusedMeal());
const combo = $derived(store.sel.combo);

function tapTile(meal: Meal): void {
	store.p1Focus = meal.key;
	if (meal.status === 'empty' && store.canAnalyzeDay()) {
		store.openUploadFor(meal.key);
	}
}
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px" data-proto-target>
	{#if store.role === 'trainer' && store.trainerViewingMember}
		<section class="w-card" style="padding:10px 12px" data-fb="트레이너 · 열람 및 목표 수정 바">
			<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
				<span class="card-sub wrap">
					트레이너 열람 중 (식사 올리기·분석 요청·댓글·목표 설정 가능, 숫자 정정 불가)
				</span>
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

	{#if !store.canEditDay()}
		<div class="readonly-banner" data-fb="7일 경과 열람 전용 안내">
			<span class="wrap">7일이 지난 날짜는 기록 열람과 댓글만 가능해요.</span>
			<button type="button" class="week-today-pill" onclick={() => store.jumpToToday()}>
				최근 7일로
			</button>
		</div>
	{/if}

	{#if combo === 'P1'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" aria-label="오늘 섭취 목표 링" data-fb="P1 · 오늘 섭취 요약 카드 (4링)">
				<div class="kcal-hero-row tnum">
					<div>
						<span class="kcal-big">{formatNum(store.todayKcal())}</span>
						<span class="kcal-goal"> / {formatNum(store.targets.kcal)} kcal</span>
					</div>
					<span class="card-sub">
						남은 {formatNum(Math.max(0, store.targets.kcal - store.todayKcal()))} kcal
					</span>
				</div>
				<div class="rings-grid tnum">
					<div class="ring-cell">
						<div class="ring-wrap">
							<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
								<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
								<circle
									cx="26"
									cy="26"
									r="21"
									fill="none"
									stroke="var(--accent)"
									stroke-width="5"
									stroke-linecap="round"
									stroke-dasharray={ringDash(store.todayKcal() / store.targets.kcal)}
									transform="rotate(-90 26 26)"
								/>
							</svg>
							<span class="ring-pct">
								{Math.round((store.todayKcal() / store.targets.kcal) * 100)}%
							</span>
						</div>
						<span class="ring-name">열량</span>
					</div>
					<div class="ring-cell">
						<div class="ring-wrap">
							<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
								<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
								<circle
									cx="26"
									cy="26"
									r="21"
									fill="none"
									stroke="var(--macro-carb)"
									stroke-width="5"
									stroke-linecap="round"
									stroke-dasharray={ringDash(store.todayCarb() / store.targets.carb)}
									transform="rotate(-90 26 26)"
								/>
							</svg>
							<span class="ring-pct">
								{Math.round((store.todayCarb() / store.targets.carb) * 100)}%
							</span>
						</div>
						<span class="ring-name">탄수 {store.todayCarb()}g</span>
					</div>
					<div class="ring-cell">
						<div class="ring-wrap">
							<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
								<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
								<circle
									cx="26"
									cy="26"
									r="21"
									fill="none"
									stroke="var(--macro-prot)"
									stroke-width="5"
									stroke-linecap="round"
									stroke-dasharray={ringDash(store.todayProt() / store.targets.protein)}
									transform="rotate(-90 26 26)"
								/>
							</svg>
							<span class="ring-pct">
								{Math.round((store.todayProt() / store.targets.protein) * 100)}%
							</span>
						</div>
						<span class="ring-name">단백 {store.todayProt()}g</span>
					</div>
					<div class="ring-cell">
						<div class="ring-wrap">
							<svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
								<circle cx="26" cy="26" r="21" fill="none" stroke="var(--tile)" stroke-width="5" />
								<circle
									cx="26"
									cy="26"
									r="21"
									fill="none"
									stroke="var(--macro-fat)"
									stroke-width="5"
									stroke-linecap="round"
									stroke-dasharray={ringDash(store.todayFat() / store.targets.fat)}
									transform="rotate(-90 26 26)"
								/>
							</svg>
							<span class="ring-pct">
								{Math.round((store.todayFat() / store.targets.fat) * 100)}%
							</span>
						</div>
						<span class="ring-name">지방 {store.todayFat()}g</span>
					</div>
				</div>
			</section>

			<section class="w-card" aria-label="오늘 4식사 타일" data-fb="P1 · 오늘 식사 4타일">
				<div class="card-head">
					<h2 class="card-title">오늘 식사</h2>
					<span class="card-sub tnum">{store.todaySummaryLine()}</span>
				</div>
				<div class="tiles-4">
					{#each store.meals as m (m.key)}
						<button
							type="button"
							class="slot-tile-btn"
							aria-current={store.p1Focus === m.key}
							onclick={() => tapTile(m)}
						>
							<div class="slot-square" style="color:var(--ink-2)">
								{#if hasMealPhoto(m)}
									<img src={m.img} alt={m.label} />
									<span class="slot-scrim tnum">{mealScrimLabel(m, store.items)}</span>
								{:else if m.status === 'empty'}
									<Plus size={20} strokeWidth={2} aria-hidden="true" />
								{:else if m.status === 'queued'}
									<span class="pulse-dot" aria-hidden="true"></span>
								{:else}
									<span class="tnum" style="font-size:0.75rem;font-weight:700">
										{mealScrimLabel(m, store.items)}
									</span>
								{/if}
							</div>
							<span class="slot-label">{m.label}</span>
						</button>
					{/each}
				</div>
			</section>

			<section class="w-card" aria-label="선택한 식사 상태 카드" data-fb="P1 · 선택한 식사 상태 및 액션 카드">
				{#if focused.status === 'analyzed'}
					<div style="display:grid;gap:10px">
						<div class="card-head">
							<div class="wrap" style="flex:1 1 160px">
								<h2 class="card-title wrap">{focused.label} · {focused.title}</h2>
								<span class="card-sub tnum">
									{focused.time} · {focused.tags} · 점수 {focused.score}/4 ·
									{formatNum(mealKcal(focused, store.items))} kcal
								</span>
							</div>
							<button
								type="button"
								class="t-mini-btn soft"
								style="flex-shrink:0"
								onclick={() => store.openMealDetail(focused.key)}
							>
								{store.role === 'trainer'
									? '상세 · 댓글'
									: store.canEditDay()
										? '상세 · 정정'
										: '상세 · 댓글'}
							</button>
						</div>
					</div>
				{:else if focused.status === 'needs_confirmation'}
					<div class="calm-card">
						<div class="wrap" style="flex:1 1 170px">
							<strong style="display:block;font-size:0.875rem">
								{focused.label} 사진 확인이 필요해요
							</strong>
							<span style="font-size:0.8125rem">음식 사진이 맞다면 바로 영양을 계산합니다.</span>
						</div>
						{#if store.canAnalyzeDay()}
							<button
								type="button"
								class="soft-cta"
								onclick={() => store.confirmMeal(focused.key)}
							>
								음식 맞아요
							</button>
						{/if}
					</div>
				{:else if focused.status === 'queued'}
					<div style="display:flex;align-items:center;gap:8px;font-size:0.875rem;color:var(--ink-2)">
						<span class="pulse-dot" aria-hidden="true"></span>
						<span>{focused.label} 영양 계산 중 · 보통 15분 이내 완료</span>
					</div>
				{:else if focused.status === 'failed'}
					<div class="err-card">
						<div class="wrap" style="flex:1 1 170px">
							<strong style="display:block;font-size:0.875rem">
								{focused.label} 분석에 실패했어요
							</strong>
							<span style="font-size:0.8125rem">
								일시적인 연결 오류로 계산하지 못했어요. 잠시 후 다시 시도해 주세요.
							</span>
						</div>
						{#if store.canAnalyzeDay()}
							<button
								type="button"
								class="t-mini-btn err"
								onclick={() => store.retryMeal(focused.key)}
							>
								다시 시도
							</button>
						{/if}
					</div>
				{:else if focused.status === 'budget_hold'}
					<div class="calm-card">
						<div class="wrap">
							<strong style="display:block;font-size:0.875rem">
								{focused.label} · 한도 도달 대기
							</strong>
							<span style="font-size:0.8125rem">
								이번 달 자동 분석 한도에 도달해 다음 달 1일부터 자동으로 이어서 계산됩니다.
							</span>
						</div>
					</div>
				{:else}
					<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
						<span class="card-sub wrap">
							{store.canAnalyzeDay()
								? `${focused.label} 사진 또는 설명으로 기록하세요. 안 먹었으면 비워두면 됩니다.`
								: `${focused.label} 기록이 없습니다.`}
						</span>
						{#if store.canAnalyzeDay()}
							<button
								type="button"
								class="t-mini-btn soft"
								onclick={() => store.openUploadFor(focused.key)}
							>
								기록하기
							</button>
						{/if}
					</div>
				{/if}

				{#if focused.comments.length > 0}
					<div style="display:grid;gap:8px;padding-top:4px;border-top:1px solid var(--hairline)">
						<div class="card-head">
							<span class="card-sub tnum" style="font-weight:700;color:var(--ink-2)">
								대화 {focused.comments.length}건
							</span>
							<button
								type="button"
								class="text-btn"
								style="color:var(--accent);font-size:0.8125rem"
								onclick={() => store.openMealDetail(focused.key)}
							>
								전체 보기 · 답글 ›
							</button>
						</div>
						{#each focused.comments.slice(-2) as c (c.id)}
							<div class="comment-bubble {c.isTrainer ? 'is-trainer' : ''}">
								<div style="display:flex;justify-content:space-between;gap:8px;min-width:0;font-size:0.75rem">
									<strong class="wrap">{c.author}</strong>
									<span style="color:var(--ink-3);flex-shrink:0" class="tnum">{c.time}</span>
								</div>
								<p class="wrap" style="color:var(--ink-2)">{c.body}</p>
							</div>
						{/each}
					</div>
				{/if}
			</section>
		</div>
	{:else if combo === 'P2'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" data-fb="P2 · 오늘 섭취 비율 카드 (3색 바)">
				<div class="kcal-hero-row tnum">
					<div>
						<span class="kcal-big">{formatNum(store.todayKcal())}</span>
						<span class="kcal-goal"> / {formatNum(store.targets.kcal)} kcal</span>
					</div>
					<span class="card-sub" style="color:var(--accent);font-weight:700">
						{Math.round((store.todayKcal() / store.targets.kcal) * 100)}%
					</span>
				</div>
				<div class="ratio-bar">
					{#if store.todayKcal() > 0}
						<div style="display:flex;gap:2px;width:100%">
							<div style="width:{store.macroPct('carb')}%;background:var(--macro-carb)"></div>
							<div style="width:{store.macroPct('prot')}%;background:var(--macro-prot)"></div>
							<div style="width:{store.macroPct('fat')}%;background:var(--macro-fat)"></div>
						</div>
					{/if}
				</div>
				<div class="ratio-legend tnum">
					<span class="legend-item">
						<span class="legend-dot" style="background:var(--macro-carb)"></span>탄 {store.todayCarb()}g
					</span>
					<span class="legend-item">
						<span class="legend-dot" style="background:var(--macro-prot)"></span>단 {store.todayProt()}g
					</span>
					<span class="legend-item">
						<span class="legend-dot" style="background:var(--macro-fat)"></span>지 {store.todayFat()}g
					</span>
				</div>
			</section>
			<section class="w-card" data-fb="P2 · 토스 ListRow 4식사 카드">
				<div class="card-head">
					<h2 class="card-title">오늘 식사</h2>
					<span class="card-sub tnum">{store.todaySummaryLine()}</span>
				</div>
				<div class="toss-rows">
					{#each store.meals as m (m.key)}
						<div class="toss-row">
							{#if hasMealPhoto(m)}
								<img class="thumb-48" src={m.img} alt={m.label} />
							{:else}
								<div class="thumb-empty">{m.status === 'analyzed' ? '글 기록' : m.label}</div>
							{/if}
							<div class="toss-mid">
								<span class="toss-val tnum trunc" title={mealHeadline(m, store.items)}>
									{mealHeadline(m, store.items)}
								</span>
								<span class="toss-lbl trunc" title={mealSubline(m)}>{mealSubline(m)}</span>
							</div>
							<div style="display:flex;gap:4px;flex-shrink:0">
								{#if m.status === 'analyzed'}
									<button
										type="button"
										class="t-mini-btn soft"
										onclick={() => store.openMealDetail(m.key)}
									>
										{m.comments.length ? `댓글 ${m.comments.length}` : '상세'}
									</button>
								{:else if m.status === 'needs_confirmation' && store.canAnalyzeDay()}
									<button type="button" class="t-mini-btn soft" onclick={() => store.confirmMeal(m.key)}>
										맞아요
									</button>
								{:else if m.status === 'failed' && store.canAnalyzeDay()}
									<button type="button" class="t-mini-btn err" onclick={() => store.retryMeal(m.key)}>
										재시도
									</button>
								{:else if m.status === 'queued'}
									<button type="button" class="t-mini-btn" onclick={() => store.openMealDetail(m.key)}>
										{m.comments.length ? `댓글 ${m.comments.length}` : '대기'}
									</button>
								{:else if m.status === 'budget_hold'}
									<span class="status-chip warn">보류</span>
								{:else if m.status === 'empty' && store.canAnalyzeDay()}
									<button type="button" class="t-mini-btn soft" onclick={() => store.openUploadFor(m.key)}>
										올리기
									</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</section>
		</div>
	{:else if combo === 'P3'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:8px">
			<section class="w-card" style="padding:10px 12px" data-fb="P3 · 밀리그램 요약 띠">
				<div class="kcal-hero-row tnum">
					<div>
						<span class="kcal-big" style="font-size:1.25rem">{formatNum(store.todayKcal())}</span>
						<span class="kcal-goal"> / {formatNum(store.targets.kcal)} kcal</span>
					</div>
					<span class="card-sub">{store.todaySummaryLine()}</span>
				</div>
			</section>
			{#each store.meals as m (m.key)}
				<article class="w-card" style="padding:12px" data-fb="P3 · 밀리그램 식사 카드">
					<div class="mg-row">
						{#if hasMealPhoto(m)}
							<img class="thumb-76" src={m.img} alt={m.label} />
						{:else}
							<div class="thumb-76-empty">{m.status === 'analyzed' ? '글 기록' : m.label}</div>
						{/if}
						<div style="min-width:0;display:grid;gap:4px">
							<div class="card-head" style="gap:4px">
								<span style="font-size:0.875rem;font-weight:700">
									{m.label}
									<span class="card-sub tnum" style="font-weight:400"> {m.time}</span>
								</span>
								{#if m.status === 'analyzed'}
									<button
										type="button"
										class="text-btn tnum"
										style="color:var(--accent);padding:0 4px"
										onclick={() => store.openMealDetail(m.key)}
									>
										{formatNum(mealKcal(m, store.items))} kcal ›
									</button>
								{:else}
									<span class="status-chip {mealStatusKind(m)}">
										{mealStatusLabel(m, store.items)}
									</span>
								{/if}
							</div>
							{#if m.status === 'analyzed'}
								<div style="display:grid;gap:4px">
									<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0">
										<p class="wrap" style="flex:1 1 auto;font-size:0.8125rem;color:var(--ink-1);font-weight:700">
											{m.title}
										</p>
										{#if m.comments.length > 0}
											<button
												type="button"
												class="t-mini-btn soft"
												style="flex-shrink:0"
												onclick={() => store.openMealDetail(m.key)}
											>
												댓글 {m.comments.length}
											</button>
										{/if}
									</div>
									<div class="mg-chips tnum">
										<span class="mg-chip">탄 {m.carb}g</span>
										<span class="mg-chip">단 {mealProt(m, store.items)}g</span>
										<span class="mg-chip">지 {m.fat}g</span>
									</div>
								</div>
							{:else}
								<div style="display:grid;gap:6px">
									<span class="card-sub wrap" style="font-size:0.75rem">{mealSubline(m)}</span>
									<div style="display:flex;gap:8px;flex-wrap:wrap">
										{#if m.status === 'needs_confirmation' && store.canAnalyzeDay()}
											<button type="button" class="t-mini-btn soft" onclick={() => store.confirmMeal(m.key)}>
												음식 맞아요
											</button>
										{/if}
										{#if m.status === 'failed' && store.canAnalyzeDay()}
											<button type="button" class="t-mini-btn err" onclick={() => store.retryMeal(m.key)}>
												다시 시도
											</button>
										{/if}
										{#if m.status === 'empty' && store.canAnalyzeDay()}
											<button type="button" class="t-mini-btn soft" onclick={() => store.openUploadFor(m.key)}>
												기록하기
											</button>
										{/if}
										{#if m.comments.length > 0}
											<button type="button" class="t-mini-btn soft" onclick={() => store.openMealDetail(m.key)}>
												댓글 {m.comments.length}
											</button>
										{/if}
									</div>
								</div>
							{/if}
						</div>
					</div>
				</article>
			{/each}
		</div>
	{:else if combo === 'P4'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" data-fb="P4 · 4장 가로 포토 스트립 카드">
				<div class="card-head">
					<div class="wrap" style="flex:1 1 160px">
						<span class="card-sub trunc" style="display:block" title="오늘 · {store.activeMemberObj().name}">
							오늘 · {store.activeMemberObj().name}
						</span>
						<div class="kcal-big tnum">{formatNum(store.todayKcal())} kcal</div>
					</div>
					<span class="status-chip need tnum">{store.todaySummaryLine()}</span>
				</div>
				<div class="tiles-4">
					{#each store.meals as m (m.key)}
						<button
							type="button"
							class="slot-tile-btn"
							aria-current={store.p1Focus === m.key}
							onclick={() => tapTile(m)}
						>
							<div class="slot-square" style="color:var(--ink-2)">
								{#if hasMealPhoto(m)}
									<img src={m.img} alt={m.label} />
									<span class="slot-scrim tnum">{mealScrimLabel(m, store.items)}</span>
								{:else if m.status === 'empty'}
									<Plus size={20} strokeWidth={2} aria-hidden="true" />
								{:else}
									<span style="font-size:0.75rem;font-weight:700">
										{mealScrimLabel(m, store.items)}
									</span>
								{/if}
							</div>
							<span class="slot-label">{m.label}</span>
						</button>
					{/each}
				</div>
			</section>
			<section class="w-card" data-fb="P4 · 식사별 할 일 및 피드백">
				<div class="card-head">
					<h2 class="card-title">{focused.label} 상태</h2>
					<span class="status-chip {mealStatusKind(focused)}">
						{mealStatusLabel(focused, store.items)}
					</span>
				</div>
				<p class="card-sub wrap">{mealSubline(focused)}</p>
				<div style="display:flex;gap:6px;flex-wrap:wrap">
					{#if focused.status === 'analyzed' || focused.comments.length > 0}
						<button
							type="button"
							class="t-mini-btn soft"
							onclick={() => store.openMealDetail(focused.key)}
						>
							상세 · 댓글 {focused.comments.length}
						</button>
					{/if}
					{#if focused.status === 'needs_confirmation' && store.canAnalyzeDay()}
						<button type="button" class="t-mini-btn soft" onclick={() => store.confirmMeal(focused.key)}>
							음식 맞아요
						</button>
					{/if}
					{#if focused.status === 'failed' && store.canAnalyzeDay()}
						<button type="button" class="t-mini-btn err" onclick={() => store.retryMeal(focused.key)}>
							다시 시도
						</button>
					{/if}
					{#if focused.status === 'empty' && store.canAnalyzeDay()}
						<button type="button" class="t-mini-btn soft" onclick={() => store.openUploadFor(focused.key)}>
							기록하기
						</button>
					{/if}
				</div>
			</section>
			{#if store.mealsWithComments().length > 0}
				<section class="w-card" data-fb="P4 · 여러 식사 코멘트 모아보기">
					<div class="card-head">
						<h2 class="card-title">식사별 코멘트 스레드</h2>
						<span class="card-sub tnum">{store.mealsWithComments().length}개 식사에 대화 있음</span>
					</div>
					{#each store.mealsWithComments() as cm (cm.key)}
						<div style="display:grid;gap:6px;padding-top:8px;border-top:1px solid var(--hairline)">
							<div class="card-head">
								<strong class="wrap" style="font-size:0.875rem;flex:1 1 160px">{cm.label} · {cm.title}</strong>
								<button
									type="button"
									class="t-mini-btn soft"
									style="padding:0 12px;flex-shrink:0"
									onclick={() => store.openMealDetail(cm.key)}
								>
									대화 {cm.comments.length}건 ›
								</button>
							</div>
							{#each cm.comments.slice(-2) as c (c.id)}
								<div class="comment-bubble {c.isTrainer ? 'is-trainer' : ''}">
									<div style="display:flex;justify-content:space-between;gap:8px;min-width:0;font-size:0.75rem">
										<strong class="wrap">{c.author}</strong>
										<span class="card-sub tnum" style="flex-shrink:0">{c.time}</span>
									</div>
									<p class="wrap" style="color:var(--ink-2)">{c.body}</p>
								</div>
							{/each}
						</div>
					{/each}
				</section>
			{/if}
		</div>
	{:else if combo === 'P5'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" data-fb="P5 · 잔여 칼로리 게이지 카드">
				<div class="card-head">
					<span class="card-sub">남은 섭취 여유</span>
					<span class="card-sub tnum">목표 {formatNum(store.targets.kcal)} kcal</span>
				</div>
				<div class="kcal-hero-row tnum">
					<span class="kcal-big" style="color:var(--accent)">
						{formatNum(Math.max(0, store.targets.kcal - store.todayKcal()))} kcal
					</span>
					<span class="card-sub">현재 {formatNum(store.todayKcal())} kcal</span>
				</div>
				<div class="ratio-bar" style="height:12px">
					<div
						style="width:{Math.min(100, Math.round((store.todayKcal() / store.targets.kcal) * 100))}%;background:var(--accent)"
					></div>
				</div>
				<div class="bento-2 tnum" style="font-size:0.8125rem">
					<div class="bento-tile">
						<span class="card-sub">단백질 진행</span>
						<strong>{store.todayProt()} / {store.targets.protein}g</strong>
					</div>
					<div class="bento-tile">
						<span class="card-sub">기록 현황</span>
						<strong>{store.todaySummaryLine()}</strong>
					</div>
				</div>
			</section>
			<section class="w-card" data-fb="P5 · 4식사 진행 목록">
				{#each store.meals as m (m.key)}
					<div class="food-edit-row">
						<div class="wrap" style="flex:1 1 auto">
							<strong class="wrap" style="display:block">{m.label}{m.status === 'analyzed' ? ` · ${m.title}` : ''}</strong>
							<span class="card-sub" style="display:block">{mealSubline(m)}</span>
						</div>
						<div style="display:flex;gap:6px;flex-shrink:0">
							{#if m.status === 'analyzed'}
								<button type="button" class="t-mini-btn soft" onclick={() => store.openMealDetail(m.key)}>
									{formatNum(mealKcal(m, store.items))} kcal{m.comments.length ? ` · 댓글 ${m.comments.length}` : ' ›'}
								</button>
							{:else if m.status === 'needs_confirmation' && store.canAnalyzeDay()}
								<button type="button" class="t-mini-btn soft" onclick={() => store.confirmMeal(m.key)}>
									맞아요
								</button>
							{:else if m.status === 'failed' && store.canAnalyzeDay()}
								<button type="button" class="t-mini-btn err" onclick={() => store.retryMeal(m.key)}>
									재시도
								</button>
							{:else if m.status === 'empty' && store.canAnalyzeDay()}
								<button type="button" class="t-mini-btn soft" onclick={() => store.openUploadFor(m.key)}>
									올리기
								</button>
							{:else}
								<span class="status-chip {mealStatusKind(m)}">
									{mealStatusLabel(m, store.items)}
								</span>
							{/if}
						</div>
					</div>
				{/each}
			</section>
		</div>
	{:else if combo === 'P6'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" data-fb="P6 · 2x2 Bento KPI 타일">
				<div class="bento-2 tnum">
					<div class="bento-tile">
						<span class="card-sub">오늘 열량</span>
						<strong style="font-size:1.25rem">{formatNum(store.todayKcal())} kcal</strong>
					</div>
					<div class="bento-tile">
						<span class="card-sub">단백질</span>
						<strong style="font-size:1.25rem;color:var(--macro-prot)">{store.todayProt()}g</strong>
					</div>
					<div class="bento-tile">
						<span class="card-sub">완료 식사</span>
						<strong style="font-size:1.25rem;color:var(--accent)">
							{store.analyzedCount()} / 4
						</strong>
					</div>
					<div class="bento-tile">
						<span class="card-sub">대기·확인</span>
						<strong style="font-size:1.25rem">{store.pendingCount()}건</strong>
					</div>
				</div>
			</section>
			<section class="w-card" data-fb="P6 · 4식사 상태 매트릭스">
				<h2 class="card-title">식사 매트릭스</h2>
				<div class="bento-2">
					{#each store.meals as m (m.key)}
						<div class="bento-tile" style="justify-content:space-between;gap:8px">
							<span class="status-chip {mealStatusKind(m)}" style="width:fit-content">
								{m.label} · {mealStatusLabel(m, store.items)}
							</span>
							<strong class="tnum wrap" style="font-size:0.875rem">
								{m.status === 'analyzed'
									? `${formatNum(mealKcal(m, store.items))} kcal`
									: m.status === 'empty'
										? '아직 미기록'
										: mealHeadline(m, store.items)}
							</strong>
							<div style="display:flex;gap:4px;flex-wrap:wrap">
								{#if m.status === 'analyzed' || m.comments.length > 0}
									<button
										type="button"
										class="t-mini-btn soft"
										style="padding:0 12px"
										onclick={() => store.openMealDetail(m.key)}
									>
										{m.comments.length ? `댓글 ${m.comments.length}` : '열기'}
									</button>
								{/if}
								{#if m.status === 'empty' && store.canAnalyzeDay()}
									<button
										type="button"
										class="t-mini-btn soft"
										style="padding:0 12px"
										onclick={() => store.openUploadFor(m.key)}
									>
										올리기
									</button>
								{/if}
								{#if m.status === 'needs_confirmation' && store.canAnalyzeDay()}
									<button
										type="button"
										class="t-mini-btn soft"
										style="padding:0 12px"
										onclick={() => store.confirmMeal(m.key)}
									>
										확인
									</button>
								{/if}
								{#if m.status === 'failed' && store.canAnalyzeDay()}
									<button
										type="button"
										class="t-mini-btn err"
										style="padding:0 12px"
										onclick={() => store.retryMeal(m.key)}
									>
										재시도
									</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</section>
		</div>
	{:else if combo === 'P7'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" style="padding:14px 18px" data-fb="P7 · 에디토리얼 하루 요약">
				<div class="kcal-hero-row tnum">
					<div>
						<span class="kcal-big" style="font-size:1.375rem">{formatNum(store.todayKcal())}</span>
						<span class="kcal-goal"> / {formatNum(store.targets.kcal)} kcal</span>
					</div>
					<span class="card-sub">{store.todaySummaryLine()}</span>
				</div>
				<div class="ratio-bar" style="height:6px">
					<div
						style="width:{Math.min(100, Math.round((store.todayKcal() / store.targets.kcal) * 100))}%;background:var(--accent)"
					></div>
				</div>
			</section>
			{#each store.meals as m (m.key)}
				<article class="w-card" data-fb="P7 · 에디토리얼 식사 포토 카드">
					<div class="card-head">
						<span class="card-sub tnum">
							<strong style="color:var(--ink-1)">{m.label}</strong> · {m.time}
						</span>
						<span class="status-chip {mealStatusKind(m)}">
							{mealStatusLabel(m, store.items)}
						</span>
					</div>
					{#if hasMealPhoto(m)}
						<img class="detail-photo" src={m.img} alt="{m.label} 사진" />
					{/if}
					{#if m.status === 'analyzed'}
						<div style="display:grid;gap:6px">
							<div class="card-head">
								<div class="wrap" style="flex:1 1 160px">
									<h2 class="card-title wrap" style="font-size:1.0625rem">{m.title}</h2>
									<span class="card-sub tnum">
										{m.tags} · 탄 {m.carb}g · 단 {mealProt(m, store.items)}g · 지 {m.fat}g
									</span>
								</div>
								<button
									type="button"
									class="t-mini-btn soft"
									style="flex-shrink:0"
									onclick={() => store.openMealDetail(m.key)}
								>
									{store.role === 'trainer' ? '상세 · 댓글' : '상세'}
								</button>
							</div>
						</div>
					{:else}
						<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
							<span class="card-sub wrap">{mealSubline(m)}</span>
							<div style="display:flex;gap:6px;flex-wrap:wrap">
								{#if m.status === 'needs_confirmation' && store.canAnalyzeDay()}
									<button type="button" class="t-mini-btn soft" onclick={() => store.confirmMeal(m.key)}>
										음식 맞아요
									</button>
								{/if}
								{#if m.status === 'failed' && store.canAnalyzeDay()}
									<button type="button" class="t-mini-btn err" onclick={() => store.retryMeal(m.key)}>
										다시 시도
									</button>
								{/if}
								{#if m.status === 'empty' && store.canAnalyzeDay()}
									<button type="button" class="t-mini-btn soft" onclick={() => store.openUploadFor(m.key)}>
										기록하기
									</button>
								{/if}
							</div>
						</div>
					{/if}
					{#if m.comments.length > 0}
						{@const latest = m.comments[m.comments.length - 1]}
						{#if latest}
							<div class="comment-bubble {latest.isTrainer ? 'is-trainer' : ''}">
								<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0;font-size:0.75rem">
									<strong class="wrap">{latest.author}</strong>
									<button
										type="button"
										class="text-btn"
										style="padding:0 8px;color:var(--accent);font-size:0.75rem;flex-shrink:0"
										onclick={() => store.openMealDetail(m.key)}
									>
										대화 {m.comments.length}건 ›
									</button>
								</div>
								<p class="wrap" style="color:var(--ink-2)">{latest.body}</p>
							</div>
						{/if}
					{/if}
				</article>
			{/each}
		</div>
	{:else}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" style="padding:12px 16px" data-fb="P8 · 포켓 원스크린 4식사 요약">
				<div class="card-head">
					<div>
						<strong class="kcal-big tnum" style="font-size:1.375rem">
							{formatNum(store.todayKcal())} kcal
						</strong>
						<span class="card-sub tnum"> / {formatNum(store.targets.kcal)}</span>
					</div>
					<span class="status-chip need tnum">
						단백 {store.todayProt()}g · {store.analyzedCount()}/4
					</span>
				</div>
				<div class="ratio-bar" style="height:8px">
					{#if store.todayKcal() > 0}
						<div style="display:flex;gap:2px;width:100%">
							<div style="width:{store.macroPct('carb')}%;background:var(--macro-carb)"></div>
							<div style="width:{store.macroPct('prot')}%;background:var(--macro-prot)"></div>
							<div style="width:{store.macroPct('fat')}%;background:var(--macro-fat)"></div>
						</div>
					{/if}
				</div>
				<div style="display:grid;gap:8px">
					{#each store.meals as m (m.key)}
						<div
							style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;background:var(--tile);min-width:0"
						>
							<span class="wrap" style="font-size:0.875rem;flex:1 1 auto">
								<strong>{m.label}</strong> · {mealStatusLabel(m, store.items)}
								{#if m.comments.length > 0}
									<span class="card-sub tnum"> · 댓글 {m.comments.length}</span>
								{/if}
							</span>
							<div style="display:flex;gap:4px;flex-shrink:0">
								{#if m.status === 'analyzed' || m.comments.length > 0}
									<button
										type="button"
										class="t-mini-btn soft"
										style="padding:0 12px"
										onclick={() => store.openMealDetail(m.key)}
									>
										상세
									</button>
								{/if}
								{#if m.status === 'empty' && store.canAnalyzeDay()}
									<button
										type="button"
										class="t-mini-btn soft"
										style="padding:0 12px"
										onclick={() => store.openUploadFor(m.key)}
									>
										+ 기록
									</button>
								{/if}
								{#if m.status === 'needs_confirmation' && store.canAnalyzeDay()}
									<button
										type="button"
										class="t-mini-btn soft"
										style="padding:0 12px"
										onclick={() => store.confirmMeal(m.key)}
									>
										확인
									</button>
								{/if}
								{#if m.status === 'failed' && store.canAnalyzeDay()}
									<button
										type="button"
										class="t-mini-btn err"
										style="padding:0 12px"
										onclick={() => store.retryMeal(m.key)}
									>
										재시도
									</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</section>
		</div>
	{/if}
</div>

<style>
	.readonly-banner {
		background: var(--tile);
		color: var(--ink-2);
		border-radius: 12px;
		padding: 8px 12px;
		font-size: 0.8125rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		flex-wrap: wrap;
	}
	.week-today-pill {
		position: relative;
		height: 24px;
		padding: 0 10px;
		border: 0;
		border-radius: 999px;
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		white-space: nowrap;
		background: var(--accent-soft);
		color: var(--accent);
	}
	.week-today-pill::after {
		content: "";
		position: absolute;
		inset: -10px -4px;
	}
	.rings-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 6px;
	}
	@media (max-width: 330px) {
		.rings-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.ring-cell {
		display: grid;
		justify-items: center;
		gap: 4px;
		text-align: center;
		min-width: 0;
	}
	.ring-wrap {
		position: relative;
		width: 52px;
		height: 52px;
	}
	.ring-pct {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-1);
	}
	.ring-name {
		font-size: 0.75rem;
		color: var(--ink-2);
	}
	.tiles-4 {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	@media (max-width: 335px) {
		.tiles-4 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.slot-tile-btn {
		border: 0;
		padding: 0;
		background: transparent;
		display: grid;
		gap: 5px;
		justify-items: center;
		cursor: pointer;
		min-width: 0;
	}
	.slot-square {
		width: 100%;
		aspect-ratio: 1 / 1;
		border-radius: 12px;
		overflow: hidden;
		background: var(--tile);
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 2px solid transparent;
	}
	.slot-tile-btn[aria-current="true"] .slot-square {
		border-color: var(--accent);
	}
	.slot-square img {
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
	.slot-label {
		font-size: 0.75rem;
		color: var(--ink-2);
	}
	.slot-tile-btn[aria-current="true"] .slot-label {
		color: var(--accent);
		font-weight: 700;
	}
	.bento-2 {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}
	.bento-tile {
		background: var(--tile);
		border-radius: 12px;
		padding: 12px;
		display: grid;
		gap: 4px;
		min-width: 0;
	}
	.toss-rows {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 4px;
		margin: 0 -4px;
	}
	.toss-row {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) auto;
		align-items: center;
		gap: 8px;
		padding: 6px 4px;
		border-radius: 8px;
		min-width: 0;
	}
	.thumb-48 {
		width: 44px;
		height: 44px;
		border-radius: 8px;
		object-fit: cover;
		display: block;
		background: var(--tile);
	}
	.thumb-empty {
		width: 44px;
		height: 44px;
		border-radius: 8px;
		background: var(--tile);
		color: var(--ink-2);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.75rem;
		font-weight: 700;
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
	.thumb-76-empty {
		width: 68px;
		height: 68px;
		border-radius: 8px;
		background: var(--tile);
		color: var(--ink-2);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.75rem;
		font-weight: 700;
		text-align: center;
		padding: 4px;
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
	.detail-photo {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		border-radius: 12px;
		background: var(--tile);
	}
</style>
