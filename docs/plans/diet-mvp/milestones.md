---
type: Plan
title: diet MVP 마일스톤
description: M0 외부 준비부터 M3 UI·통합까지 단계별 작업과 verify 명령.
tags: [plan, mvp, milestones]
status: stable
---

# 마일스톤 <a id="milestones"></a>

각 단계는 `작업 → verify: 확인 명령` 형식이다. 명령은 `~/Desktop/study/diet` repo 루트에서 실행한다.
각 PR은 저장소 크기 한도(10파일·500줄) 안에서 작업 단위로 나누거나 필요 시 PR 본문에 `Size exception:`을 적는다.

## M0. 외부 준비 (repo 밖, 사용자·운영자 작업) <a id="m0"></a>

1. Cloudflare에 `diet` A 레코드 → 132.145.95.123, DNS only → verify: `dig +short diet.makana.cc` 가 `132.145.95.123`
2. <a id="m0-2"></a>Gemini 결제 연결 Cloud 프로젝트, API 키, 예산 알림 $10 → verify: 결제 계정 연결 확인 후 사용자 데이터 없는 합성 요청으로 `generateContent(service_tier: "flex")` 호출 시 `usageMetadata.serviceTier == "flex"` 응답 확인
3. <a id="m0-3"></a>Jev API 키(early access 승인), `1000px` 이미지 샘플을 포함한 `testdata/jev-image.json` 준비 → verify: `curl -fsS -H "Authorization: Bearer $TYPESAFE_API_KEY" -H "Content-Type: application/json" -H "TypeSafe-Danger-Zone-Images: true" https://api.typesafe.ai/v1/systemone --data-binary @testdata/jev-image.json` 이 200이고 `usage.input_tokens`와 조직 한도를 실측
4. OCI `diet-photos`·`diet-backups` 버킷, IAM 사용자·정책(앱 키 / 백업 쓰기 키 / 복구·확인용 읽기 키), S3 호환 키, `diet-backups` 수명 규칙 14일 → verify: `aws s3 ls s3://diet-photos --endpoint-url $S3_ENDPOINT` 성공, 백업 쓰기 키로 `aws s3 rm`·`ls`가 AccessDenied
5. Docker Hub `haradwaith`에 diet용 개인 토큰(권한 "Repo Read & Write", 만료일 설정), GitHub private repo `Felix-LeeSM/diet`와 `production` Environment secret → verify: `gh secret list -R Felix-LeeSM/diet --env production`
   - 개인 토큰은 repo 단위로 좁혀지지 않아 `haradwaith/flick-*` 이미지에도 push할 수 있다(2026-12-02 사용자가 이 범위를 받아들임). 토큰은 `production` Environment에만 두고 이미지 publish job에서만 읽는다.
6. <a id="m0-6"></a>Google OAuth 웹 클라이언트와 카카오 REST API 키에 운영·로컬 콜백 URL 등록([OAuth 콘솔·콜백 설정](../../architecture/oauth-setup.md) 기준) → 운영 Client ID와 Secret을 GitHub `production` Environment secret(`OAUTH_GOOGLE_*`, `OAUTH_KAKAO_*`)에 등록 → verify: 운영 배포 후 Google·카카오 각각 인가 화면에서 콜백을 거쳐 연결된 계정으로 로그인되는지 확인(로컬 개발은 Vite `/api` 프록시 경유 `http://localhost:5173/api/auth/oauth/*/callback`)

## M1. 기반 (PR 1~2) <a id="m1"></a>

1. Go 모듈, `cmd/diet/main.go`(기본 진입점·필수 환경 변수 누락 시 기동 실패), `/healthz` (골격은 선행 커밋됨) → verify: `go test ./...` 후 서브셸에서 환경 변수를 넣어 서버를 띄우고 `/healthz` 200 확인 뒤 정리
2. `compose.dev.yaml`(postgres), 마이그레이션 러너와, [저장할 정보](architecture.md#data-model)를 바탕으로 테이블·칼럼을 설계한 초기 스키마 → verify: `docker compose -f compose.dev.yaml up -d postgres && DIET_TEST_DSN=... go test ./internal/db/...`
3. Dockerfile(BUILDPLATFORM 교차 컴파일, 기존 `web/` 빌드 embed) → verify: `docker buildx build --platform linux/arm64 -t diet:dev .`
4. CI: `scripts/ci/all.sh`(`shellcheck`, `golangci-lint`, `go test ./...`, `web` `pnpm check`/`pnpm lint`/`pnpm test`/`pnpm build`는 선행 커밋됨), 이미지 publish(v* 태그 → `haradwaith/diet:<tag>`) → verify: PR에서 CI 녹색, 태그 push 후 `docker manifest inspect haradwaith/diet:<tag>`에 arm64
5. <a id="m1-5"></a>세션(30일·`authenticated_at`), 1회용 초대/복구 토큰(원자적 소비·trainer의 trainee 초대), 패스키(WebAuthn 등록·로그인·step-up 추가·마지막 수단 삭제 방지), Google·Kakao OAuth 로그인·추가 연결·연결 해제, admin 부트스트랩 CLI `diet admin invite <display_name>`(1회용 초대 링크 출력) → verify: `go test ./internal/auth/... -run 'TestInviteConsumeAtomic|TestPasskey|TestOAuthLink|TestLastAuthMethodGuard'`
6. admin API(계정 조회·삭제·역할·초대/복구 링크 생성·`trainer_links`·settings 허용 모델 검증) 및 trainer API(담당 `trainee` 1회용 초대 링크 생성) → verify: `go test ./internal/httpapi/... -run 'TestAdmin|TestTrainerInvite'`

## M2. 로직 (PR 3~5) <a id="m2"></a>

1. 식사 CRUD와 7일·미래 날짜 규칙(KST), 사진 0장+설명 필수 검증, 연결 trainer의 식사 업로드·재시도 권한, 설명 500자·음식명 100자 제한 → verify: `go test ./internal/meals/... -run 'TestWindow|TestFutureDate|TestSlotUnique|TestTextOnlyMeal|TestTrainerCanAnalyze'` (KST 자정 전후 경계 포함)
2. <a id="m2-2"></a>사진 파이프라인(크기·단변 280px 검사, 1000px 재인코딩, 400px 썸네일, 업로드), 사진·아바타 권한 중계(`ETag`/`304`), 삭제 대기열 → verify: `go test ./internal/photos/... -run 'TestRejectHugeDimensions|TestRejectNarrowImage|TestStripsEXIF|TestTrainerUnlinkedForbidden'`
3. 작업 큐(점유·펜싱·만료·재시도), Jev 클라이언트(사진 0장 생략·예산 예약·정산·`TypeSafe-Danger-Zone-Images`·`description` 포함), 음식 확인 필요(`food_prob` 저장)·무시 진행(trainee·연결 trainer) → verify: `go test ./internal/analysis/... -run 'TestClaimLease|TestSkipJevWhenNoPhotos|TestJevBudgetReservation|TestJevRejectNeedsConfirmation|TestOverride'`
4. <a id="m2-4"></a>Gemini 클라이언트(Flex 3회→표준 1회 120s, 기간·모델 단가표, 미등록 모델 거부, [사용자 설명 대응 케이스](../../architecture/meal-description-cases.md)의 대표 `description` 샘플 프롬프트 확인), 예산 예약·정산(삭제/오류 경로 포함)·보류·재개 → verify: `go test ./internal/analysis/... -run 'TestFlexFallbackAfterThree|TestBudgetReservationConcurrent|TestBudgetHoldResume|TestUnknownTierChargedStandard|TestRejectUnlistedModel'`
5. 음식별 정정(g 비례 재계산·kcal 직접 수정, AI 호출 없음)과 추가 음식 묶음 1회 질의(`kind=item`), AI 원래 값 보존(소프트 삭제) → verify: `go test ./internal/meals/... -run 'TestCorrectionRecompute|TestAddedItemsSingleQuery|TestPreservesAIOriginal'`
6. 댓글, 알림 생성 규칙(연결 해제된 trainer 제외), 알림 목록·읽음 처리 → verify: `go test ./internal/notify/... -run TestRecipients`
7. 목표, 통계 API(일·주·월 합계, 태그 집계, 캘린더) → verify: `go test ./internal/stats/...`
8. 계정 삭제(데이터 삭제 + 사진·아바타 삭제 대기열) → verify: `go test ./internal/httpapi/... -run TestDeleteAccountRemovesData`

## M3. UI·통합 (PR 6~8) <a id="m3"></a>

1. SvelteKit 화면: 로그인(패스키·Google·Kakao)·초대 링크 수락(패스키/소셜 선택·기존 계정 연결)·로그인 수단 관리(패스키 추가/삭제·소셜 연결/해제), 하루 4칸 기록(사진 또는 설명만, 설명 입력 placeholder 4종 힌트, `+` 바로 기록, 아래로 쓸어내려 시트 닫기, trainee·trainer 화면 내부 용어·오류 코드 미노출), 식사 상세(분석 상태·정정·`failed` 설명 수정 재분석·댓글), 알림함, 시각화, 프로필, trainer 화면(담당 회원 `trainee` 초대 링크 포함), admin 화면 → verify: `pnpm -C web check && pnpm -C web lint && pnpm -C web test` + 320px/150%·200자 무공백 브라우저 폭 검증
2. 브라우저 사진 축소(`1000px`)·회전 보정·HEIC 처리 → verify: `pnpm -C web test -- image-resize` (고정 EXIF 회전 샘플 포함)
3. 운영 compose(`compose.yaml`: app·postgres(메이저 태그 고정)·caddy·alloy, mem_limit, caddy만 포트 공개), `Caddyfile` → verify: `docker compose config | grep -c 'published' ` 가 caddy의 2개뿐
4. <a id="m3-4"></a>배포 workflow(workflow_dispatch, production Environment, 첫 배포 시 `/opt/diet-preview`의 미리보기 Caddy가 실행 중이면 `cd /opt/diet-preview && docker compose down`으로 80/443 정리, SSH로 비밀 환경 파일 동기화 → `docker compose pull && up -d` → healthz) → verify: workflow 실행 후 `curl -fsS https://diet.makana.cc/healthz`
5. 백업: 매일 03:00 KST 호스트 systemd timer로 `pg_dump` + `<key>.counts.json` → `diet-backups` 업로드, 실패 메트릭(`diet_backup_last_success_timestamp`) 26시간 경고 → verify: 다음 날 `aws s3 ls s3://diet-backups/` 에 당일 파일과 `.counts.json`
6. 관측: `flick-drop-ops`에 수집 Ingress(서울 IP allowlist + basic auth), Alloy 설정, Grafana 패널(요청 수·지연, 작업 성공/실패, Flex→표준 전환, 월 비용, Object Storage GET 수) → verify: Grafana Explore에서 `{app="diet"}` 로그와 `diet_llm_cost_usd_month` 메트릭 조회
7. 복구 리허설: `scripts/restore-check.sh <backup-key>` 작성 및 새 postgres 컨테이너 복원 후 `.counts.json`과 표 단위 행 수 비교 → verify: `scripts/restore-check.sh <backup-key>` 가 일치 출력
