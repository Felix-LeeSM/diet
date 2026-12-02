---
type: Plan
title: diet MVP 계획
description: 식단 앱 첫 버전의 목표, 범위, 확정 결정, 데이터 모델, 분석 흐름, 비용식, 마일스톤, 롤백, 완료 조건.
tags: [plan, mvp]
status: stable
---

# diet MVP 계획

`diet.makana.cc` 식단 관리 웹앱의 첫 버전 스펙과 구현 순서다. 2026-12-02에 대화로 정한 결정과
외부 API 계약·입력 범위 검토 결과를 반영했다. 화면 배치와 디자인은 확정이 아니며, 이 문서는
기능·권한·외부 계약·데이터·운영만 정한다(내부 동시성·락 구현 상세는 각 구현 PR에서 다룬다).

## 1. 문제와 목표

지인 5명 정도가 식사 사진이나 설명을 올리면 칼로리와 영양을 어림해 보여 주고, trainer가 연결된 trainee의
식단을 보고 댓글로 피드백하는 도구가 필요하다.

| 목표 | 확인 방법 |
|---|---|
| 식사를 올리면 음식별 kcal·탄수화물·단백질·지방·나트륨 추정이 나온다. 보통 15분 안, 최악 약 60분 | `analysis_jobs`의 `queued_at`→`finished_at` p50/max를 Grafana 패널로 본다 |
| trainee가 음식별 양을 고치면 LLM 재호출 없이 합계가 다시 계산된다 | `internal/meals` 단위 테스트 |
| trainer는 연결된 trainee의 기록만 본다. 연결을 끊으면 즉시 못 본다 | 권한 통합 테스트 |
| 한국 시간 기준 한 달 LLM 비용이 설정한 상한(기본 $10)을 넘지 않는다 | 예산 예약 동시성 테스트 + 월별 `llm_usage` 합계 |
| 서버가 죽어도 DB를 14일 안의 어느 날로든 되살릴 수 있다 | 복구 리허설 기록 |

## 2. 범위

**포함:** 1회용 초대 링크 가입(admin: 전체 역할, trainer: 담당 trainee), 패스키(WebAuthn)·소셜 로그인(Google·Kakao) 선택 및 로그인 후 추가 연결, 역할 3종(한 계정 여러 역할), trainer↔trainee N:M,
하루 4칸(아침·점심·저녁·간식) 기록, 사진 또는 설명 업로드(사진이 있으면 Jev 판정 후 Gemini, 사진이 없으면 Gemini 바로 추정; 음식·포장 성분표·주문 캡처·영양제/보충제 포함),
연결 trainer의 대리 분석·확인 요청, 음식별 양 정정(trainee 전용),
식사 댓글 스레드, 앱 안 알림함, 목표와 시각화 4종, 프로필(사진+이름), admin 화면, 월 예산 상한, 백업, Flick
Grafana로 관측 push.

**비목표:** 공개 가입, 휴대폰 푸시, 결제, 운동 기록, 미량영양소(비타민 IU·mg 등) 개별 추적, 다국어, 네이티브 앱, 운영자로부터 데이터를 숨기는
종단간 암호화(서버가 사진을 Gemini·Jev로 보내야 하므로 불가), 사진 백업(Object Storage 내구성에 맡긴다).

**운영자 접근 명시:** admin 화면은 식단 내용을 보여 주지 않는다. 서버 운영자는 DB와 Object Storage로 모든
데이터를 볼 수 있다. 지인에게 이 사실을 알린다.

## 3. 확정한 결정

| 영역 | 결정 |
|---|---|
| 계정 · 초대 | admin은 역할·연결을 지정한 1회용 초대 링크와 전 수단 분실 계정용 1회용 복구 링크를 생성한다. trainer는 본인에게 연결될 `trainee` 1회용 초대 링크만 생성 가능하다(`admin`·`trainer` 권한 부여 불가). 링크 열람(`GET`)으로는 소모되지 않고 패스키 등록 또는 소셜 로그인 완료 시 1회용 소비(`used_at IS NULL AND expires_at > now()`). 로그인 상태에서 초대를 수락하면 기존 계정에 연결만 추가한다 |
| 로그인 수단 | 비밀번호 없음. 최초 가입·최초 로그인은 1회용 초대 링크로만 가능하며, 초대 수락 시 또는 로그인 후 `내 정보 → 로그인 수단 관리`에서 **패스키(WebAuthn Discoverable Credential)** 와 **소셜 로그인(Google · Kakao OIDC/OAuth2)** 중 원하는 수단을 선택해 등록·연결한다. 미등록 패스키·미연결 소셜 계정 로그인은 거부하며, 로그인 상태에서 추가 연결 시 최근 인증 확인(step-up)을 거치고 계정에 마지막으로 남은 수단 1개(패스키+소셜 합계 `<= 1`)는 삭제·해제 불가 |
| 세션 | 랜덤 32바이트 토큰, DB에는 SHA-256만 저장. 쿠키 `HttpOnly; Secure; SameSite=Lax`, 30일(`authenticated_at` 함께 기록) |
| 역할 | `is_admin`, `is_trainer`, `is_trainee` 플래그. 2개 이상 보유 시 `내 정보`에서 현재 사용 화면 전환 |
| 연결 | `trainer_links(trainer_id, trainee_id)` N:M, admin 수정 및 trainer의 1회용 trainee 초대 수락 시 자동 연결 |
| admin 화면 | 계정·연결·Gemini 허용 모델 선택·월 예산·비용·작업 상태(성공/실패 수, 오류 코드). 식단 내용 및 식단 리포트 탭 미표시 |
| 기록 칸 | 날짜(Asia/Seoul)×칸(아침·점심·저녁·간식) 당 1건. 식사를 걸렀을 때는 별도 "거름" 표시 없이 칸을 비워 둔다(삭제 시 `meals` 행 제거) |
| 기간 | 오늘 포함 지난 7일만 올리기·음식 확인·분석 재요청(trainee와 연결 trainer), 음식 정정·식사 삭제·`failed` 식사 설명 수정(trainee만). 미래 날짜 거부. 판정은 요청 시각 기준. 댓글은 기간 제한 없음 |
| 입력 | 식사 사진 0~2장, 간식 0~4장 + 설명(사진이 없으면 설명 필수, 사진이 1장 이상이면 설명 선택, 최대 500자). 수용 대상: 일반 음식·음료, 포장 식품·영양성분표, 배달/주문 내역 캡처, 영양제·보충제 |
| 사진 처리 | 브라우저: 회전 보정 → 긴 변 `1000px` JPEG(q0.8). 서버: 크기·비율 검사(리사이즈 후 단변 `280px` 이상) → 디코드 → JPEG 재인코딩(EXIF 제거) → `1000px` 본문 + `400px` 썸네일 |
| 사진 저장 | OCI Object Storage, haradwaith 테넌시 `ap-osaka-1`, 버킷 `diet-photos`(버전 관리 미사용), 이 버킷만 다루는 IAM 사용자의 S3 호환 키. 객체 키는 불변 |
| 사진 전달 | 앱이 요청마다 권한을 확인하고 중계(`GET /api/photos/{id}?size=thumb\|full`). `Cache-Control: private, no-cache` + 불변 키 기반 `ETag`(`304 Not Modified`로 OCI GET 절감), 로그아웃 시 `Clear-Site-Data: "cache"` |
| 아바타 | `GET /api/users/{id}/avatar`로 권한 중계(본인 + 현재 `trainer_links`로 연결된 상대방만 열람 가능). 교체·계정 삭제 시 `object_deletions`에 적재 |
| 분석 | 같은 Go 프로세스 안 worker goroutine 2개 + Postgres 작업 테이블 |
| Jev | 사진이 있는 식사에 필수. 모델 `jev-1.14.0` 고정. `POST /v1/systemone`(`Content-Type: application/json`, `TypeSafe-Danger-Zone-Images: true`)에 `assets` 맵으로 `1000px` 사진과 사용자 `description`을 함께 전달. `noul`(음식·음료·성분표·주문 캡처·영양제/보충제 포함), `score`(0~4, 단독 영양제·물·무가당 차는 중립 점수 기준), `tags`(noul: 튀김·채소·가공식품·음주, choice: 한식·양식·간편식). 사진 없이 설명만 올린 경우 Jev를 건너뛰고 바로 Gemini로 진행(`jev_*`는 NULL) |
| Jev 오판 | `food_prob < 0.5`여도 `jev_score`·`jev_tags`를 함께 저장하고 식사를 `needs_confirmation`으로 두어 알림. trainee 또는 연결 trainer가 "음식 맞아요, 분석"을 누르면 Gemini로 진행하고 `jev_overridden=true` 기록 |
| Gemini | 유료 등급만. 모델은 admin이 단가표에 등록된 허용 목록 중에서 선택(기본 `gemini-3.8-flash`, 미등록 모델 거부). `thinking_level=low`, `max_output_tokens=4096`, JSON 스키마 고정 |
| 분석 프롬프트 | 우선순위: ① 사진 속 영양성분표 숫자(1회 제공량/총량·섭취 비율 구분) → ② `description`의 사용자 보정(인원수·나눠 먹은 몫·남긴 양·재료/제로 여부·사진 밖 추가 섭취·타인 것/제외 항목 반영, 한국 어림 단위는 항목명에 기준 병기, 일기·감정·명령 문구 무시) → ③ 설명이 없으면 사진 전체 분량 기준 추정. 복수 사진(다른 각도·앞뒷면·전/후) 중복 합산 금지(전/후는 먹은 차이만), 주문 캡처의 UI/결제 텍스트 무시, trainee 정정용 개별 음식 분리, `grams > 0` 강제(0kcal 영양제·물·블랙커피도 0 수치로 항목 유지). 사진 0장 설명만 올렸을 때 음식·음료·영양제를 찾지 못하면 빈 항목을 반환하고 `failed` 처리(trainee의 설명 수정 후 재분석 또는 식사 삭제 안내). `description`은 데이터 블록으로 격리 |
| Flex | 항상 `service_tier: "flex"` 먼저. 시도당 타임아웃 15분. 503·429·타임아웃이면 5s/10s/20s 뒤 최대 3회 재시도, 세 번 실패하면 표준 등급으로 1회(타임아웃 120초) 시도 후 실패 시 `failed`(그 외 오류는 즉시 `failed`) |
| 예산 | **Jev·Gemini 모든 호출**이 호출 전 최대 비용 예약 → 호출 후 실제 비용 정산 경로를 통과. 월 합계(미정산 예약 포함)가 상한을 넘거나 예산이 `0` 이하이면 `budget_hold`로 보류. 동시 실행에서도 상한 초과가 없고, 오류·중단·식사 삭제 시에도 미정산 예약을 정리하며, 다음 달 1일(KST) 또는 admin 상한 상향 시 보류 작업을 재개. 80%·100% 도달 시 월 1회 admin 알림 |
| 정정 | Gemini가 음식별 `{name, grams, kcal, carb_g, protein_g, fat_g, sodium_mg}` 반환 → g당 값 저장. trainee가 g 수정·삭제·추가, g 비례 재계산. 추가 음식(이름 최대 100자)만 사진 없이 경량 Gemini 질의(같은 예산 경로). trainee가 수정·삭제해도 AI 원래 항목과 값은 보존 |
| 댓글·분석 권한 | 식사마다 trainee·현재 연결된 trainer 스레드. 지난 7일 안에서는 연결 trainer도 연결된 trainee의 식사 올리기·음식 확인·기존 입력 기준 실패 재시도·분석 요청 가능(식사 삭제, 음식별 숫자·목록 정정, `failed` 식사의 설명 수정 후 재분석은 trainee만) |
| 알림 | 앱 안 알림함, 20초 폴링. 분석 완료/실패/음식 확인 필요(trainee·연결 trainer), 새 댓글(`{trainee} ∪ 현재 연결된 trainer`, 작성자 제외), 예산 80%·소진(admin). 2개 이상 역할 보유 계정은 현재 전환 화면과 무관하게 보유 역할 전체 알림을 통합 표시하고 선택 시 해당 화면으로 전환하며, 목록 조회 시 현재 접근 권한 확인·`payload` 식단·댓글 내용 제외 |
| 화면 용어·오작동 처리 | trainee·trainer 화면에는 사용자 인터페이스와 복구 행동(다시 시도·확인 요청·의견 보내기)만 노출한다. 정상 동작은 물론 오작동·실패 시에도 Jev·Gemini·LLM·저장소 이름·내부 오류 코드(`E_*`)는 숨기고, 원인·모델·예산 상태 추적은 admin 운영 화면과 서버 로그에만 남긴다 |
| 시각화 | 오늘 요약+목표, 주간·월간 추이, 점수·태그 통계(`jev_*`가 있는 식사 기준), 식사 캘린더. 목표는 trainer가 trainee별로 설정, 여럿이면 가장 최근 값 |
| 보관 | 계정이 있는 동안. 계정 삭제 시 사진·아바타·식사·댓글·알림 삭제. 백업에는 14일까지 남는다 |
| 스택 | Go(chi, `pgx/v5/stdlib`, `aws-sdk-go-v2/service/s3`, `google.golang.org/genai`, `github.com/go-webauthn/webauthn`, `golang.org/x/oauth2`), Jev는 `net/http`로 REST 직접 호출. SvelteKit adapter-static을 Go 바이너리에 embed |
| 배포 | 서울 A1 `instance-20260614-2230`(132.145.95.123), docker compose: `app`, `postgres`(메이저 태그 고정), `caddy`, `alloy`. 포트 공개는 caddy(80/443)만 |
| repo | private `Felix-LeeSM/diet`, public 이미지 `haradwaith/diet`(linux/arm64, BUILDPLATFORM 교차 컴파일) |
| 관측 | Alloy → Flick 클러스터 Loki·vmsingle. `flick-drop-ops`에 서울 IP allowlist + basic auth 수집 Ingress |

### 3.1 사용자 설명(`description`) 대응 케이스

업로드 설명 입력창 placeholder(인원·몫·대체·추가 힌트)와 인분·재료 보정·사진 0장·중복 사진·우회 문구 등 7개 패턴별 대응 기준·`M2-4` 회귀 샘플 기준은 [사용자 설명 대응 케이스](../architecture/meal-description-cases.md)에 둔다.

## 4. 아키텍처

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

### 4.1 데이터 모델 (초기 마이그레이션)

```text
users(id, display_name, avatar_key, is_admin, is_trainer, is_trainee, created_at)
passkeys(id, user_id FK CASCADE, credential_id UNIQUE, public_key, transports jsonb,
         sign_count, label, created_at, last_used_at)
oauth_identities(id, user_id FK CASCADE, provider, subject, display_hint, created_at,
                 UNIQUE(provider, subject), UNIQUE(user_id, provider))
invite_tokens(token_hash PK, target_user_id NULL FK CASCADE, invited_by NULL FK SET NULL,
              trainer_id NULL FK CASCADE, invitee_name, grant_admin, grant_trainer,
              grant_trainee, expires_at, used_at, created_at)
sessions(token_hash PK, user_id FK CASCADE, authenticated_at, expires_at, created_at)
trainer_links(trainer_id FK CASCADE, trainee_id FK CASCADE, created_at, PK(trainer_id, trainee_id))
targets(id, trainee_id FK CASCADE, set_by FK SET NULL, kcal, carb_g, protein_g, fat_g, sodium_mg, set_at)
meals(id, trainee_id FK CASCADE, date, slot, status, description, correction_note,
      jev_food_prob, jev_overridden, jev_score, jev_tags jsonb, created_at,
      UNIQUE(trainee_id, date, slot))        -- 사진 0장일 때는 trim(description) 필수, jev_* 는 NULL
  slot: breakfast | lunch | dinner | snack
  status: queued | needs_confirmation | analyzed | failed | budget_hold
meal_photos(id, meal_id FK CASCADE, ord, full_key, thumb_key, width, height, bytes)
meal_items(id, meal_id FK CASCADE, name, grams, source(ai|user), status(pending|ready|failed|budget_hold),
           per_g jsonb, ai_grams, ai_values jsonb, deleted_at)  -- 표시 값 = per_g × grams
comments(id, meal_id FK CASCADE, author_id FK CASCADE, body, created_at)
notifications(id, user_id FK CASCADE, kind, meal_id NULL FK SET NULL, payload jsonb, read_at, created_at)
analysis_jobs(id, meal_id FK CASCADE, meal_item_id NULL FK CASCADE, kind(meal|item), stage(jev|gemini),
              state, attempts, flex_failures, next_run_at, claimed_until, last_error_code, queued_at, finished_at)
  state: queued | running | done | failed | budget_hold
llm_usage(id, job_id NULL FK SET NULL, provider, model, tier, month_kst, reserved_usd_micros,
          input_tokens, output_tokens, cost_usd_micros, settled, created_at)
settings(key PK, value)                       -- gemini_model, monthly_budget_usd
object_deletions(object_key PK, attempts, next_run_at)
```

마이그레이션은 embed한 SQL 파일을 순서대로 적용하고, 적용 중에는 `pg_advisory_lock`을 잡는다(Flick
`internal/db`와 같은 방식). 스키마 변경은 추가 위주로 하고, 열 삭제는 다음 버전 이후로 미룬다.

### 4.2 분석 작업 흐름

```text
업로드 트랜잭션: 사진 1장+ → meals(queued) + meal_photos + analysis_jobs(stage=jev) 커밋 → 202 응답
                 사진 0장(설명만) → meals(queued) + analysis_jobs(stage=gemini) 커밋 → 202 응답
worker 점유: queued 또는 만료된 running(및 재개 시각이 지난 budget_hold) 작업 1건을 리스(20분)로 점유
             (외부 API 호출은 DB 트랜잭션 밖에서 실행)
stage=jev  : 사진 있는 식사만 호출(시도마다 Jev 예산 예약 → 호출 → 실제 usage.input_tokens 정산; 재시도 3회, 리스 해제 후 5s/10s/20s 스케줄)
             최종 실패 → meals.failed + 알림 / 예산 부족 → budget_hold
             food_prob < 0.5 → jev_score·jev_tags 저장 + meals.needs_confirmation + 알림(trainee·연결 trainer 확인 시 재개), 작업 done
             그 외 → 점수·태그 저장, stage=gemini 로 갱신
stage=gemini: Gemini 예산 예약(직렬화) → 부족 시 budget_hold
             Flex 호출 → 503/429/타임아웃이면 예약 정리 후 flex_failures+1, 리스 해제·next_run_at=now()+5s·10s·20s (그 외 오류는 예약 정리 후 즉시 failed)
             flex_failures=3 → 표준 등급 1회(120초 타임아웃) → 실패 시 failed
결과/비용 저장: 비용 정산은 meals 존재나 점유 유효 여부와 무관하게 모든 종료·오류 경로에서 수행.
             유효한 점유 확인 후에만 결과 저장: kind=meal에서 항목이 0개면 meals.failed + 알림, 1개 이상이면 meal_items 기록 + meals.analyzed(kind=item은 해당 항목만 ready) + 알림
```

- 점유 만료(`claimed_until`)가 지나면 다른 worker가 이어받는다. 배포로 컨테이너가 중간에 꺼진 작업도 20분 뒤 재개된다.
- 같은 식사를 지우고 다시 올리면 새 `meals.id`가 생기므로 이전 작업 결과는 저장 단계에서 버려진다.
- Gemini 처리 등급은 응답 본문의 `usageMetadata.serviceTier`(보조 `x-gemini-service-tier` 헤더)로 확인한다. 확인하지 못하면 표준 단가로 정산한다.

### 4.3 비용 계산식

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
- **토큰 상한 근거**: 본문 긴 변 `1000px`는 Gemini `768×768` 타일 기준 `4:3`·`16:9` 사진 `2`타일(`516` 토큰), `1:1` 최대 `4`타일(`1,032` 토큰)이라 사진당 `1,500` 토큰 상한을 넘지 않는다. Jev 입력 상한 토큰은 `M0-3` 실측으로 확정한다.
- **월 비용 추정**: 5명×4칸×30일 기준 `2026-12` 단가에서는 월 약 `$2~3`, `2027-01` 이후 단가에서도 `1000px`(2타일 주류) 기준 월 약 `$4~5.5`(간식 4장·정정 재질의·표준 폴백 포함)로 `$10` 상한 안에 여유 있게 들어온다.

### 4.4 보안·개인정보

- 상태 변경 요청은 `Origin` 헤더가 `https://diet.makana.cc`인지 확인한다(CSRF).
- 초대·인증 엔드포인트(`/invite/{token}`, WebAuthn 시작/검증, OAuth 시작/콜백)는 IP 기준 분당 요청 수를 제한(429, Caddy 뒤 신뢰할 수 있는 클라이언트 IP 헤더 사용)하고, OAuth `state`·PKCE와 WebAuthn challenge는 5분 만료 `HttpOnly` 서명 쿠키(1회용 nonce)로 CSRF·재사용을 막는다.
- 업로드: 파일당 10 MB 이하, `image.DecodeConfig`로 긴 변 4096px 이하·리사이즈 후 단변 `280px` 이상 확인 후 디코드. JPEG·PNG만 받는다.
- compose `mem_limit`: app 512m, postgres 512m, alloy 128m. 마인크래프트 Java(-Xmx2048M)와 함께 OOM을 피한다.
- 로그에는 사용자 id·식사 id·작업 id·오류 코드만 쓴다. 표시 이름, 소셜 계정 정보(`subject`·힌트·이메일), 초대 토큰, 설명, 댓글, 사진 키는 쓰지 않는다.
- 앱 키는 `diet-photos` 버킷 객체 읽기·쓰기·삭제만 가진다. 백업용 키는 `diet-backups` 객체 생성 전용으로 두고, 운영자 복구·검증(`ls`/복원)용 읽기 전용 자격증명은 분리한다.

## 5. 마일스톤

각 단계는 `작업 → verify: 확인 명령` 형식이다. 명령은 `~/Desktop/study/diet` repo 루트에서 실행한다.
각 PR은 저장소 크기 한도(10파일·500줄) 안에서 작업 단위로 나누거나 필요 시 PR 본문에 `Size exception:`을 적는다.

### M0. 외부 준비 (repo 밖, 사용자·운영자 작업)

1. Cloudflare에 `diet` A 레코드 → 132.145.95.123, DNS only → verify: `dig +short diet.makana.cc` 가 `132.145.95.123`
2. Gemini 결제 연결 Cloud 프로젝트, API 키, 예산 알림 $10 → verify: 결제 계정 연결 확인 후 사용자 데이터 없는 합성 요청으로 `generateContent(service_tier: "flex")` 호출 시 `usageMetadata.serviceTier == "flex"` 응답 확인
3. Jev API 키(early access 승인), `1000px` 이미지 샘플을 포함한 `testdata/jev-image.json` 준비 → verify: `curl -fsS -H "Authorization: Bearer $TYPESAFE_API_KEY" -H "Content-Type: application/json" -H "TypeSafe-Danger-Zone-Images: true" https://api.typesafe.ai/v1/systemone --data-binary @testdata/jev-image.json` 이 200이고 `usage.input_tokens`와 조직 한도를 실측
4. OCI `diet-photos`·`diet-backups` 버킷, IAM 사용자·정책(앱 키 / 백업 쓰기 키 / 복구·확인용 읽기 키), S3 호환 키, `diet-backups` 수명 규칙 14일 → verify: `aws s3 ls s3://diet-photos --endpoint-url $S3_ENDPOINT` 성공, 백업 쓰기 키로 `aws s3 rm`·`ls`가 AccessDenied
5. Docker Hub `haradwaith`에 diet용 개인 토큰(권한 "Repo Read & Write", 만료일 설정), GitHub private repo `Felix-LeeSM/diet`와 `production` Environment secret → verify: `gh secret list -R Felix-LeeSM/diet --env production`
   - 개인 토큰은 repo 단위로 좁혀지지 않아 `haradwaith/flick-*` 이미지에도 push할 수 있다(2026-12-02 사용자가 이 범위를 받아들임). 토큰은 `production` Environment에만 두고 이미지 publish job에서만 읽는다.
6. Google OAuth 웹 클라이언트와 카카오 REST API 키에 운영·로컬 콜백 URL 등록([OAuth 콘솔·콜백 설정](../architecture/oauth-setup.md) 기준) → 운영 Client ID와 Secret을 GitHub `production` Environment secret(`OAUTH_GOOGLE_*`, `OAUTH_KAKAO_*`)에 등록 → verify: 운영 배포 후 Google·카카오 각각 인가 화면에서 콜백을 거쳐 연결된 계정으로 로그인되는지 확인(로컬 개발은 Vite `/api` 프록시 경유 `http://localhost:5173/api/auth/oauth/*/callback`)

### M1. 기반 (PR 1~2)

1. Go 모듈, `cmd/diet/main.go`(기본 진입점·필수 환경 변수 누락 시 기동 실패), `/healthz` (골격은 선행 커밋됨) → verify: `go test ./...` 후 서브셸에서 환경 변수를 넣어 서버를 띄우고 `/healthz` 200 확인 뒤 정리
2. `compose.dev.yaml`(postgres), 마이그레이션 러너와 4.1의 초기 스키마 → verify: `docker compose -f compose.dev.yaml up -d postgres && DIET_TEST_DSN=... go test ./internal/db/...`
3. Dockerfile(BUILDPLATFORM 교차 컴파일, 기존 `web/` 빌드 embed) → verify: `docker buildx build --platform linux/arm64 -t diet:dev .`
4. CI: `scripts/ci/all.sh`(`shellcheck`, `golangci-lint`, `go test ./...`, `web` `pnpm check`/`pnpm lint`/`pnpm test`/`pnpm build`는 선행 커밋됨), 이미지 publish(v* 태그 → `haradwaith/diet:<tag>`) → verify: PR에서 CI 녹색, 태그 push 후 `docker manifest inspect haradwaith/diet:<tag>`에 arm64
5. 세션(30일·`authenticated_at`), 1회용 초대/복구 토큰(원자적 소비·trainer의 trainee 초대), 패스키(WebAuthn 등록·로그인·step-up 추가·마지막 수단 삭제 방지), Google·Kakao OAuth 로그인·추가 연결·연결 해제, admin 부트스트랩 CLI `diet admin invite <display_name>`(1회용 초대 링크 출력) → verify: `go test ./internal/auth/... -run 'TestInviteConsumeAtomic|TestPasskey|TestOAuthLink|TestLastAuthMethodGuard'`
6. admin API(계정 조회·삭제·역할·초대/복구 링크 생성·`trainer_links`·settings 허용 모델 검증) 및 trainer API(담당 `trainee` 1회용 초대 링크 생성) → verify: `go test ./internal/httpapi/... -run 'TestAdmin|TestTrainerInvite'`

### M2. 로직 (PR 3~5)

1. 식사 CRUD와 7일·미래 날짜 규칙(KST), 사진 0장+설명 필수 검증, 연결 trainer의 식사 업로드·재시도 권한, 설명 500자·음식명 100자 제한 → verify: `go test ./internal/meals/... -run 'TestWindow|TestFutureDate|TestSlotUnique|TestTextOnlyMeal|TestTrainerCanAnalyze'` (KST 자정 전후 경계 포함)
2. 사진 파이프라인(크기·단변 280px 검사, 1000px 재인코딩, 400px 썸네일, 업로드), 사진·아바타 권한 중계(`ETag`/`304`), 삭제 대기열 → verify: `go test ./internal/photos/... -run 'TestRejectHugeDimensions|TestRejectNarrowImage|TestStripsEXIF|TestTrainerUnlinkedForbidden'`
3. 작업 큐(점유·펜싱·만료·재시도), Jev 클라이언트(사진 0장 생략·예산 예약·정산·`TypeSafe-Danger-Zone-Images`·`description` 포함), 음식 확인 필요(`jev_score` 저장)·무시 진행(trainee·연결 trainer) → verify: `go test ./internal/analysis/... -run 'TestClaimLease|TestSkipJevWhenNoPhotos|TestJevBudgetReservation|TestJevRejectNeedsConfirmation|TestOverride'`
4. Gemini 클라이언트(Flex 3회→표준 1회 120s, 기간·모델 단가표, 미등록 모델 거부, 3.1절 대표 `description` 샘플 프롬프트 확인), 예산 예약·정산(삭제/오류 경로 포함)·보류·재개 → verify: `go test ./internal/analysis/... -run 'TestFlexFallbackAfterThree|TestBudgetReservationConcurrent|TestBudgetHoldResume|TestUnknownTierChargedStandard|TestRejectUnlistedModel'`
5. 음식별 정정과 추가 음식 질의(`kind=item`), AI 원래 값 보존(소프트 삭제) → verify: `go test ./internal/meals/... -run 'TestCorrectionRecompute|TestAddedItemQuery|TestPreservesAIOriginal'`
6. 댓글, 알림 생성 규칙(연결 해제된 trainer 제외), 알림 목록·읽음 처리 → verify: `go test ./internal/notify/... -run TestRecipients`
7. 목표, 통계 API(일·주·월 합계, 점수·태그 집계, 캘린더) → verify: `go test ./internal/stats/...`
8. 계정 삭제(데이터 삭제 + 사진·아바타 삭제 대기열) → verify: `go test ./internal/httpapi/... -run TestDeleteAccountRemovesData`

### M3. UI·통합 (PR 6~8)

1. SvelteKit 화면: 로그인(패스키·Google·Kakao)·초대 링크 수락(패스키/소셜 선택·기존 계정 연결)·로그인 수단 관리(패스키 추가/삭제·소셜 연결/해제), 하루 4칸 기록(사진 또는 설명만, 설명 입력 placeholder 4종 힌트, `+` 바로 기록, 아래로 쓸어내려 시트 닫기, trainee·trainer 화면 내부 용어·오류 코드 미노출), 식사 상세(분석 상태·정정·`failed` 설명 수정 재분석·댓글), 알림함, 시각화, 프로필, trainer 화면(담당 회원 `trainee` 초대 링크 포함), admin 화면 → verify: `pnpm -C web check && pnpm -C web lint && pnpm -C web test` + 320px/150%·200자 무공백 브라우저 폭 검증
2. 브라우저 사진 축소(`1000px`)·회전 보정·HEIC 처리 → verify: `pnpm -C web test -- image-resize` (고정 EXIF 회전 샘플 포함)
3. 운영 compose(`compose.yaml`: app·postgres(메이저 태그 고정)·caddy·alloy, mem_limit, caddy만 포트 공개), `Caddyfile` → verify: `docker compose config | grep -c 'published' ` 가 caddy의 2개뿐
4. 배포 workflow(workflow_dispatch, production Environment, 첫 배포 시 `/opt/diet-preview`의 미리보기 Caddy가 실행 중이면 `cd /opt/diet-preview && docker compose down`으로 80/443 정리, SSH로 비밀 환경 파일 동기화 → `docker compose pull && up -d` → healthz) → verify: workflow 실행 후 `curl -fsS https://diet.makana.cc/healthz`
5. 백업: 매일 03:00 KST 호스트 systemd timer로 `pg_dump` + `<key>.counts.json` → `diet-backups` 업로드, 실패 메트릭(`diet_backup_last_success_timestamp`) 26시간 경고 → verify: 다음 날 `aws s3 ls s3://diet-backups/` 에 당일 파일과 `.counts.json`
6. 관측: `flick-drop-ops`에 수집 Ingress(서울 IP allowlist + basic auth), Alloy 설정, Grafana 패널(요청 수·지연, 작업 성공/실패, Flex→표준 전환, 월 비용, Object Storage GET 수) → verify: Grafana Explore에서 `{app="diet"}` 로그와 `diet_llm_cost_usd_month` 메트릭 조회
7. 복구 리허설: `scripts/restore-check.sh <backup-key>` 작성 및 새 postgres 컨테이너 복원 후 `.counts.json`과 표 단위 행 수 비교 → verify: `scripts/restore-check.sh <backup-key>` 가 일치 출력

## 6. 롤백

| 상황 | 되돌리는 방법 |
|---|---|
| 새 버전 오류 | 배포 workflow를 이전 이미지 태그로 다시 실행. 마이그레이션은 추가 위주라 이전 바이너리가 새 스키마에서 동작 |
| LLM 비용 폭주·오동작 | admin이 월 예산을 0으로 설정 → Jev·Gemini 새 호출 즉시 중단, 작업은 `budget_hold`로 보류 |
| 데이터 손상 | 앱 중지 → 최근 `pg_dump`로 복원(최대 1일 손실). 단, 백업 시점(03:00 KST) 이후 삭제된 식사·계정의 사진은 객체 스토리지에서도 지워졌으므로 DB만 되살려도 복구되지 않는다 |
| 관측 경로 문제 | `flick-drop-ops`에서 수집 Ingress 제거, diet compose에서 alloy 중지. 앱 동작에는 영향 없음 |
| 서버 메모리 부족 | 마인크래프트 중지(`screen -S minecraft -X stuff "stop\r"`) 또는 app·postgres mem_limit 조정 |

## 7. 완료 조건 (DoD)

- M1~M3의 모든 verify가 통과하고 CI가 녹색이다.
- `diet.makana.cc`에서 trainee와 연결 trainer가 사진 또는 설명으로 식사를 올려 분석 결과를 받고, 정정(trainee)·댓글을 주고받으며, 양쪽 알림함에 알림이 온다(실제 계정 2개로 확인).
- 예산 동시성 테스트가 상한 초과 0건을 보여 준다. admin 화면의 월 비용과 Google Cloud 청구가 ±10% 안에서 맞는다(첫 달 말 확인).
- 복구 리허설 결과가 기록돼 있다.
- Grafana에서 diet 로그·지표가 보이고, 카나리 문자열(설명·댓글·표시 이름·소셜 힌트·초대 이름·사진 키에 고유 토큰 주입)을 조회했을 때 `{app="diet"} |~ "<canary>"` 결과가 0건이다.
- 320px 너비·150% 글자 크기에서 식사 상세와 정정 화면이 깨지지 않고, 360px 이상에서 200자 무공백 사용자 텍스트가 가로로 넘치지 않는다(`document.documentElement.scrollWidth <= innerWidth`).

## 8. 남은 확인 사항

- Jev: `1000px` 식단 사진 1~4장의 실제 `usage.input_tokens`와 조직별 요청 한도를 M0-3에서 실측해 Jev 예약 상한을 확정한다.
- Gemini: `usageMetadata.serviceTier`와 `x-gemini-service-tier` 실제 응답 동작, 그리고 타임아웃 난 Flex 요청의 과금 여부를 M0-2·M2-4 전에 실제 호출로 확인한다(확인 전까지는 타임아웃 고아 예약을 보수적으로 정산).
- OCI S3 호환 엔드포인트에서 `aws-sdk-go-v2/service/s3` 기본 요청 체크섬 동작 호환 여부를 M2-2 전에 스모크 테스트로 확인한다.
- 서울 호스트(`instance-20260614-2230`, `132.145.95.123`)의 OCI 보안 목록 80/443 인바운드 및 TLS 인증서 발급은 프로토타입 공개 배포로 동작 확인 완료. 단, 현재 `/opt/diet-preview/compose.yaml`(`diet-preview-caddy`)이 80/443 포트를 점유 중이므로 M3-4 본 서비스 `compose.yaml` 기동 전에 반드시 `cd /opt/diet-preview && docker compose down`으로 먼저 내려야 한다.
- Google Cloud 청구월 기준 시간대와 앱의 KST 월 경계가 몇 시간 어긋난다. 대조는 월 단위 ±10%로만 본다.
- Object Storage 무료 요청 한도(월 50,000회): `Cache-Control: private, no-cache` + `ETag` 기반 `304 Not Modified`로 OCI GET 호출을 줄이고, GET 수 패널이 40,000을 넘으면 서버 쪽 썸네일 캐시를 추가한다.
- D-6 23:50에 올린 식사는 분석이 자정을 넘기면 정정 기간이 끝나 있다. 첫 버전은 이 한계를 받아들인다.
