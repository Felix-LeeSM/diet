<script lang="ts">
import { Lock } from '@lucide/svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import SocialIcons from './SocialIcons.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<div class="auth-shell" data-proto-target>
	<div class="auth-hero" data-fb="초대 수락 · 초대 정보">
		<span class="status-chip need" style="width:fit-content">
			{store.inviteUsed
				? '만료됨'
				: store.inviteExistingLoggedIn
					? '기존 계정 연결'
					: '1회용 초대 링크'}
		</span>
		<h1 style="font-size:1.375rem;font-weight:700;letter-spacing:-0.02em">
			{store.inviteUsed
				? '사용할 수 없는 초대 링크예요'
				: store.inviteInviterRole === 'admin'
					? '운영자님이 diet에 초대했어요'
					: '김트레이너님이 회원으로 초대했어요'}
		</h1>
		{#if !store.inviteUsed && !store.inviteExistingLoggedIn}
			<p class="card-sub wrap">
				패스키(Face ID·지문) 또는 Google·Kakao 중 하나를 선택해 시작하세요. 나중에 다른 수단도
				추가 연결할 수 있습니다.
			</p>
		{/if}
	</div>

	{#if store.inviteUsed}
		<section class="w-card" data-fb="초대 수락 · 만료 안내">
			<p class="card-sub wrap" style="color:var(--ink-1)">
				이미 사용됐거나 유효기간이 지난 1회용 초대 링크입니다. 초대해 준 트레이너 또는 운영자에게
				새 링크를 요청해 주세요.
			</p>
			<button type="button" class="soft-cta" onclick={() => store.logoutToLogin()}>
				로그인 화면으로
			</button>
		</section>
	{:else if store.inviteExistingLoggedIn}
		<section class="w-card" data-fb="초대 수락 · 기존 계정 연결">
			<div class="auth-method-row">
				<div class="wrap" style="flex:1 1 auto">
					<strong class="wrap" style="display:block;font-size:0.9375rem">{store.displayName}</strong>
					<span class="card-sub">현재 로그인됨 · {store.authSummaryText()}</span>
				</div>
				<span class="status-chip done">유지</span>
			</div>
			<p class="card-sub wrap">
				새 계정을 따로 만들지 않고 현재 계정에 <strong style="color:var(--ink-1)">김트레이너</strong
				> 담당 연결만 추가할까요?
			</p>
			<button type="button" class="soft-cta" onclick={() => store.acceptInviteExisting()}>
				연결하고 시작하기
			</button>
			<button
				type="button"
				class="t-mini-btn"
				style="height:44px;justify-content:center"
				onclick={() => {
					store.inviteExistingLoggedIn = false;
				}}
			>
				다른 사람(새 계정)으로 받기
			</button>
		</section>
	{:else}
		<section class="w-card" style="gap:12px" data-fb="초대 수락 · 시작 수단 선택">
			<div>
				<label for="invite-name" class="card-sub" style="display:block;margin-bottom:4px">
					앱에 표시될 이름
				</label>
				<input
					id="invite-name"
					type="text"
					class="m-input"
					style="width:100%"
					placeholder="예: 박지훈"
					bind:value={store.inviteNameDraft}
				/>
			</div>
			<div style="display:grid;gap:8px">
				<span class="card-sub">사용할 로그인 방법 선택 (완료 시 초대 링크 1회 소모)</span>
				<button
					type="button"
					class="soft-cta"
					style="width:100%;min-height:48px;font-size:0.9375rem;gap:8px"
					onclick={() => store.acceptInviteNew('passkey')}
				>
					<Lock size={18} strokeWidth={2.1} aria-hidden="true" />
					<span>패스키로 시작하기 (Face ID · 지문)</span>
				</button>
				<button
					type="button"
					class="auth-provider-btn"
					onclick={() => store.acceptInviteNew('google')}
				>
					<SocialIcons provider="google" />
					<span>Google 연결해 시작하기</span>
				</button>
				<button
					type="button"
					class="auth-provider-btn is-kakao"
					onclick={() => store.acceptInviteNew('kakao')}
				>
					<SocialIcons provider="kakao" />
					<span>Kakao 연결해 시작하기</span>
				</button>
			</div>
		</section>
	{/if}
</div>

<style>
	.auth-shell {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		padding: 20px 2px 12px;
	}
	.auth-hero {
		display: grid;
		gap: 6px;
		padding: 8px 4px;
	}
	.auth-method-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 12px;
		border-radius: 12px;
		background: var(--tile);
	}
	.auth-provider-btn {
		width: 100%;
		min-height: 48px;
		padding: 0 14px;
		border: 1px solid var(--hairline);
		border-radius: 12px;
		background: var(--card);
		color: var(--ink-1);
		font-size: 0.9375rem;
		font-weight: 700;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
	}
	.auth-provider-btn:hover {
		background: var(--tile);
	}
	.auth-provider-btn.is-kakao {
		background: #fee500;
		border-color: #e5cd00;
		color: #191919;
	}
	.auth-provider-btn.is-kakao:hover {
		filter: brightness(0.97);
	}
</style>
