"""🎬 영상 쉐도잉 시어터 v2.0 — Playwright 브라우저 E2E 검증 + 스크린샷.

index.html 을 로컬 http 서버(localhost)로 띄워 실제 브라우저에서 확인한다.
  · 데스크톱 1280×800 / 모바일 390×844 (iPhone UA)
  · 시어터 탭 진입 · 3개 영상 실제 YouTube iframe 임베드(IFrame API onReady · 영상 길이)
  · ★ 핵심: 영상당 플레이어는 딱 1번만 마운트된다 ★
      무자막 → 영어 → 영+한 → 한국어 → 영어 → 무자막 → 영+한 → 한국어 를 연타해도
      mountCount·iframe 노드·iframe load 이벤트가 그대로 (재로드 0 · 광고 0)
  · 자막은 앱이 직접: 재생 위치(player.getCurrentTime)를 옮기면 아래 자막 박스(#vtSubBox)의
      EN/KO 가 현재 대사와 즉시 일치 · 대본 목록(.vtLine) 활성 줄 표시 · 줄을 누르면 그 대사로 점프
  · 속도(0.75/1.0/1.25x) · 문장 반복 · 30분 4단계 코스(단계 전환도 재마운트 0)
  · 따라 말하기 드로어 → TVS.grade() 채점(마침표 무감점) → 무기 창고 저장
  · 가로 넘침·겹침 확인, 스크린샷은 browser/vip-v3-*.png 로 저장(저장소 커밋 제외)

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
PORT = 8787
URL = 'http://localhost:%d/index.html' % PORT
VID_PEPPA = 'hWdLhB2okqA'
VID_HOUSE = 'D9jZMLm72a8'
VID_GHOST = 'f2FlKi3GNvQ'

fails = []
passes = []


def check(name, cond, detail=''):
    ok = bool(cond)
    print(('  ok   ' if ok else '  FAIL ') + name + ('  ' + str(detail)[:170] if detail != '' else ''))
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


def iframe_info(page):
    """현재 #vtPlayer iframe 의 src 쿼리와 런타임 마운트 정보 + iframe load 횟수."""
    return page.evaluate("""(function(){
      var r = (window.TVEOPEN && window.TVEOPEN.theaterRuntime) ? window.TVEOPEN.theaterRuntime() : null;
      var fs = document.querySelectorAll('#vtPlayer iframe');
      var f = fs[0];
      if (!f) return { noframe: true, n: fs.length, mc: r ? r.mountCount : null };
      var u = new URL(f.src, location.href); var q = {};
      u.searchParams.forEach(function(v, k){ q[k] = v; });
      if (!f.__vtMark) {
        f.__vtMark = 'f' + Math.random().toString(36).slice(2, 10);
        window.__iframeLoads = 0;
        f.addEventListener('load', function(){ window.__iframeLoads = (window.__iframeLoads || 0) + 1; });
      }
      return { src: f.src, vid: (u.pathname.split('/embed/')[1] || ''), cc: q.cc_load_policy === undefined ? null : q.cc_load_policy,
               pref: q.cc_lang_pref === undefined ? null : q.cc_lang_pref, hl: q.hl === undefined ? null : q.hl,
               start: q.start === undefined ? null : q.start, mark: f.__vtMark, n: fs.length,
               loads: window.__iframeLoads || 0, mc: r ? r.mountCount : null, seq: r ? r.mountSeq : null,
               sub: r ? r.subMode : null, ready: r ? r.ready : null, ac: r ? r.activeCue : null, ct: r ? r.ct : null };
    })()""")


def sub_state(page):
    return page.evaluate("""(function(){
      var box = document.getElementById('vtSubBox');
      if (!box) return { nobox: true };
      var en = document.getElementById('vtSubEn'), ko = document.getElementById('vtSubKo'), em = document.getElementById('vtSubEmpty');
      var vis = function(e){ return !!e && getComputedStyle(e).display !== 'none'; };
      var r = (window.TVEOPEN && window.TVEOPEN.theaterRuntime) ? window.TVEOPEN.theaterRuntime() : null;
      return { mode: r ? r.subMode : null, boxSub: box.getAttribute('data-sub'), badge: document.getElementById('vtBadge').textContent,
               en: en ? en.textContent : null, ko: ko ? ko.textContent : null, em: em ? em.textContent : null,
               enVis: vis(en), koVis: vis(ko), emVis: vis(em), time: document.getElementById('vtSubTime').textContent,
               ac: r ? r.activeCue : null, ct: r ? r.ct : null, mc: r ? r.mountCount : null,
               boxH: Math.round(box.getBoundingClientRect().height) };
    })()""")


def sheet_metrics(page):
    return page.evaluate("""(function(){
      var b = document.getElementById('shBody');
      var doc = document.documentElement;
      var box = function (sel) { var e = document.querySelector(sel); if (!e) return null; var r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, h: r.height }; };
      return { docScrollW: doc.scrollWidth, winW: window.innerWidth, bodyScrollW: b.scrollWidth, bodyClientW: b.clientWidth,
               player: box('#vtPlayer'), sub: box('#vtSubBox'), ctl: box('.vtCtl'), lines: box('.vtLines'), main: box('.vtMain'), side: box('.vtSide'),
               sheet: box('#sheet'), tabs: document.querySelectorAll('#mobileTabs .mtab').length,
               tchip: (function(){ var e = document.getElementById('topTheaterBtn'); return e ? getComputedStyle(e).display : null; })() };
    })()""")


def expected_cue(page, vid_id, ct):
    """페이지 안 VIDEO_THEATER 데이터로 ct 에서 활성이어야 할 cue 인덱스·문장을 계산."""
    return page.evaluate("""(function(a){
      var v = null; VIDEO_THEATER.videos.forEach(function(x){ if (x.id === a.id) v = x; });
      var cues = v.cues, n = cues.length, ct = a.ct, ans = -1;
      if (ct + 0.12 < cues[0].t) return { idx: -1, en: null, ko: null };
      for (var i = 0; i < n; i++) if (cues[i].t <= ct + 0.12) ans = i;
      if (ans === n - 1) { var end = Math.min(cues[ans].t + 6, v.durationSec); if (ct >= end) return { idx: -1, en: null, ko: null }; }
      return { idx: ans, en: cues[ans].en, ko: cues[ans].ko };
    })""", {'id': vid_id, 'ct': ct})


def patch_player(page, sim0):
    """이 테스트 환경(데이터센터 IP)에서는 YouTube 가 재생을 봇 확인으로 막으므로,
    실제 IFrame API onReady·길이 확인 뒤에는 플레이어의 시계만 테스트가 흉내 낸다.
    (getCurrentTime 만 바꾸면 앱의 200ms 티커·자막 동기화 경로는 실제 코드 그대로 돈다)"""
    return page.evaluate("""(function(t){
      var p = TVEOPEN.theaterPlayer();
      if (!p) return false;
      window.__simCt = t; window.__seekCalls = []; window.__playCalls = 0;
      p.getCurrentTime = function(){ return window.__simCt; };
      p.getPlayerState = function(){ return 1; };
      p.seekTo = function(s){ window.__seekCalls.push(s); window.__simCt = s; };
      p.playVideo = function(){ window.__playCalls++; };
      return true;
    })""", sim0)


def sim_ct(page, t):
    page.evaluate('window.__simCt = %d' % t)


def arm_scroll_guard(page):
    """앱이 Element.prototype.scrollIntoView 를 실제로 부르는지 감시하는 카운터를 장전한다."""
    return page.evaluate("""(function(){
      if (!window.__sivOrig) {
        window.__sivOrig = Element.prototype.scrollIntoView;
        Element.prototype.scrollIntoView = function(){ window.__sivCalls = (window.__sivCalls||0) + 1; return window.__sivOrig.apply(this, arguments); };
      }
      window.__sivCalls = 0; return true;
    })()""")


def scroll_state(page):
    return page.evaluate("""(function(){
      var sh = document.getElementById('shBody'), sheet = document.getElementById('sheet');
      var l = document.getElementById('vtLineList');
      return { win: window.scrollY, doc: (document.scrollingElement || document.documentElement).scrollTop,
               sh: sh ? sh.scrollTop : null, sheet: sheet ? sheet.scrollTop : null, list: l ? l.scrollTop : null,
               siv: window.__sivCalls || 0 };
    })()""")


def sub_visibility(page):
    """#vtSubBox 가 화면 안에 있고, 글자가 보이며(display·높이), 충분한 대비인지 읽는다."""
    return page.evaluate("""(function(){
      var box = document.getElementById('vtSubBox');
      if (!box) return { nobox: true };
      var r = box.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
      var en = document.getElementById('vtSubEn'), ko = document.getElementById('vtSubKo');
      var cs = getComputedStyle(en);
      function lum(rgb){ var m = String(rgb).match(/\\d+(\\.\\d+)?/g); if (!m) return 0;
        var a = m.slice(0,3).map(Number).map(function(v){ v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); });
        return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; }
      /* 배경 그라데이션의 가장 어두운 끝(#FFF1D9, L=0.9069)을 기준으로 최악의 대비를 계산 */
      var Lb = 0.9069, Lf = lum(cs.color); var ratio = (Math.max(Lb,Lf)+0.05)/(Math.min(Lb,Lf)+0.05);
      var er = en.getBoundingClientRect(), kr = ko.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height, vh: vh, vw: vw,
               inView: r.top >= -0.5 && r.bottom <= vh + 0.5 && r.left >= -0.5 && r.right <= vw + 0.5,
               enVis: getComputedStyle(en).display !== 'none' && er.height > 0,
               koVis: getComputedStyle(ko).display !== 'none' && kr.height > 0,
               enText: en.textContent, koText: ko.textContent, enColor: cs.color,
               contrast: Math.round(ratio*10)/10, fontSize: cs.fontSize, boxH: Math.round(r.height),
               tight: box.classList.contains('tight'), intro: box.classList.contains('vtIntro') };
    })()""")


def ev_click_sub(page, mode):
    """자막 버튼을 페이지 안에서 '클릭'하고 같은 틱에 결과를 읽는다 (즉시성 검증)."""
    return page.evaluate("""(function(mode){
      var r0 = TVEOPEN.theaterRuntime();
      var f = document.querySelector('#vtPlayer iframe'); var mark0 = f ? f.__vtMark : null;
      var loads0 = window.__iframeLoads || 0;
      var b = document.querySelector('.vtSubBtn[data-sub="' + mode + '"]');
      b.click();
      var r = TVEOPEN.theaterRuntime();
      var box = document.getElementById('vtSubBox');
      var en = document.getElementById('vtSubEn'), ko = document.getElementById('vtSubKo'), em = document.getElementById('vtSubEmpty');
      var vis = function(e){ return !!e && getComputedStyle(e).display !== 'none'; };
      var f2 = document.querySelector('#vtPlayer iframe');
      return { before: { mc: r0.mountCount, seq: r0.mountSeq, mark: mark0 },
               after: { mc: r.mountCount, seq: r.mountSeq, sub: r.subMode, boxSub: box.getAttribute('data-sub'),
                        mark: f2 ? f2.__vtMark : null, n: document.querySelectorAll('#vtPlayer iframe').length,
                        loads: (window.__iframeLoads || 0) - loads0,
                        en: en.textContent, ko: ko.textContent, em: em.textContent,
                        enVis: vis(en), koVis: vis(ko), emVis: vis(em), ready: r.ready } };
    })""", mode)


def run_desktop(browser):
    print('\n[데스크톱 1280×800]')
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(URL)
    page.wait_for_selector('#topTheaterBtn', timeout=20000)
    page.wait_for_timeout(1000)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-home.png'))

    check('상단 🎬 영상 시어터 칩 보임', page.locator('#topTheaterBtn').is_visible())
    page.click('#topTheaterBtn')
    page.wait_for_selector('#sheetRoot.on #vtPlayer', timeout=6000)
    check('시어터 시트 열림', '영상 쉐도잉 시어터' in page.inner_text('#shTitle'), page.inner_text('#shTitle'))
    page.wait_for_selector('#vtPlayer iframe', timeout=20000)
    ready = wait_ready(page, 30000)
    r = rt(page)
    info0 = iframe_info(page)
    check('YouTube IFrame API onReady (Peppa) · 길이 313초', ready and abs((r or {}).get('duration', 0) - 313) < 2, (r or {}).get('duration'))
    check('iframe src = 공식 Peppa ID + enablejsapi + cc_load_policy=0 · cc_lang_pref 없음',
          ('youtube.com/embed/' + VID_PEPPA) in info0['src'] and 'enablejsapi=1' in info0['src'] and info0['cc'] == '0' and info0['pref'] is None, info0['src'][-110:])
    ftxt = yt_frame_text(page)
    check('iframe 에 "Video unavailable" 없음', ftxt and 'unavailable' not in ftxt.lower() and 'ERR' not in ftxt[:3], ftxt[:100])
    check('플레이어는 딱 1개 · mountCount 1', info0['n'] == 1 and info0['mc'] == 1, (info0['n'], info0['mc']))
    check('영상 위에 자막 오버레이 없음(#vtSub 없음 · #vtPlayer 안은 호스트·폴백만)',
          page.locator('#vtSub').count() == 0 and page.evaluate("(function(){var p=document.getElementById('vtPlayer'); return p.children.length<=2 && !p.querySelector('#vtSubBox');})()"))
    check('실시간 자막 박스 #vtSubBox · 대본 목록 .vtLine 88줄 · 핵심 표현 10줄',
          page.locator('#vtSubBox').count() == 1 and page.locator('.vtLine').count() == 88 and page.locator('.vtLine.prac').count() == 10,
          (page.locator('.vtLine').count(), page.locator('.vtLine.prac').count()))
    check('옛 CC 경고(#vtCapNote) 없음 · "YouTube 자체 CC" 문구 없음', page.locator('#vtCapNote').count() == 0 and 'YouTube 자체 CC' not in page.inner_text('#shBody'))
    page.wait_for_timeout(400)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-theater-default-both.png'))

    # ---- 열자마자 자막 보임 — 기본 영+한(both) · 첫 대사 전 인트로 안내 ----
    print('\n[열자마자 자막이 보인다 — 기본 both · 첫 대사 전 인트로 · 높이 고정]')
    s0 = sub_state(page)
    check('열자마자 기본 자막=영+한(both): 박스 data-sub=both · EN/KO 보임 · 무자막 안내 숨김',
          s0['boxSub'] == 'both' and s0['enVis'] and s0['koVis'] and not s0['emVis'], s0)
    check('첫 대사 전(재생 전)에도 자막 박스가 비지 않고 인트로 안내',
          '인트로' in (s0['en'] or '') and len(s0['ko'] or '') > 0 and s0['boxH'] >= 120, (s0['en'], s0['boxH']))
    vis0 = sub_visibility(page)
    check('데스크톱: 자막 박스가 화면 안 · 플레이어 바로 아래 · 고대비(≥ 4.5:1)',
          vis0['inView'] and vis0['enVis'] and vis0['contrast'] >= 4.5 and vis0['top'] > 600, vis0)

    # 실제 플레이어 준비 확인은 끝났다. 이 환경은 YouTube 재생이 봇 확인으로 막히므로
    # 지금부터는 플레이어 시계만 흉내 내어(12초 = 4번째 대사) 자막 동기화를 검증한다.
    check('플레이어 시계 시뮬레이션 설치(theaterPlayer)', patch_player(page, 12))
    page.wait_for_timeout(400)
    r = rt(page)
    check('12초 → activeCue 3(and this is Daddy Pig.)', r['activeCue'] == 3, r['activeCue'])
    check('12초 자막 박스 = 그 대사 EN+KO (기본 both 라 바로 보인다)',
          sub_state(page)['en'] == 'and this is Daddy Pig.' and sub_state(page)['ko'] == '그리고 이건 아빠 돼지야.', sub_state(page)['en'])
    page.evaluate('window.__iframeLoads = 0')

    # ---- 자막 모드 전환: 즉시 · 재마운트 0 · 광고 0 ----
    print('\n[자막 전환 — 탭 즉시 · iframe 재로드 0 · 광고 0]')
    m = ev_click_sub(page, 'en')
    check('영+한 → 영어: 같은 틱에 즉시 EN 표시 · KO 숨김 · mountCount/mark 그대로 · load 0',
          m['after']['sub'] == 'en' and m['after']['boxSub'] == 'en' and m['after']['enVis'] and not m['after']['koVis'] and not m['after']['emVis']
          and m['after']['mc'] == m['before']['mc'] and m['after']['seq'] == m['before']['seq'] and m['after']['mark'] == m['before']['mark']
          and m['after']['loads'] == 0 and m['after']['n'] == 1, m['after'])
    check('무자막 → 영어: 바로 그 순간 이미 현재 대사 EN 이 박스에 들어 있음 (and this is Daddy Pig.)',
          m['after']['en'] == 'and this is Daddy Pig.' and m['after']['ko'] == '그리고 이건 아빠 돼지야.', repr(m['after']['en'])[:60])
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-theater-en.png'))

    m2 = ev_click_sub(page, 'both')
    check('영어 → 영+한: 즉시 EN+KO 둘 다 · 재마운트 0 · load 0',
          m2['after']['sub'] == 'both' and m2['after']['enVis'] and m2['after']['koVis'] and m2['after']['mc'] == m2['before']['mc']
          and m2['after']['mark'] == m2['before']['mark'] and m2['after']['loads'] == 0, m2['after'])
    m3 = ev_click_sub(page, 'ko')
    check('영+한 → 한국어: 즉시 KO 만 · EN 숨김 · 재마운트 0',
          m3['after']['sub'] == 'ko' and m3['after']['koVis'] and not m3['after']['enVis'] and m3['after']['mc'] == m3['before']['mc'] and m3['after']['loads'] == 0, m3['after'])
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-theater-ko.png'))

    # ---- 다회전 (none → en → both → ko → en → none → both → ko) ----
    print('\n[자막 다회전 none → en → both → ko → en → none → both → ko]')
    page.evaluate('window.__iframeLoads = 0')
    seq_modes = ['en', 'none', 'en', 'ko', 'both', 'en', 'none', 'both', 'ko', 'en']
    ok_cycle = True
    for mode in seq_modes:
        mm = ev_click_sub(page, mode)
        a = mm['after']
        want_en = mode in ('en', 'both')
        want_ko = mode in ('both', 'ko')
        want_em = (mode == 'none')
        cond = (a['sub'] == mode and a['boxSub'] == mode and a['enVis'] == want_en and a['koVis'] == want_ko and a['emVis'] == want_em
                and a['mc'] == mm['before']['mc'] and a['mark'] == mm['before']['mark'] and a['loads'] == 0 and a['n'] == 1)
        if not cond:
            ok_cycle = False
            print('  FAIL cycle', mode, a)
    check('다회전 10번: 매번 즉시 표시 전환 · mountCount 그대로 · iframe 그대로 · load 0', ok_cycle)
    info_c = iframe_info(page)
    check('다회전 뒤 mountCount·mountSeq 1 · iframe load 누적 0', info_c['mc'] == 1 and info_c['seq'] == 1 and info_c['loads'] == 0, (info_c['mc'], info_c['seq'], info_c['loads']))

    # ---- 재생이 흐르면 자막이 줄줄이 따라온다 (200ms 티커가 player.getCurrentTime 을 읽는다) ----
    #      ★ 이때 window.scrollY · 시트 modal · #shBody.scrollTop 는 단 1px도 변하면 안 된다.
    #      (iOS Safari 처럼 바깥 스크롤을 끌고 내려가면 화면이 문장마다 퍽퍽 내려가던 문제의 회귀 검증)
    print('\n[재생 흐름 시뮬레이션 — 시간이 흐르면 대사가 줄줄이 바뀐다 · 바깥 스크롤 0 · 재로드 0]')
    ev_click_sub(page, 'both')
    check('시뮬레이션 시계 19초로 이동', patch_player(page, 19))
    page.wait_for_timeout(350)
    page.evaluate("document.getElementById('shBody').scrollTop = 0; window.scrollTo(0, 0);")
    page.wait_for_timeout(250)
    arm_scroll_guard(page)
    base_scroll = scroll_state(page)
    flow_ok = True
    last_ac = None
    last_change_sim = 19
    max_freeze = 0
    changes = 0
    texts = set()
    box_heights = set()
    list_moved = 0
    outer_moved = 0
    for step in range(61):           # 19초 → 79초 (60초), 0.25초마다 1초씩 흐르는 재생
        t = 19 + step
        sim_ct(page, t)
        page.wait_for_timeout(250)
        r = rt(page)
        st = sub_state(page)
        sc = scroll_state(page)
        exp = expected_cue(page, 'peppa-swim', t)
        if not (r['activeCue'] == exp['idx'] and st['en'] == exp['en'] and st['ko'] == exp['ko']):
            flow_ok = False
            print('  FAIL flow t=%s ac=%s exp=%s en=%r' % (t, r['activeCue'], exp['idx'], (st['en'] or '')[:50]))
            break
        if sc['win'] != base_scroll['win'] or sc['doc'] != base_scroll['doc'] or sc['sh'] != base_scroll['sh'] or sc['sheet'] != base_scroll['sheet']:
            outer_moved += 1
        list_moved = max(list_moved, abs((sc['list'] or 0) - (base_scroll['list'] or 0)))
        box_heights.add(st['boxH'])
        if not (st['en'] or '').strip():
            flow_ok = False
        if r['activeCue'] != last_ac:
            changes += 1
            max_freeze = max(max_freeze, t - last_change_sim)
            last_change_sim = t
            last_ac = r['activeCue']
        texts.add(st['en'])
    check('재생 60초(19→79초) 동안 매 순간 자막 EN/KO = 그 시각의 실제 대사', flow_ok)
    check('대사 전환 15번 이상(15개 이상 문장) · 가장 긴 정지 구간 ≤ 15초', changes >= 15 and max_freeze <= 15, (changes, max_freeze))
    check('실제로 바뀐 자막 문장 15가지 이상', len(texts) >= 15, len(texts))
    check('재생 흐름 내내 mountCount 1 · iframe load 0', rt(page)['mountCount'] == 1 and iframe_info(page)['loads'] == 0)
    end_scroll = scroll_state(page)
    check('★ 재생 60초 내내 바깥 스크롤 0px: window.scrollY · 시트 modal · #shBody.scrollTop 불변',
          outer_moved == 0 and end_scroll['win'] == base_scroll['win'] and end_scroll['sh'] == base_scroll['sh'] and end_scroll['sheet'] == base_scroll['sheet'],
          (base_scroll, end_scroll, outer_moved))
    check('★ 대본 자동 따라가기는 #vtLineList 내부 scrollTop 만 움직인다(바깥은 0)', list_moved > 50, list_moved)
    check('★ 재생 중 Element.prototype.scrollIntoView 호출 0회', end_scroll['siv'] == 0, end_scroll['siv'])
    check('#vtSubBox 높이는 재생 내내 한 값으로 고정(1줄↔2줄 레이아웃 흔들림 0)', len(box_heights) == 1, sorted(box_heights))
    vv = sub_visibility(page)
    check('재생 중 #vtSubBox 화면 안 · 글자 보임 · 고대비(≥ 4.5:1)', vv['inView'] and vv['enVis'] and vv['contrast'] >= 4.5, vv)
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(200)

    # ---- 대본 줄 누르기 → 그 대사로 즉시 점프 ----
    page.evaluate("document.querySelector('.vtLine[data-line=\"20\"] [data-line-play=\"20\"]').scrollIntoView({block:'center'})")
    page.wait_for_timeout(200)
    page.evaluate('window.__seekCalls = []; window.__playCalls = 0')
    page.click('.vtLine[data-line="20"] .vtLineTx')
    page.wait_for_timeout(500)
    r = rt(page)
    sk = page.evaluate('window.__seekCalls')
    check('대본 20번째 줄 탭 → seekTo(73초) 즉시 · activeCue 20 · loopStart 73 · 재마운트 0',
          r['activeCue'] == 20 and r['loopStart'] == 73 and r['mountCount'] == 1 and sk == [73] and abs(r['ct'] - 73) < 0.01, (r['activeCue'], round(r['ct'], 1), r['loopStart'], sk))
    st = sub_state(page)
    check('줄 탭 뒤 자막 박스 = 그 대사(Why don\'t you put just one foot into the water?)',
          "Why don't you put just one foot into the water?" in (st['en'] or '') and '한 발만' in (st['ko'] or ''), (st['en'], st['ko']))
    check('대본 목록에서 활성 줄 표시(.vtLine.on = 20)', page.evaluate("document.querySelector('.vtLine.on') && document.querySelector('.vtLine.on').getAttribute('data-line')") == '20')
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-theater-both.png'))

    # ---- 속도 ----
    page.click('.vtRateBtn[data-rate="0.75"]')
    page.wait_for_timeout(400)
    check('속도 0.75x → 런타임/플레이어 반영', rt(page)['rate'] == 0.75 and rt(page)['playbackRate'] == 0.75, rt(page)['playbackRate'])
    page.click('.vtRateBtn[data-rate="1.25"]')
    page.wait_for_timeout(400)
    check('속도 1.25x 반영', rt(page)['rate'] == 1.25 and rt(page)['playbackRate'] == 1.25, rt(page)['playbackRate'])
    page.click('.vtRateBtn[data-rate="1"]')
    page.wait_for_timeout(300)
    check('속도 1.0x 복귀', rt(page)['rate'] == 1 and rt(page)['playbackRate'] == 1, rt(page)['playbackRate'])

    # ---- 문장 반복 ----
    r = rt(page)
    page.click('#vtLoopBtn')
    r = rt(page)
    check('문장 반복 ON: 활성 대사 구간(73~78초) 반복', r['loop'] is True and r['loopStart'] == 73 and r['loopEnd'] == 78 and page.evaluate("document.getElementById('vtLoopBtn').classList.contains('on')"), (r['loopStart'], r['loopEnd']))
    page.click('#vtLoopBtn')
    check('문장 반복 OFF', rt(page)['loop'] is False)

    # ---- 30분 코스: 단계 전환도 재마운트 0 ----
    print('\n[30분 코스 — 단계가 바뀌면 자막 모드 자동 · 재마운트 0]')
    page.click('#vtCourseReset')
    r = rt(page)
    check('처음부터 → 1단계 · 300초 · 무자막 · 정지', r['stepIndex'] == 0 and abs(r['remaining'] - 300) < 1 and r['subMode'] == 'none' and r['running'] is False, (r['stepIndex'], round(r['remaining'], 1), r['subMode']))
    page.click('#vtCoursePlay')
    page.wait_for_timeout(1300)
    r = rt(page)
    check('코스 시작 → 타이머 감소', r['running'] is True and 297 <= r['remaining'] <= 299.2, round(r['remaining'], 2))
    page.click('#vtCoursePlay')
    r = rt(page)
    rem_p = r['remaining']
    page.wait_for_timeout(600)
    check('일시정지 → 시간이 흐르지 않음', r['running'] is False and abs(rt(page)['remaining'] - rem_p) < 0.01)

    mc0 = rt(page)['mountCount']
    page.click('.vtStep[data-step="1"]')
    st = sub_state(page)
    check('2단계 클릭 → subMode=en 즉시 · 자막 박스 EN 표시 · 배지 STEP 2/4 · 재마운트 0',
          st['mode'] == 'en' and st['enVis'] and not st['koVis'] and 'STEP 2 / 4' in st['badge'] and rt(page)['mountCount'] == mc0 and abs(rt(page)['remaining'] - 600) < 1, (st['mode'], st['badge'], rt(page)['mountCount']))
    page.click('.vtStep[data-step="2"]')
    st = sub_state(page)
    check('3단계 클릭 → subMode=both 즉시(EN+KO) · 재마운트 0', st['mode'] == 'both' and st['enVis'] and st['koVis'] and rt(page)['mountCount'] == mc0)
    page.click('.vtStep[data-step="3"]')
    check('4단계 클릭 → step 3 · 600초', rt(page)['stepIndex'] == 3 and abs(rt(page)['remaining'] - 600) < 1)
    page.click('#vtStepNext')
    check('4단계에서 다음 단계 → 완료 토스트', '완료' in page.inner_text('#toastTxt'), page.inner_text('#toastTxt'))

    page.click('#vtCourseReset')
    page.click('#vtCoursePlay')
    page.wait_for_timeout(300)
    page.evaluate('TVEOPEN.theaterFast(2000)')
    page.wait_for_timeout(1300)
    r = rt(page)
    check('타이머 0 → 자동 2단계 전환 + 자막 모드 영어 자동 · 재마운트 0',
          r['stepIndex'] == 1 and r['subMode'] == 'en' and r['running'] is True and abs(r['remaining'] - 600) < 2 and r['mountCount'] == mc0,
          (r['stepIndex'], r['subMode'], round(r['remaining'], 1)))
    check('자동 전환 토스트', '2단계' in page.inner_text('#toastTxt'), page.inner_text('#toastTxt'))
    page.click('#vtCoursePlay')  # pause
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-course-step2.png'))

    # ---- 따라 말하기 드로어 ----
    page.evaluate("document.querySelector('[data-line-shadow=\"5\"]').scrollIntoView({block:'center'})")
    page.wait_for_timeout(200)
    page.click('[data-line-shadow="5"]')
    page.wait_for_selector('#vtDrawer', timeout=4000)
    page.wait_for_timeout(400)
    check('따라 말하기 드로어 열림 · 대사·뜻·핵심 표현', 'Peppa and her family are at the swimming pool.' in page.inner_text('#vtDrawer') and '페파와 가족이 수영장에 왔어요.' in page.inner_text('#vtDrawer') and 'be at + 장소' in page.inner_text('#vtDrawer'))
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-shadow.png'))
    page.fill('#vtShadowInput', 'Peppa and her family are at the swimming pool')
    page.click('#vtShadowGrade')
    page.wait_for_timeout(300)
    res = page.evaluate('TVEOPEN.theaterGrade(5)')
    card = page.inner_text('#vtShadowRes .fbCard')
    txt = page.inner_text('#vtShadowRes')
    check('채점 결과 카드 표시(점수 배지)', page.locator('#vtShadowRes .scBadge').count() == 1 and '점' in page.inner_text('#vtShadowRes .scBadge'))
    check('마침표 없는 완벽 반복 → 교정 카드 없음(sameSentence)', res['corrected'] == 'Peppa and her family are at the swimming pool.' and '교정' not in card, (res['corrected'], res['score'], card[:50]))
    check('원문 일치도 100% 표시', '100%' in txt, txt[-70:].replace('\n', ' '))
    # 틀린 문장
    page.click('#vtDrPrev')   # index 4
    page.wait_for_timeout(300)
    check('이전 대사 이동 → 5번째 대사(Peppa Pig. Swimming.)', page.inner_text('#vtDrawer .vtDrEn').strip() == 'Peppa Pig. Swimming.', page.inner_text('#vtDrawer .vtDrEn'))
    page.click('#vtDrPrev')   # index 3
    page.wait_for_timeout(300)
    check('이전 대사 이동 → 4번째 대사(and this is Daddy Pig.)', page.inner_text('#vtDrawer .vtDrEn').strip() == 'and this is Daddy Pig.', page.inner_text('#vtDrawer .vtDrEn'))
    page.fill('#vtShadowInput', 'this is Mommy pig')
    page.click('#vtShadowGrade')
    page.wait_for_timeout(300)
    res2 = page.evaluate('TVEOPEN.theaterGrade(3)')
    txt2 = page.inner_text('#vtShadowRes .fbCard')
    check('틀린 문장 → 교정 카드 + 감점(점수 < 90)', page.locator('#vtShadowRes .fbCard').count() == 1 and res2['score'] < 90 and len(res2['issues']) > 0 and res2['corrected'] != 'and this is Daddy Pig.', (res2['score'], res2['corrected'], [i['tag'] for i in res2['issues']][:3]))
    check('드로어 채점 중에도 mountCount 그대로', rt(page)['mountCount'] == mc0)

    # 무기 창고 저장 (5번 대사로 돌아가 저장)
    page.click('#vtDrNext')
    page.wait_for_timeout(200)
    page.click('#vtDrNext')
    page.wait_for_timeout(300)
    check('드로어 다음 대사 → 6번째(Peppa and her family…)', 'Peppa and her family are at the swimming pool.' in page.inner_text('#vtDrawer .vtDrEn'))
    page.click('#vtShadowSave')
    page.wait_for_timeout(300)
    saved = page.evaluate('TVS.theaterSaved()')
    check('무기 창고 저장 → 저장 목록 1개', len(saved) == 1 and saved[0]['en'] == 'Peppa and her family are at the swimming pool.', json.dumps(saved, ensure_ascii=False)[:140])
    check('저장 버튼 라벨 변경', '저장됨' in page.inner_text('#vtShadowSave'), page.inner_text('#vtShadowSave'))
    check('우측 무기 창고 패널에 표시', 'Peppa and her family are at the swimming pool.' in page.inner_text('#vtSavedList'))
    check('대본 목록 별표도 켜짐', page.evaluate("document.querySelector('[data-line-star=\"5\"]').classList.contains('on')"))
    page.click('#vtShadowClose')
    page.wait_for_timeout(200)
    check('드로어 닫힘', page.locator('#vtDrawer').count() == 0)
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.evaluate("document.querySelector('#vtSavedList [data-sv-go=\"0\"]').scrollIntoView({block:'center'})")
    page.click('[data-sv-go="0"]')
    page.wait_for_timeout(300)
    check('저장한 표현 🎤 → 드로어 다시 열림', page.locator('#vtDrawer').count() == 1 and 'Peppa and her family are at the swimming pool.' in page.inner_text('#vtDrawer .vtDrEn'))
    page.click('#vtShadowClose')
    page.wait_for_timeout(200)

    # ---- 영상 전환: 이때만 새로 마운트 ----
    print('\n[영상 전환 — 사용자가 다른 영상을 고를 때만 마운트]')
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.click('.vtVid[data-vid="bbc-housework"]')
    page.wait_for_timeout(400)
    page.wait_for_selector('#vtPlayer iframe', timeout=15000)
    ok_h = wait_ready(page, 30000)
    info_h = iframe_info(page)
    r = rt(page)
    ft = yt_frame_text(page)
    check('BBC housework 선택 → 새 iframe(VID_HOUSE) · ready · 길이 374초 · cc_load_policy=0',
          ok_h and info_h['vid'] == VID_HOUSE and info_h['cc'] == '0' and info_h['pref'] is None and abs((r or {}).get('duration', 0) - 374) < 2 and 'unavailable' not in ft.lower(),
          (info_h['vid'], info_h['cc'], (r or {}).get('duration')))
    check('영상 전환: mountCount 2 (딱 1번 새 마운트) · iframe 1개 · cues 109줄', r['mountCount'] == 2 and info_h['n'] == 1 and r['cueCount'] == 109 and page.locator('.vtLine').count() == 109, (r['mountCount'], r['cueCount']))
    check('영상 전환 뒤 옛 iframe 노드는 교체됨(새 mark)', info_h['mark'] != info_c['mark'])
    mm = ev_click_sub(page, 'both')
    check('새 영상에서도 자막 전환 즉시 · 재마운트 0', mm['after']['sub'] == 'both' and mm['after']['mc'] == 2 and mm['after']['loads'] == 0 and mm['after']['enVis'] and mm['after']['koVis'], mm['after'])
    check('새 영상 플레이어 시계 시뮬레이션(48초) 설치', patch_player(page, 48))
    page.wait_for_timeout(400)
    r = rt(page)
    st = sub_state(page)
    exp = expected_cue(page, 'bbc-housework', r['ct'])
    check('housework 48초 → "do you do your fair share of household chores?" 자막 일치', r['activeCue'] == exp['idx'] and st['en'] == exp['en'] and '몫' in (st['ko'] or ''), (r['activeCue'], exp['idx'], (st['en'] or '')[:60]))
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-theater-housework.png'))

    page.click('.vtVid[data-vid="bbc-ghosting"]')
    page.wait_for_timeout(400)
    page.wait_for_selector('#vtPlayer iframe', timeout=15000)
    ok_g = wait_ready(page, 30000)
    info_g = iframe_info(page)
    r = rt(page)
    check('BBC ghosting 선택 → 새 iframe(VID_GHOST) · ready · 길이 374초 · mountCount 3',
          ok_g and info_g['vid'] == VID_GHOST and abs((r or {}).get('duration', 0) - 374) < 2 and r['mountCount'] == 3 and r['cueCount'] == 109,
          (info_g['vid'], (r or {}).get('duration'), r['mountCount']))
    check('ghosting 에서도 자막 전환 재마운트 0', (lambda x: x['after']['mc'] == 3 and x['after']['loads'] == 0 and x['after']['sub'] == 'both')(ev_click_sub(page, 'both')))
    check('ghosting 플레이어 시계 시뮬레이션(21초) 설치', patch_player(page, 21))
    page.wait_for_timeout(400)
    r = rt(page)
    st = sub_state(page)
    exp = expected_cue(page, 'bbc-ghosting', r['ct'])
    check('ghosting 21초 → "ignoring someone and stopping communication…" 자막 일치', r['activeCue'] == exp['idx'] and st['en'] == exp['en'], (r['activeCue'], exp['idx'], (st['en'] or '')[:60]))
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'vip-v3-desktop-theater-ghosting.png'))

    page.click('.vtVid[data-vid="peppa-swim"]')
    page.wait_for_timeout(400)
    page.wait_for_selector('#vtPlayer iframe', timeout=15000)
    ok_p = wait_ready(page, 30000)
    info_p = iframe_info(page)
    check('Peppa 복귀 → 새 iframe(VID_PEPPA) · ready · mountCount 4', ok_p and info_p['vid'] == VID_PEPPA and rt(page)['mountCount'] == 4, info_p['vid'])

    m = sheet_metrics(page)
    check('데스크톱 가로 넘침 없음', m['docScrollW'] <= m['winW'] and m['bodyScrollW'] <= m['bodyClientW'] + 1, (m['docScrollW'], m['winW'], m['bodyScrollW'], m['bodyClientW']))
    check('플레이어 → 자막 박스 → 컨트롤 → 대본 순서 · 겹침 없음',
          m['player']['bottom'] <= m['sub']['top'] + 1.5 and m['sub']['bottom'] <= m['ctl']['top'] + 1.5 and m['ctl']['bottom'] <= m['lines']['top'] + 1.5,
          (m['player']['bottom'], m['sub']['top'], m['sub']['bottom'], m['ctl']['top'], m['ctl']['bottom'], m['lines']['top']))
    check('본문 ↔ 사이드 겹침 없음 · 나란히', m['main']['right'] <= m['side']['left'] + 1 and abs(m['main']['top'] - m['side']['top']) < 4, (m['main']['right'], m['side']['left']))
    check('모바일 탭바는 데스크톱에서 숨김', m['tabs'] == 6 and not page.locator('#mobileTabs').is_visible(), m['tabs'])
    check('JS pageerror 없음(데스크톱)', not errors, errors[:3])

    # 닫기
    page.keyboard.press('Escape')
    page.wait_for_timeout(400)
    check('ESC 닫기 → 시트 닫힘 · 런타임 해제', page.evaluate("!document.getElementById('sheetRoot').classList.contains('on') && TVEOPEN.theaterRuntime() === null"))
    ctx.close()
    return errors


def run_real_seek(browser):
    """실제 YouTube IFrame API 의 seekTo → getCurrentTime → 200ms 티커 → 자막 박스 경로 확인.
    (이 환경은 데이터센터 IP 라 첫 seek 뒤 YouTube 가 봇 확인 화면을 띄우지만,
      첫 seek 는 실제로 반영된다. 사용자 iPhone 에서는 이 경로가 그대로 재생 내내 돈다.)"""
    print('\n[실제 플레이어 seek 1회 — player.getCurrentTime → 자막 동기화 실경로]')
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(URL)
    page.wait_for_selector('#topTheaterBtn', timeout=20000)
    page.click('#topTheaterBtn')
    page.wait_for_selector('#vtPlayer iframe', timeout=20000)
    ok = wait_ready(page, 30000)
    page.wait_for_timeout(400)
    page.click('.vtSubBtn[data-sub="en"]')
    st0 = sub_state(page)
    page.evaluate('TVEOPEN.theaterSeek(19, false)')
    page.wait_for_timeout(1500)
    r = rt(page)
    st = sub_state(page)
    check('실제 player.seekTo(19) → ct≈19 · activeCue 5 · 자막 박스에 그 대사 EN',
          ok and abs(r['ct'] - 19) < 2.5 and r['activeCue'] == 5 and st['en'] == 'Peppa and her family are at the swimming pool.'
          and st['enVis'] and not st['koVis'] and r['mountCount'] == 1 and not errors, (round(r['ct'], 1), r['activeCue'], (st['en'] or '')[:50], errors[:1]))
    check('실제 seek 전에도 영어 모드에서 같은 대사 표시(무자막 → 영어 전환 유지)', st0['mode'] == 'en' and st0['enVis'])
    ctx.close()



def run_mobile(browser):
    print('\n[모바일 390×844 · iPhone UA]')
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(URL)
    page.wait_for_selector('#mobileTabs .mtab', timeout=20000)
    page.wait_for_timeout(900)
    page.screenshot(path=str(SHOTS / 'vip-v3-mobile-home.png'))

    tabs = page.evaluate("Array.prototype.map.call(document.querySelectorAll('#mobileTabs .mtab'), function(t){return t.getAttribute('data-tab');}).join(',')")
    check('하단 탭 6개 (시어터 포함)', tabs == 'office,booths,theater,staff,report,plan', tabs)
    check('상단 시어터 칩은 모바일에서 숨김', page.evaluate("getComputedStyle(document.getElementById('topTheaterBtn')).display === 'none'"))
    check('모바일 홈 가로 넘침 없음', page.evaluate("document.documentElement.scrollWidth <= 390"))

    # ★ 실제 사용자(아이폰) 재현: 이전 세션에서 '무자막(none)'으로 저장된 localStorage 상태에서 다시 연다.
    #   (2026-12-31 “이젠 자막이 하나도 나오지 않고” 의심받았던 바로 그 상태)
    page.evaluate("""(function(){
      var s = JSON.parse(localStorage.getItem('tve_state_v2') || '{}');
      s.theater = s.theater || {}; s.theater.subMode = 'none'; s.theater.step = 0; s.theater.videoId = null;
      localStorage.setItem('tve_state_v2', JSON.stringify(s)); return s.theater.subMode;
    })()""")
    page.reload()
    page.wait_for_selector('#mobileTabs .mtab', timeout=20000)
    page.wait_for_timeout(600)

    page.tap('.mtab[data-tab="theater"]')
    page.wait_for_selector('#sheetRoot.on #vtPlayer', timeout=8000)
    check('모바일 🎬 시어터 탭 → 시트 열림', '영상 쉐도잉 시어터' in page.inner_text('#shTitle'))
    page.wait_for_selector('#vtPlayer iframe', timeout=25000)
    ok_m = wait_ready(page, 30000)
    info_m = iframe_info(page)
    ft_m = yt_frame_text(page)
    check('모바일 YouTube 임베드 ready · ID 일치 · cc_load_policy=0', ok_m and info_m['vid'] == VID_PEPPA and info_m['cc'] == '0' and 'unavailable' not in ft_m.lower(), (info_m['vid'], info_m['cc'], ft_m[:50]))
    page.wait_for_timeout(500)
    page.screenshot(path=str(SHOTS / 'vip-v3-mobile-theater-default-both.png'))

    # ---- 열자마자 자막이 보인다 (저장값 none 을 열기에서 both 로 승격) ----
    print('\n[모바일 — 저장값이 무자막이어도 열자마자 영+한 자막 · 화면 안에 다 보인다]')
    s0 = sub_state(page)
    check('모바일: 저장값 none(무자막)이어도 연 순간 both(영+한)로 켜져 EN/KO 가 보인다',
          s0['boxSub'] == 'both' and s0['enVis'] and s0['koVis'] and not s0['emVis'], s0)
    check('모바일: 첫 대사 전 인트로 안내(빈칸 아님)', '인트로' in (s0['en'] or '') and len(s0['ko'] or '') > 0, s0['en'])
    vis0 = sub_visibility(page)
    check('모바일: 열자마자 #vtSubBox 화면 안 · 글자 보임 · 고대비(≥4.5:1)',
          vis0['inView'] and vis0['enVis'] and vis0['contrast'] >= 4.5 and vis0['top'] > 450, vis0)

    check('모바일: 플레이어 시계 시뮬레이션(16초 = 4번째 대사) 설치', patch_player(page, 16))
    page.wait_for_timeout(400)
    st16 = sub_state(page)
    check('모바일: 16초 → 4번째 대사(Peppa Pig. Swimming.) EN+KO 가 자막 박스에 보인다',
          st16['ac'] == 4 and st16['en'] == 'Peppa Pig. Swimming.' and st16['ko'] == '페파 피그 — 수영 편.' and st16['enVis'] and st16['koVis'] and not st16['emVis'],
          (st16['ac'], st16['en'], st16['ko']))
    check('모바일: 재생이 시작돼도 시트 스크롤 0 (첫 화면 유지)', page.evaluate("document.getElementById('shBody').scrollTop") == 0, page.evaluate("document.getElementById('shBody').scrollTop"))
    page.evaluate('window.__iframeLoads = 0')

    m = sheet_metrics(page)
    check('모바일 가로 넘침 없음(시트 본문)', m['bodyScrollW'] <= m['bodyClientW'] + 1 and m['docScrollW'] <= 390, (m['bodyScrollW'], m['bodyClientW'], m['docScrollW']))
    check('모바일: 사이드(코스·무기고)가 본문 아래로 스택', m['side']['top'] >= m['main']['bottom'] - 2, (m['side']['top'], m['main']['bottom']))
    check('모바일: 플레이어 16:9 비율 유지', 0.5 < (m['player']['w'] / m['player']['h']) and abs(m['player']['w'] / m['player']['h'] - 16 / 9) < 0.06, round(m['player']['w'] / m['player']['h'], 3))
    check('모바일: 플레이어 → 자막 박스 → 컨트롤 → 대본 겹침 없음',
          m['player']['bottom'] <= m['sub']['top'] + 1.5 and m['sub']['bottom'] <= m['ctl']['top'] + 1.5 and m['ctl']['bottom'] <= m['lines']['top'] + 1.5,
          (m['player']['bottom'], m['sub']['top'], m['sub']['bottom'], m['ctl']['top'], m['ctl']['bottom'], m['lines']['top']))
    check('모바일: 스크롤 없이(첫 화면) 플레이어·자막 박스·자막 모드 버튼이 모두 844px 화면 안',
          m['player']['top'] >= 0 and m['sub']['top'] >= 0 and m['sub']['bottom'] <= 844 and m['ctl']['bottom'] <= 844,
          (m['player']['top'], m['sub']['top'], m['sub']['bottom'], m['ctl']['bottom']))
    check('모바일: 자막 박스 높이 고정 132px', abs((m['sub']['h'] or 0) - 132) < 1, m['sub']['h'])

    # 모바일 자막 전환: 즉시 · 재마운트 0
    page.evaluate("document.querySelector('.vtLine[data-line=\"4\"] [data-line-play=\"4\"]').scrollIntoView({block:'center'})")
    page.wait_for_timeout(200)
    page.tap('.vtLine[data-line="4"] .vtLineTime')
    page.wait_for_timeout(600)
    r = rt(page)
    st = sub_state(page)
    check('모바일: 4번째 줄 탭 → activeCue 4(16초) · 영+한 자막 유지', r['activeCue'] == 4 and st['boxSub'] == 'both' and st['enVis'] and st['koVis'] and not st['emVis'] and abs(r['ct'] - 16) < 0.01, (r['activeCue'], round(r['ct'], 1), st['boxSub']))
    m1 = ev_click_sub(page, 'en')
    check('모바일 영+한 → 영어: 즉시 EN · 재마운트 0', m1['after']['sub'] == 'en' and m1['after']['enVis'] and not m1['after']['koVis'] and m1['after']['mc'] == m1['before']['mc'] and m1['after']['loads'] == 0, m1['after'])
    m2 = ev_click_sub(page, 'both')
    check('모바일 영어 → 영+한: 즉시 EN+KO · 재마운트 0', m2['after']['sub'] == 'both' and m2['after']['enVis'] and m2['after']['koVis'] and m2['after']['mc'] == m2['before']['mc'] and m2['after']['loads'] == 0, m2['after'])
    st = sub_state(page)
    check('모바일 영+한: 4번 대사(Peppa Pig. Swimming.) EN+KO', 'Peppa Pig. Swimming.' == st['en'] and '페파 피그 — 수영 편.' == st['ko'], (st['en'], st['ko']))
    m3 = ev_click_sub(page, 'ko')
    check('모바일 영+한 → 한국어: 즉시 KO만 · 재마운트 0', m3['after']['sub'] == 'ko' and m3['after']['koVis'] and not m3['after']['enVis'] and m3['after']['loads'] == 0, m3['after'])
    sim_ct(page, 39)
    page.wait_for_timeout(500)
    st = sub_state(page)
    r = rt(page)
    exp = expected_cue(page, 'peppa-swim', 39)
    check('모바일 한국어 모드 39초 → "페파, 조지, 아빠가 팔 튜브 끼워 줄게." (EN 숨김)',
          r['activeCue'] == exp['idx'] == 12 and st['en'] == exp['en'] and st['ko'] == exp['ko'] and not st['enVis'], (r['activeCue'], (st['ko'] or '')[:44]))
    check('모바일: 자막 전환 내내 mountCount 1 · iframe load 0', rt(page)['mountCount'] == 1 and iframe_info(page)['loads'] == 0)
    check('모바일: 플레이어 위 오버레이 없음(#vtSub 미존재 · #vtPlayer 안 자막 박스 없음)', page.locator('#vtSub').count() == 0 and page.evaluate("!document.getElementById('vtPlayer').querySelector('#vtSubBox')"))
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(250)
    page.screenshot(path=str(SHOTS / 'vip-v3-mobile-theater-ko.png'))
    ev_click_sub(page, 'both')
    page.evaluate("document.getElementById('shBody').scrollTop = 0")
    page.wait_for_timeout(250)
    page.screenshot(path=str(SHOTS / 'vip-v3-mobile-theater-both.png'))

    # ★ 15개 연속 대사 · 약 60초(39초→100초) 재생 — 바깥 스크롤 0px · 자막 박스는 화면 안에 늘 보인다
    print('\n[모바일 390×844: 15개 연속 대사(39→100초) 재생 — 바깥 스크롤 0px · 자막 늘 화면 안]')
    ev_click_sub(page, 'both')
    page.evaluate("document.getElementById('shBody').scrollTop = 0; window.scrollTo(0, 0);")
    page.wait_for_timeout(250)
    sim_ct(page, 39)   # cue 12
    page.wait_for_timeout(400)
    arm_scroll_guard(page)
    base_scroll = scroll_state(page)
    cues = page.evaluate("VIDEO_THEATER.videos[0].cues.slice(12, 27)")   # 15개 연속 대사
    span = cues[-1]['t'] - cues[0]['t']
    check('모바일: 15개 연속 대사가 약 60초 구간(39→100초)을 덮는다', len(cues) == 15 and span >= 60, (len(cues), span))
    flow_ok = True; outer_moved = 0; off_view = 0; heights = set()
    for i, c in enumerate(cues):
        sim_ct(page, c['t'] + 0.3)
        page.wait_for_timeout(260)
        r = rt(page); st = sub_state(page); sc = scroll_state(page); vv = sub_visibility(page)
        if not (r['activeCue'] == 12 + i and st['en'] == c['en'] and st['ko'] == c['ko']):
            flow_ok = False
            print('  FAIL mobile flow cue=%d ac=%s en=%r' % (12 + i, r['activeCue'], (st['en'] or '')[:40]))
            break
        if sc['win'] != base_scroll['win'] or sc['doc'] != base_scroll['doc'] or sc['sh'] != base_scroll['sh'] or sc['sheet'] != base_scroll['sheet']:
            outer_moved += 1
        if not vv['inView'] or not vv['enVis'] or vv['contrast'] < 4.5:
            off_view += 1
        heights.add(st['boxH'])
    end_scroll = scroll_state(page)
    check('모바일: 15개 연속 대사 동안 자막 EN/KO = 각 대사와 정확히 일치', flow_ok)
    check('★ 모바일: 15개 연속 대사(60초) 내내 window.scrollY · 시트 · #shBody.scrollTop 변화 0px',
          outer_moved == 0 and end_scroll['win'] == base_scroll['win'] and end_scroll['sh'] == base_scroll['sh'] and end_scroll['sheet'] == base_scroll['sheet'],
          (base_scroll, end_scroll, outer_moved))
    check('★ 모바일: 재생 중 Element.prototype.scrollIntoView 호출 0회', end_scroll['siv'] == 0, end_scroll['siv'])
    check('★ 모바일: 15개 연속 대사 동안 #vtSubBox 가 늘 화면 안 · 글자 보임 · 고대비(≥4.5:1)', off_view == 0, off_view)
    check('모바일: 자막 박스 높이 고정(1줄↔2줄 대사가 섞여도 한 값)', len(heights) == 1, sorted(heights))
    page.wait_for_timeout(150)
    page.screenshot(path=str(SHOTS / 'vip-v3-mobile-theater-flow.png'))

    # 따라 말하기 드로어 (모바일)
    page.evaluate("document.querySelector('[data-line-shadow=\"4\"]').scrollIntoView({block:'center'})")
    page.wait_for_timeout(200)
    page.tap('[data-line-shadow="4"]')
    page.wait_for_selector('#vtDrawer', timeout=4000)
    page.wait_for_timeout(400)
    check('모바일 따라 말하기 드로어 열림', 'Peppa Pig. Swimming.' in page.inner_text('#vtDrawer'))
    page.screenshot(path=str(SHOTS / 'vip-v3-mobile-shadow.png'))
    page.fill('#vtShadowInput', 'Peppa Pig Swimming')
    page.tap('#vtShadowGrade')
    page.wait_for_timeout(300)
    res = page.evaluate('TVEOPEN.theaterGrade(4)')
    card_m = page.inner_text('#vtShadowRes .fbCard')
    check('모바일 채점 동작 · 마침표 무감점', '점' in page.inner_text('#vtShadowRes .scBadge') and '교정' not in card_m, (res['score'], res['corrected'], card_m[:50]))
    page.tap('#vtShadowSave')
    page.wait_for_timeout(300)
    check('모바일 무기 창고 저장', page.evaluate('TVS.theaterSaved().length') == 1 and 'Peppa Pig. Swimming.' in page.inner_text('#vtSavedList'))
    dr = page.evaluate("(function(){var d=document.getElementById('vtDrawer'); var b=d.querySelector('.vtDrBody'); return {sw:b.scrollWidth, cw:b.clientWidth, w:d.getBoundingClientRect().width};})()")
    check('모바일 드로어 가로 넘침 없음', dr['sw'] <= dr['cw'] + 1 and dr['w'] <= 390, dr)
    page.tap('#vtShadowClose')
    page.wait_for_timeout(200)

    # 코스 타이머 (모바일)
    page.tap('#vtCoursePlay')
    page.wait_for_timeout(1100)
    r = rt(page)
    check('모바일 코스 시작 → 타이머 감소', r['running'] is True and r['remaining'] < 299.2, round(r['remaining'], 2))
    page.tap('#vtCoursePlay')
    page.evaluate("document.getElementById('vtSteps').scrollIntoView({block:'center'})")
    page.wait_for_timeout(300)
    page.screenshot(path=str(SHOTS / 'vip-v3-mobile-course.png'))

    check('JS pageerror 없음(모바일)', not errors, errors[:3])
    check('모바일 최종: mountCount 1 · iframe 1개', rt(page)['mountCount'] == 1 and iframe_info(page)['n'] == 1)
    ctx.close()
    return errors


def main():
    SHOTS.mkdir(parents=True, exist_ok=True)
    srv = serve()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required', '--host-resolver-rules=MAP localhost 127.0.0.1'])
            run_desktop(browser)
            run_real_seek(browser)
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
