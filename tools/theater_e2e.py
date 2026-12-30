"""🎬 영상 쉐도잉 시어터 — Playwright 브라우저 E2E 검증 + 스크린샷.

index.html 을 로컬 http 서버(localhost)로 띄워 실제 브라우저에서 확인한다.
  · 데스크톱 1280×800 / 모바일 390×844
  · 시어터 탭 진입 · 3개 영상 전환 + 실제 YouTube iframe 임베드(IFrame API onReady)
  · 자막 모드(무자막/영어/영+한/한국어) — YouTube 자체 CC를 playerVars/ setOption 으로 연동
    (플레이어 위 큐레이션 오버레이는 없고, 연습 큐 바는 플레이어 밖)
  · 속도(0.75/1.0/1.25x) · 문장 반복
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


def wait_cc(page, pref, timeout=25000):
    """iframe 이 cc_load_policy=1 · cc_lang_pref=<pref> 로 다시 장착되고 ready 될 때까지."""
    try:
        page.wait_for_function(
            """(function(pref){
              var r = window.TVEOPEN && window.TVEOPEN.theaterRuntime && window.TVEOPEN.theaterRuntime();
              if (!r || !r.ready) return false;
              var f = document.querySelector('#vtPlayer iframe'); if (!f) return false;
              var s = f.src || '';
              return s.indexOf('cc_load_policy=1') >= 0 && s.indexOf('cc_lang_pref=' + pref) >= 0;
            })""", arg=pref, timeout=timeout)
        return True
    except Exception:
        return False


def wait_cap_settled(page, timeout=20000):
    try:
        page.wait_for_function("(function(){var r=window.TVEOPEN.theaterRuntime(); return !!r && (r.capState === 'on' || r.capState === 'warn');})()", timeout=timeout)
    except Exception:
        pass


def iframe_src(page):
    return page.get_attribute('#vtPlayer iframe', 'src') or ''


def iframe_info(page):
    """현재 #vtPlayer iframe 의 src 쿼리(cc_load_policy·cc_lang_pref·hl·start)와 런타임 마운트 정보.

    iframe DOM 노드마다 고유 표식(__vtMark)을 붙여, 재마운트 때 정말 새 요소가 생겼는지 확인한다."""
    return page.evaluate("""(function(){
      var r = (window.TVEOPEN && window.TVEOPEN.theaterRuntime) ? window.TVEOPEN.theaterRuntime() : null;
      var f = document.querySelector('#vtPlayer iframe');
      if (!f) return { noframe: true, mc: r ? r.mountCount : null };
      var u = new URL(f.src, location.href); var q = {};
      u.searchParams.forEach(function(v, k){ q[k] = v; });
      if (!f.__vtMark) f.__vtMark = 'f' + Math.random().toString(36).slice(2, 10);
      return { src: f.src, vid: (u.pathname.split('/embed/')[1] || ''), cc: q.cc_load_policy === undefined ? null : q.cc_load_policy,
               pref: q.cc_lang_pref === undefined ? null : q.cc_lang_pref, hl: q.hl === undefined ? null : q.hl,
               start: q.start === undefined ? null : q.start, mark: f.__vtMark,
               ready: r ? r.ready : null, mc: r ? r.mountCount : null, cap: r ? r.capState : null,
               sub: r ? r.subMode : null, pm: r ? r.playerMode : null, ct: r ? r.ct : null };
    })()""")


def wait_mount(page, prev_count, timeout=30000):
    """mountCount 가 prev_count 보다 커지고(새 플레이어 장착) ready 될 때까지."""
    try:
        page.wait_for_function(
            "(function(n){var r=window.TVEOPEN && window.TVEOPEN.theaterRuntime && window.TVEOPEN.theaterRuntime(); return !!(r && r.mountCount > n && r.ready);})",
            arg=prev_count, timeout=timeout)
        return True
    except Exception:
        return False


def cap_text(page):
    try:
        return page.inner_text('#vtCapNote')
    except Exception:
        return ''


def cue_text(page):
    try:
        return page.inner_text('#vtCue')
    except Exception:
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
    check('iframe src = 공식 Peppa 영상 ID + enablejsapi + cc_load_policy=0', ('youtube.com/embed/' + VID_PEPPA) in src and 'enablejsapi=1' in src and 'cc_load_policy=0' in src, src[-120:])
    ftxt = yt_frame_text(page)
    check('iframe 에 "Video unavailable" 없음', ftxt and 'unavailable' not in ftxt.lower() and 'ERR' not in ftxt[:3], ftxt[:120])
    page.wait_for_timeout(600)
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-theater-open.png'))

    # ---- 자막 모드: YouTube 자체 CC 연동 (플레이어 위 오버레이 없음) ----
    page.click('.vtLine[data-line="1"] [data-line-play="1"]')
    page.wait_for_timeout(700)
    r = rt(page)
    check('문장 탭 → activeLine 1 · 구간 이동', r and r['activeLine'] == 1, r and r['activeLine'])
    check('플레이어 위 큐레이션 오버레이 제거 (#vtSub 없음)', page.locator('#vtSub').count() == 0)
    cue = cue_text(page)
    check('연습 큐 바(플레이어 밖)에 현재 문장 EN 표시 · 무자막에선 KO 없음', 'Look at me!' in cue and '나 좀 봐' not in cue, cue)
    check('큐 바 라벨 = 연습 표현 큐 · 원문 자막 아님', '원문 자막 아님' in page.inner_text('.vtCueTag'), page.inner_text('.vtCueTag'))
    check('기본 무자막: 안내 = YouTube 자막 꺼짐', 'YouTube 자막 꺼짐' in cap_text(page), cap_text(page))
    check('플레이어 영역 안에는 자막 안내·큐 바가 없음', page.evaluate("(function(){var p=document.getElementById('vtPlayer'); return !!p && !p.querySelector('#vtCapNote') && !p.querySelector('#vtCue');})()"))

    # ---- 자막 모드: 프로필(none/en/ko)이 바뀔 때마다 즉시 새 iframe 재마운트 · en↔both 는 큐 바만 ----
    marks = []

    def note_mark(info):
        if info and info.get('mark'):
            marks.append(info['mark'])

    # 0) 문장 탭으로 재생 위치를 만들어 둔 뒤: 무자막 → 영어
    page.wait_for_timeout(400)
    ct_before = (rt(page) or {}).get('ct') or 0
    i0 = iframe_info(page)
    note_mark(i0)
    mc0 = i0['mc']
    page.click('.vtSubBtn[data-sub="en"]')
    imm = page.evaluate("""(function(){
      var r = TVEOPEN.theaterRuntime();
      var b = document.querySelector('.vtSubBtn[data-sub="en"]');
      var row = document.getElementById('vtCueRow');
      var f = document.querySelector('#vtPlayer iframe');
      return { mc: r.mountCount, sub: r.subMode, cap: r.capState, msg: r.capMsg, btnOn: b.classList.contains('on'),
               note: document.getElementById('vtCapNote').textContent, rowSub: row ? row.getAttribute('data-sub') : null,
               src: f ? (f.src || '') : '' };
    })()""")
    check('무자막 → 영어: 탭 즉시 UI 전환(버튼 on · 안내 "영어 자막으로 전환 중…" · sub=en · data-sub=en)', imm['sub'] == 'en' and imm['btnOn'] and imm['cap'] == 'pending' and '영어 자막으로 전환 중' in imm['note'] and imm['rowSub'] == 'en', imm)
    check('무자막 → 영어: 탭 즉시 새 iframe 마운트(mountCount +1 · 새 src 에 cc_load_policy=1 · cc_lang_pref=en)', imm['mc'] == mc0 + 1 and ('cc_load_policy=1' in imm['src'] and 'cc_lang_pref=en' in imm['src']), (imm['mc'], imm['src'][-120:]))
    ok_en = wait_mount(page, mc0, 30000)
    i1 = iframe_info(page)
    note_mark(i1)
    wait_cap_settled(page)
    r = rt(page)
    pv = iframe_info(page)
    check('영어: 새 iframe 요소 · cc_load_policy=1 · cc_lang_pref=en · hl=en · 공식 Peppa ID', ok_en and i1['mark'] != i0['mark'] and pv['cc'] == '1' and pv['pref'] == 'en' and pv['hl'] == 'en' and pv['vid'] == VID_PEPPA, pv)
    start_ok = (pv['start'] is None and ct_before <= 0.5) or (pv['start'] is not None and abs(int(pv['start']) - ct_before) <= 2.5)
    check('영어: 재마운트 start = 현재 재생 위치(초)', start_ok, (pv['start'], round(ct_before, 2)))
    check('영어: 런타임 subMode=en · playerMode=en · ready · capState on/warn', r['subMode'] == 'en' and r['playerMode'] == 'en' and r['ready'] and r['capState'] in ('on', 'warn'), (r['subMode'], r['playerMode'], r['capState'], r['mountCount']))
    page.evaluate('TVEOPEN.theaterPlayLine(1)')
    page.wait_for_timeout(300)
    check('영어: 큐 바는 EN 만 표시 · #vtCueRow.ko 없음', 'Look at me!' in cue_text(page) and '나 좀 봐' not in cue_text(page) and not page.evaluate("document.getElementById('vtCueRow').classList.contains('ko')"), cue_text(page))
    ct_en = cap_text(page)
    check('영어: 안내 = YouTube 영어 CC 또는 정직한 경고', ('YouTube 영어 CC' in ct_en) or ('확인하지 못했어요' in ct_en), ct_en)
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(250)
    page.screenshot(path=str(SHOTS / 'vip-v21-desktop-cc-en.png'))

    # 1) 영어 → 영+한: 같은 프로필(영어 CC) — 재마운트 없이 큐 바만 즉시
    ib = iframe_info(page)
    mc_before = rt(page)['mountCount']
    page.click('.vtSubBtn[data-sub="both"]')
    imm_b = page.evaluate("""(function(){
      var r = TVEOPEN.theaterRuntime(); var row = document.getElementById('vtCueRow');
      return { mc: r.mountCount, sub: r.subMode, cap: r.capState, rowKo: row.classList.contains('ko'), rowSub: row.getAttribute('data-sub') };
    })()""")
    cue_b = cue_text(page)
    ia = iframe_info(page)
    check('영어 → 영+한: 재마운트 없음(mountCount·iframe 그대로) · 큐 바에 EN+KO 즉시 표시', imm_b['mc'] == mc_before and ia['mark'] == ib['mark'] and imm_b['sub'] == 'both' and imm_b['rowKo'] and imm_b['rowSub'] == 'both' and 'Look at me!' in cue_b and '나 좀 봐' in cue_b and imm_b['cap'] != 'pending', (imm_b, cue_b[:80]))
    check('영+한: YouTube 영어 CC 유지(cc_load_policy=1 · cc_lang_pref=en)', ia['cc'] == '1' and ia['pref'] == 'en', ia)
    ct_both = cap_text(page)
    check('영+한: 안내 문구', ('YouTube 영어 CC' in ct_both) or ('확인하지 못했어요' in ct_both), ct_both)
    check('플레이어 위에는 어떤 오버레이도 없음(연습 카드·자막 안내 모두 밖)', page.evaluate("(function(){var p=document.getElementById('vtPlayer'); return p.children.length <= 2 && !p.querySelector('#vtSub') && !p.querySelector('#vtCapNote') && !p.querySelector('#vtCue');})()"))

    # 2) 영+한 → 영어: 역시 재마운트 없음, 큐 바 KO 즉시 사라짐
    page.click('.vtSubBtn[data-sub="en"]')
    imm_e = page.evaluate("""(function(){
      var r = TVEOPEN.theaterRuntime(); var row = document.getElementById('vtCueRow');
      return { mc: r.mountCount, sub: r.subMode, cap: r.capState, msg: r.capMsg, rowKo: row.classList.contains('ko'), rowSub: row.getAttribute('data-sub') };
    })()""")
    cue_e = cue_text(page)
    ie = iframe_info(page)
    check('영+한 → 영어: 재마운트 없음 · 큐 바 KO 즉시 사라짐 · #vtCueRow data-sub=en', imm_e['mc'] == mc_before and ie['mark'] == ib['mark'] and imm_e['sub'] == 'en' and not imm_e['rowKo'] and imm_e['rowSub'] == 'en' and 'Look at me!' in cue_e and '나 좀 봐' not in cue_e, (imm_e, cue_e[:80]))
    check('영+한 → 영어: 안내도 YouTube 영어 CC 로 즉시', imm_e['cap'] in ('on', 'warn') and ('YouTube 영어 CC' in imm_e['msg'] or '확인하지 못했어요' in imm_e['msg']), imm_e['msg'][:80])

    # 3) 다회전: en → none → en → ko → both → en → none (횟수 제한 없이 매번 새 iframe)
    print('\n[자막 다회전 en → none → en → ko → both → en → none]')
    cycle_specs = [
        ('none', True, {'cc': '0', 'pref': None, 'hl': 'ko'}, 'off'),
        ('en', True, {'cc': '1', 'pref': 'en', 'hl': 'en'}, None),
        ('ko', True, {'cc': '1', 'pref': 'ko', 'hl': 'ko'}, None),
        ('both', True, {'cc': '1', 'pref': 'en', 'hl': 'en'}, None),
        ('en', False, None, None),
        ('none', True, {'cc': '0', 'pref': None, 'hl': 'ko'}, 'off'),
    ]
    prev_info = iframe_info(page)
    for mode, want_mount, want_pv, want_cap in cycle_specs:
        mc_prev = rt(page)['mountCount']
        page.click('.vtSubBtn[data-sub="%s"]' % mode)
        if want_mount:
            ok_m = wait_mount(page, mc_prev, 30000)
            wait_cap_settled(page)
        else:
            page.wait_for_timeout(250)
            ok_m = True
        info = iframe_info(page)
        if want_mount:
            note_mark(info)
        r = rt(page)
        if want_mount:
            cond = (ok_m and info['mc'] == mc_prev + 1 and info['mark'] != prev_info['mark'] and info['vid'] == VID_PEPPA
                    and info['cc'] == want_pv['cc'] and info['pref'] == want_pv['pref'] and info['hl'] == want_pv['hl']
                    and info['sub'] == mode and info['ready'])
            cond = cond and (r['capState'] == want_cap if want_cap else r['capState'] in ('on', 'warn'))
            detail = (mode, info['mc'] - mc_prev, info['mark'] != prev_info['mark'], info['cc'], info['pref'], info['hl'], r['capState'])
        else:
            cond = (info['mc'] == mc_prev and info['mark'] == prev_info['mark'] and info['sub'] == mode and r['capState'] in ('on', 'warn'))
            detail = (mode, info['mc'] - mc_prev, info['mark'] == prev_info['mark'], r['capState'])
        check('다회전 → %-4s %s' % (mode, ('새 iframe 재마운트 ' + str(want_pv)) if want_mount else '같은 프로필: 재마운트 없음(큐 바만)'), cond, detail)
        if mode == 'none' and want_cap == 'off':
            check('  ↳ 무자막: 안내 "꺼짐" · 큐 바 KO 없음 · #vtCueRow.ko 없음', '꺼짐' in cap_text(page) and '나 좀 봐' not in cue_text(page) and not page.evaluate("document.getElementById('vtCueRow').classList.contains('ko')"), (cap_text(page)[:40], cue_text(page)[:50]))
        if mode == 'ko':
            check('  ↳ 한국어: 안내에 한국어/자동번역', '한국어' in cap_text(page), cap_text(page)[:80])
            page.evaluate("document.getElementById('shBody').scrollTop = 0")
            page.wait_for_timeout(200)
            page.screenshot(path=str(SHOTS / 'vip-v21-desktop-cc-ko.png'))
        if mode == 'both':
            check('  ↳ 영+한: 큐 바에 EN+KO 함께', 'Look at me!' in cue_text(page) and '나 좀 봐' in cue_text(page), cue_text(page)[:80])
        prev_info = info

    check('다회전 중 새로 만든 iframe 요소는 모두 서로 다른 노드(매번 새 요소)', len(marks) >= 6 and len(set(marks)) == len(marks), (len(marks), len(set(marks))))

    # 4) 무자막 → 영어 복귀: cc_load_policy=1 · cc_lang_pref=en 재확인 (핵심 재현 시나리오)
    mc_prev = rt(page)['mountCount']
    page.click('.vtSubBtn[data-sub="en"]')
    ok_ne = wait_mount(page, mc_prev, 30000) and wait_cc(page, 'en', 25000)
    wait_cap_settled(page)
    pv_ne = iframe_info(page)
    check('무자막으로 껐다가 다시 영어 → cc_load_policy=1 · cc_lang_pref=en · hl=en · 새 iframe', ok_ne and pv_ne['cc'] == '1' and pv_ne['pref'] == 'en' and pv_ne['hl'] == 'en' and pv_ne['mark'] not in marks and rt(page)['capState'] in ('on', 'warn'), pv_ne)
    note_mark(pv_ne)
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'vip-v2-desktop-theater.png'))

    # 5) 빠른 연타: 영어 → 한국어 → 무자막 → 영어 — 최종(영어)이 이기고 옛 콜백은 무시
    print('\n[빠른 연타 · 경쟁 상태]')
    prev_mc = rt(page)['mountCount']
    rapid = page.evaluate("""(function(){
      var mc0 = TVEOPEN.theaterRuntime().mountCount;
      ['ko','none','en'].forEach(function(m){ document.querySelector('.vtSubBtn[data-sub="' + m + '"]').click(); });
      var r = TVEOPEN.theaterRuntime();
      return { mcDelta: r.mountCount - mc0, sub: r.subMode, cap: r.capState, ready: r.ready };
    })()""")
    check('연타(영어→한국어→무자막→영어): 즉시 3번 새 마운트 · 최종 subMode=en · pending', rapid['mcDelta'] == 3 and rapid['sub'] == 'en' and rapid['cap'] == 'pending' and rapid['ready'] is False, rapid)
    ok_r = wait_mount(page, prev_mc + 2, 30000)
    wait_cap_settled(page, 30000)
    page.wait_for_timeout(700)
    pv_r = iframe_info(page)
    r = rt(page)
    check('연타 끝: 최종 영어 모드가 이김(cc_load_policy=1 · cc_lang_pref=en · hl=en · subMode=en · ready)', ok_r and pv_r['cc'] == '1' and pv_r['pref'] == 'en' and pv_r['hl'] == 'en' and r['subMode'] == 'en' and r['ready'] and r['capState'] in ('on', 'warn') and r['mountCount'] == prev_mc + 3, (pv_r, r['subMode'], r['mountCount'] - prev_mc, r['capState']))
    check('연타 끝: DOM 에 #vtPlayer iframe 1개 · pageerror 없음', page.evaluate("document.querySelectorAll('#vtPlayer iframe').length === 1") and not errors, errors[:2])

    # 마무리: 무자막으로 되돌림 (코스 초기 상태 = 무자막)
    mc_prev = rt(page)['mountCount']
    page.click('.vtSubBtn[data-sub="none"]')
    ok_off = wait_mount(page, mc_prev, 30000)
    info_off = iframe_info(page)
    check('영어 → 무자막: 새 iframe(cc_load_policy=0 · cc_lang_pref 없음 · hl=ko) · 안내 off · KO 없음', ok_off and info_off['cc'] == '0' and info_off['pref'] is None and info_off['hl'] == 'ko' and rt(page)['capState'] == 'off' and '꺼짐' in cap_text(page) and '나 좀 봐' not in cue_text(page), (info_off, rt(page)['capState'], cap_text(page)[:40]))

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
    page.evaluate('TVEOPEN.theaterPlayLine(1)')
    page.wait_for_timeout(300)
    check('바뀐 자막 모드가 큐 바에 반영(영어 · KO 없음)', (lambda t: 'Look at me!' in t and '나 좀 봐' not in t)(cue_text(page)), cue_text(page))
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(250)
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
    cue0 = cue_text(page)
    check('모바일: 큐 바(플레이어 밖)에 현재 문장 · 무자막에선 KO 없음', "It's your turn, George." in cue0 and '조지, 이제 네 차례야.' not in cue0, cue0)
    page.tap('.vtSubBtn[data-sub="both"]')
    page.wait_for_timeout(300)
    t = cue_text(page)
    check('모바일 영+한: 큐 바에 EN+KO 표시', "It's your turn, George." in t and '조지, 이제 네 차례야.' in t, t.replace('\n', ' / '))
    ok_m_cc = wait_cc(page, 'en', 25000)
    check('모바일 영+한: iframe cc_load_policy=1 · cc_lang_pref=en', ok_m_cc, iframe_src(page)[-110:])
    wait_cap_settled(page)
    check('모바일: 플레이어 위 오버레이 없음(#vtSub 미존재)', page.locator('#vtSub').count() == 0)
    page.evaluate('TVEOPEN.theaterPlayLine(4)')
    page.wait_for_timeout(350)
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'vip-v21-mobile-cc.png'))
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(200)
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
