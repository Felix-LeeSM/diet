<script lang="ts">
import { Plus } from '@lucide/svelte';
import {
	formatNum,
	hasMealPhoto,
	mealKcal,
	mealProt,
	mealScrimLabel,
	mealStatusKind,
	mealStatusLabel,
	mealSubline,
	ringDash
} from '#lib/domain/meals.ts';
import { effectivePlace, foodTagsLabel } from '#lib/domain/reports.ts';
import type { Meal } from '#lib/domain/types.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import PlaceText from '../report/PlaceText.svelte';
import ConfirmBadge from './ConfirmBadge.svelte';
import ConfirmCueRow from './ConfirmCueRow.svelte';
import IntakeRingsCard from './IntakeRingsCard.svelte';
import MealPhotoGallery from './MealPhotoGallery.svelte';
import RemainingKcalHero from './RemainingKcalHero.svelte';
import SelectedMealSummary from './SelectedMealSummary.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const focused = $derived(store.focusedMeal());
const combo = $derived(store.sel.combo);

const P9_STATUS_INK: Record<ReturnType<typeof mealStatusKind>, string> = {
	done: 'var(--ink-1)',
	warn: 'var(--confirm-ink)',
	need: 'var(--ink-3)',
	err: 'var(--error-ink)'
};

const uploadBlock = $derived(store.uploadBlockReason());
const analyzeBlock = $derived(store.analyzeBlockReason());

// 올릴 수 없는 날에도 버튼은 보이고, 누르면 이유를 알림으로 알려준다
function startUpload(key: Meal['key']): void {
	if (uploadBlock) {
		store.showBlocked(uploadBlock);
		return;
	}
	store.openUploadFor(key);
}

function retry(key: Meal['key']): void {
	if (analyzeBlock) {
		store.showBlocked(analyzeBlock);
		return;
	}
	store.retryMeal(key);
}

function tapTile(meal: Meal): void {
	store.p1Focus = meal.key;
	if (meal.status === 'empty' && store.canAnalyzeDay()) {
		store.openUploadFor(meal.key);
	}
}
</script>

{#snippet mealTiles()}
<div class="tiles-4">
	{#each store.meals as m (m.key)}
		<button
			type="button"
			class="slot-tile-btn"
			aria-current={store.p1Focus === m.key}
			onclick={() => tapTile(m)}
		>
			<div class="slot-square" style="color:var(--ink-2)">
				{#if m.status === 'needs_confirmation'}
					<span class="tile-badge"><ConfirmBadge /></span>
				{:else if m.status === 'failed'}
					<span class="tile-badge"><ConfirmBadge kind="failed" /></span>
				{/if}
				{#if hasMealPhoto(m)}
					<img src={m.photos[0]} alt={m.label} />
					{#if m.photos.length > 1}<span class="photo-count tnum" aria-hidden="true">{m.photos.length}</span>{/if}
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
{/snippet}

{#snippet focusedMealBlock()}
<SelectedMealSummary {store} meal={focused} />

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
{/snippet}

{#snippet mgFeed()}
	{#each store.meals as m (m.key)}
		<article class="w-card" style="padding:12px" data-fb="P3 · 밀리그램 식사 카드">
			<div class="mg-row">
				{#if hasMealPhoto(m)}
					<span class="mg-thumb">
						<img class="thumb-76" src={m.photos[0]} alt={m.label} />
						{#if m.photos.length > 1}<span class="photo-count tnum" aria-hidden="true">{m.photos.length}</span>{/if}
					</span>
				{:else}
					<div class="thumb-76-empty">{m.status === 'empty' ? m.label : '글 기록'}</div>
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
								aria-label="{m.label} 상세 보기, {formatNum(mealKcal(m, store.items))} kcal"
								onclick={() => store.openMealDetail(m.key)}
							>
								{formatNum(mealKcal(m, store.items))} kcal ›
							</button>
						{:else if m.status === 'needs_confirmation'}
							<ConfirmBadge />
						{:else}
							<span class="status-chip {mealStatusKind(m)}">
								{mealStatusLabel(m, store.items)}
							</span>
						{/if}
					</div>
					{#if m.status === 'analyzed'}
						<div style="display:grid;gap:4px">
							<p class="wrap" style="font-size:0.8125rem;color:var(--ink-1);font-weight:700">{m.title}</p>
							<span class="card-sub wrap" style="font-size:0.75rem">
								{foodTagsLabel(m.foodTags)} · <PlaceText place={effectivePlace(m)} />
							</span>
							<div class="mg-chips tnum">
								<span class="mg-chip">탄 {m.carb}g</span>
								<span class="mg-chip">단 {mealProt(m, store.items)}g</span>
								<span class="mg-chip">지 {m.fat}g</span>
								{#if m.comments.length > 0}
									<button type="button" class="t-mini-btn soft" onclick={() => store.openMealDetail(m.key)}>
										댓글 {m.comments.length}
									</button>
								{/if}
							</div>
						</div>
					{:else}
						<div style="display:grid;gap:6px">
							{#if m.status === 'needs_confirmation'}
								<ConfirmCueRow {store} meal={m} />
							{:else}
								<span class="card-sub wrap" style="font-size:0.75rem">{mealSubline(m)}</span>
							{/if}
							<div style="display:flex;gap:8px;flex-wrap:wrap">
								{#if m.status !== 'empty' && m.status !== 'needs_confirmation'}
									<button type="button" class="t-mini-btn" onclick={() => store.openMealDetail(m.key)}>
										상세{m.comments.length ? ` · 댓글 ${m.comments.length}` : ''}
									</button>
								{/if}
								{#if m.status === 'failed'}
									<button
										type="button"
										class="t-mini-btn err"
										aria-disabled={analyzeBlock ? 'true' : undefined}
										onclick={() => retry(m.key)}
									>
										다시 시도
									</button>
								{/if}
								{#if m.status === 'empty'}
									<button
										type="button"
										class="t-mini-btn soft"
										aria-disabled={uploadBlock ? 'true' : undefined}
										onclick={() => startUpload(m.key)}
									>
										기록하기
									</button>
								{/if}
							</div>
						</div>
					{/if}
				</div>
			</div>
		</article>
	{/each}
{/snippet}

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px" data-proto-target>
	{#if store.role === 'trainer' && store.trainerViewingMember}
		<section class="w-card" style="padding:10px 12px" data-fb="트레이너 · 열람 및 목표 수정 바">
			<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
				<span class="card-sub wrap">
					{store.activeMemberObj().name} 회원 식단을 보고 있어요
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


	{#if combo === 'P1'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<IntakeRingsCard {store} />

			<section class="w-card" aria-label="오늘 4식사 타일" data-fb="P1 · 오늘 식사 4타일">
				<div class="card-head">
					<h2 class="card-title">오늘 식사</h2>
					<span class="card-sub tnum">{store.todaySummaryLine()}</span>
				</div>
				{@render mealTiles()}
			</section>

			<section class="w-card" aria-label="선택한 식사 상태 카드" data-fb="P1 · 선택한 식사 상태 및 액션 카드">
				{@render focusedMealBlock()}
			</section>
		</div>
	{:else if combo === 'P10'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<IntakeRingsCard {store} />

			<section class="w-card" aria-label="오늘 식사와 선택한 식사" data-fb="P10 · 식사 타일+선택 식사 통합 카드">
				<div class="card-head">
					<h2 class="card-title">오늘 식사</h2>
					<span class="card-sub tnum">{store.todaySummaryLine()}</span>
				</div>
				{@render mealTiles()}
				<div class="merged-focus">
					{@render focusedMealBlock()}
				</div>
			</section>
		</div>
	{:else if combo === 'P3' || combo === 'P11'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:8px">
			{#if combo === 'P3'}
				<RemainingKcalHero {store} macros="progress" fb="P3 · 남은 열량 헤드라인" />
			{:else}
				<IntakeRingsCard {store} />
			{/if}
			{@render mgFeed()}
		</div>
	{:else if combo === 'P4'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<section class="w-card" data-fb="P4 · 포토 스트립+선택 식사 통합 카드">
				<div class="card-head">
					<div class="wrap" style="flex:1 1 160px">
						<span class="card-sub trunc" style="display:block" title="오늘 · {store.activeMemberObj().name}">
							오늘 · {store.activeMemberObj().name}
						</span>
						<div class="kcal-big tnum">{formatNum(store.todayKcal())} kcal</div>
					</div>
					<span class="status-chip need tnum">{store.todaySummaryLine()}</span>
				</div>
				{@render mealTiles()}
				<div class="merged-focus" data-fb="P4 · 식사별 할 일 및 피드백">
					<SelectedMealSummary {store} meal={focused} />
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
	{:else if combo === 'P7'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<RemainingKcalHero {store} macros="progress" fb="P7 · 남은 열량 헤드라인" />
			{#each store.meals as m (m.key)}
				<article class="w-card" data-fb="P7 · 에디토리얼 식사 포토 카드">
					<div class="card-head">
						<span class="card-sub tnum">
							<strong style="color:var(--ink-1)">{m.label}</strong> · {m.time}
						</span>
						{#if m.status === 'needs_confirmation'}
							<ConfirmBadge />
						{:else}
							<span class="status-chip {mealStatusKind(m)}">
								{mealStatusLabel(m, store.items)}
							</span>
						{/if}
					</div>
					{#if hasMealPhoto(m)}
						<MealPhotoGallery photos={m.photos} label={m.label} />
					{/if}
					{#if m.status === 'analyzed'}
						<div style="display:grid;gap:6px">
							<div class="card-head">
								<div class="wrap" style="flex:1 1 160px">
									<h2 class="card-title wrap" style="font-size:1.0625rem">{m.title}</h2>
									<span class="card-sub tnum">
										{foodTagsLabel(m.foodTags)} · <PlaceText place={effectivePlace(m)} /> · 탄 {m.carb}g · 단 {mealProt(m, store.items)}g · 지 {m.fat}g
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
					{:else if m.status === 'needs_confirmation'}
						<ConfirmCueRow {store} meal={m} />
					{:else}
						<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
							<span class="card-sub wrap">{mealSubline(m)}</span>
							<div style="display:flex;gap:6px;flex-wrap:wrap">
								{#if m.status !== 'empty'}
									<button type="button" class="t-mini-btn" onclick={() => store.openMealDetail(m.key)}>
										상세 보기
									</button>
								{/if}
								{#if m.status === 'failed' && store.canAnalyzeDay()}
									<button type="button" class="t-mini-btn err" onclick={() => store.retryMeal(m.key)}>
										다시 시도
									</button>
								{/if}
								{#if m.status === 'empty'}
									<button
										type="button"
										class="t-mini-btn soft"
										aria-disabled={uploadBlock ? 'true' : undefined}
										onclick={() => startUpload(m.key)}
									>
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
	{:else if combo === 'P9'}
		<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
			<RemainingKcalHero {store} macros="goal" fb="P9 · 토스 클린 남은 열량 헤드라인" />

			<section class="w-card toss-list" aria-label="오늘 먹은 식사" data-fb="P9 · 토스 클린 사진 우선 식사 목록">
				<div class="card-head">
					<h2 class="card-title">오늘 먹은 식사</h2>
					<span class="card-sub tnum">완료 {store.analyzedCount()}건</span>
				</div>
				<div style="display:grid;grid-template-columns:minmax(0,1fr)">
					{#each store.meals as m (m.key)}
						{#if m.status === 'empty'}
							<button
								type="button"
								class="toss-meal-item"
								aria-disabled={uploadBlock ? 'true' : undefined}
								onclick={() => startUpload(m.key)}
							>
								<span class="toss-thumb toss-thumb-empty" aria-hidden="true">
									<Plus size={22} strokeWidth={2} />
								</span>
								<span class="toss-meal-text">
									<span class="toss-meal-title">{m.label}</span>
									<span class="toss-meal-sub">{uploadBlock ? '기록 없음' : '사진이나 설명으로 기록하기'}</span>
								</span>
								<span class="toss-meal-cta">기록</span>
							</button>
						{:else}
							<div>
								<button type="button" class="toss-meal-item" onclick={() => store.openMealDetail(m.key)}>
									{#if hasMealPhoto(m)}
										<img class="toss-thumb" src={m.photos[0]} alt="" />
									{:else}
										<span class="toss-thumb toss-thumb-empty" style="font-size:0.8125rem" aria-hidden="true">
											{m.label}
										</span>
									{/if}
									<span class="toss-meal-text">
										<span class="toss-meal-row">
											<span class="toss-meal-title trunc" title={m.title}>{m.title}</span>
											{#if m.status === 'needs_confirmation'}
												<ConfirmBadge />
											{/if}
											<span class="toss-meal-status" style="color:{P9_STATUS_INK[mealStatusKind(m)]}">
												{#if m.status === 'queued'}
													<span class="pulse-dot" aria-hidden="true"></span>
												{/if}
												{mealStatusLabel(m, store.items)}
											</span>
										</span>
										<span class="toss-meal-sub tnum wrap">
											{m.label} · {m.time}{m.status === 'analyzed'
												? ` · 단백질 ${mealProt(m, store.items)}g`
												: ''}{m.comments.length ? ` · 댓글 ${m.comments.length}` : ''}
										</span>
									</span>
								</button>
								{#if m.status === 'failed' && store.canAnalyzeDay()}
									<div class="toss-inline-act">
										<button
											type="button"
											class="text-btn"
											style="color:var(--error-ink)"
											onclick={() => store.retryMeal(m.key)}
										>
											다시 시도
										</button>
									</div>
								{/if}
							</div>
						{/if}
					{/each}
				</div>
			</section>
		</div>
	{/if}
</div>

<style>
	.merged-focus {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 8px;
		padding-top: 12px;
		margin-top: 4px;
		border-top: 1px solid var(--hairline);
		min-width: 0;
	}
	.mg-thumb {
		position: relative;
		display: block;
		width: 68px;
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
	.tile-badge {
		position: absolute;
		top: 4px;
		left: 4px;
		z-index: 1;
	}
	.photo-count {
		position: absolute;
		top: 4px;
		right: 4px;
		min-width: 18px;
		padding: 0 5px;
		border-radius: 999px;
		background: rgba(16, 18, 20, 0.72);
		color: #ffffff;
		font-size: 0.6875rem;
		font-weight: 700;
		line-height: 18px;
		text-align: center;
	}
	.toss-list {
		padding: 16px 20px 8px;
	}
	.toss-meal-item {
		width: 100%;
		min-height: 44px;
		padding: 10px 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
	}
	button.toss-meal-item {
		cursor: pointer;
	}
	.toss-thumb {
		width: 56px;
		height: 56px;
		border-radius: 14px;
		object-fit: cover;
		flex-shrink: 0;
		display: block;
		background: var(--tile);
	}
	.toss-thumb-empty {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: var(--ink-3);
		font-weight: 700;
	}
	.toss-meal-text {
		flex: 1 1 auto;
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.toss-meal-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		min-width: 0;
	}
	.toss-meal-title {
		font-size: 1rem;
		font-weight: 600;
		color: var(--ink-1);
	}
	.toss-meal-status {
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 0.8125rem;
		font-weight: 700;
	}
	.toss-meal-sub {
		font-size: 0.8125rem;
		color: var(--ink-3);
	}
	.toss-meal-cta {
		flex-shrink: 0;
		font-size: 0.875rem;
		font-weight: 700;
		color: var(--accent);
	}
	.toss-inline-act {
		padding: 0 0 8px 70px;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
