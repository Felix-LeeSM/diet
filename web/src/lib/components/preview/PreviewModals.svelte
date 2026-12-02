<script lang="ts">
import { fade, scale } from 'svelte/transition';
import type { DietStore } from '#lib/state/dietStore.svelte.ts';
import { motionDuration } from '#lib/ui/motion.ts';

interface Props {
	store: DietStore;
}

let { store }: Props = $props();
</script>

{#if store.fbTarget}
	<div
		class="modal-overlay"
		role="presentation"
		in:fade={{ duration: motionDuration(180) }}
		out:fade={{ duration: motionDuration(140) }}
		onclick={(e) => {
			if (e.target === e.currentTarget) {
				store.fbTarget = null;
			}
		}}
	>
		<div
			class="modal-card"
			role="dialog"
			aria-modal="true"
			aria-label="컴포넌트 피드백 작성"
			in:scale={{ start: 0.94, duration: motionDuration(200), opacity: 0 }}
			out:scale={{ start: 0.96, duration: motionDuration(140), opacity: 0 }}
		>
			<div class="card-head">
				<div>
					<span style="font-size:0.75rem;color:#166b5b;font-weight:700">선택한 컴포넌트</span>
					<h2 style="font-size:1.0625rem">{store.fbTarget}</h2>
				</div>
				<button
					type="button"
					class="collab-btn"
					onclick={() => {
						store.fbTarget = null;
					}}
				>
					닫기
				</button>
			</div>
			<div style="font-size:0.75rem;color:#616c79">
				현재 조합: {store.sel.role} · {store.sel.combo} · {store.selectedDateTitle()} · {store.sel
					.tone}
			</div>
			{#if store.feedbacksForTarget().length > 0}
				<div style="background:#f5f6f8;border-radius:10px;padding:8px 10px;display:grid;gap:4px">
					<span style="font-size:0.75rem;font-weight:700;color:#4e5968">
						이 컴포넌트 기존 피드백 {store.feedbacksForTarget().length}건
					</span>
					{#each store.feedbacksForTarget() as item (item.id)}
						<div style="font-size:0.75rem;color:#191f28" class="wrap">
							[{item.context}] {item.text}
						</div>
					{/each}
				</div>
			{/if}
			<div class="fb-tag-row" role="group" aria-label="피드백 유형">
				{#each ['개선', '좋음', '질문', '삭제'] as kind (kind)}
					<button
						type="button"
						class="fb-tag-btn"
						aria-pressed={store.fbKind === kind}
						onclick={() => {
							store.fbKind = kind;
						}}
					>
						{kind === '삭제' ? '삭제 요청' : kind}
					</button>
				{/each}
			</div>
			<div>
				<label for="fb-author" style="display:block;font-size:0.8125rem;color:#4e5968;margin-bottom:4px">
					작성자 (선택)
				</label>
				<input
					id="fb-author"
					type="text"
					class="m-input"
					style="width:100%;background:#f5f6f8"
					placeholder="예: 트레이너 / 펠릭스"
					bind:value={store.fbAuthor}
				/>
			</div>
			<div>
				<label for="fb-body" style="display:block;font-size:0.8125rem;color:#4e5968;margin-bottom:4px">
					피드백 내용
				</label>
				<textarea
					id="fb-body"
					class="fb-textarea"
					placeholder="이 컴포넌트의 배치, 정보량, 문구, 색상에 대한 의견을 적어주세요."
					bind:value={store.fbText}
				></textarea>
			</div>
			<button
				type="button"
				class="soft-cta"
				style="background:#166b5b;color:#ffffff"
				onclick={() => store.saveFeedback()}
			>
				피드백 저장
			</button>
		</div>
	</div>
{/if}

{#if store.exportOpen}
	<div
		class="modal-overlay"
		role="presentation"
		in:fade={{ duration: motionDuration(180) }}
		out:fade={{ duration: motionDuration(140) }}
		onclick={(e) => {
			if (e.target === e.currentTarget) {
				store.exportOpen = false;
			}
		}}
	>
		<div
			class="modal-card"
			role="dialog"
			aria-modal="true"
			aria-label="피드백 Export"
			in:scale={{ start: 0.94, duration: motionDuration(200), opacity: 0 }}
			out:scale={{ start: 0.96, duration: motionDuration(140), opacity: 0 }}
		>
			<div class="card-head">
				<div>
					<h2 style="font-size:1.0625rem">피드백 내보내기 · 개발자 전달</h2>
					<span style="font-size:0.75rem;color:#616c79">
						컴포넌트 의견 {store.feedbacks.length}건 · 앱 내 개발자 제보 {store.devReports.length}건
					</span>
				</div>
				<button
					type="button"
					class="collab-btn"
					onclick={() => {
						store.exportOpen = false;
					}}
				>
					닫기
				</button>
			</div>
			{#if store.feedbacks.length === 0 && store.devReports.length === 0}
				<p style="font-size:0.875rem;color:#4e5968">
					아직 저장된 피드백이 없습니다. [컴포넌트 피드백]이나 앱 안 [내 정보 → 의견·불편 보내기]로
					의견을 남길 수 있어요.
				</p>
			{:else}
				<div style="display:grid;gap:10px">
					<div style="display:grid;gap:6px;max-height:150px;overflow:auto">
						{#each store.feedbacks as f (f.id)}
							<div style="background:#f5f6f8;border-radius:12px;padding:12px;display:grid;gap:4px">
								<div
									style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:0.75rem"
								>
									<strong>[{f.kind}] {f.component}</strong>
									<button
										type="button"
										style="min-width:44px;min-height:44px;padding:0 8px;border:0;background:transparent;color:#9e2121;cursor:pointer;font-weight:700"
										onclick={() => store.removeFeedback(f.id)}
									>
										삭제
									</button>
								</div>
								<p style="font-size:0.8125rem;color:#191f28" class="wrap">{f.text}</p>
								<span style="font-size:0.75rem;color:#616c79">
									{f.author || '익명'} · {f.context}
								</span>
							</div>
						{/each}
					</div>
					<div class="seg-control" style="background:#f2f4f6">
						<button
							type="button"
							class="seg-btn"
							aria-pressed={store.exportFmt === 'md'}
							onclick={() => {
								store.exportFmt = 'md';
							}}
						>
							Markdown
						</button>
						<button
							type="button"
							class="seg-btn"
							aria-pressed={store.exportFmt === 'json'}
							onclick={() => {
								store.exportFmt = 'json';
							}}
						>
							JSON
						</button>
					</div>
					<pre class="export-pre">{store.exportContent()}</pre>
					<div style="display:flex;flex-wrap:wrap;gap:8px">
						<button
							type="button"
							class="soft-cta"
							style="flex:1;background:#166b5b;color:#ffffff"
							onclick={() => store.copyExport()}
						>
							<span>{store.copiedMsg || '클립보드 복사'}</span>
						</button>
						<button
							type="button"
							class="collab-btn"
							style="flex:1;justify-content:center;min-height:44px"
							onclick={() => store.downloadExport()}
						>
							파일 다운로드
						</button>
					</div>
					<button
						type="button"
						class="collab-btn"
						style="justify-content:center;min-height:44px;border-color:#166b5b;color:#166b5b"
						onclick={() => store.sendToDeveloper()}
					>
						개발자에게 바로 전달 (Issue 형식 복사 · 전송 기록)
					</button>
					<button
						type="button"
						class="collab-btn"
						style="justify-content:center;color:#9e2121"
						onclick={() => store.clearFeedbacks()}
					>
						피드백 목록 비우기
					</button>
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.modal-overlay {
		position: fixed;
		inset: 0;
		background: rgba(16, 18, 20, 0.5);
		z-index: 2147483500;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	.modal-card {
		width: 100%;
		max-width: 460px;
		max-height: 86vh;
		overflow-y: auto;
		background: #ffffff;
		color: #191f28;
		border-radius: 24px;
		padding: 16px;
		box-shadow: 0 20px 56px rgba(0, 0, 0, 0.25);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12px;
	}
	.collab-btn {
		position: relative;
		height: 34px;
		padding: 0 10px;
		border: 1px solid #e5e8eb;
		border-radius: 8px;
		background: #ffffff;
		color: #191f28;
		font-size: 0.75rem;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		white-space: nowrap;
	}
	.collab-btn:hover {
		background: #f5f6f8;
	}
	.fb-textarea {
		width: 100%;
		min-height: 92px;
		padding: 12px;
		border: 1px solid #d8dee6;
		border-radius: 8px;
		background: #f7f8fa;
		color: #191f28;
		font-size: 0.9375rem;
		line-height: 1.5;
		resize: vertical;
	}
	.fb-tag-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.fb-tag-btn {
		min-width: 44px;
		min-height: 44px;
		padding: 4px 12px;
		border: 1px solid #e5e8eb;
		border-radius: 999px;
		background: #ffffff;
		color: #4e5968;
		font-size: 0.8125rem;
		font-weight: 700;
		cursor: pointer;
	}
	.fb-tag-btn[aria-pressed="true"] {
		background: #e6f2ef;
		border-color: #166b5b;
		color: #166b5b;
	}
	.seg-control {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding: 4px;
		border-radius: 12px;
		gap: 4px;
	}
	.seg-btn {
		min-width: 44px;
		min-height: 44px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: #4e5968;
		font-size: 0.875rem;
		cursor: pointer;
	}
	.seg-btn[aria-pressed="true"] {
		background: #ffffff;
		color: #191f28;
		font-weight: 700;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
	}
	.export-pre {
		margin: 0;
		padding: 12px;
		border-radius: 8px;
		background: #f5f6f8;
		color: #191f28;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 0.75rem;
		line-height: 1.5;
		max-height: 220px;
		overflow: auto;
		white-space: pre-wrap;
		word-break: break-word;
	}
</style>
