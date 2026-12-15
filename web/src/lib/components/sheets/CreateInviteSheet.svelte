<script lang="ts">
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import BottomSheet from './BottomSheet.svelte';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();

const TYPE_BTN =
	'min-h-11 min-w-11 cursor-pointer rounded-full border border-hairline bg-card px-3 py-1 text-caption font-bold text-ink-2 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent';
</script>

<BottomSheet
	open={store.sheet === 'createInvite'}
	label="1회용 초대 링크 만들기"
	onClose={() => store.closeSheet()}
>
	<div class="card-head">
		<h2 class="card-title text-title!">
			{store.inviteIssuer === 'admin' ? '초대 · 복구 링크 만들기' : '새 회원 초대 링크 만들기'}
		</h2>
		<button type="button" class="text-btn" onclick={() => store.closeSheet()}>닫기</button>
	</div>

	{#if store.inviteIssuer === 'admin'}
		<div class="flex flex-wrap gap-2" role="group" aria-label="초대 유형">
			<button
				type="button"
				class={TYPE_BTN}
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
				class={TYPE_BTN}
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
				class={TYPE_BTN}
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
			<strong class="text-ink-1">김트레이너</strong> 담당 회원으로 자동 연결됩니다.
		</p>
	{/if}

	<div>
		<label for="inv-target-name" class="card-sub mb-1 block">
			{store.inviteAdminType === 'recovery' && store.inviteIssuer === 'admin'
				? '복구할 기존 회원 이름'
				: '초대할 분 이름'}
		</label>
		<input
			id="inv-target-name"
			type="text"
			class="m-input w-full"
			placeholder="예: 정민우"
			bind:value={store.inviteCreateName}
		/>
	</div>

	<button type="button" class="soft-cta" onclick={() => store.generateInviteLink()}>
		1회용 링크 생성
	</button>

	{#if store.generatedInviteUrl}
		<div class="grid gap-2 border-t border-hairline pt-2">
			<div class="tnum rounded-xl bg-tile px-3 py-2.5 text-xs break-all text-ink-2">
				{store.generatedInviteUrl}
			</div>
			<div class="flex flex-wrap gap-2">
				<button type="button" class="t-mini-btn h-11! flex-1" onclick={() => store.copyGeneratedInvite()}>
					링크 복사
				</button>
				<button
					type="button"
					class="soft-cta flex-1"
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
