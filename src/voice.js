/* ============================================================
   TUNNI VIP ENGLISH — voice engine (TTS · STT)
   - 통화 화면 · 음성 입력 · 드릴이 모두 이 엔진을 씁니다.
   - 브라우저가 음성을 지원하지 않아도 호출한 쪽이 텍스트로 이어갈 수 있게
     항상 "지원 여부"를 돌려주고, 절대 예외로 멈추지 않습니다.
   ============================================================ */
var TVOICE = (function () {
  var SR = null;
  try { SR = window.SpeechRecognition || window.webkitSpeechRecognition || null; } catch (e) { SR = null; }

  /* 초중급 리스너용: 느리고 또렷한 말속도(0.80) + 밝고 생기 있는 높은 톤(1.18) */
  var voices = [], rate = 0.80, pitch = 1.18, unlocked = false, currentUtt = null;

  function ttsOk() {
    try { return !!(window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function'); }
    catch (e) { return false; }
  }
  function sttOk() { return !!SR; }
  function sttWhy() {
    if (SR) return '';
    if (!window.isSecureContext) return '이 페이지는 https가 아니어서 음성 입력을 쓸 수 없습니다.';
    return '이 브라우저(앱 내 화면)는 음성 인식을 지원하지 않습니다.';
  }

  function loadVoices() {
    if (!ttsOk()) return;
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
  }
  loadVoices();
  if (ttsOk()) {
    try { window.speechSynthesis.onvoiceschanged = loadVoices; } catch (e) { }
    /* iOS는 첫 사용자 제스처 전에 voices가 비어 있습니다. */
    setTimeout(loadVoices, 300);
    setTimeout(loadVoices, 1200);
  }

  /* 밝고 또렷한 여성/고음 계열 en-US 음성 우선 (어둡고 낮은 남성 음성은 뒤로) */
  var PREFER = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Ava', 'Allison', 'Karen', 'Moira', 'Serena', 'Daniel', 'Alex'];
  var DEEP_VOICE = /(daniel|alex|fred|tom|david|mark|guy|rishi|aaron|arthur|george|oliver|james|male)/i;
  function pickVoice() {
    if (!voices.length) loadVoices();
    if (!voices.length) return null;
    var en = voices.filter(function (v) { return /^en([-_](US|GB|AU|CA))?/i.test(v.lang || ''); });
    if (!en.length) en = voices;
    for (var p = 0; p < PREFER.length; p++) {
      if (DEEP_VOICE.test(PREFER[p])) continue;
      for (var i = 0; i < en.length; i++) {
        if ((en[i].name || '').toLowerCase().indexOf(PREFER[p].toLowerCase()) >= 0) return en[i];
      }
    }
    for (var j0 = 0; j0 < en.length; j0++) {
      if (/^en[-_]US/i.test(en[j0].lang || '') && !DEEP_VOICE.test(en[j0].name || '')) return en[j0];
    }
    for (var j = 0; j < en.length; j++) if (/^en[-_]US/i.test(en[j].lang || '')) return en[j];
    return en[0];
  }

  /* iOS Safari: 사용자 제스처 안에서 한 번 말해야 이후 재생이 열립니다. */
  function unlock() {
    if (unlocked || !ttsOk()) return;
    unlocked = true;
    try {
      var u = new SpeechSynthesisUtterance(' ');
      u.volume = 0; u.rate = 1.6;
      window.speechSynthesis.speak(u);
    } catch (e) { }
  }

  function setRate(r) { rate = Math.max(0.6, Math.min(1.15, Number(r) || 0.80)); }
  function getRate() { return rate; }

  function stop() {
    if (!ttsOk()) return;
    try { window.speechSynthesis.cancel(); } catch (e) { }
    currentUtt = null;
  }

  /* say(text, {rate, onstart, onend, onerror}) */
  function say(text, o) {
    o = o || {};
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (!text) { if (o.onend) o.onend(); return false; }
    if (!ttsOk()) { if (o.onerror) o.onerror('unsupported'); if (o.onend) o.onend(); return false; }
    unlock();
    var done = false;
    function fire(ev) {
      if (done) return; done = true;
      clearTimeout(watch);
      if (ev === 'end' && o.onend) o.onend();
      if (ev === 'error' && o.onerror) o.onerror('tts');
    }
    try { window.speechSynthesis.cancel(); } catch (e) { }
    var u;
    try { u = new SpeechSynthesisUtterance(text); } catch (e) { fire('error'); return false; }
    u.lang = o.lang || 'en-US';
    u.rate = Math.max(0.6, Math.min(1.15, o.rate || rate));
    u.pitch = (typeof o.pitch === 'number') ? o.pitch : pitch; u.volume = 1;
    var v = pickVoice(); if (v) { try { u.voice = v; } catch (e) { } }
    u.onstart = function () { if (o.onstart) o.onstart(); };
    u.onend = function () { fire('end'); };
    u.onerror = function () { fire('error'); };
    /* 일부 iOS/WebView는 onend를 주지 않습니다 — 문장 길이 기준 안전장치 */
    var watch = setTimeout(function () { fire('end'); }, Math.max(2500, text.length * 130 / (u.rate || 1) + 1500));
    currentUtt = u;
    try { window.speechSynthesis.speak(u); } catch (e) { fire('error'); return false; }
    return true;
  }

  /* listen(opts) → { stop(), active }
     opts: {lang, continuous, interim, onstate, oninterim, onfinal, onerror, onend}
     state: 'listening' | 'result' | 'ended' | 'error' | 'stopped'
     - 매번 새 Recognition 인스턴스를 만듭니다 (iOS·삼성 인터넷에서 재사용 시 먹통). */
  function listen(o) {
    o = o || {};
    function state(s, detail) { if (o.onstate) { try { o.onstate(s, detail); } catch (e) { } } }
    if (!SR) { state('error', 'unsupported'); if (o.onerror) o.onerror('unsupported'); return null; }
    var rec;
    try { rec = new SR(); } catch (e) { state('error', 'unsupported'); if (o.onerror) o.onerror('unsupported'); return null; }
    rec.lang = o.lang || 'en-US';
    rec.interimResults = true;
    rec.continuous = !!o.continuous;
    rec.maxAlternatives = 1;

    var finalText = '', stopped = false, gotResult = false, ended = false;
    var handle = {
      active: true,
      stop: function () {
        if (!handle.active) return;
        stopped = true; handle.active = false;
        try { rec.abort(); } catch (e) { }
      }
    };
    rec.onstart = function () { state('listening'); };
    rec.onresult = function (e) {
      var fin = '', inter = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var r = e.results[i];
        var t = r[0] ? r[0].transcript : '';
        if (r.isFinal) fin += t; else inter += t;
      }
      if (inter && o.oninterim) o.oninterim(inter);
      if (fin) {
        finalText = (finalText + ' ' + fin).replace(/\s+/g, ' ').trim();
        gotResult = true;
        state('result', finalText);
        if (o.onfinal) o.onfinal(finalText);
      }
    };
    rec.onerror = function (e) {
      var err = (e && e.error) || 'unknown';
      handle.active = false;
      if (stopped || err === 'aborted') { state('stopped'); return; }
      if (err === 'not-allowed' || err === 'service-not-allowed') { state('error', 'not-allowed'); if (o.onerror) o.onerror('not-allowed'); return; }
      if (err === 'no-speech') { state('nospeech'); if (o.onerror) o.onerror('no-speech'); return; }
      if (err === 'network') { state('error', 'network'); if (o.onerror) o.onerror('network'); return; }
      state('error', err); if (o.onerror) o.onerror(err);
    };
    rec.onend = function () {
      if (!ended) { ended = true; }
      handle.active = false;
      if (stopped) { state('stopped'); return; }
      state(gotResult ? 'ended' : 'silent');
      if (o.onend) o.onend(gotResult);
    };
    try { rec.start(); } catch (e) {
      handle.active = false;
      state('error', 'start');
      if (o.onerror) o.onerror('start');
      return null;
    }
    return handle;
  }

  return {
    sttOk: sttOk, sttWhy: sttWhy, ttsOk: ttsOk,
    say: say, stop: stop, unlock: unlock, setRate: setRate, getRate: getRate,
    listen: listen, voices: function () { return voices.slice(); }
  };
})();
