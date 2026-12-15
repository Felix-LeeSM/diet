import { describe, expect, it } from 'vitest';
import { itemNutrition } from '../domain/meals';
import type { MealEditDraft, MealItem, ToastSample } from '../domain/types';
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

describe('DietStore 알림 연속 도착 규칙', () => {
	const ok1: ToastSample = {
		kind: 'ok',
		title: '아침 분석 완료',
		body: '',
		cta: '열기',
		target: 'detail'
	};
	const info: ToastSample = {
		kind: 'info',
		title: '새 댓글',
		body: '',
		cta: '보기',
		target: 'detail'
	};
	const err: ToastSample = {
		kind: 'error',
		title: '분석 실패',
		body: '',
		cta: '확인',
		target: 'today'
	};
	const ok2: ToastSample = {
		kind: 'ok',
		title: '점심 분석 완료',
		body: '',
		cta: '열기',
		target: 'detail'
	};

	it('ok→info→error→ok 이면 오류를 붙잡고 나머지는 +N 으로 세며, 가장 최근 알림만 읽어 준다', () => {
		const store = new DietStore();

		store.showCustomToast(ok1);
		expect([store.activeToast.title, store.toastMore, store.toastCtaLabel()]).toEqual([
			'아침 분석 완료',
			0,
			'열기'
		]);

		store.showCustomToast(info);
		expect([store.activeToast.title, store.toastMore, store.toastCtaLabel()]).toEqual([
			'새 댓글',
			1,
			'알림함'
		]);

		store.showCustomToast(err);
		expect([store.activeToast.title, store.toastMore]).toEqual(['분석 실패', 2]);

		// 오류가 떠 있을 때 온 일반 알림은 오류를 덮지 않고 개수만 늘린다
		store.showCustomToast(ok2);
		expect([store.activeToast.title, store.toastMore, store.toastNewest.title]).toEqual([
			'분석 실패',
			3,
			'점심 분석 완료'
		]);
	});

	it('묶음에서 버튼을 누르면 알림함을 열고, 닫으면 개수가 지워진다', () => {
		const store = new DietStore();
		store.showCustomToast(ok1);
		store.showCustomToast(info);

		store.actOnToast();
		expect([store.subView, store.toastVisible, store.toastMore]).toEqual(['alerts', false, 0]);

		store.showCustomToast(ok1);
		store.showCustomToast(info);
		store.dismissToast();
		store.showCustomToast(ok2);
		expect([store.activeToast.title, store.toastMore, store.toastCtaLabel()]).toEqual([
			'점심 분석 완료',
			0,
			'열기'
		]);
	});
});

describe('DietStore 식사 상세 수정 초안 저장', () => {
	const draft: MealEditDraft = {
		foodTags: ['밥'],
		placeUser: '포장',
		alcoholUser: true,
		items: [{ id: 'salmon', grams: 100, kcal: null }],
		added: []
	};

	it('분석이 끝난 식사는 장소·음주·태그·음식 양을 함께 반영한다 (연어 2.08kcal/g × 100g = 208)', () => {
		const store = new DietStore();
		store.openMealDetail('breakfast');

		expect(store.saveMealEdit(draft, 'all')).toBe(true);

		const meal = store.activeDetailMeal();
		expect([meal.placeUser, meal.alcoholUser, meal.foodTags]).toEqual(['포장', true, ['밥']]);
		expect(store.items.find((item) => item.id === 'salmon')?.g).toBe(100);
		expect(itemNutrition(store.items[0] as MealItem).kcal).toBe(208);
	});

	it('분석 대기 중에는 장소·음주만 반영하고 음식 목록과 태그는 그대로 둔다', () => {
		const store = new DietStore();
		store.openMealDetail('breakfast');
		store.setMealStatus('breakfast', 'queued');

		expect(store.foodEditBlockReason()).toBe('분석이 끝나면 고칠 수 있어요');
		store.saveMealEdit(draft, 'all');

		const meal = store.activeDetailMeal();
		expect([meal.placeUser, meal.alcoholUser]).toEqual(['포장', true]);
		expect(meal.foodTags).toEqual(['밥', '생선/해산물', '채소/나물']);
		expect(store.items.find((item) => item.id === 'salmon')?.g).toBe(150);
	});

	it('트레이너는 저장할 수 없고 실패한 식사의 설명 수정도 회원만 한다', () => {
		const store = new DietStore();
		store.setRole('trainer', false);
		store.openMealDetail('breakfast');

		expect(store.saveMealEdit(draft, 'all')).toBe(false);
		expect(store.activeDetailMeal().placeUser).not.toBe('포장');
		expect(store.reanalyzeWithDescription('김밥 한 줄')).toBe(false);
	});
});

describe('DietStore admin 분석 모델 바꾸기', () => {
	it('단가표에 있는 모델만 받고, 바꾸면 다음 분석부터 적용된다고 알린다', () => {
		const store = new DietStore();
		store.setRole('admin', false);

		expect(store.setAnalysisModel('gemini-9-ultra')).toBe(false);
		expect(store.analysisModel).toBe('gemini-3.8-flash');

		expect(store.setAnalysisModel('gemini-3.8-flash-lite')).toBe(true);
		expect([store.analysisModel, store.modelNotice]).toEqual([
			'gemini-3.8-flash-lite',
			'다음 분석부터 gemini-3.8-flash-lite 적용'
		]);
	});
});

describe('DietStore 기본 선택 식사', () => {
	it('처음 열면 가장 늦게 기록한 식사, 날짜를 바꾸면 그날의 가장 늦은 식사, 올리면 올린 식사를 고른다', () => {
		// Given 오늘(d17): 아침 08:30 분석 완료, 점심 12:40 확인 필요, 저녁 19:15 계산 중, 간식 없음
		const store = new DietStore();
		expect(store.focusedMeal().key).toBe('dinner');

		// When 아침을 고른 뒤 11월 28일(d13: 저녁 19:15 분석 실패가 가장 늦음)로 옮기면
		store.p1Focus = 'breakfast';
		store.selectDay('d13');
		expect(store.focusedMeal().key).toBe('dinner');

		// When 오늘로 돌아와 빈 간식을 설명만으로 올리면 간식을 고른다
		store.selectDay('d17');
		store.openUploadFor('snack');
		store.uploadDraft = '바나나 1개';
		store.submitUpload('queued');
		expect(store.focusedMeal().key).toBe('snack');
	});
});
