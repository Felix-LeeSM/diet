---
type: Plan
title: diet MVP 남은 확인 사항
description: 구현 전에 실제 호출이나 실측으로 확인할 남은 사항.
tags: [plan, mvp]
status: stable
---

# 남은 확인 사항

- Jev: `1000px` 식단 사진 1~4장의 실제 `usage.input_tokens`와 조직별 요청 한도를 [M0-3](milestones.md#m0-3)에서 실측해 Jev 예약 상한을 확정한다.
- Gemini: `usageMetadata.serviceTier`와 `x-gemini-service-tier` 실제 응답 동작, 그리고 타임아웃 난 Flex 요청의 과금 여부를 [M0-2](milestones.md#m0-2)·[M2-4](milestones.md#m2-4) 전에 실제 호출로 확인한다(확인 전까지는 타임아웃 고아 예약을 보수적으로 정산).
- OCI S3 호환 엔드포인트에서 `aws-sdk-go-v2/service/s3` 기본 요청 체크섬 동작 호환 여부를 [M2-2](milestones.md#m2-2) 전에 스모크 테스트로 확인한다.
- 서울 호스트(`instance-20260614-2230`, `132.145.95.123`)의 OCI 보안 목록 80/443 인바운드 및 TLS 인증서 발급은 프로토타입 공개 배포로 동작 확인 완료. 단, 현재 `/opt/diet-preview/compose.yaml`(`diet-preview-caddy`)이 80/443 포트를 점유 중이므로 [M3-4](milestones.md#m3-4) 본 서비스 `compose.yaml` 기동 전에 반드시 `cd /opt/diet-preview && docker compose down`으로 먼저 내려야 한다.
- Google Cloud 청구월 기준 시간대와 앱의 KST 월 경계가 몇 시간 어긋난다. 대조는 월 단위 ±10%로만 본다.
- Object Storage 무료 요청 한도(월 50,000회): `Cache-Control: private, no-cache` + `ETag` 기반 `304 Not Modified`로 OCI GET 호출을 줄이고, GET 수 패널이 40,000을 넘으면 서버 쪽 썸네일 캐시를 추가한다.
- D-6 23:50에 올린 식사는 분석이 자정을 넘기면 정정 기간이 끝나 있다. 첫 버전은 이 한계를 받아들인다.
