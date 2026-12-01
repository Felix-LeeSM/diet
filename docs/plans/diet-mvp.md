---
type: Plan
title: diet MVP 계획
description: 식단 앱 첫 버전의 목표, 범위, 확정 결정, 데이터 모델, 분석 흐름, 비용식, 마일스톤, 롤백, 완료 조건.
tags: [plan, mvp]
status: stable
---

# diet MVP 계획

`diet.makana.cc` 식단 관리 웹앱의 첫 버전 스펙과 구현 순서다. 2026-12-02에 대화로 정한 결정과
독립 리뷰 결과를 반영했다. 화면 배치와 디자인은 확정이 아니며, 이 문서는 기능·권한·데이터·운영만 정한다.

## 1. 문제와 목표

지인 5명 정도가 끼니 사진과 설명을 올리면 칼로리와 영양을 어림해 보여 주고, trainer가 연결된 trainee의
식단을 보고 댓글로 피드백하는 도구가 필요하다.

| 목표 | 확인 방법 |
|---|---|
| 끼니를 올리면 음식별 kcal·탄수화물·단백질·지방·나트륨 추정이 나온다. 보통 15분 안, 최악 약 60분 | `analysis_jobs`의 `queued_at`→`finished_at` p50/max를 Grafana 패널로 본다 |
| trainee가 음식별 양을 고치면 LLM 재호출 없이 합계가 다시 계산된다 | `internal/meals` 단위 테스트 |
| trainer는 연결된 trainee의 기록만 본다. 연결을 끊으면 즉시 못 본다 | 권한 통합 테스트 |
| 한국 시간 기준 한 달 LLM 비용이 설정한 상한(기본 $10)을 넘지 않는다 | 예산 예약 동시성 테스트 + 월별 `llm_usage` 합계 |
| 서버가 죽어도 DB를 14일 안의 어느 날로든 되살릴 수 있다 | 복구 리허설 기록 |

## 2. 범위

**포함:** admin이 만드는 계정, 아이디+비밀번호 로그인, 역할 3종(한 계정 여러 역할), trainer↔trainee N:M,
하루 4칸(아침·점심·저녁·간식) 기록, 사진+설명 업로드, Jev 판정 + Gemini 영양 추정(비동기), 음식별 양 정정,
끼니 댓글 스레드, 앱 안 알림함, 목표와 시각화 4종, 프로필(사진+이름), admin 화면, 월 예산 상한, 백업, Flick
Grafana로 관측 push.

**비목표:** 공개 가입·초대, 휴대폰 푸시, 결제, 운동 기록, 다국어, 네이티브 앱, 운영자로부터 데이터를 숨기는
종단간 암호화(서버가 사진을 Gemini·Jev로 보내야 하므로 불가), 사진 백업(Object Storage 내구성에 맡긴다).

**운영자 접근 명시:** admin 화면은 식단 내용을 보여 주지 않는다. 서버 운영자는 DB와 Object Storage로 모든
데이터를 볼 수 있다. 지인에게 이 사실을 알린다.

## 3. 확정한 결정

| 영역 | 결정 |
|---|---|
| 계정 | admin이 생성, 임시 비밀번호 발급 → 첫 로그인 때 변경. 비밀번호 10자 이상, argon2id 해시 |
| 세션 | 랜덤 32바이트 토큰, DB에는 SHA-256만 저장. 쿠키 `HttpOnly; Secure; SameSite=Lax`, 30일 |
| 역할 | `is_admin`, `is_trainer`, `is_trainee` 플래그. 화면 탭으로 역할 전환 |
| 연결 | `trainer_links(trainer_id, trainee_id)` N:M, admin만 수정 |
| admin 화면 | 계정·연결·Gemini 모델·월 예산·비용·작업 상태(성공/실패 수, 오류 코드). 식단 내용 없음 |
| 기록 칸 | 날짜(Asia/Seoul)×칸(아침·점심·저녁·간식) 당 1건. "거름" 상태 가능 |
| 기간 | 오늘 포함 지난 7일만 올리기·정정·삭제. 미래 날짜 거부. 판정은 요청 시각 기준. 댓글은 기간 제한 없음 |
| 입력 | 끼니 사진 1~2장, 간식 1~4장 + 설명(선택) |
| 사진 처리 | 브라우저: 회전 보정 → 긴 변 1600px JPEG(q0.8). 서버: 크기 검사 → 디코드 → JPEG 재인코딩(EXIF 제거) → 1600px 본문 + 400px 썸네일 |
| 사진 저장 | OCI Object Storage, haradwaith 테넌시 `ap-osaka-1`, 버킷 `diet-photos`, 이 버킷만 다루는 IAM 사용자의 S3 호환 키. 객체 키는 불변 |
| 사진 전달 | 앱이 요청마다 권한을 확인하고 중계(`GET /api/photos/{id}?size=thumb\|full`). `Cache-Control: private, max-age=31536000, immutable` |
| 분석 | 같은 Go 프로세스 안 worker goroutine 2개 + Postgres 작업 테이블 |
| Jev | 필수. 모델 `jev-1.14.0` 고정. 한 번 호출로 음식 여부(noul), 식단 점수(score 0~4), 태그(noul: 튀김·채소·가공식품·음주, choice: 한식·양식·간편식) |
| Jev 오판 | 음식 확률 < 0.5면 끼니를 `needs_confirmation`으로 두고 알림. trainee가 "음식 맞아요, 분석"을 누르면 Gemini로 진행하고 `jev_overridden=true` 기록 |
| Gemini | 유료 등급만. 모델은 admin 설정, 기본 `gemini-3.8-flash`. `thinking_level=low`, `max_output_tokens=4096`, JSON 스키마 고정 |
| Flex | 항상 `service_tier: "flex"` 먼저. 시도당 타임아웃 15분. 503·429·타임아웃이면 5s/10s/20s 뒤 재시도, 세 번 실패하면 표준 등급으로 한 번 |
| 예산 | 호출 전 최대 비용 예약 → 호출 후 실제 비용 정산. 월 합계(예약 포함)가 상한을 넘으면 호출하지 않고 작업을 `budget_hold`로 보류. 다음 달 1일(KST) 또는 admin이 상한을 올리면 재개. $8(상한의 80%)에 admin 경고 |
| 정정 | Gemini가 음식별 `{name, grams, kcal, carb_g, protein_g, fat_g, sodium_mg}` 반환 → g당 값 저장. trainee가 g 수정·삭제·추가, g 비례 재계산. 추가 음식만 Gemini에 이름+양 질의(같은 예산 경로). AI 원래 값 보존 |
| 댓글 | 끼니마다 trainee·연결 trainer 스레드. 숫자 정정은 trainee만 |
| 알림 | 앱 안 알림함, 20초 폴링. 분석 완료/실패/음식 확인 필요(trainee), 새 댓글(스레드 참여자·연결 trainer, 작성자 제외), trainee 분석 완료(연결 trainer), 예산 80%·소진(admin) |
| 시각화 | 오늘 요약+목표, 주간·월간 추이, 점수·태그 통계, 끼니 캘린더. 목표는 trainer가 trainee별로 설정, 여럿이면 가장 최근 값 |
| 보관 | 계정이 있는 동안. 계정 삭제 시 사진·끼니·댓글·알림 삭제. 백업에는 14일까지 남는다 |
| 스택 | Go(chi, `pgx/v5/stdlib`, `aws-sdk-go-v2/service/s3`, `google.golang.org/genai`, `golang.org/x/crypto/argon2`), Jev는 `net/http`로 REST 직접 호출. SvelteKit adapter-static을 Go 바이너리에 embed |
| 배포 | 서울 A1 `instance-20260614-2230`(132.145.95.123), docker compose: `app`, `postgres`, `caddy`, `alloy`. 포트 공개는 caddy(80/443)만 |
| repo | private `Felix-LeeSM/diet`, public 이미지 `haradwaith/diet`(linux/arm64, BUILDPLATFORM 교차 컴파일) |
| 관측 | Alloy → Flick 클러스터 Loki·vmsingle. `flick-drop-ops`에 서울 IP allowlist + basic auth 수집 Ingress |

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
OCI Object Storage (오사카): diet-photos(앱 키), diet-backups(백업 키)
```

### 4.1 데이터 모델 (초기 마이그레이션)

```text
users(id, login_id UNIQUE, password_hash, must_change_password, display_name, avatar_key,
      is_admin, is_trainer, is_trainee, created_at)
sessions(token_hash PK, user_id FK CASCADE, expires_at, created_at)
trainer_links(trainer_id FK CASCADE, trainee_id FK CASCADE, created_at, PK(trainer_id, trainee_id))
targets(id, trainee_id FK CASCADE, set_by, kcal, carb_g, protein_g, fat_g, sodium_mg, set_at)
meals(id, trainee_id FK CASCADE, date, slot, status, description, correction_note,
      jev_food_prob, jev_overridden, jev_score, jev_tags jsonb, created_at,
      UNIQUE(trainee_id, date, slot))
  slot: breakfast | lunch | dinner | snack
  status: skipped | queued | needs_confirmation | analyzed | failed | budget_hold
meal_photos(id, meal_id FK CASCADE, ord, full_key, thumb_key, width, height, bytes)
meal_items(id, meal_id FK CASCADE, name, grams, source(ai|user), per_g jsonb,
           ai_grams, ai_values jsonb)        -- 표시 값 = per_g × grams
comments(id, meal_id FK CASCADE, author_id FK CASCADE, body, created_at)
notifications(id, user_id FK CASCADE, kind, meal_id NULL, payload jsonb, read_at, created_at)
analysis_jobs(id, meal_id FK CASCADE, kind(meal|item), stage(jev|gemini), state, attempts,
              flex_failures, next_run_at, claimed_until, last_error_code, queued_at, finished_at)
  state: queued | running | done | failed | budget_hold
llm_usage(id, job_id NULL, provider, model, tier, month_kst, reserved_usd_micros,
          input_tokens, output_tokens, cost_usd_micros, settled, created_at)
settings(key PK, value)                       -- gemini_model, monthly_budget_usd
object_deletions(object_key PK, attempts, next_run_at)
```

마이그레이션은 embed한 SQL 파일을 순서대로 적용하고, 적용 중에는 `pg_advisory_lock`을 잡는다(Flick
`internal/db`와 같은 방식). 스키마 변경은 추가 위주로 하고, 열 삭제는 다음 버전 이후로 미룬다.

### 4.2 분석 작업 흐름

```text
업로드 트랜잭션: meals(queued) + meal_photos + analysis_jobs(stage=jev) 커밋 → 202 응답
worker 점유: UPDATE analysis_jobs SET state='running', claimed_until=now()+'20 min'
             WHERE id = (SELECT id ... WHERE state IN ('queued','running')
                         AND next_run_at<=now() AND (claimed_until IS NULL OR claimed_until<now())
                         ORDER BY next_run_at FOR UPDATE SKIP LOCKED LIMIT 1)
             RETURNING ...                    -- 짧은 트랜잭션, 외부 호출은 트랜잭션 밖
stage=jev  : Jev 호출(시도 3회, 5s/10s/20s). 최종 실패 → meals.failed + 알림
             food_prob < 0.5 → meals.needs_confirmation + 알림, 작업 done
             그 외 → 점수·태그 저장, stage=gemini 로 갱신
stage=gemini: 예산 예약(트랜잭션) → 실패 시 budget_hold
             Flex 호출 → 503/429/타임아웃이면 flex_failures+1, next_run_at=now()+5s·10s·20s
             flex_failures=3 → 표준 등급 1회 → 실패하면 attempts 상한(5)까지 1분 간격 재시도 후 failed
결과 저장 트랜잭션: meals 행이 남아 있을 때만 meal_items 기록 + meals.analyzed + 정산 + 알림
```

- 점유 만료(`claimed_until`)가 지나면 다른 worker가 이어받는다. 배포로 컨테이너가 중간에 꺼진 작업도 20분 뒤 재개된다.
- 같은 끼니를 지우고 다시 올리면 새 `meals.id`가 생기므로 이전 작업 결과는 저장 단계에서 버려진다.
- 처리 등급은 응답 헤더 `x-gemini-service-tier`로 확인한다. 확인하지 못하면 표준 단가로 정산한다.

### 4.3 비용 계산식

```text
예약액 = 입력 상한 × 표준 입력 단가 + max_output_tokens(4096) × 표준 출력 단가
입력 상한 = 1,500 토큰 × 사진 수 + 2,000 토큰(지시·설명)
정산액 = 실제 input_tokens × 처리 등급 입력 단가 + 실제 output_tokens(thinking 포함) × 처리 등급 출력 단가
월 합계 = Σ(정산액) + Σ(미정산 예약액), month_kst 기준
```

단가는 2027-01-01 이후 `gemini-3.8-flash` 기준(Flex 입력 $0.75, 출력 $3.75 / 표준 입력 $1.50, 출력 $7.50,
100만 토큰당)으로 코드 상수에 둔다. 예상: 끼니 1건 Flex 약 $0.0095, 5명×4칸×30일 기준 월 약 $5.6(추정,
간식 사진 4장·정정 재질의·표준 폴백 10%를 더하면 약 $6~7). 오픈 첫 주 실측으로 상수를 고친다.

### 4.4 보안·개인정보

- 상태 변경 요청은 `Origin` 헤더가 `https://diet.makana.cc`인지 확인한다(CSRF).
- 로그인 실패는 아이디+IP 기준 15분에 5회까지. 6번째부터 429.
- 업로드: 파일당 10 MB 이하, `image.DecodeConfig`로 긴 변 4096px 이하 확인 후 디코드. JPEG·PNG만 받는다.
- compose `mem_limit`: app 512m, postgres 512m, alloy 128m. 마인크래프트 Java(-Xmx2048M)와 함께 OOM을 피한다.
- 로그에는 사용자 id·끼니 id·작업 id·오류 코드만 쓴다. 아이디, 표시 이름, 설명, 댓글, 사진 키는 쓰지 않는다.
- 앱 키는 `diet-photos` 버킷 객체 읽기·쓰기·삭제만, 백업 키는 `diet-backups` 버킷 객체 생성만 가진다.

## 5. 마일스톤

각 단계는 `작업 → verify: 확인 명령` 형식이다. 명령은 `~/Desktop/study/diet` repo 루트에서 실행한다.

### M0. 외부 준비 (repo 밖, 사용자·운영자 작업)

1. Cloudflare에 `diet` A 레코드 → 132.145.95.123, DNS only → verify: `dig +short diet.makana.cc` 가 `132.145.95.123`
2. Gemini 결제 연결 Cloud 프로젝트, API 키, 예산 알림 $10 → verify: `curl -fsS "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY" | grep -q gemini-3.8-flash`
3. Jev API 키(early access 승인), 데이터 보존·학습 약관 확인 → verify: `curl -fsS -H "Authorization: Bearer $TYPESAFE_API_KEY" https://api.typesafe.ai/v1/systemone -d @testdata/jev-noul.json` 이 200
4. OCI `diet-photos`·`diet-backups` 버킷, IAM 사용자 2개와 정책, S3 호환 키, `diet-backups` 수명 규칙 14일 → verify: `aws s3 ls s3://diet-photos --endpoint-url $S3_ENDPOINT` 성공, 백업 키로 `aws s3 rm` 이 AccessDenied
5. Docker Hub `haradwaith`에 diet용 개인 토큰(권한 "Repo Read & Write", 만료일 설정), GitHub private repo `Felix-LeeSM/diet`와 `production` Environment secret → verify: `gh secret list -R Felix-LeeSM/diet --env production`
   - 개인 토큰은 repo 단위로 좁혀지지 않아 `haradwaith/flick-*` 이미지에도 push할 수 있다(2026-12-02 사용자가 이 범위를 받아들임). 토큰은 `production` Environment에만 두고 이미지 publish job에서만 읽는다.

### M1. 기반 (PR 1~2)

1. Go 모듈, `cmd/diet/main.go`(serve), 설정 로드(환경 변수, 누락 시 기동 실패), `/healthz` → verify: `go test ./... && go run ./cmd/diet serve & curl -fsS localhost:8080/healthz`
2. 마이그레이션 러너와 4.1의 초기 스키마 → verify: `docker compose -f compose.dev.yaml up -d postgres && go test ./internal/db/...`
3. Dockerfile(BUILDPLATFORM 교차 컴파일, web 빌드 embed), `compose.dev.yaml` → verify: `docker buildx build --platform linux/arm64 -t diet:dev .`
4. CI: `go vet`, `go test`, web `npm run check`, 이미지 publish(v* 태그 → `haradwaith/diet:<tag>`) → verify: PR에서 CI 녹색, 태그 push 후 `docker manifest inspect haradwaith/diet:<tag>`에 arm64
5. 계정·세션·로그인·비밀번호 변경·로그인 제한, admin 부트스트랩 명령 `diet admin create <login_id>` → verify: `go test ./internal/auth/... -run 'TestLogin|TestRateLimit|TestMustChangePassword'`
6. admin API: 계정 생성·삭제·역할·임시 비밀번호, trainer_links, settings → verify: `go test ./internal/httpapi/... -run TestAdmin`

### M2. 로직 (PR 3~5)

1. 끼니 CRUD와 7일·미래 날짜 규칙(KST), "거름" → verify: `go test ./internal/meals/... -run 'TestWindow|TestFutureDate|TestSlotUnique'` (KST 자정 전후 경계 포함)
2. 사진 파이프라인(크기 검사, 재인코딩, 썸네일, 업로드), 권한 중계, 삭제 대기열 → verify: `go test ./internal/photos/... -run 'TestRejectHugeDimensions|TestStripsEXIF|TestTrainerUnlinkedForbidden'`
3. 작업 큐(점유·만료·재시도), Jev 클라이언트, 음식 확인 필요·무시 진행 → verify: `go test ./internal/analysis/... -run 'TestClaimLease|TestJevRejectNeedsConfirmation|TestOverride'`
4. Gemini 클라이언트(Flex→표준), 예산 예약·정산·보류·재개 → verify: `go test ./internal/analysis/... -run 'TestFlexFallbackAfterThree|TestBudgetReservationConcurrent|TestBudgetHoldResume|TestUnknownTierChargedStandard'`
5. 음식별 정정과 추가 음식 질의, AI 원래 값 보존 → verify: `go test ./internal/meals/... -run 'TestCorrectionRecompute|TestAddedItemQuery'`
6. 댓글, 알림 생성 규칙, 알림 목록·읽음 처리 → verify: `go test ./internal/notify/... -run TestRecipients`
7. 목표, 통계 API(일·주·월 합계, 점수·태그 집계, 캘린더) → verify: `go test ./internal/stats/...`
8. 계정 삭제(데이터 삭제 + 사진 삭제 대기열) → verify: `go test ./internal/httpapi/... -run TestDeleteAccountRemovesData`

### M3. UI·통합 (PR 6~8)

1. SvelteKit 화면: 로그인·비밀번호 변경, 하루 4칸 기록, 끼니 상세(분석 상태·정정·댓글), 알림함, 시각화, 프로필, trainer 화면, admin 화면 → verify: `npm --prefix web run check && npm --prefix web run test`
2. 브라우저 사진 축소·회전 보정·HEIC 처리 → verify: `npm --prefix web run test -- image-resize` (고정 EXIF 회전 샘플 포함)
3. 운영 compose(`compose.yaml`: app·postgres·caddy·alloy, mem_limit, caddy만 포트 공개), `Caddyfile` → verify: `docker compose config | grep -c 'published' ` 가 caddy의 2개뿐
4. 배포 workflow(workflow_dispatch, production Environment, SSH → `docker compose pull && up -d` → healthz) → verify: workflow 실행 후 `curl -fsS https://diet.makana.cc/healthz`
5. 백업: 매일 03:00 KST `pg_dump` → `diet-backups` → verify: 다음 날 `aws s3 ls s3://diet-backups/` 에 당일 파일
6. 관측: `flick-drop-ops`에 수집 Ingress(서울 IP allowlist + basic auth), Alloy 설정, Grafana 패널(요청 수·지연, 작업 성공/실패, Flex→표준 전환, 월 비용, Object Storage GET 수) → verify: Grafana Explore에서 `{app="diet"}` 로그와 `diet_llm_cost_usd_month` 메트릭 조회
7. 복구 리허설: 백업 하나로 새 postgres 컨테이너에 복원, 행 수 비교 → verify: `scripts/restore-check.sh <backup-key>` 가 표 단위 행 수 일치 출력

## 6. 롤백

| 상황 | 되돌리는 방법 |
|---|---|
| 새 버전 오류 | 배포 workflow를 이전 이미지 태그로 다시 실행. 마이그레이션은 추가 위주라 이전 바이너리가 새 스키마에서 동작 |
| LLM 비용 폭주·오동작 | admin이 월 예산을 0으로 설정 → 새 호출 즉시 중단, 작업은 `budget_hold`로 보류 |
| 데이터 손상 | 앱 중지 → 최근 `pg_dump`로 복원(최대 1일 손실). 사진은 객체 키가 불변이라 그대로 남는다 |
| 관측 경로 문제 | `flick-drop-ops`에서 수집 Ingress 제거, diet compose에서 alloy 중지. 앱 동작에는 영향 없음 |
| 서버 메모리 부족 | 마인크래프트 중지(`screen -S minecraft -X stuff "stop\r"`) 또는 app·postgres mem_limit 조정 |

## 7. 완료 조건 (DoD)

- M1~M3의 모든 verify가 통과하고 CI가 녹색이다.
- `diet.makana.cc`에서 trainee가 사진을 올려 분석 결과를 받고, 정정하고, trainer가 댓글을 달고, 양쪽 알림함에 알림이 온다(실제 계정 2개로 확인).
- 예산 동시성 테스트가 상한 초과 0건을 보여 준다. admin 화면의 월 비용과 Google Cloud 청구가 ±10% 안에서 맞는다(첫 달 말 확인).
- 복구 리허설 결과가 기록돼 있다.
- Grafana에서 diet 로그·지표가 보이고, 로그에 개인정보 필드가 없다(`{app="diet"} |~ "description|login_id"` 결과 0건).
- 360px 너비, 150% 글자 크기에서 끼니 상세와 정정 화면이 가로로 넘치지 않는다.

## 8. 남은 확인 사항

- Jev: 데이터 보존·학습 정책, 이미지 형식·크기 한도, 요청 한도, 응답에 토큰 사용량이 오는지 — 공식 문서에 없음. M0-3에서 확인.
- Gemini: generateContent에서 Flex 지원과 `x-gemini-service-tier` 헤더는 제3자 문서로만 확인. 타임아웃 난 Flex 요청의 과금 여부 미확인. M2-4 전에 실제 호출로 확인.
- Google Cloud 청구월 기준 시간대와 앱의 KST 월 경계가 몇 시간 어긋난다. 대조는 월 단위 ±10%로만 본다.
- Object Storage 무료 요청 한도(월 50,000회): 썸네일 조회가 대부분이다. 브라우저 캐시로 줄이고, GET 수 패널이 40,000을 넘으면 서버 쪽 썸네일 캐시를 추가한다.
- D-6 23:50에 올린 끼니는 분석이 자정을 넘기면 정정 기간이 끝나 있다. 첫 버전은 이 한계를 받아들인다.
