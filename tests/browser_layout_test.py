#!/usr/bin/env python3
"""Browser layout, wrapping, touch-target, and prototype smoke checks for diet."""

from __future__ import annotations

import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CHROME_BIN = str(
    Path.home()
    / "Library/Caches/ms-playwright"
    / "chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell"
)


def launch_browser(pw):
    exe = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH")
    if not exe and Path(DEFAULT_CHROME_BIN).exists():
        exe = DEFAULT_CHROME_BIN
    kwargs = {"executable_path": exe} if exe else {}
    return pw.chromium.launch(**kwargs)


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
    page = browser.new_page(viewport={"width": 320, "height": 720})
    errors: list[str] = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(base_url, wait_until="networkidle")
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


def check_user_text_200char_at_360(browser, base_url: str) -> None:
    page = browser.new_page(viewport={"width": 360, "height": 800})
    errors: list[str] = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(base_url, wait_until="networkidle")
    page.wait_for_timeout(200)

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

    # Open MealTodayView across P1, P2, P3, P7, P8 using ProtoSwitcher
    for label in (
        "P1 · 4링+4타일",
        "P2 · 토스 리스트",
        "P3 · 밀리그램 피드",
        "P7 · 에디토리얼 저널",
        "P8 · 포켓 원스크린",
    ):
        if label != "P1 · 4링+4타일":
            sw_btn = page.get_by_role("button", name=label)
            if sw_btn.count() > 0:
                sw_btn.first.click()
                page.wait_for_timeout(150)
        assert_no_horizontal_overflow(page, f"MealTodayView ({label}) 200-char meal at 360px")

    # MealDetailView: add 200-char food item + 200-char comment + editGrams sheet
    detail_btn = page.locator("button:has-text('상세')").first
    detail_btn.click()
    page.wait_for_timeout(200)
    assert_no_horizontal_overflow(page, "MealDetailView 200-char meal at 360px")

    page.get_by_role("button", name="+ 추가").click()
    page.wait_for_timeout(200)
    page.locator("#add-food-name").fill("F" * 200)
    page.locator("#add-food-grams").fill("120")
    page.get_by_role("button", name="목록에 추가").click()
    page.wait_for_timeout(200)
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
    page = browser.new_page(viewport={"width": 320, "height": 720})
    page.goto(base_url, wait_until="networkidle")
    page.evaluate("document.documentElement.style.fontSize = '150%'")
    page.wait_for_timeout(150)
    assert_no_horizontal_overflow(page, "Today P1 320px 150%")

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

    # Verify B4 floating dock renders in light card colors on default tone T1 and N4~N6 toasts fit cleanly
    sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
    if sw_open.count() > 0:
        sw_open.first.click()
        page.wait_for_timeout(150)
    page.locator("button:has-text('B4 · 하단 플로팅 알약 독')").first.click()
    page.wait_for_timeout(150)
    dock_bg = page.evaluate(
        "() => { const d = document.querySelector('.floating-dock'); return d ? getComputedStyle(d).backgroundColor : ''; }"
    )
    assert dock_bg == "rgb(255, 255, 255)", f"Expected light card bg on B4 dock (T1), got {dock_bg}"
    for toast_label in ("상단 포인트 라인", "하단 플로팅 미니 알약", "상단 라이트 캡슐"):
        page.locator(f"button:has-text('{toast_label}')").first.click()
        page.wait_for_timeout(150)
        assert_no_horizontal_overflow(page, f"Toast {toast_label} at 320px 150%")

    for report_label in (
        "D1 · 목표 대역 막대",
        "D2 · 탄단지 균형",
        "D3 · 영역 추세선",
        "D4 · 4식사 습관 매트릭스",
    ):
        sw_open = page.get_by_role("button", name="시안 전환 패널 펼치기")
        if sw_open.count() > 0:
            sw_open.first.click()
            page.wait_for_timeout(120)
        page.locator(f"button:has-text('{report_label}')").first.click()
        page.wait_for_timeout(150)
        sw_close = page.get_by_role("button", name="시안 전환 패널 접기")
        if sw_close.count() > 0:
            sw_close.first.click()
            page.wait_for_timeout(120)
        assert_no_horizontal_overflow(page, f"Report {report_label} week 320px 150%")

    assert page.locator(".day-pick-grid").count() == 0, "Duplicate weekday row below chart should be removed"
    assert page.locator(".cal-meal-dot").count() == 0, "Calendar cells should use clean heatmap without tiny meal dots"
    page.get_by_role("button", name="월간").click()
    page.wait_for_timeout(150)
    assert_no_horizontal_overflow(page, "Report D4 month 320px 150%")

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

    page.locator("button[aria-label^='알림함 열기']").click()
    page.wait_for_timeout(150)
    assert_no_horizontal_overflow(page, "Multi-role AlertsView 320px 150%")
    assert page.locator(".alert-filter-btn").count() == 4, f"Expected 4 role filter chips in R4 alerts, got {page.locator('.alert-filter-btn').count()}"
    page.get_by_role("button", name="김트레이너님의 댓글").click()
    page.wait_for_timeout(150)
    assert page.get_by_role("button", name="식사 관리").count() >= 1, "Tapping trainee alert should switch to trainee meal detail"
    page.close()

    # Check single-line Report headers/metrics at standard 390px viewport across D1~D4
    rpage = browser.new_page(viewport={"width": 390, "height": 844})
    rpage.goto(base_url, wait_until="networkidle")
    rpage.wait_for_timeout(200)
    for report_label in (
        "D1 · 목표 대역 막대",
        "D2 · 탄단지 균형",
        "D3 · 영역 추세선",
        "D4 · 4식사 습관 매트릭스",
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


def main() -> int:
    srv = None
    base_url = os.environ.get("DIET_PREVIEW_URL")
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
            check_auth_methods_320_150_and_200char(browser, base_url)
            check_user_text_200char_at_360(browser, base_url)
            check_320_150_screens_and_calendar_touch(browser, base_url)
            check_prototype_file_url(browser)
            browser.close()
        print("browser_layout_test: PASS (320px/150%, 360px/200-char, CalendarSheet touch, file:// prototype)")
        return 0
    finally:
        if srv is not None:
            srv.terminate()
            srv.wait()


if __name__ == "__main__":
    sys.exit(main())
