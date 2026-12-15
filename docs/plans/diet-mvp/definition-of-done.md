---
type: Plan
title: diet MVP 완료 조건
description: MVP 완료를 판정하는 조건(DoD).
tags: [plan, mvp]
status: stable
---

# 완료 조건 (DoD)

- M1~M3의 모든 verify가 통과하고 CI가 녹색이다.
- `diet.makana.cc`에서 trainee와 연결 trainer가 사진 또는 설명으로 식사를 올려 분석 결과를 받고, 정정(trainee)·댓글을 주고받으며, 양쪽 알림함에 알림이 온다(실제 계정 2개로 확인).
- 예산 동시성 테스트가 상한 초과 0건을 보여 준다. admin 화면의 월 비용과 Google Cloud 청구가 ±10% 안에서 맞는다(첫 달 말 확인).
- 복구 리허설 결과가 기록돼 있다.
- Grafana에서 diet 로그·지표가 보이고, 카나리 문자열(설명·댓글·표시 이름·소셜 힌트·초대 이름·사진 키에 고유 토큰 주입)을 조회했을 때 `{app="diet"} |~ "<canary>"` 결과가 0건이다.
- 320px 너비·150% 글자 크기에서 식사 상세와 정정 화면이 깨지지 않고, 360px 이상에서 200자 무공백 사용자 텍스트가 가로로 넘치지 않는다(`document.documentElement.scrollWidth <= innerWidth`).
