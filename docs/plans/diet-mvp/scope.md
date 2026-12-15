---
type: Plan
title: diet MVP 범위
description: MVP에 포함하는 기능과 제외하는 기능.
tags: [plan, mvp]
status: stable
---

# 범위

**포함:** 1회용 초대 링크 가입(admin: 전체 역할, trainer: 담당 trainee), 패스키(WebAuthn)·소셜 로그인(Google·Kakao) 선택 및 로그인 후 추가 연결, 역할 3종(한 계정 여러 역할), trainer↔trainee N:M,
하루 4칸(아침·점심·저녁·간식) 기록, 사진 또는 설명 업로드(사진이 있으면 Jev 판정 후 Gemini, 사진이 없으면 Gemini 바로 추정; 음식·포장 성분표·주문 캡처·영양제/보충제 포함),
연결 trainer의 대리 분석·확인 요청, 음식별 양 정정(trainee 전용),
식사 댓글 스레드, 앱 안 알림함, 목표와 시각화 4종, 프로필(사진+이름), admin 화면, 월 예산 상한, 백업, Flick
Grafana로 관측 push.

**비목표:** 공개 가입, 휴대폰 푸시, 결제, 운동 기록, 미량영양소(비타민 IU·mg 등) 개별 추적, 나트륨 추정(사진으로는 따로 넣은 소금·간장과 국물 섭취량을 알 수 없어 수치가 메뉴 평균에 그친다), 다국어, 네이티브 앱, 운영자로부터 데이터를 숨기는
종단간 암호화(서버가 사진을 Gemini·Jev로 보내야 하므로 불가), 사진 백업(Object Storage 내구성에 맡긴다).

**운영자 접근 명시:** admin 화면은 식단 내용을 보여 주지 않는다. 서버 운영자는 DB와 Object Storage로 모든
데이터를 볼 수 있다. 지인에게 이 사실을 알린다.
