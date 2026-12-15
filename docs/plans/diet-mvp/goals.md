---
type: Plan
title: diet MVP 문제와 목표
description: 식단 앱 첫 버전이 푸는 문제, 대상 사용자, 목표.
tags: [plan, mvp]
status: stable
---

# 문제와 목표

지인 5명 정도가 식사 사진이나 설명을 올리면 칼로리와 영양을 어림해 보여 주고, trainer가 연결된 trainee의
식단을 보고 댓글로 피드백하는 도구가 필요하다.

| 목표 | 확인 방법 |
|---|---|
| 식사를 올리면 음식별 kcal·탄수화물·단백질·지방 추정이 나온다. 보통 15분 안, 최악 약 60분 | `analysis_jobs`의 `queued_at`→`finished_at` p50/max를 Grafana 패널로 본다 |
| trainee가 음식별 양을 고치면 LLM 재호출 없이 합계가 다시 계산된다 | `internal/meals` 단위 테스트 |
| trainer는 연결된 trainee의 기록만 본다. 연결을 끊으면 즉시 못 본다 | 권한 통합 테스트 |
| 한국 시간 기준 한 달 LLM 비용이 설정한 상한(기본 $10)을 넘지 않는다 | 예산 예약 동시성 테스트 + 월별 `llm_usage` 합계 |
| 서버가 죽어도 DB를 14일 안의 어느 날로든 되살릴 수 있다 | 복구 리허설 기록 |
