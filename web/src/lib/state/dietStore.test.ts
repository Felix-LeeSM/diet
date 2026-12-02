import { describe, expect, it } from 'vitest';
import { DietStore } from './dietStore.svelte';

describe('DietStore 인증 · 초대 · 수단 보호 규칙', () => {
	it('초대 없이 미연결 소셜 계정으로 로그인 시도하면 거부한다', () => {
		const store = new DietStore();
		store.selectSwitcher('role', 'R5');
		expect(store.oauth.kakao).toBe('');
		const ok = store.completeAuthLogin('kakao');
		expect(ok).toBe(false);
		expect(store.authView).toBe('login');
		expect(store.authNotice).toContain('초대 링크');
	});

	it('초대 수락 후 연결한 수단으로 가입 완료되며, 추가 연결과 마지막 수단 보호가 동작한다', () => {
		const store = new DietStore();
		store.openInvitePreview('정민우', 'trainer', false);
		store.acceptInviteNew('kakao');
		expect(store.authView).toBe('app');
		expect(store.displayName).toBe('정민우');
		expect(store.totalAuthMethods()).toBe(1);

		// 마지막 남은 Kakao 연결은 해제할 수 없다
		store.toggleOauthLink('kakao');
		expect(store.oauth.kakao).not.toBe('');

		// 패스키를 추가하면 Kakao 해제가 가능해진다
		store.newPasskeyLabel = 'MacBook Touch ID';
		store.addPasskey();
		expect(store.totalAuthMethods()).toBe(2);
		store.toggleOauthLink('kakao');
		expect(store.oauth.kakao).toBe('');
		expect(store.totalAuthMethods()).toBe(1);

		// 남은 패스키 1개는 삭제할 수 없다
		const pkId = store.passkeys[0]?.id ?? '';
		store.removePasskey(pkId);
		expect(store.passkeys).toHaveLength(1);
	});
});
