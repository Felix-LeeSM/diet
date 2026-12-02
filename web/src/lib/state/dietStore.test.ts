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

describe('DietStore 다중 역할 내비게이션 · 통합 알림', () => {
	it('admin 모드에서는 리포트 탭 전환을 차단하고 운영 화면으로 복귀한다', () => {
		const store = new DietStore();
		store.selectSwitcher('role', 'R4');
		expect(store.role).toBe('admin');

		store.goTab('report');
		expect(store.navTab).toBe('today');

		store.setRole('trainee', true);
		store.goTab('report');
		expect(store.navTab).toBe('report');

		store.setRole('admin', true);
		expect(store.role).toBe('admin');
		expect(store.navTab).toBe('today');

		// admin 모드에서는 식단 토스트 액션에서도 식사 상세로 진입하지 않는다
		store.triggerToast(0);
		store.actOnToast();
		expect(store.subView).toBe('main');
	});

	it('보유하지 않은 역할의 알림은 unreadCount 및 accessibleAlerts에 포함하지 않는다', () => {
		const store = new DietStore();
		store.selectSwitcher('role', 'R1'); // ['trainee']
		expect(store.unreadCount('trainer')).toBe(0);
		expect(store.unreadCount('admin')).toBe(0);
		expect(store.accessibleAlerts('admin')).toHaveLength(0);
	});

	it('다중 역할 계정은 보유 역할 전체 안 읽은 알림을 합산하고 타 역할 알림 열기 시 화면을 전환한다', () => {
		const store = new DietStore();
		store.selectSwitcher('role', 'R2'); // ['trainer', 'trainee']
		store.setRole('trainee', true);

		expect(store.unreadCount('trainee')).toBe(2);
		expect(store.unreadCount('trainer')).toBe(2);
		expect(store.unreadCount()).toBe(4);

		const lsjAlert = store.accessibleAlerts('trainer').find((a) => a.memberId === 'lsj');
		expect(lsjAlert).toBeDefined();
		if (!lsjAlert) {
			return;
		}

		store.openAlert(lsjAlert);
		expect(lsjAlert.read).toBe(true);
		expect(store.role).toBe('trainer');
		expect(store.trainerViewingMember).toBe(true);
		expect(store.activeMember).toBe('lsj');
		expect(store.subView).toBe('main');
		expect(store.unreadCount()).toBe(3);
	});
});
