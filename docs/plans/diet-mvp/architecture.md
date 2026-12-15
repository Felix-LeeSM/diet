---
type: Plan
title: diet MVP 아키텍처
description: 런타임 구성, 저장할 정보, 분석 작업 흐름, 비용 계산식, 보안·개인정보 규칙.
tags: [plan, mvp, architecture]
status: stable
---

# 아키텍처 <a id="architecture"></a>

```text
브라우저 (SvelteKit 정적 SPA)
   │  같은 오리진 /api/*
   ▼
caddy :443 ── app :8080 (Go 단일 바이너리)
                ├─ HTTP API (chi)
                ├─ worker × 2 ── Jev REST ── Gemini(genai, flex→standard)
                ├─ deletion worker ── Object Storage 삭제 재시도
                └─ /metrics (내부 전용)
              postgres :5432 (포트 비공개, 볼륨 diet-pg)
              alloy ── push ──► Flick Loki / vmsingle (수집 Ingress)
OCI Object Storage (오사카): diet-photos(앱 키), diet-backups(백업·복구 키)
```

## 저장할 정보 <a id="data-model"></a>

이 절은 무엇을 저장해야 하는지와 지켜야 할 규칙만 정한다. 테이블·칼럼 설계는 다음 단계인
[M1-2](milestones.md)에서 마이그레이션 SQL과 함께 정하고, 그 SQL과 테스트를 기준으로 삼는다.

- 계정: 표시 이름, 프로필 사진, 역할(admin·trainer·trainee, 한 계정 여러 역할), 로그인 수단(패스키,
  Google·Kakao 연결), 1회용 초대·복구 토큰, 세션과 최근 인증 시각.
- 관계와 목표: trainer와 trainee 연결(N:M), trainer가 정한 trainee별 목표(kcal, 탄수화물, 단백질, 지방)와
  정한 시각.
- 식사: 날짜, 끼니 칸(아침·점심·저녁·간식), 설명, 분석 상태, 사진(본문·썸네일), 음식 항목(이름, 양,
  AI 원래 값, 사용자 수정 값), 장소(사용자 입력, AI 추측), 음주(사용자 입력, AI 추측), 음식 태그,
  음식 판정 결과(음식 확률, 사용자가 판정을 무시하고 진행했는지).
- 소통: 식사 댓글, 앱 안 알림과 읽음 여부.
- 운영: 분석 작업 큐(단계, 시도 횟수, 점유 만료, 마지막 오류 코드), AI 호출 비용(예약액, 실제 토큰, 정산액,
  처리 등급), 설정(허용 Gemini 모델, 월 예산), 사진 삭제 대기열.

지켜야 할 규칙:

- 한 trainee의 같은 날짜·같은 끼니 칸에는 식사가 하나만 있다. 사진이 0장이면 설명이 필수다.
- 사용자가 음식 양을 고치거나 항목을 지워도 AI 원래 값은 보존한다.
- 사진 객체 키는 한번 정하면 바꾸지 않는다.
- 장소와 음주는 사용자 입력과 AI 추측을 따로 저장하고, 화면에는 사용자 입력을 먼저 쓴다.
- 음식 태그는 AI가 붙인 목록과 trainee가 지운 태그를 구분해 남긴다.
- AI 호출마다 비용 예약과 정산 기록을 남긴다(아래 비용 계산식 절).
- 스키마 변경은 추가 위주로 하고 열 삭제는 다음 버전 이후로 미룬다. 마이그레이션은 embed한 SQL 파일을
  순서대로 적용하고 적용 중에는 `pg_advisory_lock`을 잡는다(Flick `internal/db`와 같은 방식).

## 분석 작업 흐름

```text
업로드 트랜잭션: 사진 1장+ → meals(queued) + meal_photos + analysis_jobs(stage=jev) 커밋 → 202 응답
                 사진 0장(설명만) → meals(queued) + analysis_jobs(stage=gemini) 커밋 → 202 응답
worker 점유: queued 또는 만료된 running(및 재개 시각이 지난 budget_hold) 작업 1건을 리스(20분)로 점유
             (외부 API 호출은 DB 트랜잭션 밖에서 실행)
stage=jev  : 사진 있는 식사만 호출(시도마다 Jev 예산 예약 → 호출 → 실제 usage.input_tokens 정산; 재시도 3회, 리스 해제 후 5s/10s/20s 스케줄)
             최종 실패 → meals.failed + 알림 / 예산 부족 → budget_hold
             food_prob < 0.5 → food_prob 저장 + meals.needs_confirmation + 알림(trainee·연결 trainer 확인 시 재개), 작업 done
             그 외 → stage=gemini 로 갱신
stage=gemini: Gemini 예산 예약(직렬화) → 부족 시 budget_hold
             Flex 호출 → 503/429/타임아웃이면 예약 정리 후 flex_failures+1, 리스 해제·next_run_at=now()+5s·10s·20s (그 외 오류는 예약 정리 후 즉시 failed)
             flex_failures=3 → 표준 등급 1회(120초 타임아웃) → 실패 시 failed
결과/비용 저장: 비용 정산은 meals 존재나 점유 유효 여부와 무관하게 모든 종료·오류 경로에서 수행.
             유효한 점유 확인 후에만 결과 저장: kind=meal에서 항목이 0개면 meals.failed + 알림, 1개 이상이면 meal_items 기록 + meals.analyzed(kind=item은 함께 추가한 항목들만 ready) + 알림
```

- 점유 만료(`claimed_until`)가 지나면 다른 worker가 이어받는다. 배포로 컨테이너가 중간에 꺼진 작업도 20분 뒤 재개된다.
- 같은 식사를 지우고 다시 올리면 새 `meals.id`가 생기므로 이전 작업 결과는 저장 단계에서 버려진다.
- Gemini 처리 등급은 응답 본문의 `usageMetadata.serviceTier`(보조 `x-gemini-service-tier` 헤더)로 확인한다. 확인하지 못하면 표준 단가로 정산한다.

## 비용 계산식

```text
Jev 예약액    = Jev 입력 상한 × $0.042/Mtok (출력 $0)
Jev 정산액    = usage.input_tokens × $0.042/Mtok
Gemini 예약액 = 입력 상한 × 등록 모델 표준 입력 단가 + max_output_tokens(4096) × 표준 출력 단가
Gemini 입력 상한 = 1,500 토큰 × 사진 수 + 2,000 토큰(지시·설명)
Gemini 정산액 = 실제 input_tokens × 처리 등급 입력 단가 + 실제 output_tokens(candidates + thoughts) × 처리 등급 출력 단가
월 합계       = Σ(정산액) + Σ(미정산 예약액), month_kst 기준
```

- **모델별 기간 단가표**: 코드에 `effective_from` 날짜를 포함한 허용 모델·단가표를 둔다.
  - `gemini-3.8-flash`: `2026-12-31`까지 표준 `$0.75/$3.75` · Flex `$0.375/$1.875` (1Mtok당), `2027-01-01`부터 표준 `$1.50/$7.50` · Flex `$0.75/$3.75`.
  - admin 설정 API와 예약 로직은 단가표에 등록되지 않은 모델을 거부한다.
- **토큰 상한 근거**: 본문 긴 변 `1000px`는 Gemini `768×768` 타일 기준 `4:3`·`16:9` 사진 `2`타일(`516` 토큰), `1:1` 최대 `4`타일(`1,032` 토큰)이라 사진당 `1,500` 토큰 상한을 넘지 않는다. Jev 입력 상한 토큰은 [M0-3](milestones.md#m0-3) 실측으로 확정한다.
- **월 비용 추정**: 5명×4칸×30일 기준 `2026-12` 단가에서는 월 약 `$2~3`, `2027-01` 이후 단가에서도 `1000px`(2타일 주류) 기준 월 약 `$4~5.5`(간식 4장·정정 재질의·표준 폴백 포함)로 `$10` 상한 안에 여유 있게 들어온다.

## 보안·개인정보 <a id="security-privacy"></a>

- 상태 변경 요청은 `Origin` 헤더가 `https://diet.makana.cc`인지 확인한다(CSRF).
- 초대·인증 엔드포인트(`/invite/{token}`, WebAuthn 시작/검증, OAuth 시작/콜백)는 IP 기준 분당 요청 수를 제한(429, Caddy 뒤 신뢰할 수 있는 클라이언트 IP 헤더 사용)하고, OAuth `state`·PKCE와 WebAuthn challenge는 5분 만료 `HttpOnly` 서명 쿠키(1회용 nonce)로 CSRF·재사용을 막는다.
- 업로드: 파일당 10 MB 이하, `image.DecodeConfig`로 긴 변 4096px 이하·리사이즈 후 단변 `280px` 이상 확인 후 디코드. JPEG·PNG만 받는다.
- compose `mem_limit`: app 512m, postgres 512m, alloy 128m. 마인크래프트 Java(-Xmx2048M)와 함께 OOM을 피한다.
- 로그에는 사용자 id·식사 id·작업 id·오류 코드만 쓴다. 표시 이름, 소셜 계정 정보(`subject`·힌트·이메일), 초대 토큰, 설명, 댓글, 사진 키는 쓰지 않는다.
- 앱 키는 `diet-photos` 버킷 객체 읽기·쓰기·삭제만 가진다. 백업용 키는 `diet-backups` 객체 생성 전용으로 두고, 운영자 복구·검증(`ls`/복원)용 읽기 전용 자격증명은 분리한다.
