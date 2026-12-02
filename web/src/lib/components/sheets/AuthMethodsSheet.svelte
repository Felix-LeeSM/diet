<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import BottomSheet from './BottomSheet.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const totalMethods = $derived(store.totalAuthMethods());
</script>

<BottomSheet
	open={store.sheet === 'authMethods'}
	label="로그인 수단 관리"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">로그인 수단 관리</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>

	{#if !store.authStepUpVerified}
		<div class="calm-card" style="padding:10px 12px">
			<span class="wrap" style="font-size:0.8125rem">
				수단 추가·삭제 전 본인 인증을 한 번 확인합니다.
			</span>
			<button
				type="button"
				class="t-mini-btn soft"
				onclick={() => {
					store.authStepUpVerified = true;
				}}
			>
				지금 확인하기
			</button>
		</div>
	{/if}

	<div style="display:grid;gap:8px">
		<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
			<strong style="font-size:0.875rem">패스키 (Face ID · 지문)</strong>
			<span class="card-sub tnum">{store.passkeys.length}개 등록</span>
		</div>
		{#each store.passkeys as pk (pk.id)}
			<div class="auth-method-row">
				<div class="wrap">
					<strong style="display:block;font-size:0.875rem">{pk.label}</strong>
					<span class="card-sub tnum">{pk.addedAt} 등록</span>
				</div>
				<button
					type="button"
					class="t-mini-btn err"
					disabled={totalMethods <= 1}
					onclick={() => store.removePasskey(pk.id)}
				>
					삭제
				</button>
			</div>
		{/each}
		{#if store.passkeys.length === 0}
			<p class="card-sub" style="padding:4px 0">등록된 패스키가 없습니다.</p>
		{/if}
		<div style="display:flex;gap:8px;align-items:center">
			<input
				id="new-pk-label"
				type="text"
				class="m-input"
				style="min-height:44px"
				placeholder="기기 이름 (예: iPad · 회사 맥)"
				aria-label="새 패스키 기기 이름"
				bind:value={store.newPasskeyLabel}
			/>
			<button type="button" class="soft-cta" onclick={() => store.addPasskey()}>
				+ 패스키 추가
			</button>
		</div>
	</div>

	<div style="display:grid;gap:8px;padding-top:10px;border-top:1px solid var(--hairline)">
		<strong style="font-size:0.875rem">소셜 계정 연결</strong>
		<div class="auth-method-row">
			<div class="wrap">
				<strong style="display:block;font-size:0.875rem">Google</strong>
				<span class="card-sub wrap">{store.oauth.google || '연결되지 않음'}</span>
			</div>
			<button
				type="button"
				class="t-mini-btn {store.oauth.google ? 'err' : 'soft'}"
				disabled={Boolean(store.oauth.google) && totalMethods <= 1}
				onclick={() => store.toggleOauthLink('google')}
			>
				{store.oauth.google ? '해제' : '연결하기'}
			</button>
		</div>
		<div class="auth-method-row">
			<div class="wrap">
				<strong style="display:block;font-size:0.875rem">Kakao</strong>
				<span class="card-sub wrap">{store.oauth.kakao || '연결되지 않음'}</span>
			</div>
			<button
				type="button"
				class="t-mini-btn {store.oauth.kakao ? 'err' : 'soft'}"
				disabled={Boolean(store.oauth.kakao) && totalMethods <= 1}
				onclick={() => store.toggleOauthLink('kakao')}
			>
				{store.oauth.kakao ? '해제' : '연결하기'}
			</button>
		</div>
	</div>

	{#if totalMethods <= 1}
		<p class="card-sub wrap">
			마지막 남은 로그인 수단 1개는 계정 보호를 위해 삭제할 수 없습니다.
		</p>
	{/if}
</BottomSheet>

<style>
	.auth-method-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 12px;
		border-radius: 12px;
		background: var(--tile);
	}
</style>
