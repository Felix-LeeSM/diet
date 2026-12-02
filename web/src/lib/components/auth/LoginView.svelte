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
	<div class="auth-hero" data-fb="로그인 · 앱 소개 헤더">
		<span class="auth-mark" aria-hidden="true">d</span>
		<h1 style="font-size:1.5rem;font-weight:700;letter-spacing:-0.02em">diet 로그인</h1>
		<p class="card-sub wrap">
			최초 가입은 1회용 초대 링크로만 가능합니다. 이미 등록·연결한 패스키 또는 소셜 계정으로
			로그인하세요.
		</p>
	</div>

	{#if store.authNotice}
		<div class="err-card" role="alert">
			<span class="wrap" style="font-size:0.8125rem">{store.authNotice}</span>
			<button type="button" class="t-mini-btn err" onclick={() => { store.authNotice = ''; }}>
				닫기
			</button>
		</div>
	{/if}

	<section class="w-card" style="gap:10px" data-fb="로그인 · 수단 선택 카드">
		<button
			type="button"
			class="soft-cta"
			style="width:100%;min-height:48px;font-size:0.9375rem;gap:8px"
			onclick={() => store.completeAuthLogin('passkey')}
		>
			<Lock size={18} strokeWidth={2.1} aria-hidden="true" />
			<span>패스키로 로그인</span>
		</button>
		<p class="card-sub" style="text-align:center">Face ID · 지문 · 기기 암호로 바로 인증</p>

		<div class="auth-divider"><span>또는 연결된 소셜 계정</span></div>

		<button
			type="button"
			class="auth-provider-btn"
			onclick={() => store.completeAuthLogin('google')}
		>
			<SocialIcons provider="google" />
			<span>Google로 계속하기</span>
		</button>
		<button
			type="button"
			class="auth-provider-btn is-kakao"
			onclick={() => store.completeAuthLogin('kakao')}
		>
			<SocialIcons provider="kakao" />
			<span>Kakao로 계속하기</span>
		</button>
	</section>

	<section class="w-card" style="padding:12px 14px;gap:6px" data-fb="로그인 · 초대 안내">
		<div
			style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"
		>
			<span class="card-sub wrap">
				로그인 후 <strong>내 정보 → 로그인 수단 관리</strong>에서 패스키·소셜을 추가 연결할 수
				있어요.
			</span>
			<button
				type="button"
				class="t-mini-btn soft"
				onclick={() => store.openInvitePreview('신규 회원', 'trainer', false)}
			>
				초대 링크 미리보기 ›
			</button>
		</div>
	</section>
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
	.auth-mark {
		width: 44px;
		height: 44px;
		border-radius: 14px;
		background: var(--accent-soft);
		color: var(--accent);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 1.125rem;
		font-weight: 700;
		letter-spacing: -0.02em;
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
	.auth-divider {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 0.75rem;
		color: var(--ink-3);
	}
	.auth-divider::before,
	.auth-divider::after {
		content: "";
		flex: 1 1 auto;
		height: 1px;
		background: var(--hairline);
	}
</style>
