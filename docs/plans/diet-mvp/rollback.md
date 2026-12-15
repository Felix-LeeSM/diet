---
type: Plan
title: diet MVP 롤백
description: 장애 상황별 되돌리는 방법.
tags: [plan, mvp, rollback]
status: stable
---

# 롤백

| 상황 | 되돌리는 방법 |
|---|---|
| 새 버전 오류 | 배포 workflow를 이전 이미지 태그로 다시 실행. 마이그레이션은 추가 위주라 이전 바이너리가 새 스키마에서 동작 |
| LLM 비용 폭주·오동작 | admin이 월 예산을 0으로 설정 → Jev·Gemini 새 호출 즉시 중단, 작업은 `budget_hold`로 보류 |
| 데이터 손상 | 앱 중지 → 최근 `pg_dump`로 복원(최대 1일 손실). 단, 백업 시점(03:00 KST) 이후 삭제된 식사·계정의 사진은 객체 스토리지에서도 지워졌으므로 DB만 되살려도 복구되지 않는다 |
| 관측 경로 문제 | `flick-drop-ops`에서 수집 Ingress 제거, diet compose에서 alloy 중지. 앱 동작에는 영향 없음 |
| 서버 메모리 부족 | 마인크래프트 중지(`screen -S minecraft -X stuff "stop\r"`) 또는 app·postgres mem_limit 조정 |
