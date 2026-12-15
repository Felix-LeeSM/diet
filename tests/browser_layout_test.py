#!/usr/bin/env python3
"""Browser layout, wrapping, touch-target, and prototype smoke checks for diet."""

from __future__ import annotations

import functools
import http.server
import os
import re
import subprocess
import sys
import threading
import time
import struct
import urllib.request
import zlib
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CHROME_BIN = (
    "/Users/felix/Library/Caches/ms-playwright/"
    "chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell"
)


def launch_browser(pw):
    exe = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH")
    if not exe and Path(DEFAULT_CHROME_BIN).exists():
        exe = DEFAULT_CHROME_BIN
    kwargs = {"executable_path": exe} if exe else {}
    return pw.chromium.launch(**kwargs)


def synthetic_png(name: str, width: int, height: int, rgb: tuple[int, int, int]) -> dict:
    """외부 이미지 없이 단색 PNG 를 만들어 set_input_files 페이로드로 돌려준다."""

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    row = b"\x00" + bytes(rgb) * width
    raw = zlib.compress(row * height, 9)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", raw) + chunk(b"IEND", b"")
    return {"name": name, "mimeType": "image/png", "buffer": png}


PHOTO_TALL = synthetic_png("tall.png", 1080, 1920, (214, 120, 80))
PHOTO_WIDE = synthetic_png("wide.png", 1920, 1080, (90, 150, 110))
PHOTO_SQUARE = synthetic_png("square.png", 1000, 1000, (220, 190, 90))
PHOTO_SMALL = synthetic_png("small.png", 300, 400, (120, 110, 170))


TODAY_COMBOS = (
    "P1 · 4링+4타일",
    "P3 · 밀리그램 피드",
    "P4 · 코치/큐 피드",
    "P7 · 에디토리얼 저널",
    "P9 · 토스 클린 업로드",
    "P10 · 4링+통합 식사 카드",
    "P11 · 밀리그램 피드 + 4링",
)


def open_app(browser, base_url: str, *, width: int, height: int, page_errors: list[str] | None = None) -> Page:
    """앱을 열고, 같은 출처 리소스(CSS·JS·이미지)가 하나라도 실패하면 레이아웃 단언 전에 원인을 그대로 보고한다."""
    page = browser.new_page(viewport={"width": width, "height": height})
    failed: list[str] = []
    page.on("requestfailed", lambda req: req.url.startswith(base_url) and failed.append(f"{req.url} {req.failure}"))
    page.on("response", lambda res: res.url.startswith(base_url) and res.status >= 400 and failed.append(f"{res.url} HTTP {res.status}"))
    if page_errors is not None:
        page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.goto(base_url, wait_until="networkidle")
    assert not failed, f"asset load failed: {failed}"
    return page


def assert_no_horizontal_overflow(page: Page, label: str) -> None:
    metrics = page.evaluate(
        """() => {
            const sheet = document.querySelector('.sheet-panel');
            const sheetOverflow = sheet ? sheet.scrollWidth > sheet.clientWidth + 1 : false;
            return {
                vw: window.innerWidth,
                docScrollW: document.documentElement.scrollWidth,
                sheetScrollW: sheet ? sheet.scrollWidth : null,
                sheetClientW: sheet ? sheet.clientWidth : null,
                sheetOverflow,
            };
        }"""
    )
    assert metrics["docScrollW"] <= metrics["vw"], f"{label}: doc overflow {metrics}"
    assert not metrics["sheetOverflow"], f"{label}: sheet overflow {metrics}"


def check_auth_methods_320_150_and_200char(browser, base_url: str) -> None:
    errors: list[str] = []
    page = open_app(browser, base_url, width=320, height=720, page_errors=errors)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)

    page.get_by_role("button", name="내 정보").first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name="로그인 수단 관리").click()
    page.wait_for_timeout(300)
    assert_no_horizontal_overflow(page, "authMethods 320px 150% initial")

    page.get_by_role("button", name="지금 확인하기").click()
    page.locator("#new-pk-label").fill("K" * 200)
    page.get_by_role("button", name="+ 패스키 추가").click()
    page.wait_for_timeout(200)
    assert_no_horizontal_overflow(page, "authMethods 320px 150% after 200-char passkey")

    bounds = page.evaluate(
        """() => {
            const closeBtn = Array.from(document.querySelectorAll('.sheet-panel button'))
                .find((b) => b.textContent?.trim() === '닫기');
            const addBtn = Array.from(document.querySelectorAll('.sheet-panel button'))
                .find((b) => b.textContent?.includes('패스키 추가'));
            return {
                vw: window.innerWidth,
                closeRect: closeBtn ? closeBtn.getBoundingClientRect().toJSON() : null,
                addRect: addBtn ? addBtn.getBoundingClientRect().toJSON() : null,
            };
        }"""
    )
    assert bounds["closeRect"] and bounds["closeRect"]["right"] <= bounds["vw"], f"close clipped: {bounds}"
    assert bounds["addRect"] and bounds["addRect"]["right"] <= bounds["vw"], f"add clipped: {bounds}"
    assert not errors, f"page errors: {errors}"
    page.close()


def use_inline_detail(page: Page) -> None:
    """상세 화면 안에서 바로 고치는 V0 을 고른다. 확정 기본값은 V2(수정 시트)이고, V0 을 고르면 아침 상세가 열리므로 오늘 화면으로 돌아온다."""
    open_switcher_pick(page, "V0 · 현재")
    page.locator("header.m-topbar button.text-btn").first.click()
    page.wait_for_timeout(200)


def check_user_text_200char_at_360(browser, base_url: str) -> None:
    errors: list[str] = []
    page = open_app(browser, base_url, width=360, height=800, page_errors=errors)
    page.wait_for_timeout(200)
    use_inline_detail(page)

    # Profile displayName -> MyInfoView + AppHeader trainer back button
    page.get_by_role("button", name="내 정보").first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name="편집").click()
    page.wait_for_timeout(200)
    page.locator("#p-name").fill("U" * 200)
    page.locator(".sheet-panel").get_by_role("button", name="저장").click()
    page.wait_for_timeout(200)
    assert_no_horizontal_overflow(page, "MyInfoView 200-char displayName at 360px")

    # Log text-only meal with 200-char unbroken description across today variants
    page.get_by_role("button", name="오늘").first.click()
    page.wait_for_timeout(150)
    page.locator(".slot-tile-btn", has_text="간식").first.click()
    page.wait_for_timeout(200)
    assert_no_horizontal_overflow(page, "UploadSheet at 360px")
    page.locator("#upload-note").fill("M" * 200)
    page.get_by_role("button", name="올리고 바로 결과 보기").click()
    page.wait_for_timeout(250)

    # Open MealTodayView across every combo using ProtoSwitcher (P7 last: detail step below needs its 상세 button)
    for label in (
        "P1 · 4링+4타일",
        "P3 · 밀리그램 피드",
        "P4 · 코치/큐 피드",
        "P9 · 토스 클린 업로드",
        "P10 · 4링+통합 식사 카드",
        "P11 · 밀리그램 피드 + 4링",
        "P7 · 에디토리얼 저널",
    ):
        if label != "P1 · 4링+4타일":
            sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
            if sw_open.count() > 0:
                sw_open.first.click()
                page.wait_for_timeout(120)
            page.get_by_role("button", name=label).first.click()
            page.wait_for_timeout(150)
            sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
            if sw_close.count() > 0:
                sw_close.first.click()
                page.wait_for_timeout(120)
        assert_no_horizontal_overflow(page, f"MealTodayView ({label}) 200-char meal at 360px")

    # MealDetailView: add 200-char food item + 200-char comment + editGrams sheet
    detail_btn = page.locator("button:has-text('상세')").first
    detail_btn.click()
    page.wait_for_timeout(200)
    assert_no_horizontal_overflow(page, "MealDetailView 200-char meal at 360px")

    page.get_by_role("button", name="+ 추가").click()
    page.wait_for_timeout(200)
    page.locator("#add-food-name-0").fill("F" * 200)
    page.locator("#add-food-grams-0").fill("120")
    page.get_by_role("button", name="+ 한 줄 더").click()
    page.locator("#add-food-name-1").fill("G" * 200)
    page.locator("#add-food-grams-1").fill("80")
    assert_no_horizontal_overflow(page, "addItem sheet 2 rows 200-char names at 360px")
    page.get_by_role("button", name="추가하고 계산").click()
    page.wait_for_timeout(1600)
    assert_no_horizontal_overflow(page, "MealDetailView 200-char food item at 360px")

    page.locator(".food-edit-row", has_text="F" * 20).first.click()
    page.wait_for_timeout(200)
    assert_no_horizontal_overflow(page, "editGrams sheet 200-char item at 360px")
    page.locator(".sheet-panel").get_by_role("button", name="닫기").click()
    page.wait_for_timeout(200)

    page.locator("#c-input").fill("C" * 200)
    page.get_by_role("button", name="보내기").click()
    page.wait_for_timeout(200)
    assert_no_horizontal_overflow(page, "MealDetailView 200-char comment at 360px")
    assert not errors, f"page errors: {errors}"
    page.close()


def check_320_150_screens_and_calendar_touch(browser, base_url: str) -> None:
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    assert_no_horizontal_overflow(page, "Today P1 320px 150%")
    page.get_by_role("button", name="시안 전환 패널 펼치기").first.click()
    for label in TODAY_COMBOS:
        page.get_by_role("button", name=label).first.click()
        page.wait_for_timeout(150)
        assert_no_horizontal_overflow(page, f"Today {label} 320px 150%")
    page.get_by_role("button", name="P1 · 4링+4타일").first.click()
    page.get_by_role("button", name="시안 전환 패널 접기").first.click()
    page.wait_for_timeout(150)

    page.locator(".slot-tile-btn", has_text="간식").first.click()
    page.wait_for_timeout(250)
    assert_no_horizontal_overflow(page, "UploadSheet 320px 150%")
    page.locator(".sheet-panel").get_by_role("button", name="닫기").click()
    page.wait_for_timeout(200)

    page.get_by_role("button", name="달력에서 날짜 선택").click()
    page.wait_for_timeout(250)
    assert_no_horizontal_overflow(page, "CalendarSheet 320px 150%")
    assert page.locator("button:has-text('1주 전')").count() == 0, "CalendarSheet quick-jump chips should be removed"
    day_btn_w = page.evaluate(
        """() => {
            const btn = document.querySelector('.cal-day-btn');
            return btn ? btn.getBoundingClientRect().width : 0;
        }"""
    )
    assert day_btn_w >= 34, f"CalendarSheet .cal-day-btn width too narrow: {day_btn_w}"
    nav_hit = page.evaluate(
        """() => {
            const btn = document.querySelector('.week-nav-btn');
            if (!btn) return null;
            const after = getComputedStyle(btn, '::after');
            const rect = btn.getBoundingClientRect();
            const topInset = parseFloat(after.top) || 0;
            const bottomInset = parseFloat(after.bottom) || 0;
            return {
                boxH: rect.height,
                afterContent: after.content,
                effectiveH: rect.height - topInset - bottomInset,
            };
        }"""
    )
    assert nav_hit and nav_hit["afterContent"] != "none" and nav_hit["effectiveH"] >= 43.5, (
        f"CalendarSheet .week-nav-btn touch height < 44px: {nav_hit}"
    )
    page.locator(".sheet-panel").get_by_role("button", name="닫기").click()
    page.wait_for_timeout(200)

    # Verify B4 floating dock renders in light card colors on default tone T1 and N5~N7 toasts fit cleanly
    sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
    if sw_open.count() > 0:
        sw_open.first.click()
        page.wait_for_timeout(150)
    # 토스트 N7 은 알림이 뜨면 독을 아일랜드로 바꾸므로, 독 색은 상단 배너(N1)로 두고 잰다
    page.locator("button:has-text('N1 · 상단 배너')").first.click()
    page.locator("button:has-text('B4 · 하단 플로팅 알약 독')").first.click()
    page.wait_for_timeout(150)
    dock_bg = page.evaluate(
        "() => { const d = document.querySelector('.floating-dock'); return d ? getComputedStyle(d).backgroundColor : ''; }"
    )
    assert dock_bg == "rgb(255, 255, 255)", f"Expected light card bg on B4 dock (T1), got {dock_bg}"
    for toast_label in ("하단 플로팅 미니 알약", "상단 라이트 캡슐", "독 아일랜드"):
        page.locator(f"button:has-text('{toast_label}')").first.click()
        page.wait_for_timeout(350)
        assert_no_horizontal_overflow(page, f"Toast {toast_label} at 320px 150%")
        if toast_label == "독 아일랜드":
            assert page.locator(".dock-island").count() == 1, "N7 should morph the B4 dock into an island"
            assert page.locator(".floating-dock").count() == 0, "N7 island should replace the dock while visible"

    for report_label in (
        "D1 · 목표 대역 막대",
        "D3 · 영역 추세선",
    ):
        sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
        if sw_open.count() > 0:
            sw_open.first.click()
            page.wait_for_timeout(120)
        page.locator(f"button:has-text('{report_label}')").first.click()
        page.wait_for_timeout(150)
        sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
        if sw_close.count() > 0 and page.get_by_role("dialog").count() == 0:
            sw_close.first.click()
            page.wait_for_timeout(120)
        assert_no_horizontal_overflow(page, f"Report {report_label} week 320px 150%")

    assert page.locator(".day-pick-grid").count() == 0, "Duplicate weekday row below chart should be removed"
    assert page.locator(".cal-meal-dot").count() == 0, "Calendar cells should use clean heatmap without tiny meal dots"
    page.get_by_role("button", name="월간").click()
    page.wait_for_timeout(150)
    assert_no_horizontal_overflow(page, "Report D3 month 320px 150%")

    def pick_switcher(label: str) -> None:
        sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
        if sw_open.count() > 0:
            sw_open.first.click()
            page.wait_for_timeout(120)
        page.locator(f"button:has-text('{label}')").first.click()
        page.wait_for_timeout(150)
        sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
        if sw_close.count() > 0 and page.get_by_role("dialog").count() == 0:
            sw_close.first.click()
            page.wait_for_timeout(120)

    # 리포트 페이지 구성 L0~L5: 주간·월간 모두 320px/150%에서 가로 넘침이 없어야 한다
    page_labels = (
        "L1 · 캘린더 중심",
        "L2 · 인사이트 우선",
        "L3 · 한 카드 탭 전환",
        "L4 · 주 단위 타임라인",
        "L5 · 차트 통합",
        "L0 · 현재 카드 나열",
    )
    for period in ("주간", "월간"):
        for page_label in page_labels:
            pick_switcher(page_label)
            page.get_by_role("button", name=period).click()
            page.wait_for_timeout(150)
            assert_no_horizontal_overflow(page, f"ReportPage {page_label} {period} 320px 150%")
            if page_label.startswith("L3"):
                for tab_name in ("요일", "끼니"):
                    page.get_by_role("button", name=tab_name, exact=True).click()
                    page.wait_for_timeout(120)
                    assert_no_horizontal_overflow(page, f"ReportPage L3 {tab_name} {period} 320px 150%")

    def marked_cells() -> list:
        return page.evaluate(
            "() => Array.from(document.querySelectorAll('.mc-cell.is-marked')).map((el) => el.getAttribute('aria-label'))"
        )

    # L1 + K0 층 칩: 채소/나물을 누르면 주간 채소/나물 태그가 있는 4일(11/26·27·29, 12/02)만 표시된다
    pick_switcher("L1 · 캘린더 중심")
    page.get_by_role("button", name="주간").click()
    page.wait_for_timeout(150)
    assert marked_cells() == [], "L1 default layer should be kcal tone"
    page.get_by_role("button", name="채소/나물 4끼").click()
    page.wait_for_timeout(150)
    marked = marked_cells()
    expected_days = ("11월 26일", "11월 27일", "11월 29일", "12월 2일")
    assert len(marked) == 4 and all(day in m for day, m in zip(expected_days, marked)), f"L1 채소/나물 layer marked: {marked}"
    page.get_by_role("button", name="열량", exact=True).click()
    page.wait_for_timeout(120)

    # 식사 패턴 K0~K5 는 L1·L4 안에서 슬롯 하나로 바뀌어야 한다 (주간·월간, 320px/150%)
    pattern_labels = (
        "K0 · 세 줄 요약",
        "K1 · 막대 + 카운터 + 순위 칩",
        "K2 · 음식 순위 막대 중심",
        "K3 · 달력 층 칩",
        "K4 · 인사이트 문장 3개",
        "K5 · 카드 3장 가로 넘김",
    )
    for page_label in ("L1 · 캘린더 중심", "L4 · 주 단위 타임라인"):
        pick_switcher(page_label)
        for period in ("주간", "월간"):
            page.get_by_role("button", name=period).click()
            page.wait_for_timeout(120)
            for pattern_label in pattern_labels:
                pick_switcher(pattern_label)
                code = pattern_label.split(" ")[0]
                slots = page.locator("[data-pattern-variant]")
                assert slots.count() == 1, f"{page_label} {code} {period}: expected one pattern slot, got {slots.count()}"
                assert slots.first.get_attribute("data-pattern-variant") == code, (
                    f"{page_label} {period}: slot shows {slots.first.get_attribute('data-pattern-variant')} for {code}"
                )
                assert_no_horizontal_overflow(page, f"{page_label} with {code} {period} 320px 150%")

    # K5: 넓은 데스크톱 창에서도 폰 폭 카드는 3열로 눌리지 않고 가로로 넘겨진다
    narrow_viewport = page.viewport_size
    page.set_viewport_size({"width": 1280, "height": 900})
    pick_switcher("L1 · 캘린더 중심")
    pick_switcher("K5 · 카드 3장 가로 넘김")
    k5 = page.evaluate(
        """() => { const c = document.querySelector('.cards');
          return { cw: c.clientWidth, sw: c.scrollWidth,
            first: c.firstElementChild.getBoundingClientRect().width }; }"""
    )
    assert k5["sw"] > k5["cw"] and k5["first"] > k5["cw"] / 2, f"K5 cards should scroll sideways in the phone frame at 1280px: {k5}"
    page.set_viewport_size(narrow_viewport)

    # L1 + K3: 칩 묶음은 슬롯 하나뿐이고, 음주 칩이 페이지 달력을 토·일 2일로 바꾼다
    pick_switcher("L1 · 캘린더 중심")
    page.get_by_role("button", name="주간").click()
    pick_switcher("K3 · 달력 층 칩")
    chip_groups = page.get_by_role("group", name="달력에 표시할 기준")
    assert chip_groups.count() == 1, f"K3 in L1 should replace the page chips, got {chip_groups.count()} groups"
    alcohol_chip = page.get_by_role("button", name="음주 2회")
    alcohol_chip.click()
    page.wait_for_timeout(150)
    assert alcohol_chip.get_attribute("aria-pressed") == "true", "K3 alcohol chip should be pressed"
    marked = marked_cells()
    assert len(marked) == 2 and all("토요일" in m or "일요일" in m for m in marked), f"K3 음주 layer marked: {marked}"
    chip_hit = page.evaluate(
        """() => {
            const chip = document.querySelector('[data-pattern-variant] .chip');
            const after = getComputedStyle(chip, '::after');
            return chip.getBoundingClientRect().height - (parseFloat(after.top) || 0) - (parseFloat(after.bottom) || 0);
        }"""
    )
    assert chip_hit >= 43.5, f"K3 layer chip touch height < 44px: {chip_hit}"
    assert_no_horizontal_overflow(page, "L1 K3 음주 layer 320px 150%")
    pick_switcher("K0 · 세 줄 요약")
    pick_switcher("L0 · 현재 카드 나열")

    # L0 인사이트 I0~I3: 주간·월간 320px/150%에서 넘침 없이, I3 은 펼침 상태를 aria-expanded 로 알린다
    for period in ("주간", "월간"):
        for insight_label in ("I0 · 없음", "I1 · 상단 요약 문장", "I2 · 카드별 한 줄", "I3 · 접이식"):
            pick_switcher(insight_label)
            page.get_by_role("button", name=period).click()
            page.wait_for_timeout(150)
            code = insight_label.split(" ")[0]
            summary = page.locator("[data-insight-variant]")
            if code == "I0":
                assert summary.count() == 0 and page.locator(".card-lead").count() == 0, "I0 should add no sentences"
            elif code == "I1":
                lines = summary.locator("li").count()
                assert 2 <= lines <= 3, f"I1 {period}: expected 2-3 sentences, got {lines}"
            elif code == "I2":
                assert page.locator(".card-lead").count() >= 3, "I2 should put a sentence under the cards"
            else:
                toggle = summary.get_by_role("button")
                assert toggle.get_attribute("aria-expanded") == "false", "I3 should start collapsed"
                toggle.click()
                page.wait_for_timeout(300)
                assert toggle.get_attribute("aria-expanded") == "true", "I3 should expand"
                assert page.locator("#report-summary-list li").count() >= 2, "I3 expanded list should show sentences"
                assert_no_horizontal_overflow(page, f"L0 I3 expanded {period} 320px 150%")
                toggle.click()
                page.wait_for_timeout(300)
                assert toggle.get_attribute("aria-expanded") == "false", "I3 should collapse"
            assert_no_horizontal_overflow(page, f"L0 {code} {period} 320px 150%")

    # I1 + K4: 패턴 문장(K4)과 같은 문장을 요약에서 다시 말하지 않는다
    pick_switcher("I1 · 상단 요약 문장")
    pick_switcher("K4 · 인사이트 문장 3개")
    pattern_texts = set(page.locator("[data-pattern-variant] .insight-text").all_inner_texts())
    summary_texts = set(page.locator("[data-insight-variant] li").all_inner_texts())
    assert pattern_texts and not (pattern_texts & summary_texts), f"I1 repeats K4: {pattern_texts & summary_texts}"
    pick_switcher("K0 · 세 줄 요약")
    pick_switcher("I0 · 없음")

    # Admin mode hides Report tab across nav controls, and multi-role AlertsView fits 320px/150%
    sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
    if sw_open.count() > 0:
        sw_open.first.click()
        page.wait_for_timeout(120)
    page.locator("button:has-text('admin · 운영')").first.click()
    page.wait_for_timeout(150)
    sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
    if sw_close.count() > 0:
        sw_close.first.click()
        page.wait_for_timeout(120)
    assert page.locator(".floating-dock button:has-text('리포트')").count() == 0, "Admin mode should hide 리포트 in B4 dock"
    assert page.locator(".floating-dock button:has-text('운영')").count() == 1, "Admin mode should keep 운영 in B4 dock"

    page.get_by_role("button", name="시안 전환 패널 펼치기").first.click()
    page.get_by_role("button", name="B1 · 하단 3탭바").first.click()
    page.get_by_role("button", name="시안 전환 패널 접기").first.click()
    page.wait_for_timeout(120)
    assert page.locator(".m-tabbar button:has-text('리포트')").count() == 0, "Admin mode should hide 리포트 in B1 tab bar"
    assert page.locator(".m-tabbar button:has-text('운영')").count() == 1, "Admin mode should keep 운영 in B1 tab bar"

    page.locator("button[aria-label^='알림함 열기']").click()
    page.wait_for_timeout(150)
    assert_no_horizontal_overflow(page, "Multi-role AlertsView 320px 150%")
    assert page.locator(".alert-filter-btn").count() == 4, f"Expected 4 role filter chips in R4 alerts, got {page.locator('.alert-filter-btn').count()}"
    page.get_by_role("button", name="김트레이너님의 댓글").click()
    page.wait_for_timeout(150)
    assert page.get_by_role("button", name="식사 관리").count() >= 1, "Tapping trainee alert should switch to trainee meal detail"
    page.close()

    # Check single-line Report headers/metrics at standard 390px viewport across D1/D3
    rpage = open_app(browser, base_url, width=390, height=844)
    rpage.wait_for_timeout(200)
    for report_label in (
        "D1 · 목표 대역 막대",
        "D3 · 영역 추세선",
    ):
        sw_open = rpage.get_by_role("button", name="시안 전환 패널 펼치기")
        if sw_open.count() > 0:
            sw_open.first.click()
            rpage.wait_for_timeout(100)
        rpage.locator(f"button:has-text('{report_label}')").first.click()
        rpage.wait_for_timeout(150)
        sw_close = rpage.get_by_role("button", name="시안 전환 패널 접기")
        if sw_close.count() > 0:
            sw_close.first.click()
            rpage.wait_for_timeout(100)
        wrapped = rpage.evaluate(
            """() => {
                const bad = [];
                const rows = document.querySelectorAll(
                    '.report-card-head, .hero-top-row, .hero-val-row, .tag-list-row, .ratio-legend, .inspect-top'
                );
                for (const row of rows) {
                    const children = Array.from(row.children).filter((el) => el.getBoundingClientRect().height > 0);
                    const tops = children.map((el) => Math.round(el.getBoundingClientRect().top));
                    if (tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 10) {
                        bad.push({ cls: row.className, tops, text: row.innerText });
                    }
                    for (const child of children) {
                        const cs = getComputedStyle(child);
                        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
                        if (child.getBoundingClientRect().height > lh * 1.7) {
                            bad.push({ cls: child.className, h: child.getBoundingClientRect().height, lh, text: child.innerText });
                        }
                    }
                }
                return bad;
            }"""
        )
        assert not wrapped, f"Unexpected multi-line wrap in {report_label} at 390px: {wrapped}"
    rpage.close()


def check_calendar_sheet_stable_height(browser, base_url: str) -> None:
    # 달 길이(4~6주)가 달라도 시트 높이가 같아야 '이전 달'·'다음 달' 버튼이 제자리에 있다
    for width, scale in ((390, None), (320, "150%")):
        page = open_app(browser, base_url, width=width, height=844 if width == 390 else 720)
        if scale:
            page.evaluate(f"document.documentElement.style.fontSize = '{scale}'")
        page.wait_for_timeout(150)
        page.get_by_role("button", name="달력에서 날짜 선택").click()
        page.wait_for_timeout(400)
        prev = page.get_by_role("button", name="이전 달")
        first_top = prev.bounding_box()["y"]
        for step in range(12):
            prev.click()
            page.wait_for_timeout(120)
            top = prev.bounding_box()["y"]
            assert abs(top - first_top) < 0.5, (
                f"CalendarSheet '이전 달' moved at {width}px {scale or '100%'} after {step + 1} clicks: {first_top} -> {top}"
            )
        page.close()


def check_add_batch_and_kcal_edit(browser, base_url: str) -> None:
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    use_inline_detail(page)

    def detail_total() -> int:
        return int(page.locator(".kcal-hero-row .kcal-big").first.inner_text().replace(",", ""))

    def row_kcal(name: str) -> str:
        return page.locator(".food-edit-row", has_text=name).first.locator(".item-kcal").inner_text()

    page.locator(".slot-tile-btn", has_text="아침").first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name="상세 · 정정").first.click()
    page.wait_for_timeout(300)

    # Given: 아침 620kcal, 연어 구이 312kcal
    assert detail_total() == 620, f"breakfast total should start at 620, got {detail_total()}"
    salmon_before = row_kcal("연어 구이")
    assert salmon_before.startswith("312 kcal"), f"salmon row: {salmon_before!r}"

    # When: 한 번에 두 음식(삶은 계란 100g, 흰쌀밥 200g)을 추가하면
    page.get_by_role("button", name="+ 추가").click()
    page.wait_for_timeout(250)
    page.get_by_label("음식 이름 1").fill("삶은 계란")
    page.get_by_label("중량 (g) 1").fill("100")
    page.get_by_role("button", name="+ 한 줄 더").click()
    page.get_by_label("음식 이름 2").fill("흰쌀밥")
    page.get_by_label("중량 (g) 2").fill("200")
    assert page.get_by_role("button", name="2번 음식 지우기").count() == 1, "each row needs a remove button"
    assert_no_horizontal_overflow(page, "addItem sheet 2 rows 320px 150%")
    page.get_by_role("button", name="추가하고 계산").click()
    page.wait_for_timeout(200)

    # Then: 두 줄이 함께 계산 중으로 나타나고, 끝나면 함께 준비된다
    pending = page.locator(".food-edit-row.is-pending")
    assert pending.count() == 2, f"both added rows should be pending together, got {pending.count()}"
    page.wait_for_timeout(1500)
    assert page.locator(".food-edit-row.is-pending").count() == 0, "added rows should become ready together"
    # 키워드 표: 계란 1.5kcal/g → 150, 밥 1.45kcal/g → 290. 기존 항목은 그대로
    assert row_kcal("삶은 계란").startswith("150 kcal"), row_kcal("삶은 계란")
    assert row_kcal("흰쌀밥").startswith("290 kcal"), row_kcal("흰쌀밥")
    assert row_kcal("연어 구이") == salmon_before, "existing item must not change"
    assert detail_total() == 620 + 150 + 290, f"total should grow by 440, got {detail_total()}"
    assert page.locator('[data-food-tag="달걀/두부"]').count() == 1, "egg should add the 달걀/두부 tag"

    # When: 연어 구이 kcal 을 400 으로 직접 고치면 (g 은 0 이면 안 된다)
    page.locator(".food-edit-row", has_text="연어 구이").first.click()
    page.wait_for_timeout(250)
    grams = page.get_by_label("중량 (g)", exact=True)
    kcal = page.get_by_label("열량 (kcal)", exact=True)
    assert grams.get_attribute("inputmode") in ("numeric", "decimal"), "grams input needs numeric keyboard"
    grams.fill("0")
    page.get_by_role("button", name="저장").click()
    page.wait_for_timeout(150)
    assert page.get_by_role("alert").filter(has_text="0보다").count() == 1, "grams 0 should show an inline error"
    grams.fill("150")
    kcal.fill("400")
    assert_no_horizontal_overflow(page, "editGrams sheet kcal 320px 150%")
    page.get_by_role("button", name="저장").click()
    page.wait_for_timeout(300)

    # Then: 직접 수정 표시가 붙고 합계가 88 늘어난다
    assert "직접 수정" in row_kcal("연어 구이"), row_kcal("연어 구이")
    assert row_kcal("연어 구이").startswith("400 kcal"), row_kcal("연어 구이")
    assert detail_total() == 620 + 440 + 88, f"total after kcal edit: {detail_total()}"
    assert_no_horizontal_overflow(page, "MealDetail after kcal edit 320px 150%")
    page.close()


def check_past_date_blocked_upload(browser, base_url: str) -> None:
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    use_inline_detail(page)

    # Given: 회원이 9일 전(11/23 월) 날짜를 고르면
    page.get_by_role("button", name="이전 주").first.click()
    page.wait_for_timeout(300)
    page.get_by_role("button", name=re.compile(r"^11월 23일")).first.click()
    page.wait_for_timeout(250)
    assert "(열람만)" not in page.content(), "read-only label text should be gone"
    assert page.locator(".readonly-banner").count() == 0, "read-only banner should be gone"

    # When: 비어 있는 간식 칸의 기록하기를 누르면
    page.locator(".slot-tile-btn", has_text="간식").first.click()
    page.wait_for_timeout(150)
    upload = page.get_by_role("button", name="기록하기").first
    assert upload.get_attribute("aria-disabled") == "true", "past-date upload should be aria-disabled"
    upload.click(force=True)
    page.wait_for_timeout(300)

    # Then: 업로드 시트는 열리지 않고 이유 알림이 뜬다
    assert page.get_by_role("dialog").count() == 0, "blocked upload must not open the sheet"
    assert page.get_by_text("7일이 지난 날짜에는 식사를 올릴 수 없어요").count() >= 1, "info toast with reason"
    assert_no_horizontal_overflow(page, "Past date blocked upload 320px 150%")
    page.close()


def check_food_tag_removal(browser, base_url: str) -> None:
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    use_inline_detail(page)

    def pick_switcher(label: str) -> None:
        sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
        if sw_open.count() > 0:
            sw_open.first.click()
            page.wait_for_timeout(120)
        page.locator("button", has_text=label).first.click()
        page.wait_for_timeout(250)
        sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
        if sw_close.count() > 0 and page.get_by_role("dialog").count() == 0:
            sw_close.first.click()
            page.wait_for_timeout(120)

    # Given: 리포트 L1 주간 밥 칩은 8끼 (오늘 아침 포함)
    pick_switcher("L1 · 캘린더 중심")
    page.get_by_role("button", name="주간").click()
    page.wait_for_timeout(150)
    assert page.get_by_role("button", name="밥 8끼").count() == 1, "L1 week should start with 밥 8끼"

    # When: 회원이 오늘 아침 상세에서 밥 태그를 지우면
    page.get_by_role("button", name="오늘", exact=True).first.click()
    page.wait_for_timeout(200)
    page.locator(".slot-tile-btn", has_text="아침").first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name="상세 · 정정").first.click()
    page.wait_for_timeout(300)
    remove = page.get_by_role("button", name="밥 태그 지우기")
    assert remove.count() == 1, "trainee should see a remove button per tag"
    assert remove.evaluate("(el) => el.getBoundingClientRect().height") >= 43.5, "tag remove target < 44px"
    remove.click()
    page.wait_for_timeout(150)

    # Then: 칩이 사라지고 리포트 L1 주간 밥 칩은 7끼가 된다
    assert page.locator('[data-food-tag="밥"]').count() == 0, "removed tag chip should disappear"
    assert page.locator("[data-food-tag]").count() == 2, "other tags should stay"
    assert_no_horizontal_overflow(page, "MealDetail tag chips 320px 150%")
    pick_switcher("L1 · 캘린더 중심")
    page.get_by_role("button", name="주간").click()
    page.wait_for_timeout(150)
    assert page.get_by_role("button", name="밥 7끼").count() == 1, "L1 week food chip should drop to 7끼"

    # 트레이너 상세: 정정 버튼은 보이지만 aria-disabled 이고, 누르면 이유 알림만 뜬다
    pick_switcher("트레이너 · 회원상세")
    page.locator(".slot-tile-btn", has_text="아침").first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name="상세 · 댓글").first.click()
    page.wait_for_timeout(300)
    assert page.get_by_role("button", name="태그 지우기").count() == 0, "trainer gets no tag remove buttons (hidden to avoid clutter)"
    place_before = page.locator("[data-meal-place-source]").inner_text()
    trainer_place = page.get_by_role("radiogroup", name="장소 정정").get_by_role("radio", name="집밥")
    assert trainer_place.get_attribute("aria-disabled") == "true", "trainer place correction should be aria-disabled"
    assert trainer_place.get_attribute("disabled") is None, "blocked controls stay focusable (no native disabled)"
    # Playwright 는 aria-disabled 를 '사용 불가'로 보고 클릭을 기다리므로 사용자 클릭을 force 로 흉내 낸다
    trainer_place.click(force=True)
    page.wait_for_timeout(300)
    assert page.get_by_text("숫자·태그 정정은 회원만 할 수 있어요").count() >= 1, "blocked click should show an info toast"
    assert page.locator("[data-meal-place-source]").inner_text() == place_before, "blocked click must not change place"
    assert page.get_by_role("button", name="+ 추가").get_attribute("aria-disabled") == "true", "trainer add food blocked"
    assert page.locator('.food-edit-row[aria-disabled="true"]').count() >= 1, "trainer food rows blocked"
    page.close()


def check_upload_extra_variants_and_detail(browser, base_url: str) -> None:
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    use_inline_detail(page)

    def pick_switcher(label: str) -> None:
        sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
        if sw_open.count() > 0:
            sw_open.first.click()
            page.wait_for_timeout(120)
        page.locator("button", has_text=label).first.click()
        page.wait_for_timeout(250)
        sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
        if sw_close.count() > 0 and page.get_by_role("dialog").count() == 0:
            sw_close.first.click()
            page.wait_for_timeout(120)

    def touch_height(locator) -> float:
        return locator.evaluate("(el) => el.getBoundingClientRect().height")

    # 업로드 추가 입력 U1(기본)·U3: 시트를 열고 장소·음주를 고른 뒤 aria 상태와 가로 넘침을 본다
    for label in ("U1 · 설명 아래 칩 한 줄", "U3 · 아이콘 세그먼트"):
        pick_switcher(label)
        code = label.split(" ")[0]
        sheet = page.get_by_role("dialog")
        assert sheet.count() == 1, f"{code}: picking the upload axis should open the upload sheet"
        group = sheet.get_by_role("radiogroup", name="장소 (선택)")
        assert group.count() == 1, f"{code}: place radiogroup with accessible name missing"
        takeout = group.get_by_role("radio", name="포장")
        takeout.click()
        assert takeout.get_attribute("aria-checked") == "true", f"{code}: 포장 should be checked"
        takeout.click()
        assert takeout.get_attribute("aria-checked") == "false", f"{code}: second tap should clear the place"
        takeout.click()
        checked = group.locator('[role="radio"][aria-checked="true"]')
        assert checked.count() == 1, f"{code}: exactly one place should be checked"
        alcohol = sheet.get_by_role("button", name="술 마셨어요")
        alcohol.click()
        assert alcohol.get_attribute("aria-pressed") == "true", f"{code}: alcohol toggle should be pressed"
        assert touch_height(takeout) >= 43.5 and touch_height(alcohol) >= 43.5, f"{code}: touch target < 44px"
        assert_no_horizontal_overflow(page, f"Upload {code} 320px 150%")
        if code != "U3":
            page.locator(".sheet-panel").get_by_role("button", name="닫기").click()
            page.wait_for_timeout(250)

    # E2E: U3 시트에서 포장을 고르고 올리면 점심 상세에 포장이 사용자 입력으로 보인다
    sheet = page.get_by_role("dialog")
    sheet.locator("#upload-note").fill("김밥 한 줄")
    sheet.get_by_role("button", name="올리고 바로 결과 보기").click()
    page.wait_for_timeout(400)
    page.locator(".slot-tile-btn", has_text="점심").first.click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name="상세 · 정정").first.click()
    page.wait_for_timeout(400)
    place_row = page.locator("[data-meal-place-source]")
    assert place_row.get_attribute("data-meal-place-source") == "user", "uploaded place should be user input"
    place_text = place_row.inner_text()
    assert "포장" in place_text and "사용자 입력" in place_text, f"detail place row: {place_text!r}"
    assert page.get_by_role("radiogroup", name="장소 정정").count() == 1, "trainee should get one-tap place correction"
    assert_no_horizontal_overflow(page, "MealDetail place/alcohol 320px 150%")
    page.close()


def check_real_photos(browser, base_url: str) -> None:
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)

    def pick_switcher(label: str) -> None:
        sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
        if sw_open.count() > 0:
            sw_open.first.click()
            page.wait_for_timeout(120)
        page.locator("button", has_text=label).first.click()
        page.wait_for_timeout(250)
        sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
        if sw_close.count() > 0 and page.get_by_role("dialog").count() == 0:
            sw_close.first.click()
            page.wait_for_timeout(120)

    thumbs = page.locator(".photo-thumb img")
    file_input = page.locator('.sheet-panel input[type="file"]')

    # Given 점심 업로드 시트, When 사진 3장을 고르면, Then 식사 한도 2장만 담고 안내한다
    pick_switcher("U1 · 설명 아래 칩 한 줄")
    assert file_input.get_attribute("accept") == "image/*", "file input should accept images"
    assert file_input.get_attribute("multiple") is not None, "file input should allow multiple"
    file_input.set_input_files([PHOTO_TALL, PHOTO_WIDE, PHOTO_SQUARE])
    page.wait_for_timeout(200)
    assert thumbs.count() == 2, f"meal keeps the first 2 photos, got {thumbs.count()}"
    assert page.get_by_text("식사 사진은 2장까지 올릴 수 있어요").count() >= 1, "over-limit info toast missing"
    # 열린 시트가 뒤쪽 알림을 가리므로 시트 안 안내도 함께 본다
    assert "2장까지" in page.locator(".sheet-panel .photo-notice[role=status]").inner_text(), "in-sheet over-limit notice missing"
    remove_second = page.get_by_role("button", name="사진 2 지우기")
    box = remove_second.bounding_box()
    assert box["width"] >= 44 and box["height"] >= 44, f"photo remove target < 44px: {box}"
    remove_second.click()
    page.wait_for_timeout(150)
    assert thumbs.count() == 1, "removing a photo should drop its thumbnail"
    file_input.set_input_files([PHOTO_SMALL])
    page.wait_for_timeout(200)
    assert thumbs.count() == 2, "re-adding after removal should fill back to 2"
    assert_no_horizontal_overflow(page, "Upload sheet with 2 photos 320px 150%")

    # When 올리면, Then 오늘 화면의 모든 조합이 올린 사진(blob:)을 보여 준다 (P1 을 마지막에 둔다)
    page.get_by_role("button", name="올리고 바로 결과 보기").click()
    page.wait_for_timeout(400)
    for combo in (*[c for c in TODAY_COMBOS if not c.startswith("P1 ")], "P1 · 4링+4타일"):
        pick_switcher(combo)
        assert page.locator('img[src^="blob:"]').count() >= 1, f"{combo}: uploaded photo should render"
        assert_no_horizontal_overflow(page, f"{combo} with uploaded photos 320px 150%")

    # 상세: 두 장 갤러리, 1/2 표시, 다음 사진 버튼으로 2/2
    page.locator(".slot-tile-btn", has_text="점심").first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name="상세 · 정정").first.click()
    page.wait_for_timeout(400)
    gallery = page.locator("[data-photo-gallery]")
    assert gallery.locator('img[src^="blob:"]').count() == 2, "detail gallery should hold both photos"
    assert gallery.get_by_role("img", name="점심 사진 2장 중 1").count() == 1, "gallery image accessible name"
    counter = gallery.get_by_role("button", name=re.compile("다음 사진 보기"))
    assert counter.inner_text().strip() == "1/2", f"gallery counter: {counter.inner_text()!r}"
    counter.click()
    page.wait_for_timeout(600)
    assert counter.inner_text().strip() == "2/2", f"gallery counter after next: {counter.inner_text()!r}"
    assert_no_horizontal_overflow(page, "Detail gallery 320px 150%")
    page.close()

    # 간식은 4장까지: 5장을 고르면 앞의 4장만 담는다
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    page.locator(".slot-tile-btn", has_text="간식").first.click()
    page.wait_for_timeout(300)
    snack_input = page.locator('.sheet-panel input[type="file"]')
    snack_input.set_input_files([PHOTO_TALL, PHOTO_WIDE, PHOTO_SQUARE, PHOTO_SMALL, PHOTO_TALL])
    page.wait_for_timeout(200)
    assert page.locator(".photo-thumb img").count() == 4, "snack keeps the first 4 photos"
    assert page.get_by_text("간식 사진은 4장까지 올릴 수 있어요").count() >= 1, "snack over-limit toast missing"
    assert page.get_by_role("button", name="+ 사진 추가").count() == 0, "add button hides at the limit"
    assert page.get_by_role("radiogroup", name="장소 (선택)").count() == 1, "default upload sheet (U1) shows place input"
    assert_no_horizontal_overflow(page, "Snack upload with 4 photos 320px 150%")
    page.close()


def check_toast_burst(browser, base_url: str) -> None:
    # 알림 3개 연속(성공 → 오류 → 일반, 0.7초 간격): 오류가 남고 +2, 버튼은 알림함
    combos = [(n, "B1 · 하단 3탭바") for n in ("N1", "N2", "N3", "N5", "N6", "N7")] + [("N7", "B4 · 하단 플로팅 알약 독")]
    for code, nav in combos:
        page = open_app(browser, base_url, width=320, height=720)
        page.evaluate("document.documentElement.style.fontSize = '150%'")
        page.wait_for_timeout(150)
        page.get_by_role("button", name="시안 전환 패널 펼치기").first.click()
        page.locator("button", has_text=nav).first.click()
        page.locator("button", has_text=f"{code} · ").first.click()
        page.wait_for_timeout(200)
        page.get_by_role("button", name="알림 3개 연속").click()
        page.get_by_role("button", name="시안 전환 패널 접기").first.click()
        page.wait_for_timeout(1900)
        label = f"Toast burst {code}/{nav[:2]}"
        assert page.get_by_text("알림 2건 더").count() == 1, f"{label}: burst count text missing"
        visible_title = page.locator(".toast-title, .notice-title").first.inner_text()
        assert visible_title == "분석에 실패했어요", f"{label}: error should stay on screen, got {visible_title!r}"
        live = page.locator(".sr-only[role=status]").first.inner_text()
        assert "분석에 실패했어요" not in live and live.strip(), f"{label}: live region should hold only the newest toast, got {live!r}"
        inbox = page.get_by_role("button", name="알림함", exact=True)
        assert inbox.count() == 1, f"{label}: burst CTA should read 알림함"
        box = inbox.bounding_box()
        covered = page.evaluate(
            "([x, y]) => { const el = document.elementFromPoint(x, y); return el ? el.closest('button')?.textContent?.trim() ?? el.tagName : ''; }",
            [box["x"] + box["width"] / 2, box["y"] + box["height"] / 2],
        )
        assert covered == "알림함", f"{label}: CTA overlapped by {covered!r}"
        if code == "N7":
            island = page.locator("[data-fb*='Toast N7']").first.bounding_box()
            assert island["height"] >= 44 and island["width"] >= 200, f"{label}: island collapsed {island}"
        assert_no_horizontal_overflow(page, f"{label} 320px 150%")
        inbox.click()
        page.wait_for_timeout(300)
        assert page.locator("section[data-fb='알림함 · 최근 알림 목록']").count() == 1, f"{label}: 알림함 should open the inbox"
        assert page.get_by_text("알림 2건 더").count() == 0, f"{label}: acting should clear the count"
        page.close()


CONTRAST_JS = """(el) => {
    const parse = (c) => {
        const m = c.match(/color\\(srgb ([\\d.e-]+) ([\\d.e-]+) ([\\d.e-]+)(?: \\/ ([\\d.]+))?\\)/);
        if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : Number(m[4])];
        const n = c.match(/rgba?\\(([\\d.]+), ([\\d.]+), ([\\d.]+)(?:, ([\\d.]+))?\\)/);
        return n ? [Number(n[1]), Number(n[2]), Number(n[3]), n[4] === undefined ? 1 : Number(n[4])] : [0, 0, 0, 0];
    };
    const lum = ([r, g, b]) => {
        const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    let node = el, bg = null;
    while (node && node instanceof Element) {
        const c = parse(getComputedStyle(node).backgroundColor);
        if (c[3] > 0.5) { bg = c; break; }
        node = node.parentElement;
    }
    const fg = parse(getComputedStyle(el).color);
    const [a, b] = [lum(fg), lum(bg || [255, 255, 255])].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
}"""


def open_switcher_pick(page: Page, label: str) -> None:
    sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
    if sw_open.count() > 0:
        sw_open.first.click()
        page.wait_for_timeout(100)
    page.locator(".switcher-host button", has_text=label).first.click()
    page.wait_for_timeout(250)
    sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
    if sw_close.count() > 0 and page.get_by_role("dialog").count() == 0:
        sw_close.first.click()
        page.wait_for_timeout(100)


def new_320_page(browser, base_url: str) -> Page:
    page = open_app(browser, base_url, width=320, height=720)
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    return page


def go_to_nov_28(page: Page) -> None:
    # 11월 28일(d13): 점심 확인 필요 · 저녁 분석 실패 · 간식 예산 보류, 오늘에서 4일 전이라 고칠 수 있다
    page.get_by_role("button", name="이전 주").first.click()
    page.wait_for_timeout(300)
    page.get_by_role("button", name=re.compile(r"^11월 28일")).first.click()
    page.wait_for_timeout(300)


def open_detail(page: Page, slot: str) -> None:
    page.locator(".slot-tile-btn", has_text=slot).first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name=f"{slot} 상세 보기", exact=True).click()
    page.wait_for_timeout(400)


def check_primary_button_variants(browser, base_url: str) -> None:
    # 주 버튼 Q0~Q3: 모든 톤에서 상세 확인 화면(W1 카드)의 주 버튼 글자 대비 4.5:1 이상, 앱 공통 주 버튼과 같은 모양
    page = new_320_page(browser, base_url)
    for tone in [f"T{n} · " for n in range(1, 11)]:
        open_switcher_pick(page, tone)
        for q in ("Q0 · ", "Q1 · ", "Q2 · ", "Q3 · "):
            open_switcher_pick(page, q)
            page.locator(".slot-tile-btn", has_text="점심").first.click()
            page.get_by_role("button", name="점심 사진 확인하기").click()
            page.wait_for_timeout(300)
            confirm = page.locator("[data-meal-state='needs_confirmation'] .soft-cta")
            ratio = confirm.evaluate(CONTRAST_JS)
            assert ratio >= 4.5, f"{tone}{q} confirm primary contrast {ratio:.2f}"
            same = page.evaluate(
                "() => { const a = getComputedStyle(document.querySelector('[data-meal-state] .soft-cta'));"
                " const probe = document.createElement('button'); probe.className = 'soft-cta';"
                " document.querySelector('.w-card').appendChild(probe);"
                " const b = getComputedStyle(probe); const r = a.color === b.color && a.backgroundColor === b.backgroundColor;"
                " probe.remove(); return r; }"
            )
            assert same, f"{tone}{q}: confirm primary should match the app-wide primary"
            badge_ratio = page.locator("[data-meal-state] .alert-badge").evaluate(CONTRAST_JS)
            assert badge_ratio >= 4.5, f"{tone}{q}: state badge contrast {badge_ratio:.2f}"
            assert_no_horizontal_overflow(page, f"Detail confirm {tone}{q} 320px 150%")
            page.get_by_role("button", name="오늘", exact=True).first.click()
            page.wait_for_timeout(200)
    page.close()

    # 업로드 시트의 주 버튼도 같은 변수로 바뀐다 (T1·T6)
    for tone in ("T1 · ", "T6 · "):
        for q in ("Q0 · ", "Q1 · ", "Q2 · ", "Q3 · "):
            page = new_320_page(browser, base_url)
            open_switcher_pick(page, tone)
            open_switcher_pick(page, q)
            page.locator(".slot-tile-btn", has_text="간식").first.click()
            page.wait_for_timeout(300)
            submit = page.get_by_role("button", name="올리고 바로 결과 보기")
            ratio = submit.evaluate(CONTRAST_JS)
            assert ratio >= 4.5, f"upload {tone}{q} primary contrast {ratio:.2f}"
            assert_no_horizontal_overflow(page, f"Upload sheet {tone}{q} 320px 150%")
            page.close()


def check_confirm_cue_per_combo(browser, base_url: str) -> None:
    # 오늘 화면의 사진 확인 표시: P1·P4·P10 은 타일 배지 + 선택한 식사 자리, P3·P7·P11 은 식사 카드 안 한 줄, P9 는 행 안 배지
    for tone in ("T1 · ", "T6 · "):
        for combo in TODAY_COMBOS:
            page = new_320_page(browser, base_url)
            open_switcher_pick(page, tone)
            open_switcher_pick(page, combo)
            assert page.get_by_text("맞으면 바로 계산해요").count() == 0, f"{combo}: no sub-copy in today view"
            assert page.locator("[data-confirm-badge]").count() >= 1, f"{tone}{combo}: confirm badge missing"
            badge_ratio = page.locator("[data-confirm-badge]").first.evaluate(CONTRAST_JS)
            assert badge_ratio >= 4.5, f"{tone}{combo}: badge contrast {badge_ratio:.2f}"
            if combo.startswith("P9"):
                page.locator("button.toss-meal-item", has_text="치킨 샌드위치").first.click()
            elif combo.startswith(("P1 ", "P4 ", "P10 ")):
                # Given 기본 선택은 가장 늦은 저녁(계산 중)이라 확인 표시가 없다
                assert page.locator("[data-confirm-cue-row], [data-meal-cue]").count() == 0, f"{combo}: no cue until lunch is selected"
                page.locator(".slot-tile-btn", has_text="점심").first.click()
                page.wait_for_timeout(150)
                assert page.locator("[data-meal-cue='lunch']").count() == 1, f"{combo}: cue in selected-meal area"
                assert_no_horizontal_overflow(page, f"{tone}{combo} confirm cue 320px 150%")
                page.get_by_role("button", name="점심 사진 확인하기").click()
            else:
                row = page.locator("[data-confirm-cue-row='lunch']")
                assert row.count() == 1, f"{combo}: one-line cue inside the lunch card"
                height = row.bounding_box()["height"]
                assert height >= 44, f"{combo}: cue row shorter than 44px ({height})"
                assert row.locator(".trunc").get_attribute("title") == "점심 사진 확인이 필요해요"
                assert_no_horizontal_overflow(page, f"{tone}{combo} confirm cue 320px 150%")
                page.get_by_role("button", name="점심 사진 확인하기").click()
            page.wait_for_timeout(400)
            assert page.locator("[data-meal-state='needs_confirmation']").count() == 1, f"{combo}: cue opens detail"
            page.get_by_role("button", name="음식 맞아요").click()
            page.wait_for_timeout(300)
            assert page.locator("[data-meal-state='queued']").count() == 1, f"{combo}: confirm ends in queued"
            page.close()


def check_selected_meal_area(browser, base_url: str) -> None:
    # 선택한 식사 자리: 모든 상태가 같은 높이, 확인 표시는 선택한 식사 하나만, 타일 배지는 모두에
    def area_height(page: Page, slot: str) -> float:
        page.locator(".slot-tile-btn", has_text=slot).first.click()
        page.wait_for_timeout(200)
        if page.get_by_role("dialog").count() > 0:
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
        area = page.locator("[data-selected-meal]")
        assert area.count() == 1, f"one selected-meal area ({slot})"
        return area.bounding_box()["height"]

    for combo in ("P1 · 4링+4타일", "P10 · 4링+통합 식사 카드"):
        for width, scale in ((390, None), (320, "150%")):
            page = open_app(browser, base_url, width=width, height=800)
            if scale:
                page.evaluate(f"document.documentElement.style.fontSize = '{scale}'")
            open_switcher_pick(page, combo)
            # Given 오늘: 아침 분석 완료 · 점심 확인 필요 · 저녁 계산 중 · 간식 비어 있음
            heights = {slot: area_height(page, slot) for slot in ("아침", "점심", "저녁", "간식")}
            # Given 11월 28일: 저녁 분석 실패 · 간식 한도 대기
            go_to_nov_28(page)
            heights |= {f"28일 {slot}": area_height(page, slot) for slot in ("저녁", "간식")}
            assert max(heights.values()) - min(heights.values()) <= 1, f"{combo} {width}px: area heights differ {heights}"

            # 확인 필요(점심)와 실패(저녁) 두 식사: 타일 배지는 둘 다, 확인 표시는 선택한 식사 하나만
            assert page.locator(".slot-tile-btn [data-confirm-badge]").count() == 1, f"{combo}: confirm tile badge"
            assert page.locator(".slot-tile-btn [data-failed-badge]").count() == 1, f"{combo}: failed tile badge"
            for slot, key in (("점심", "lunch"), ("저녁", "dinner")):
                page.locator(".slot-tile-btn", has_text=slot).first.click()
                page.wait_for_timeout(150)
                cues = page.locator("[data-meal-cue], [data-confirm-cue-row]")
                assert cues.count() == 1 and cues.first.get_attribute("data-meal-cue") == key, f"{combo}: cue follows selection to {slot}"
            assert_no_horizontal_overflow(page, f"{combo} selected-meal area {width}px")
            page.close()


def check_merged_cards_and_headline(browser, base_url: str) -> None:
    # Given 오늘: 아침 08:30 분석 완료, 점심 12:40 확인 필요, 저녁 19:15 계산 중 → 기본 선택은 저녁
    for combo, card in (("P10 · 4링+통합 식사 카드", "P10 · "), ("P4 · 코치/큐 피드", "P4 · 포토 스트립")):
        page = open_app(browser, base_url, width=360, height=800)
        open_switcher_pick(page, combo)
        merged = page.locator(f"section[data-fb^='{card}']")
        assert merged.count() == 1, f"{combo}: one merged card"
        assert merged.locator(".tiles-4").count() == 1 and merged.locator(".merged-focus").count() == 1, f"{combo}: tiles and selected meal share a card"
        current = merged.locator(".slot-tile-btn[aria-current='true']")
        assert current.count() == 1 and "저녁" in current.inner_text(), f"{combo}: latest meal (저녁) selected by default"
        assert "저녁" in merged.locator(".merged-focus").inner_text(), f"{combo}: selected block shows 저녁"
        page.close()

    # P7·P3 첫 카드: 남은 열량 헤드라인 + 영양소별 먹은/목표 g, 360px 에서 한 줄
    for combo in ("P7 · 에디토리얼 저널", "P3 · 밀리그램 피드"):
        page = open_app(browser, base_url, width=360, height=800)
        open_switcher_pick(page, combo)
        hero = page.locator("section.toss-hero")
        assert "더 먹을 수 있어요" in hero.inner_text() or "여유 있게" in hero.inner_text(), f"{combo}: headline"
        cells = hero.locator("[data-macro]")
        assert cells.count() == 3, f"{combo}: three macros"
        for target in ("/220g", "/130g", "/60g"):
            assert target in hero.inner_text(), f"{combo}: eaten/target {target}"
        assert hero.get_by_role("img", name=re.compile("목표의 \\d+%")).count() == 3, f"{combo}: per-macro meter names"
        tops = {round(cells.nth(i).bounding_box()["y"]) for i in range(3)}
        assert len(tops) == 1, f"{combo}: macros fit one row at 360px ({tops})"
        page.close()
        page = new_320_page(browser, base_url)
        open_switcher_pick(page, combo)
        assert_no_horizontal_overflow(page, f"{combo} headline 320px 150%")
        page.close()

    # P9 은 목표 표기 그대로, P11 첫 카드는 P1 의 4링
    page = open_app(browser, base_url, width=360, height=800)
    open_switcher_pick(page, "P9 · 토스 클린 업로드")
    assert "목표 220g" in page.locator("section.toss-hero").inner_text(), "P9 keeps goal wording"
    open_switcher_pick(page, "P11 · 밀리그램 피드 + 4링")
    assert page.locator("[data-fb='P1 · 오늘 섭취 요약 카드 (4링)']").count() == 1, "P11 starts with the 4-ring card"
    assert page.locator("[data-fb='P3 · 밀리그램 식사 카드']").count() == 4, "P11 keeps the feed cards"
    page.close()


def check_detail_state_views(browser, base_url: str) -> None:
    # 분석 중(오늘 저녁): 상태 문구, 음식 목록·태그 잠김 + 이유 알림, 장소와 댓글은 된다
    page = new_320_page(browser, base_url)
    use_inline_detail(page)
    open_detail(page, "저녁")
    state = page.locator("[data-meal-state='queued']")
    assert state.count() == 1 and state.get_by_role("heading", name="저녁 분석 중").count() == 1, "queued state view"
    assert "15분" in state.get_by_role("status").inner_text(), "queued state explains the wait"
    assert page.get_by_role("button", name="태그 지우기").count() == 0, "tags locked while analyzing"
    add = page.get_by_role("button", name="+ 추가")
    assert add.get_attribute("aria-disabled") == "true", "food add locked while analyzing"
    add.click(force=True)
    page.wait_for_timeout(300)
    assert page.get_by_text("분석이 끝나면 고칠 수 있어요").count() >= 1, "analysis lock toast"
    takeout = page.get_by_role("radiogroup", name="장소 정정").get_by_role("radio", name="포장")
    assert takeout.get_attribute("aria-disabled") is None, "place stays editable while analyzing"
    takeout.click()
    assert takeout.get_attribute("aria-checked") == "true", "place correction applies while analyzing"
    before = page.locator(".comment-bubble").count()
    page.locator("#c-input").fill("사진 다시 볼게요")
    page.get_by_role("button", name="보내기").click()
    page.wait_for_timeout(200)
    assert page.locator(".comment-bubble").count() == before + 1, "comment still sendable while analyzing"
    assert_no_horizontal_overflow(page, "Detail queued 320px 150%")
    page.close()

    # 11월 28일: 확인 필요 → 음식 맞아요 → 분석 중, 실패 → 설명 고쳐 다시 분석, 예산 보류 문구
    page = new_320_page(browser, base_url)
    use_inline_detail(page)
    go_to_nov_28(page)
    open_detail(page, "점심")
    assert page.locator("[data-meal-state='needs_confirmation']").count() == 1, "needs_confirmation view"
    assert page.get_by_role("heading", name="음식 사진이 맞나요?").count() == 1
    assert page.get_by_role("button", name="태그 지우기").count() == 0, "tags locked while confirming"
    assert_no_horizontal_overflow(page, "Detail needs_confirmation 320px 150%")
    page.get_by_role("button", name="음식 맞아요").click()
    page.wait_for_timeout(300)
    assert page.locator("[data-meal-state='queued']").count() == 1, "confirm moves the meal to queued"
    page.close()

    page = new_320_page(browser, base_url)
    use_inline_detail(page)
    go_to_nov_28(page)
    open_detail(page, "저녁")
    assert page.locator("[data-meal-state='failed']").count() == 1, "failed view"
    status_text = page.locator("[data-meal-state='failed']").get_by_role("status").inner_text()
    assert "E_" not in status_text and "Gemini" not in status_text, "no internal names on trainee screen"
    page.get_by_role("button", name="설명 고쳐서 다시 분석").click()
    page.get_by_label("음식 설명").fill("")
    page.get_by_role("button", name="다시 분석").click()
    assert page.get_by_role("alert").count() >= 1, "empty description is rejected"
    page.get_by_label("음식 설명").fill("닭가슴살 샐러드 한 접시")
    page.get_by_role("button", name="다시 분석").click()
    page.wait_for_timeout(300)
    assert page.locator("[data-meal-state='queued']").count() == 1, "re-analysis moves the meal to queued"
    assert_no_horizontal_overflow(page, "Detail failed → queued 320px 150%")
    page.close()

    page = new_320_page(browser, base_url)
    use_inline_detail(page)
    go_to_nov_28(page)
    open_detail(page, "간식")
    hold = page.locator("[data-meal-state='budget_hold']")
    assert hold.count() == 1 and "다음 달 1일부터" in hold.get_by_role("status").inner_text(), "budget_hold view"
    assert page.get_by_role("button", name="+ 추가").get_attribute("aria-disabled") == "true", "food locked on hold"
    assert_no_horizontal_overflow(page, "Detail budget_hold 320px 150%")
    page.close()

    # 트레이너: 확인은 할 수 있고, 삭제는 잠겨 있으며 누르면 이유를 알린다
    page = new_320_page(browser, base_url)
    use_inline_detail(page)
    open_switcher_pick(page, "트레이너 · 회원상세")
    open_detail(page, "점심")
    assert page.get_by_role("button", name="음식 맞아요").get_attribute("aria-disabled") is None, "trainer can confirm"
    delete = page.locator("[data-meal-state]").get_by_role("button", name="삭제")
    assert delete.get_attribute("aria-disabled") == "true", "trainer delete is locked"
    delete.click(force=True)
    page.wait_for_timeout(300)
    assert page.get_by_text("식사 삭제는 회원만 할 수 있어요").count() >= 1, "trainer delete toast"
    assert page.get_by_role("dialog").count() == 0, "blocked delete opens no sheet"
    page.close()


def check_detail_variants(browser, base_url: str) -> None:
    page = new_320_page(browser, base_url)
    open_switcher_pick(page, "V1 · 요약 먼저")
    ctx_fold = page.locator("button.fold-head[aria-expanded]", has_text="태그·장소·음주")
    assert ctx_fold.get_attribute("aria-expanded") == "false", "V1 context row starts collapsed"
    ctx_fold.click()
    page.wait_for_timeout(300)
    assert ctx_fold.get_attribute("aria-expanded") == "true"
    summary_before = ctx_fold.inner_text()

    # Given 수정 모드, When 배달을 고르고 취소하면, Then 값은 그대로다
    page.get_by_role("button", name="태그·장소·음주 수정").click()
    page.get_by_role("radiogroup", name="장소").get_by_role("radio", name="배달").click()
    page.get_by_role("button", name="취소").click()
    page.wait_for_timeout(200)
    assert ctx_fold.inner_text() == summary_before, "cancel leaves values unchanged"
    # When 다시 고르고 저장하면, Then 요약 줄이 바뀐다
    page.get_by_role("button", name="태그·장소·음주 수정").click()
    page.get_by_role("radiogroup", name="장소").get_by_role("radio", name="배달").click()
    assert_no_horizontal_overflow(page, "V1 context edit mode 320px 150%")
    page.get_by_role("button", name="저장").click()
    page.wait_for_timeout(200)
    assert "배달" in ctx_fold.inner_text(), f"save applies place: {ctx_fold.inner_text()!r}"

    food_fold = page.locator("button.fold-head[aria-expanded]", has_text="음식 목록")
    assert "음식 3개 · 620kcal" in food_fold.inner_text()
    food_fold.click()
    page.wait_for_timeout(300)
    page.get_by_role("button", name="음식 목록 수정").click()
    page.get_by_label("연어 구이 중량 (g)").fill("100")
    page.get_by_role("button", name="취소").click()
    assert "620kcal" in food_fold.inner_text(), "food cancel leaves total unchanged"
    page.get_by_role("button", name="음식 목록 수정").click()
    page.get_by_label("연어 구이 중량 (g)").fill("100")
    page.get_by_role("button", name="저장").click()
    page.wait_for_timeout(200)
    # 연어 2.08kcal/g × 100g = 208 → 620 - 312 + 208 = 516
    assert "음식 3개 · 516kcal" in food_fold.inner_text(), f"food save: {food_fold.inner_text()!r}"
    page.close()

    page = new_320_page(browser, base_url)
    open_switcher_pick(page, "V2 · 읽기 전용")
    assert page.get_by_role("radiogroup", name="장소 정정").count() == 0, "V2 page is read-only"
    assert page.get_by_role("button", name="태그 지우기").count() == 0, "V2 page has no inline tag edits"
    page.get_by_role("button", name="수정하기").click()
    page.wait_for_timeout(400)
    sheet = page.get_by_role("dialog")
    assert sheet.count() == 1, "수정하기 opens a modal sheet"
    sheet.get_by_role("radiogroup", name="음주").get_by_role("radio", name="마심", exact=True).click()
    sheet.get_by_role("button", name="취소").click()
    page.wait_for_timeout(400)
    alcohol_row = page.locator("[data-meal-alcohol-source]").first
    assert "안 마심" in alcohol_row.inner_text(), "V2 cancel leaves alcohol unchanged"
    page.get_by_role("button", name="수정하기").click()
    page.wait_for_timeout(400)
    sheet = page.get_by_role("dialog")
    sheet.get_by_role("radiogroup", name="음주").get_by_role("radio", name="마심", exact=True).click()
    assert_no_horizontal_overflow(page, "V2 edit sheet 320px 150%")
    sheet.get_by_role("button", name="저장").click()
    page.wait_for_timeout(400)
    assert page.get_by_role("dialog").count() == 0, "save closes the sheet"
    assert "마심" in alcohol_row.inner_text() and "안 마심" not in alcohol_row.inner_text(), "V2 save applies"
    page.close()


def check_sheet_pinned_controls(browser, base_url: str) -> None:
    # 긴 시트(320x568, 글자 150%): 제목 줄의 닫기와 아래 주 동작은 본문을 끝까지 내려도 화면 안에 있다
    def fully_visible(page: Page, locator, what: str) -> None:
        box = locator.bounding_box()
        size = page.viewport_size
        assert box is not None, f"{what}: not rendered"
        inside = box["x"] >= 0 and box["y"] >= 0 and box["x"] + box["width"] <= size["width"] + 0.5 and box["y"] + box["height"] <= size["height"] + 0.5
        assert inside, f"{what}: outside viewport {box}"

    def check_pinned(page: Page, primary: str, what: str) -> None:
        dialog = page.get_by_role("dialog")
        close = dialog.get_by_role("button", name="닫기", exact=True)
        action = dialog.get_by_role("button", name=primary, exact=True)
        body = dialog.locator(".sheet-body")
        scrollable = body.evaluate("el => el.scrollHeight > el.clientHeight + 1")
        assert scrollable, f"{what}: body should be long enough to scroll"
        for moment in ("top", "bottom"):
            if moment == "bottom":
                body.evaluate("el => { el.scrollTop = el.scrollHeight; }")
                page.wait_for_timeout(150)
            fully_visible(page, close, f"{what} 닫기 ({moment})")
            fully_visible(page, action, f"{what} {primary} ({moment})")

    def assert_closed_with_focus_on(page: Page, opener: str, what: str) -> None:
        page.wait_for_timeout(400)
        assert page.get_by_role("dialog").count() == 0, f"{what}: sheet closed"
        focused = page.evaluate("() => document.activeElement?.textContent?.trim() ?? ''")
        assert opener in focused, f"{what}: focus returns to opener, got {focused!r}"

    def small_page() -> Page:
        page = open_app(browser, base_url, width=320, height=568)
        page.evaluate("document.documentElement.style.fontSize = '150%'")
        page.wait_for_timeout(150)
        return page

    # V2 수정 시트: 저장
    page = small_page()
    open_switcher_pick(page, "V2 · 읽기 전용")
    for closer in ("Escape", "닫기"):
        page.get_by_role("button", name="수정하기").click()
        page.wait_for_timeout(400)
        check_pinned(page, "저장", "V2 edit sheet")
        if closer == "Escape":
            page.keyboard.press("Escape")
        else:
            page.get_by_role("dialog").get_by_role("button", name="닫기", exact=True).click()
        assert_closed_with_focus_on(page, "수정하기", f"V2 edit sheet {closer}")
    page.close()

    # 사진 4장 올린 간식 기록 시트: 올리고 바로 결과 보기
    page = small_page()
    page.locator(".slot-tile-btn", has_text="간식").first.click()
    page.wait_for_timeout(400)
    page.locator('.sheet-panel input[type="file"]').set_input_files([PHOTO_TALL, PHOTO_WIDE, PHOTO_SQUARE, PHOTO_SMALL])
    page.wait_for_timeout(300)
    check_pinned(page, "올리고 바로 결과 보기", "upload sheet 4 photos")
    page.keyboard.press("Escape")
    assert_closed_with_focus_on(page, "간식", "upload sheet Escape")
    page.close()

    # 음식 6줄 추가 시트: 추가하고 계산
    page = small_page()
    use_inline_detail(page)
    open_detail(page, "아침")
    page.get_by_role("button", name="+ 추가").click()
    page.wait_for_timeout(400)
    for _ in range(5):
        page.get_by_role("button", name="+ 한 줄 더").click()
    assert page.locator(".add-row").count() == 6, "six add-food rows"
    check_pinned(page, "추가하고 계산", "add-food sheet 6 rows")
    page.get_by_role("dialog").get_by_role("button", name="닫기", exact=True).click()
    assert_closed_with_focus_on(page, "+ 추가", "add-food sheet 닫기")
    page.close()


def check_profile_photo(browser, base_url: str) -> None:
    page = new_320_page(browser, base_url)
    page.get_by_role("button", name="내 정보").first.click()
    page.wait_for_timeout(300)
    upload = page.get_by_role("button", name="프로필 사진 올리기")
    assert upload.bounding_box()["height"] >= 44, "avatar upload target < 44px"
    page.locator('input[aria-label="프로필 사진 고르기"]').set_input_files(
        [{"name": "note.txt", "mimeType": "text/plain", "buffer": b"not an image"}]
    )
    page.wait_for_timeout(300)
    assert page.get_by_text("사진 파일만 올릴 수 있어요").count() >= 1, "non-image is rejected"
    page.locator('input[aria-label="프로필 사진 고르기"]').set_input_files([PHOTO_SQUARE])
    page.wait_for_timeout(300)
    avatar = page.get_by_role("img", name="박지훈 프로필 사진")
    assert avatar.count() == 1 and avatar.get_attribute("src").startswith("blob:"), "avatar shows uploaded photo"
    box = page.locator("[data-avatar]").bounding_box()
    assert abs(box["width"] - box["height"]) < 1, "avatar preview is a circle box"
    assert page.get_by_role("button", name="프로필 사진 바꾸기").count() == 1
    assert_no_horizontal_overflow(page, "My info with avatar 320px 150%")
    page.get_by_role("button", name="프로필 사진 지우기").click()
    page.wait_for_timeout(200)
    assert page.get_by_role("img", name="박지훈 프로필 사진").count() == 0, "remove returns to initials"
    assert page.get_by_role("button", name="프로필 사진 올리기").count() == 1
    page.close()


def check_admin_model_switch(browser, base_url: str) -> None:
    page = new_320_page(browser, base_url)
    open_switcher_pick(page, "admin · 운영")
    current = page.locator("[data-current-model]")
    assert current.inner_text() == "gemini-3.8-flash"
    options = page.get_by_role("radiogroup", name="분석 모델").get_by_role("radio")
    assert options.count() == 2, "only registered models are listed"
    assert "2027-01-01부터 · Flex $0.75 / $3.75 · 표준 $1.5 / $7.5" in page.locator("main").inner_text()
    page.get_by_role("radio", name=re.compile("^gemini-3.8-flash-lite")).click()
    page.get_by_role("button", name="모델 바꾸기").click()
    page.wait_for_timeout(300)
    assert page.get_by_role("dialog").count() == 1, "model change asks for confirmation"
    page.get_by_role("dialog").get_by_role("button", name="취소").click()
    page.wait_for_timeout(300)
    assert current.inner_text() == "gemini-3.8-flash", "cancel keeps the model"
    page.get_by_role("button", name="모델 바꾸기").click()
    page.wait_for_timeout(300)
    page.get_by_role("dialog").get_by_role("button", name="바꾸기").click()
    page.wait_for_timeout(300)
    assert current.inner_text() == "gemini-3.8-flash-lite", "confirm switches the model"
    assert page.get_by_text("다음 분석부터 gemini-3.8-flash-lite 적용").count() == 1
    assert "jev-1.14.0" in page.locator("main").inner_text(), "Jev shown read-only"
    text = page.locator("main").inner_text()
    assert "연어 포케 현미볼" not in text and "치킨 샌드위치" not in text, "admin shows no meal content"
    assert_no_horizontal_overflow(page, "Admin model picker at 320px 150%")
    page.close()


def check_confirmed_defaults(browser, base_url: str) -> None:
    # Given 처음 연 앱: 사용자가 확정한 시안(P10 · D1 · L5 · I2 · K0 · U3 · Q0 · V2 · T1 · N7 · B4)이 기본이다
    page = open_app(browser, base_url, width=390, height=844)
    sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
    if sw_close.count() > 0:
        sw_close.first.click()
        page.wait_for_timeout(100)
    pill = page.get_by_role("button", name="시안 전환 패널 펼치기").inner_text()
    assert "R1 · P10 · T1" in pill, f"switcher summary shows confirmed codes: {pill!r}"
    assert page.locator("[data-fb='하단 플로팅 알약 독']").count() == 1, "B4 floating dock is the default nav"
    assert page.locator("section[data-fb^='P10 · ']").count() == 1, "P10 merged card is the default today layout"
    page.get_by_role("button", name="시안 전환 패널 펼치기").click()
    page.wait_for_timeout(150)
    marked = page.locator(".switcher-host button[aria-pressed='true']:has([data-confirmed-option])")
    assert marked.count() == 11, f"each confirmed option is pressed and tagged 확정 ({marked.count()})"
    for label in ("P10 · ", "D1 · ", "L5 · ", "I2 · ", "K0 · ", "U3 · ", "Q0 · ", "V2 · ", "T1 · ", "N7 · ", "B4 · "):
        assert marked.filter(has_text=label).count() == 1, f"{label}: confirmed tag on the default option"
    page.get_by_role("button", name="시안 전환 패널 접기").click()
    page.wait_for_timeout(100)
    open_detail(page, "아침")
    assert page.locator("[data-detail-variant='V2']").count() == 1, "detail opens as V2"
    assert page.get_by_role("button", name="수정하기").count() == 1, "V2 edit entry"
    page.close()


def check_prototype_file_url(browser) -> None:
    proto = ROOT / "prototype" / "index.html"
    assert proto.exists(), f"Missing {proto}; run `pnpm -C web build:prototype`."
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors: list[str] = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(proto.as_uri(), wait_until="networkidle")
    page.wait_for_timeout(300)

    imgs = page.evaluate(
        """() => Array.from(document.querySelectorAll('img')).map((img) => ({
            complete: img.complete,
            naturalWidth: img.naturalWidth,
        }))"""
    )
    assert len(imgs) >= 3 and all(i["complete"] and i["naturalWidth"] > 0 for i in imgs), f"broken imgs: {imgs}"

    # Verify invite-only rejection (via TestDock trigger) & passkey sign-in on LoginView
    page.get_by_role("button", name="내 정보").first.click()
    page.wait_for_timeout(150)
    page.get_by_role("button", name="로그아웃").click()
    page.wait_for_timeout(200)
    dock_toggle = page.locator("button:has-text('일시 테스트')")
    if dock_toggle.count() > 0:
        dock_toggle.first.click()
        page.wait_for_timeout(150)
    page.get_by_role("button", name="미연결 수단 거부").click()
    page.wait_for_timeout(150)
    assert page.locator(".err-card").count() >= 1, "expected invite-only error card for unregistered login"

    page.get_by_role("button", name="패스키로 로그인").click()
    page.wait_for_timeout(200)
    assert page.locator(".tiles-4").count() >= 1, "expected main app 4-tile grid after passkey login"
    assert not errors, f"prototype file:// page errors: {errors}"
    page.close()


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


class SnapshotServer(http.server.ThreadingHTTPServer):
    # 기본 대기열 5는 병렬 실행 때 연결을 끊어 CSS 없이 그려진 페이지를 레이아웃 실패로 보이게 한다
    request_queue_size = 256


def serve_build_snapshot(directory: Path) -> SnapshotServer:
    """다른 세션의 재빌드와 섞이지 않도록 복사해 둔 빌드 디렉터리를 빈 포트에 띄운다."""
    if not (directory / "index.html").is_file():
        raise RuntimeError(f"DIET_PREVIEW_DIR has no index.html: {directory}")
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = SnapshotServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def main() -> int:
    srv = None
    static_srv = None
    base_url = os.environ.get("DIET_PREVIEW_URL")
    preview_dir = os.environ.get("DIET_PREVIEW_DIR")
    if not base_url and preview_dir:
        static_srv = serve_build_snapshot(Path(preview_dir))
        base_url = f"http://127.0.0.1:{static_srv.server_address[1]}/"
    if not base_url:
        port = "4176"
        base_url = f"http://127.0.0.1:{port}/"
        srv = subprocess.Popen(
            ["pnpm", "-C", str(ROOT / "web"), "preview", "--host", "127.0.0.1", "--port", port],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        for _ in range(30):
            try:
                with urllib.request.urlopen(base_url, timeout=1) as resp:
                    if resp.status == 200:
                        break
            except Exception:
                time.sleep(0.25)
        else:
            srv.terminate()
            raise RuntimeError("Timed out starting vite preview server")

    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            check_confirmed_defaults(browser, base_url)
            check_auth_methods_320_150_and_200char(browser, base_url)
            check_user_text_200char_at_360(browser, base_url)
            check_320_150_screens_and_calendar_touch(browser, base_url)
            check_calendar_sheet_stable_height(browser, base_url)
            check_upload_extra_variants_and_detail(browser, base_url)
            check_food_tag_removal(browser, base_url)
            check_add_batch_and_kcal_edit(browser, base_url)
            check_past_date_blocked_upload(browser, base_url)
            check_real_photos(browser, base_url)
            check_toast_burst(browser, base_url)
            check_primary_button_variants(browser, base_url)
            check_confirm_cue_per_combo(browser, base_url)
            check_merged_cards_and_headline(browser, base_url)
            check_selected_meal_area(browser, base_url)
            check_sheet_pinned_controls(browser, base_url)
            check_detail_state_views(browser, base_url)
            check_detail_variants(browser, base_url)
            check_profile_photo(browser, base_url)
            check_admin_model_switch(browser, base_url)
            check_prototype_file_url(browser)
            browser.close()
        print("browser_layout_test: PASS (confirmed defaults, 320px/150%, 360px/200-char, CalendarSheet touch + stable height, upload U1/U3 + detail, tag removal, batch add + kcal edit, blocked actions, real photos, toast burst, Q0~Q3 contrast, confirm cue per combo, P4/P10 merged card + latest meal, selected-meal area height + single cue, P3/P7 headline, detail states, V1/V2 edit, pinned sheet close + actions, avatar, admin model, file:// prototype)")
        return 0
    finally:
        if srv is not None:
            srv.terminate()
            srv.wait()
        if static_srv is not None:
            static_srv.shutdown()


if __name__ == "__main__":
    sys.exit(main())
