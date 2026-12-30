"""🎬 영상 쉐도잉 시어터 — Playwright 브라우저 E2E 검증 + 스크린샷.

index.html 을 로컬 http 서버(localhost)로 띄워 실제 브라우저에서 확인한다.
  · 데스크톱 1280×800 / 모바일 390×844
  · 시어터 탭 진입 · 3개 영상 전환 + 실제 YouTube iframe 임베드(IFrame API onReady)
  · 자막 모드(무자막/영어/영+한/한국어) · 속도(0.75/1.0/1.25x) · 문장 반복
  · 30분 4단계 코스 시작/일시정지/단계 전환/자동 전환 + 자막 모드 자동 변경
  · 따라 말하기 드로어 → TVS.grade() 채점(마침표 무감점) → 무기 창고 저장
  · 가로 넘침·겹침 확인, 스크린샷은 browser/vip-v2-*.png 로 저장(저장소 커밋 제외)

Run: PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers \
     LD_LIBRARY_PATH=/workspace/tmp/sysroot/usr/lib/x86_64-linux-gnu:/workspace/tmp/sysroot/lib/x86_64-linux-gnu \
     python3 tools/theater_e2e.py
"""
import functools
import http.server
import json
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT.parent / 'browser'
PORT = 8777
URL = 'http://localhost:%d/index.html' % PORT
VID_PEPPA = 'hWdLhB2okqA'
VID_FRIENDS = '2GMtOEET7Ek'
VID_EASY = 'G2xWg2ckKHI'

fails = []
passes = []


def check(name, cond, detail=''):
    ok = bool(cond)
    print(('  ok   ' if ok else '  FAIL ') + name + ('  ' + str(detail)[:150] if detail != '' else ''))
    (passes if ok else fails).append(name)
    return ok


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def rt(page):
    return page.evaluate('window.TVEOPEN && window.TVEOPEN.theaterRuntime ? window.TVEOPEN.theaterRuntime() : null')


def wait_ready(page, timeout=30000):
    try:
        page.wait_for_function(
            "window.TVEOPEN && window.TVEOPEN.theaterRuntime && (function(){var r=window.TVEOPEN.theaterRuntime(); return !!(r && r.ready);})()",
            timeout=timeout)
        return True
    except Exception:
        return False


def yt_frame_text(page):
    for f in page.frames:
        if 'youtube.com/embed/' in (f.url or ''):
            try:
                return f.locator('body').inner_text(timeout=3000).replace('\n', ' / ')
            except Exception as e:
                return 'ERR ' + str(e)[:100]
    return ''


def sheet_metrics(page):
    return page.evaluate("""(function(){
      var b = document.getElementById('shBody');
      var doc = document.documentElement;
      var box = function (sel) { var e = document.querySelector(sel); if (!e) return null; var r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, h: r.height }; };
      return { docScrollW: doc.scrollWidth, winW: window.innerWidth, bodyScrollW: b.scrollWidth, bodyClientW: b.clientWidth,
               ctl: box('.vtCtl'), lines: box('.vtLines'), main: box('.vtMain'), side: box('.vtSide'), player: box('.vtPlayer'),
               sheet: box('#sheet'), tabs: document.querySelectorAll('#mobileTabs .mtab').length,
               tchip: (function(){ var e = document.getElementById('topTheaterBtn'); return e ? getComputedStyle(e).display : null; })() };
    })()""")


def run_desktop(browser):
    print('\n[데스크톱 1280×800]')
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(URL)
    page.wait_for_selector('#topTheaterBtn', timeout=20000)
    page.wait_for_timeout(1200)
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-home.png'))

    check('상단 🎬 영상 시어터 칩 보임', page.locator('#topTheaterBtn').is_visible())
    page.click('#topTheaterBtn')
    page.wait_for_selector('#sheetRoot.on #vtPlayer', timeout=6000)
    check('시어터 시트 열림', '영상 쉐도잉 시어터' in page.inner_text('#shTitle'), page.inner_text('#shTitle'))

    page.wait_for_selector('#vtPlayer iframe', timeout=20000)
    ready = wait_ready(page, 30000)
    check('YouTube IFrame API onReady (Peppa)', ready, json.dumps(rt(page), ensure_ascii=False)[:160])
    src = page.get_attribute('#vtPlayer iframe', 'src') or ''
    check('iframe src = 공식 Peppa 영상 ID + enablejsapi', ('youtube.com/embed/' + VID_PEPPA) in src and 'enablejsapi=1' in src, src[:120])
    ftxt = yt_frame_text(page)
    check('iframe 에 "Video unavailable" 없음', ftxt and 'unavailable' not in ftxt.lower() and 'ERR' not in ftxt[:3], ftxt[:120])
    page.wait_for_timeout(600)
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-theater-open.png'))

    # ---- 자막 모드 ----
    page.click('.vtLine[data-line="1"] [data-line-play="1"]')
    page.wait_for_timeout(700)
    r = rt(page)
    check('문장 탭 → activeLine 1 · 구간 이동', r and r['activeLine'] == 1, r and r['activeLine'])
    check('기본 자막 모드 none(무자막) → 오버레이 숨김', page.evaluate("!document.getElementById('vtSub').classList.contains('on') && document.getElementById('vtSub').innerHTML === ''"))
    page.click('.vtSubBtn[data-sub="en"]')
    t_en = page.inner_text('#vtSub')
    check('영어 자막: EN 표시 · KO 없음', 'Look at me!' in t_en and '나 좀 봐' not in t_en, t_en.replace('\n', ' / '))
    page.click('.vtSubBtn[data-sub="both"]')
    t_both = page.inner_text('#vtSub')
    check('영+한 자막: EN+KO 표시', 'Look at me!' in t_both and '나 좀 봐' in t_both, t_both.replace('\n', ' / '))
    page.click('.vtSubBtn[data-sub="ko"]')
    t_ko = page.inner_text('#vtSub')
    check('한국어 자막: KO만 표시', '나 좀 봐' in t_ko and 'Look at me!' not in t_ko, t_ko.replace('\n', ' / '))
    check('오버레이 data-mode 반영', page.get_attribute('#vtSub', 'data-mode') == 'ko')
    page.click('.vtSubBtn[data-sub="both"]')
    page.wait_for_timeout(300)
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(250)
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-theater.png'))
    page.click('.vtSubBtn[data-sub="none"]')
    check('무자막으로 되돌리면 오버레이 비움', page.evaluate("!document.getElementById('vtSub').classList.contains('on')"))

    # ---- 속도 ----
    page.click('.vtRateBtn[data-rate="0.75"]')
    page.wait_for_timeout(500)
    check('속도 0.75x → 런타임/플레이어 반영', rt(page)['rate'] == 0.75 and rt(page)['playbackRate'] == 0.75, rt(page)['playbackRate'])
    page.click('.vtRateBtn[data-rate="1.25"]')
    page.wait_for_timeout(500)
    check('속도 1.25x 반영', rt(page)['rate'] == 1.25 and rt(page)['playbackRate'] == 1.25, rt(page)['playbackRate'])
    page.click('.vtRateBtn[data-rate="1"]')
    page.wait_for_timeout(400)
    check('속도 1.0x 복귀', rt(page)['rate'] == 1 and rt(page)['playbackRate'] == 1, rt(page)['playbackRate'])

    # ---- 문장 반복 ----
    page.click('#vtLoopBtn')
    r = rt(page)
    check('문장 반복 ON (플래그·버튼·구간 설정)', r['loop'] is True and page.evaluate("document.getElementById('vtLoopBtn').classList.contains('on')") and r['loopStart'] == 28, (r['loopStart'], r['loopEnd']))
    page.click('#vtLoopBtn')
    check('문장 반복 OFF', rt(page)['loop'] is False)

    # ---- 30분 코스 타이머 ----
    r = rt(page)
    check('코스 초기: 1단계 · 05:00(300초) · 무자막', r['stepIndex'] == 0 and abs(r['remaining'] - 300) < 1 and r['subMode'] == 'none' and r['running'] is False, (r['stepIndex'], round(r['remaining'], 1), r['subMode']))
    page.click('#vtCoursePlay')
    page.wait_for_timeout(1500)
    r = rt(page)
    rem1 = r['remaining']
    check('코스 시작 → 타이머 감소', r['running'] is True and 297 <= rem1 <= 299.2, round(rem1, 2))
    page.click('#vtCoursePlay')
    r = rt(page)
    check('일시정지 → running false', r['running'] is False)
    rem_p = r['remaining']
    page.wait_for_timeout(800)
    check('일시정지 중에는 시간이 흐르지 않음', abs(rt(page)['remaining'] - rem_p) < 0.01, (round(rem_p, 2), round(rt(page)['remaining'], 2)))

    page.click('.vtStep[data-step="1"]')
    r = rt(page)
    check('2단계 클릭 → step 1 · 10분 · 자막 자동 영어', r['stepIndex'] == 1 and abs(r['remaining'] - 600) < 1 and r['subMode'] == 'en', (r['stepIndex'], round(r['remaining'], 1), r['subMode']))
    check('2단계 배지 STEP 2 / 4 · 영어 자막', 'STEP 2 / 4' in page.inner_text('#vtBadge') and '영어' in page.inner_text('#vtBadge'), page.inner_text('#vtBadge'))
    page.click('.vtStep[data-step="2"]')
    r = rt(page)
    check('3단계 클릭 → step 2 · 5분 · 영+한 자막', r['stepIndex'] == 2 and abs(r['remaining'] - 300) < 1 and r['subMode'] == 'both', (r['stepIndex'], round(r['remaining'], 1), r['subMode']))
    page.click('.vtStep[data-step="3"]')
    r = rt(page)
    check('4단계 클릭 → step 3 · 10분', r['stepIndex'] == 3 and abs(r['remaining'] - 600) < 1, (r['stepIndex'], round(r['remaining'], 1)))
    page.click('#vtStepNext')
    check('4단계에서 다음 단계 → 완료 토스트', '완료' in page.inner_text('#toastTxt'), page.inner_text('#toastTxt'))

    # 자동 전환: 1단계로 돌아가 시작 → 빨리 감기 → 2단계로 넘어가며 자막 모드 en 으로 자동 변경
    page.click('#vtCourseReset')
    r = rt(page)
    check('처음부터 → 1단계 · 300초 · 무자막 · 정지', r['stepIndex'] == 0 and abs(r['remaining'] - 300) < 1 and r['subMode'] == 'none' and r['running'] is False)
    page.click('#vtCoursePlay')
    page.wait_for_timeout(300)
    page.evaluate('TVEOPEN.theaterFast(2000)')
    page.wait_for_timeout(1300)
    r = rt(page)
    check('타이머 0 → 자동 2단계 전환 + 자막 모드 영어 자동 변경', r['stepIndex'] == 1 and r['subMode'] == 'en' and r['running'] is True and abs(r['remaining'] - 600) < 2, (r['stepIndex'], r['subMode'], round(r['remaining'], 1)))
    check('자동 전환 토스트', '2단계' in page.inner_text('#toastTxt'), page.inner_text('#toastTxt'))
    page.click('#vtCoursePlay')  # pause
    check('바뀐 자막 모드가 오버레이에 반영(영어)', (lambda t: 'Look at me!' in t and '나 좀 봐' not in t)(page.inner_text('#vtSub')))
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-course-step2.png'))

    # ---- 따라 말하기 드로어 ----
    page.click('[data-line-shadow="2"]')
    page.wait_for_selector('#vtDrawer', timeout=4000)
    page.wait_for_timeout(400)
    check('따라 말하기 드로어 열림', 'I can swim!' in page.inner_text('#vtDrawer'))
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-shadow.png'))
    page.fill('#vtShadowInput', 'I can swim')
    page.click('#vtShadowGrade')
    page.wait_for_timeout(300)
    res = page.evaluate('TVEOPEN.theaterGrade(2)')
    txt = page.inner_text('#vtShadowRes')
    card = page.inner_text('#vtShadowRes .fbCard')
    check('채점 결과 카드 표시(점수 배지)', page.locator('#vtShadowRes .scBadge').count() == 1 and '점' in page.inner_text('#vtShadowRes .scBadge'), page.inner_text('#vtShadowRes .scBadge') if page.locator('#vtShadowRes .scBadge').count() else txt[:80])
    check('마침표 없는 완벽 반복 → 교정 카드 없음(sameSentence)', res['corrected'] == 'I can swim.' and '교정' not in card, (res['corrected'], res['score'], card[:60]))
    check('원문 일치도 100% 표시', '100%' in txt, txt[-80:].replace('\n', ' '))
    # 틀린 문장 → 교정 카드 + 감점 사유
    page.click('#vtDrPrev')
    page.wait_for_timeout(200)
    page.click('#vtDrPrev')
    page.wait_for_timeout(400)
    check('이전 문장 이동 → 1번 문장(Let\'s go swimming!)', "Let's go swimming!" in page.inner_text('#vtDrawer .vtDrEn'), page.inner_text('#vtDrawer .vtDrEn'))
    page.fill('#vtShadowInput', 'he go swimming')
    page.click('#vtShadowGrade')
    page.wait_for_timeout(300)
    res2 = page.evaluate('TVEOPEN.theaterGrade(0)')
    txt2 = page.inner_text('#vtShadowRes .fbCard')
    check('틀린 문장 → 감점 사유(주어-동사 일치) + 교정 카드', any(i['tag'] == '주어-동사 일치' for i in res2['issues']) and '교정' in txt2, [i['tag'] for i in res2['issues']])
    page.wait_for_timeout(250)
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-shadow-result.png'))
    page.fill('#vtShadowInput', "Let's go swimming")
    page.click('#vtShadowGrade')
    page.wait_for_timeout(300)
    txt3 = page.inner_text('#vtShadowRes')
    check('다시 완벽 반복 → 교정 카드 사라짐', '교정' not in page.inner_text('#vtShadowRes .fbCard') and '원문과 일치도' in txt3, txt3[-80:].replace('\n', ' '))
    # 무기 창고 저장
    page.click('#vtShadowSave')
    page.wait_for_timeout(300)
    saved = page.evaluate('TVS.theaterSaved()')
    check('무기 창고 저장 → 저장 목록 1개', len(saved) == 1 and saved[0]['en'] == "Let's go swimming!", json.dumps(saved, ensure_ascii=False)[:160])
    check('저장 버튼 라벨 변경', '저장됨' in page.inner_text('#vtShadowSave'), page.inner_text('#vtShadowSave'))
    check('우측 무기 창고 패널에 표시', "Let's go swimming!" in page.inner_text('#vtSavedList'), page.inner_text('#vtSavedList')[:90].replace('\n', ' / '))
    check('문장 목록 별표도 켜짐', page.evaluate("document.querySelector('[data-line-star=\"0\"]').classList.contains('on')"))
    page.click('#vtShadowClose')
    page.wait_for_timeout(200)
    check('드로어 닫힘', page.locator('#vtDrawer').count() == 0)
    # 저장한 표현에서 🎤 다시 연습
    page.click('[data-sv-go="0"]')
    page.wait_for_timeout(300)
    check('저장한 표현 🎤 → 드로어 다시 열림', page.locator('#vtDrawer').count() == 1 and "Let's go swimming!" in page.inner_text('#vtDrawer .vtDrEn'))
    page.click('#vtShadowClose')

    # ---- 영상 전환 ----
    page.click('.vtVid[data-vid="friends-central-perk"]')
    page.wait_for_timeout(500)
    page.wait_for_selector('#vtPlayer iframe', timeout=15000)
    ok_f = wait_ready(page, 30000)
    src_f = page.get_attribute('#vtPlayer iframe', 'src') or ''
    ft = yt_frame_text(page)
    check('Friends 전환 → iframe ID/ready/재생가능', ok_f and ('youtube.com/embed/' + VID_FRIENDS) in src_f and 'unavailable' not in ft.lower(), (src_f[:70], ft[:80]))
    rt_f = rt(page)
    check('Friends 런타임 · 공식 설명 인용 배지', rt_f['videoId'] == 'friends-central-perk' and page.locator('.vtDescTag').count() == 1 and 'thirty' in page.inner_text('#vtLineList'))
    check('Friends 문장 목록 = 10문장', page.locator('.vtLine').count() == 10, page.locator('.vtLine').count())
    page.wait_for_timeout(400)
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-theater-friends.png'))

    page.click('.vtVid[data-vid="easy-english-today"]')
    page.wait_for_timeout(500)
    page.wait_for_selector('#vtPlayer iframe', timeout=15000)
    ok_e = wait_ready(page, 30000)
    src_e = page.get_attribute('#vtPlayer iframe', 'src') or ''
    ft_e = yt_frame_text(page)
    check('Easy English 전환 → iframe ID/ready/재생가능', ok_e and ('youtube.com/embed/' + VID_EASY) in src_e and 'unavailable' not in ft_e.lower(), (src_e[:70], ft_e[:80]))
    check('Easy English · 원본 자막 안내 문구 노출', '자막' in page.inner_text('.vtNotice'), page.inner_text('.vtNotice')[:70])

    page.click('.vtVid[data-vid="peppa-swim"]')
    page.wait_for_timeout(500)
    page.wait_for_selector('#vtPlayer iframe', timeout=15000)
    ok_p = wait_ready(page, 30000)
    src_p = page.get_attribute('#vtPlayer iframe', 'src') or ''
    check('Peppa 복귀 → iframe ID/ready', ok_p and ('youtube.com/embed/' + VID_PEPPA) in src_p, src_p[:70])

    m = sheet_metrics(page)
    check('데스크톱 가로 넘침 없음', m['docScrollW'] <= m['winW'] and m['bodyScrollW'] <= m['bodyClientW'] + 1, (m['docScrollW'], m['winW'], m['bodyScrollW'], m['bodyClientW']))
    check('컨트롤 ↔ 문장목록 겹침 없음', m['ctl'] and m['lines'] and m['ctl']['bottom'] <= m['lines']['top'] + 1.5, (m['ctl']['bottom'], m['lines']['top']))
    check('본문 ↔ 사이드 겹침 없음 · 나란히', m['main']['right'] <= m['side']['left'] + 1 and abs(m['main']['top'] - m['side']['top']) < 4, (m['main']['right'], m['side']['left']))
    check('모바일 탭바는 데스크톱에서 숨김', m['tabs'] == 6 and not page.locator('#mobileTabs').is_visible(), m['tabs'])
    check('JS pageerror 없음(데스크톱)', not errors, errors[:3])

    # 닫기
    page.keyboard.press('Escape')
    page.wait_for_timeout(400)
    check('ESC 닫기 → 시트 닫힘 · 런타임 해제', page.evaluate("!document.getElementById('sheetRoot').classList.contains('on') && TVEOPEN.theaterRuntime() === null"))
    ctx.close()
    return errors


def run_mobile(browser):
    print('\n[모바일 390×844]')
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(URL)
    page.wait_for_selector('#mobileTabs .mtab', timeout=20000)
    page.wait_for_timeout(1000)
    page.screenshot(path=str(SHOTS / 'vip-v2-mobile-home.png'))

    tabs = page.evaluate("Array.prototype.map.call(document.querySelectorAll('#mobileTabs .mtab'), function(t){return t.getAttribute('data-tab');}).join(',')")
    check('하단 탭 6개 (시어터 포함)', tabs == 'office,booths,theater,staff,report,plan', tabs)
    check('상단 시어터 칩은 모바일에서 숨김', page.evaluate("getComputedStyle(document.getElementById('topTheaterBtn')).display === 'none'"))
    check('모바일 홈 가로 넘침 없음', page.evaluate("document.documentElement.scrollWidth <= 390"))

    page.tap('.mtab[data-tab="theater"]')
    page.wait_for_selector('#sheetRoot.on #vtPlayer', timeout=8000)
    check('모바일 🎬 시어터 탭 → 시트 열림', '영상 쉐도잉 시어터' in page.inner_text('#shTitle'))
    page.wait_for_selector('#vtPlayer iframe', timeout=25000)
    ok_m = wait_ready(page, 30000)
    src_m = page.get_attribute('#vtPlayer iframe', 'src') or ''
    ft_m = yt_frame_text(page)
    check('모바일 YouTube 임베드 ready · ID 일치', ok_m and ('youtube.com/embed/' + VID_PEPPA) in src_m and 'unavailable' not in ft_m.lower(), (src_m[:60], ft_m[:60]))
    page.wait_for_timeout(600)
    page.screenshot(path=str(SHOTS / 'vip-v2-mobile-theater-open.png'))

    m = sheet_metrics(page)
    check('모바일 가로 넘침 없음(시트 본문)', m['bodyScrollW'] <= m['bodyClientW'] + 1 and m['docScrollW'] <= 390, (m['bodyScrollW'], m['bodyClientW'], m['docScrollW']))
    check('모바일: 사이드(코스·무기고)가 본문 아래로 스택', m['side']['top'] >= m['main']['bottom'] - 2, (m['side']['top'], m['main']['bottom']))
    check('모바일: 플레이어 16:9 비율 유지', 0.5 < (m['player']['w'] / m['player']['h']) and abs(m['player']['w'] / m['player']['h'] - 16 / 9) < 0.06, round(m['player']['w'] / m['player']['h'], 3))
    check('모바일: 컨트롤 ↔ 문장목록 겹침 없음', m['ctl']['bottom'] <= m['lines']['top'] + 1.5, (m['ctl']['bottom'], m['lines']['top']))

    # 자막 모드 (모바일)
    page.tap('.vtLine[data-line="4"] [data-line-play="4"]')
    page.wait_for_timeout(600)
    page.tap('.vtSubBtn[data-sub="both"]')
    t = page.inner_text('#vtSub')
    check('모바일 영+한 자막 표시', "It's your turn, George." in t and '조지, 이제 네 차례야.' in t, t.replace('\n', ' / '))
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'vip-v2-mobile-theater.png'))

    # 따라 말하기 드로어 (모바일)
    page.tap('[data-line-shadow="4"]')
    page.wait_for_selector('#vtDrawer', timeout=4000)
    page.wait_for_timeout(400)
    check('모바일 따라 말하기 드로어 열림', "It's your turn, George." in page.inner_text('#vtDrawer'))
    page.screenshot(path=str(SHOTS / 'vip-v2-mobile-shadow.png'))
    page.fill('#vtShadowInput', "It's your turn George")
    page.tap('#vtShadowGrade')
    page.wait_for_timeout(300)
    res = page.evaluate('TVEOPEN.theaterGrade(4)')
    card_m = page.inner_text('#vtShadowRes .fbCard')
    check('모바일 채점 동작 · 마침표 무감점', '점' in page.inner_text('#vtShadowRes .scBadge') and '교정' not in card_m, (res['score'], res['corrected'], card_m[:60]))
    page.tap('#vtShadowSave')
    page.wait_for_timeout(300)
    check('모바일 무기 창고 저장', page.evaluate('TVS.theaterSaved().length') == 1 and "It's your turn, George." in page.inner_text('#vtSavedList'))
    dr = page.evaluate("(function(){var d=document.getElementById('vtDrawer'); var b=d.querySelector('.vtDrBody'); return {sw:b.scrollWidth, cw:b.clientWidth, w:d.getBoundingClientRect().width};})()")
    check('모바일 드로어 가로 넘침 없음', dr['sw'] <= dr['cw'] + 1 and dr['w'] <= 390, dr)
    page.tap('#vtShadowClose')
    page.wait_for_timeout(200)

    # 코스 타이머 (모바일)
    page.tap('#vtCoursePlay')
    page.wait_for_timeout(1200)
    r = rt(page)
    check('모바일 코스 시작 → 타이머 감소', r['running'] is True and r['remaining'] < 299.2, round(r['remaining'], 2))
    page.evaluate("document.getElementById('vtSteps').scrollIntoView({block:'center'})")
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'vip-v2-mobile-course.png'))
    page.tap('#vtCoursePlay')

    check('JS pageerror 없음(모바일)', not errors, errors[:3])
    ctx.close()
    return errors


def main():
    SHOTS.mkdir(parents=True, exist_ok=True)
    srv = serve()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required', '--host-resolver-rules=MAP localhost 127.0.0.1'])
            run_desktop(browser)
            run_mobile(browser)
            browser.close()
    finally:
        srv.shutdown()
    print('\n결과: %d passed, %d failed' % (len(passes), len(fails)))
    if fails:
        print('FAILED:', ', '.join(fails))
        sys.exit(1)
    print('theater e2e passed')


if __name__ == '__main__':
    main()
