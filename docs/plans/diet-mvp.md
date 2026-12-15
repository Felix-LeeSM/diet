---
type: Plan
title: diet MVP 계획
description: 식단 앱 첫 버전 계획의 목차와 하위 문서(목표, 범위, 확정 결정, 아키텍처, 마일스톤, 롤백, 완료 조건, 남은 확인 사항).
tags: [plan, mvp]
status: stable
---

# diet MVP 계획

`diet.makana.cc` 식단 관리 웹앱의 첫 버전 스펙과 구현 순서다. 2026-12-02에 대화로 정한 결정과
외부 API 계약·입력 범위 검토 결과를 반영했다. 화면 배치와 디자인은 확정이 아니며, 이 문서는
기능·권한·외부 계약·데이터·운영만 정한다(내부 동시성·락 구현 상세는 각 구현 PR에서 다룬다).

## 목차

1. [diet MVP 문제와 목표](diet-mvp/goals.md) - 식단 앱 첫 버전이 푸는 문제, 대상 사용자, 목표.
1. [diet MVP 범위](diet-mvp/scope.md) - MVP에 포함하는 기능과 제외하는 기능.
1. [diet MVP 확정 결정](diet-mvp/decisions.md) - 영역별 확정 결정 표와 사용자 설명 대응 케이스 연결.
1. [diet MVP 아키텍처](diet-mvp/architecture.md) - 런타임 구성, 저장할 정보, 분석 작업 흐름, 비용 계산식, 보안·개인정보 규칙.
1. [diet MVP 마일스톤](diet-mvp/milestones.md) - M0 외부 준비부터 M3 UI·통합까지 단계별 작업과 verify 명령.
1. [diet MVP 롤백](diet-mvp/rollback.md) - 장애 상황별 되돌리는 방법.
1. [diet MVP 완료 조건](diet-mvp/definition-of-done.md) - MVP 완료를 판정하는 조건(DoD).
1. [diet MVP 남은 확인 사항](diet-mvp/open-questions.md) - 구현 전에 실제 호출이나 실측으로 확인할 남은 사항.
