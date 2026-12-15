---
type: Architecture
title: OAuth Console and Callback Setup
description: Google and Kakao OAuth client resources, exact production and local callback URLs, and environment wiring for diet.
tags: [architecture, auth, oauth]
status: stable
---

# OAuth 콘솔·콜백 설정

[M0-6](../plans/diet-mvp/milestones.md#m0-6) 및 [M1-5](../plans/diet-mvp/milestones.md#m1-5) 인증 계약에서 사용하는 Google·카카오 OAuth 콘솔 리소스와 콜백 URL 기준이다.

## 운영 환경 (`https://diet.makana.cc`)

| 제공자 | 콘솔 리소스 | 등록한 운영 콜백 URL |
|---|---|---|
| Google | `diet-516504` 프로젝트의 웹 클라이언트 `diet web` | `https://diet.makana.cc/api/auth/oauth/google/callback` |
| 카카오 | `diet` 앱(`1675723`)의 대표 REST API 키, OpenID Connect 활성화 | `https://diet.makana.cc/api/auth/oauth/kakao/callback` |

- 서버의 `redirect_uri`는 해당 환경의 콘솔에 등록한 콜백 URL과 정확히 일치해야 한다.
- 카카오의 Client ID는 대표 REST API 키 값이고, Client Secret은 해당 키 설정에서 확인한다.
- 운영 Client ID와 Secret은 GitHub `production` Environment secret(`OAUTH_GOOGLE_*`, `OAUTH_KAKAO_*`)에 둔다.

## 로컬 개발 (`http://localhost:5173`)

로컬 개발에서는 `mise run web`으로 `http://localhost:5173`을 열고, Vite가 콜백을 포함한 `/api` 요청을 Go 서버(`http://localhost:8080`)에 전달한다.

| 제공자 | 로컬 전용 콘솔 리소스 | 등록한 로컬 콜백 URL |
|---|---|---|
| Google | `diet-local` 프로젝트의 웹 클라이언트 `diet local web` | `http://localhost:5173/api/auth/oauth/google/callback` |
| 카카오 | `diet` 앱(`1675723`)의 REST API 키 `diet local` | `http://localhost:5173/api/auth/oauth/kakao/callback` |

- 로컬 전용 Client ID와 Secret은 GitHub `local` Environment secret(운영과 같은 `OAUTH_GOOGLE_*`, `OAUTH_KAKAO_*` 이름)에 두고, 로컬에서는 git이 무시하는 `.env.local`에서 읽는다.
- 로컬 전용 Client ID와 Secret은 Go 서버 프로세스에 환경 변수로 전달하고, 개발 DB에서 초대 링크 수락과 연결된 계정의 재로그인을 확인한다.
- 카카오의 로컬 키와 운영 키는 같은 앱의 로그인·동의항목 설정을 공유한다.
