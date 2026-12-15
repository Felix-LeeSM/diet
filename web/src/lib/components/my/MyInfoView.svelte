<script lang="ts">
import { ArrowLeftRight, ChevronRight } from '@lucide/svelte';
import { formatNum } from '#lib/domain/meals.ts';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const avatarText = $derived(
	store.displayName.length >= 4 ? store.displayName.slice(0, 1) : store.displayName.slice(-2)
);
const photo = $derived(store.profilePhoto());
let photoInput = $state<HTMLInputElement>();
</script>

<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:10px">
	<section class="w-card" data-fb="내 정보 · 프로필 카드">
		<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0">
			<div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 auto">
				<div class="avatar-circle" data-avatar>
					{#if photo}
						<img src={photo} alt="{store.displayName} 프로필 사진" />
					{:else}
						<span aria-hidden="true">{avatarText}</span>
						<span class="sr-only">{store.displayName} 프로필 사진 없음</span>
					{/if}
				</div>
				<div class="wrap" style="flex:1 1 auto">
					<strong class="wrap" style="font-size:1.0625rem;display:block">{store.displayName}</strong>
					<span class="card-sub">{store.authSummaryText()}</span>
					<span class="my-meta-chip">
						{store.role === 'trainer'
							? '담당 회원 3명'
							: store.role === 'admin'
								? '운영 계정'
								: '담당 김트레이너'}
					</span>
				</div>
			</div>
			<button
				type="button"
				class="t-mini-btn"
				onclick={() => {
					store.sheet = 'profile';
				}}
			>
				편집
			</button>
		</div>
		<div class="avatar-actions">
			<input
				bind:this={photoInput}
				type="file"
				accept="image/*"
				hidden
				aria-label="프로필 사진 고르기"
				onchange={(event) => {
					const input = event.currentTarget;
					const file = input.files?.[0];
					if (file) {
						store.setProfilePhoto(file);
					}
					input.value = '';
				}}
			/>
			<button type="button" class="t-mini-btn avatar-btn" onclick={() => photoInput?.click()}>
				{photo ? '프로필 사진 바꾸기' : '프로필 사진 올리기'}
			</button>
			{#if photo}
				<button type="button" class="t-mini-btn avatar-btn" onclick={() => store.removeProfilePhoto()}>
					프로필 사진 지우기
				</button>
			{/if}
		</div>
		{#if store.accountRoles.length > 1}
			<div class="my-mode-divider">
				<span class="card-sub">현재 사용 화면</span>
				<button
					type="button"
					class="t-mini-btn soft"
					onclick={() => {
						store.sheet = 'roleSwitch';
					}}
				>
					<span>{store.roleLabel(store.role)}</span>
					<ArrowLeftRight size={13} strokeWidth={2.2} aria-hidden="true" />
				</button>
			</div>
		{/if}
	</section>

	{#if store.role === 'trainee'}
		<section class="w-card" data-fb="내 정보 · 내 하루 목표">
			<div class="card-head">
				<h2 class="card-title">내 하루 목표</h2>
				<span class="card-sub">김트레이너 설정</span>
			</div>
			<div class="tnum" style="display:flex;align-items:baseline;gap:6px">
				<span style="font-size:1.375rem;font-weight:700">{formatNum(store.targets.kcal)}</span>
				<span class="card-sub">kcal</span>
			</div>
			<div class="my-target-chips tnum">
				<span class="my-target-chip">탄수 <strong>{store.targets.carb}g</strong></span>
				<span class="my-target-chip">단백 <strong>{store.targets.protein}g</strong></span>
				<span class="my-target-chip">지방 <strong>{store.targets.fat}g</strong></span>
			</div>
		</section>
	{/if}

	{#if store.role === 'trainer'}
		<section class="w-card" data-fb="내 정보 · 담당 회원 요약">
			<div class="card-head">
				<h2 class="card-title">담당 회원 관리</h2>
				<div style="display:flex;align-items:center;gap:6px">
					<button
						type="button"
						class="t-mini-btn soft"
						onclick={() => store.openInviteSheet('trainer')}
					>
						+ 회원 초대
					</button>
					<button
						type="button"
						class="t-mini-btn"
						onclick={() => {
							store.trainerViewingMember = false;
							store.goTab('today');
						}}
					>
						목록 ›
					</button>
				</div>
			</div>
			<div class="my-target-chips tnum">
				<span class="my-target-chip">연결 회원 <strong>3명</strong></span>
				<span class="my-target-chip">코멘트 대기 <strong>2건</strong></span>
			</div>
		</section>
	{/if}

	<section class="w-card" style="padding:4px 12px" data-fb="내 정보 · 계정 설정 및 지원">
		<button type="button" class="food-edit-row" onclick={() => store.openAuthMethodsSheet()}>
			<span class="wrap">
				<strong>로그인 수단 관리</strong>
				<span class="card-sub" style="display:block">
					{store.authSummaryText()} · 추가·해제 가능
				</span>
			</span>
			<ChevronRight
				size={16}
				strokeWidth={2}
				style="color:var(--ink-3);flex-shrink:0"
				aria-hidden="true"
			/>
		</button>
		<button
			type="button"
			class="food-edit-row"
			onclick={() => {
				store.sheet = 'devFeedback';
			}}
		>
			<span class="wrap">
				<strong>의견·불편 보내기</strong>
				<span class="card-sub" style="display:block">
					{store.devReports.length > 0
						? `보낸 의견 ${store.devReports.length}건`
						: '오류 제보·개선 요청 보내기'}
				</span>
			</span>
			<ChevronRight
				size={16}
				strokeWidth={2}
				style="color:var(--ink-3);flex-shrink:0"
				aria-hidden="true"
			/>
		</button>
	</section>

	<button type="button" class="logout-card-btn" onclick={() => store.logoutToLogin()}>
		로그아웃
	</button>
</div>

<style>
	.avatar-circle img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.avatar-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.avatar-btn {
		min-height: 44px;
		padding: 0 12px;
	}
	.avatar-circle {
		overflow: hidden;
		width: 52px;
		height: 52px;
		border-radius: 999px;
		background: var(--accent-soft);
		color: var(--accent);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 1.0625rem;
		font-weight: 700;
		flex-shrink: 0;
	}
	.my-meta-chip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		width: fit-content;
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--tile);
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ink-2);
		margin-top: 4px;
	}
	.my-mode-divider {
		margin-top: 4px;
		padding-top: 10px;
		border-top: 1px solid var(--hairline);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.my-target-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.my-target-chip {
		background: var(--tile);
		border-radius: 8px;
		padding: 6px 10px;
		font-size: 0.8125rem;
		color: var(--ink-2);
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
	}
	.my-target-chip strong {
		color: var(--ink-1);
	}
	.logout-card-btn {
		width: 100%;
		min-height: 48px;
		border: 0;
		border-radius: 16px;
		background: var(--card);
		color: var(--error-ink);
		font-size: 0.9375rem;
		font-weight: 700;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.logout-card-btn:hover {
		background: var(--error-bg);
	}
</style>
