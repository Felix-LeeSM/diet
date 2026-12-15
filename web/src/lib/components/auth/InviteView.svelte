<script lang="ts">
import { Lock } from '@lucide/svelte';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import SocialIcons from './SocialIcons.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const PROVIDER_BTN =
	'flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3.5 text-body font-bold';
</script>

<div class="grid grid-cols-[minmax(0,1fr)] gap-4 px-0.5 pt-5 pb-3" data-proto-target>
	<div class="grid gap-1.5 px-1 py-2" data-fb="초대 수락 · 초대 정보">
		<span class="status-chip need w-fit">
			{store.inviteUsed
				? '만료됨'
				: store.inviteExistingLoggedIn
					? '기존 계정 연결'
					: '1회용 초대 링크'}
		</span>
		<h1 class="text-[1.375rem] font-bold tracking-[-0.02em]">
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
			<p class="card-sub wrap text-ink-1!">
				이미 사용됐거나 유효기간이 지난 1회용 초대 링크입니다. 초대해 준 트레이너 또는 운영자에게
				새 링크를 요청해 주세요.
			</p>
			<button type="button" class="soft-cta" onclick={() => store.logoutToLogin()}>
				로그인 화면으로
			</button>
		</section>
	{:else if store.inviteExistingLoggedIn}
		<section class="w-card" data-fb="초대 수락 · 기존 계정 연결">
			<div class="flex items-center justify-between gap-2.5 rounded-xl bg-tile px-3 py-2.5">
				<div class="wrap flex-auto">
					<strong class="wrap block text-body">{store.displayName}</strong>
					<span class="card-sub">현재 로그인됨 · {store.authSummaryText()}</span>
				</div>
				<span class="status-chip done">유지</span>
			</div>
			<p class="card-sub wrap">
				새 계정을 따로 만들지 않고 현재 계정에 <strong class="text-ink-1">김트레이너</strong
				> 담당 연결만 추가할까요?
			</p>
			<button type="button" class="soft-cta" onclick={() => store.acceptInviteExisting()}>
				연결하고 시작하기
			</button>
			<button
				type="button"
				class="t-mini-btn h-11!"
				onclick={() => {
					store.inviteExistingLoggedIn = false;
				}}
			>
				다른 사람(새 계정)으로 받기
			</button>
		</section>
	{:else}
		<section class="w-card gap-3!" data-fb="초대 수락 · 시작 수단 선택">
			<div>
				<label for="invite-name" class="card-sub mb-1 block">앱에 표시될 이름</label>
				<input
					id="invite-name"
					type="text"
					class="m-input w-full"
					placeholder="예: 박지훈"
					bind:value={store.inviteNameDraft}
				/>
			</div>
			<div class="grid gap-2">
				<span class="card-sub">사용할 로그인 방법 선택 (완료 시 초대 링크 1회 소모)</span>
				<button
					type="button"
					class="soft-cta min-h-12! w-full gap-2! text-body!"
					onclick={() => store.acceptInviteNew('passkey')}
				>
					<Lock size={18} strokeWidth={2.1} aria-hidden="true" />
					<span>패스키로 시작하기 (Face ID · 지문)</span>
				</button>
				<button
					type="button"
					class="{PROVIDER_BTN} border-hairline bg-card text-ink-1 hover:bg-tile"
					onclick={() => store.acceptInviteNew('google')}
				>
					<SocialIcons provider="google" />
					<span>Google 연결해 시작하기</span>
				</button>
				<button
					type="button"
					class="{PROVIDER_BTN} border-[#e5cd00] bg-[#fee500] text-[#191919] hover:brightness-97"
					onclick={() => store.acceptInviteNew('kakao')}
				>
					<SocialIcons provider="kakao" />
					<span>Kakao 연결해 시작하기</span>
				</button>
			</div>
		</section>
	{/if}
</div>
