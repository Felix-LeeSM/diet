<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import BottomSheet from './BottomSheet.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

<BottomSheet
	open={store.sheet === 'createInvite'}
	label="1회용 초대 링크 만들기"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title" style="font-size:1.0625rem">
			{store.inviteIssuer === 'admin' ? '초대 · 복구 링크 만들기' : '새 회원 초대 링크 만들기'}
		</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>

	{#if store.inviteIssuer === 'admin'}
		<div class="fb-tag-row" role="group" aria-label="초대 유형">
			<button
				type="button"
				class="fb-tag-btn"
				aria-pressed={store.inviteAdminType === 'trainee'}
				onclick={() => {
					store.inviteAdminType = 'trainee';
					store.generatedInviteUrl = '';
				}}
			>
				새 회원
			</button>
			<button
				type="button"
				class="fb-tag-btn"
				aria-pressed={store.inviteAdminType === 'trainer'}
				onclick={() => {
					store.inviteAdminType = 'trainer';
					store.generatedInviteUrl = '';
				}}
			>
				트레이너
			</button>
			<button
				type="button"
				class="fb-tag-btn"
				aria-pressed={store.inviteAdminType === 'recovery'}
				onclick={() => {
					store.inviteAdminType = 'recovery';
					store.generatedInviteUrl = '';
				}}
			>
				수단 복구
			</button>
		</div>
	{:else}
		<p class="card-sub wrap">
			초대받은 분이 링크에서 패스키 또는 소셜 계정을 연결하면
			<strong style="color:var(--ink-1)">김트레이너</strong> 담당 회원으로 자동 연결됩니다.
		</p>
	{/if}

	<div>
		<label for="inv-target-name" class="card-sub" style="display:block;margin-bottom:4px">
			{store.inviteAdminType === 'recovery' && store.inviteIssuer === 'admin'
				? '복구할 기존 회원 이름'
				: '초대할 분 이름'}
		</label>
		<input
			id="inv-target-name"
			type="text"
			class="m-input"
			style="width:100%"
			placeholder="예: 정민우"
			bind:value={store.inviteCreateName}
		/>
	</div>

	<button type="button" class="soft-cta" onclick={() => store.generateInviteLink()}>
		1회용 링크 생성
	</button>

	{#if store.generatedInviteUrl}
		<div style="display:grid;gap:8px;padding-top:8px;border-top:1px solid var(--hairline)">
			<div class="invite-url-box tnum">{store.generatedInviteUrl}</div>
			<div style="display:flex;gap:8px;flex-wrap:wrap">
				<button
					type="button"
					class="t-mini-btn"
					style="flex:1;height:44px;justify-content:center"
					onclick={() => store.copyGeneratedInvite()}
				>
					링크 복사
				</button>
				<button
					type="button"
					class="soft-cta"
					style="flex:1"
					onclick={() =>
						store.openInvitePreview(
							store.inviteCreateName || '새 회원',
							store.inviteIssuer,
							false
						)}
				>
					수락 화면 미리보기 ›
				</button>
			</div>
		</div>
	{/if}
</BottomSheet>

<style>
	.fb-tag-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.fb-tag-btn {
		min-width: 44px;
		min-height: 44px;
		padding: 4px 12px;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--card);
		color: var(--ink-2);
		font-size: 0.8125rem;
		font-weight: 700;
		cursor: pointer;
	}
	.fb-tag-btn[aria-pressed="true"] {
		background: var(--accent-soft);
		border-color: var(--accent);
		color: var(--accent);
	}
	.invite-url-box {
		padding: 10px 12px;
		border-radius: 12px;
		background: var(--tile);
		font-size: 0.75rem;
		color: var(--ink-2);
		word-break: break-all;
	}
</style>
