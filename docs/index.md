# Agent Guide

* [docs Guide](AGENTS.md) - Routing rules for plans, architecture decisions, runbooks, and active or archived work notes in diet.

# Architecture

* [Agent Workflow](architecture/agent-workflow.md) - GitHub issue/PR workflow, label rules, the subagent review gate, OKF v0.3 document format, the path#anchor reference rule, and document size limits for diet.
* [Meal Description Handling Cases](architecture/meal-description-cases.md) - Standard handling rules and regression sample patterns for user meal descriptions with or without photos.
* [OAuth Console and Callback Setup](architecture/oauth-setup.md) - Google and Kakao OAuth client resources, exact production and local callback URLs, and environment wiring for diet.
* [Testing Principles](architecture/testing.md) - Contract-only test failures, assertion order, test doubles, determinism, expected values, readability, and the lint rules that enforce them in diet.

# Plan

* [diet MVP 계획](plans/diet-mvp.md) - 식단 앱 첫 버전 계획의 목차와 하위 문서(목표, 범위, 확정 결정, 아키텍처, 마일스톤, 롤백, 완료 조건, 남은 확인 사항).
* [diet MVP 문제와 목표](plans/diet-mvp/goals.md) - 식단 앱 첫 버전이 푸는 문제, 대상 사용자, 목표.
* [diet MVP 범위](plans/diet-mvp/scope.md) - MVP에 포함하는 기능과 제외하는 기능.
* [diet MVP 확정 결정](plans/diet-mvp/decisions.md) - 영역별 확정 결정 표와 사용자 설명 대응 케이스 연결.
* [diet MVP 아키텍처](plans/diet-mvp/architecture.md) - 런타임 구성, 저장할 정보, 분석 작업 흐름, 비용 계산식, 보안·개인정보 규칙.
* [diet MVP 마일스톤](plans/diet-mvp/milestones.md) - M0 외부 준비부터 M3 UI·통합까지 단계별 작업과 verify 명령.
* [diet MVP 롤백](plans/diet-mvp/rollback.md) - 장애 상황별 되돌리는 방법.
* [diet MVP 완료 조건](plans/diet-mvp/definition-of-done.md) - MVP 완료를 판정하는 조건(DoD).
* [diet MVP 남은 확인 사항](plans/diet-mvp/open-questions.md) - 구현 전에 실제 호출이나 실측으로 확인할 남은 사항.

# Work Note

* [Photo Component Handoff](work/active/2026-12-03-photo-component.md) - Design and migration steps for a Photo component that replaces raw img tags in web/, sized only by Tailwind classes, for the agent introducing Tailwind.
