/* ============================================================
   TUNNI VIP ENGLISH — grammar pattern engine
   말하거나 입력한 문장에서 핵심 문법 패턴을 뽑아 localStorage에 누적하고,
   반복 드릴로 숙달도를 올립니다. (서버 없음 · 이 기기에만 저장)
   ============================================================ */
var TPAT = (function () {
  var KEY = 'tve_patterns_v2';

  /* id · tag · 화면에 보이는 틀(label) · 뜻(ko) · 판별식(re) · 한 줄 팁(tip) · 예문(ex) */
  var CATALOG = [
    { id: 'could_you', tag: '요청', label: 'Could you ~?', ko: '~해 주시겠어요?', re: /\bcould you\b/i, skipIf: ['could_you_show', 'could_you_give', 'could_you_make_it'],
      tip: 'Could you + 동사원형. 낯선 사람에게 가장 무난한 부탁입니다.', ex: 'Could you tell me where gate 24 is?' },
    { id: 'could_you_give', tag: '요청', label: 'Could you give me ~?', ko: '~ 좀 주실 수 있나요?', re: /\bcould you give me\b/i,
      tip: 'give + 사람 + 물건 순서입니다. Could you give me a receipt / a hand with this bag처럼 받을 것·도울 대상을 그대로 붙입니다.', ex: 'Could you give me a receipt, please?' },
    { id: 'could_you_show', tag: '요청', label: 'Could you show me ~?', ko: '~ 좀 보여 주실 수 있나요?', re: /\bcould you show me\b/i,
      tip: 'show + 사람 + 물건 순서입니다. Could you show me the menu / on the map처럼 보여 줄 것을 그대로 붙입니다.', ex: 'Could you show me the menu with pictures?' },
    { id: 'could_i', tag: '요청', label: 'Could I ~?', ko: '제가 ~해도 될까요?', re: /\bcould (i|we)\b/i,
      tip: 'Could I get / Could I have ~? 로 물건·자리를 요청할 때 자주 씁니다.', ex: 'Could I get a medium iced Americano?' },
    { id: 'would_you_mind', tag: '요청', label: 'Would you mind ~ing?', ko: '~해 주시겠어요? (한 단계 더 공손)', re: /\bwould you mind\b/i,
      tip: 'mind 뒤에는 동명사(~ing)가 옵니다. Would you mind opening the window?', ex: 'Would you mind speaking a little slower?' },
    { id: 'would_possible', tag: '요청', label: 'Would it be possible to ~?', ko: '~하는 것이 가능할까요?', re: /\bwould it be possible\b/i,
      tip: '호텔·항공처럼 격식 있는 자리에서 가장 부드러운 요청입니다.', ex: 'Would it be possible to get a late check-out?' },
    { id: 'may_i', tag: '요청', label: 'May I ~?', ko: '~해도 될까요?', re: /\bmay (i|we)\b/i, skipIf: ['may_i_try'],
      tip: '허락을 구할 때 쓰는 격식 표현. May I see your passport?', ex: 'May I see your boarding pass?' },
    { id: 'may_i_try', tag: '요청', label: 'May I try ~?', ko: '~ 해봐도 될까요? / ~ 입어봐도 될까요?', re: /\bmay i try\b/i,
      tip: '허락을 구할 때는 May I try + 대상. 입어볼 때는 끝에 on을 붙여 May I try this on?, 시식은 May I try a sample?입니다.', ex: 'May I try this on?' },
    { id: 'can_i', tag: '요청', label: 'Can I ~?', ko: '~해도 되나요?', re: /\bcan (i|we)\b/i, skipIf: ['can_i_pay', 'can_i_bring'],
      tip: '편한 사이에서 쓰는 허락·요청. 격식 자리에서는 Could I 로 바꾸면 좋아요.', ex: 'Can I pay by card?' },
    { id: 'do_you_mind_if', tag: '요청', label: 'Do you mind if I ~?', ko: '제가 ~해도 괜찮을까요?', re: /\bdo you mind if i\b/i,
      tip: '허락을 구할 때는 Do you mind if I + 동사원형? 직역은 “제가 ~하면 신경 쓰이시나요?”입니다. 괜찮다는 대답은 “No, not at all.”, 안 된다는 대답은 “Sorry, I do mind.”로 옵니다.', ex: 'Do you mind if I sit here?' },
    { id: 'how_do_i_use', tag: '질문', label: 'How do I use ~?', ko: '이 ~는 어떻게 사용하나요?', re: /\bhow (do|can|should) i use\b/i,
      tip: '기기·설비 사용법을 물을 때는 How do I + 동사원형(use) + 대상? 순서입니다. ticket machine(발권기), heater(난방기), order machine(주문기)처럼 이름을 통째로 붙여 말합니다.', ex: 'How do I use this ticket machine?' },
    { id: 'id_better', tag: '조언', label: 'I’d better ~', ko: '~하는 게 좋겠어요', re: /\bi(?:'|’)?d better\b|\bi had better\b/i,
      tip: 'I had better의 줄임말입니다. 뒤에 동사원형을 바로 붙여 “~하는 게 좋겠다”는 판단을 말합니다. leave early(일찍 나서다), wear a warmer jacket(더 따뜻한 재킷을 입다)처럼 동작을 그대로 넣어요.', ex: 'I’d better leave early to catch the train.' },
    { id: 'it_looks_like', tag: '추측', label: 'It looks like ~', ko: '~인 것 같아요 / ~할 것 같아요', re: /\bit looks like\b/i,
      tip: '눈으로 보고 짐작할 때는 It looks like + 문장(주어+동사) 또는 명사. “오늘 밤 눈이 올 것 같아요”는 It looks like it’s going to snow tonight, “자리가 다 찬 것 같아요”는 It looks like this place is full입니다.', ex: 'It looks like this place is full.' },
    { id: 'just_in_case', tag: '대비', label: 'Just in case ~', ko: '혹시 몰라서 ~ / 만약을 대비해 ~', re: /\bjust in case\b/i,
      tip: '일이 벌어지기 전에 “혹시 몰라서” 미리 대비할 때는 just in case + 주어 + 동사(또는 명사). I brought a warm scarf just in case it gets cold / Let’s leave early just in case there’s a line처럼 앞에 미리 챙기는 동작을 두고 뒤에 대비하는 상황을 붙입니다.', ex: 'I brought a warm scarf just in case it gets cold.' },
    { id: 'let_me_know_if', tag: '알림', label: 'Let me know if ~', ko: '~하면 알려 주세요 / ~있으면 말해 주세요', re: /\blet me know if\b/i,
      tip: '“~하면 알려 주세요”는 Let me know + if + 주어 + 동사 순서입니다. if 뒤에는 질문 어순이 아니라 평서문 어순(we need ~, you want ~)을 씁니다. “렛 미 노우 이프”를 한 호흡으로 이어 말하세요.', ex: 'Let me know if we need to check in earlier.' },
    { id: 'could_you_make_it', tag: '요청', label: 'Could you make it ~?', ko: '~로 해 주실 수 있을까요? (조건 바꿀 때)', re: /\bcould you make it\b/i,
      tip: '이미 잡아 둔 시간·인원·포장 같은 조건을 바꿔 달라고 할 때는 Could you make it + 바꿀 조건. Could you make it for two at 7?(7시에 두 명으로) / Could you make it to go?(포장으로)처럼 바꿀 부분을 그대로 붙입니다.', ex: 'Could you make it for two at 7?' },
    { id: 'im_about_to', tag: '예정', label: 'I’m about to ~', ko: '막 ~하려던 참이에요 / 이제 곧 ~해요', re: /\bi(?:'|’)?m about to\b|\bi am about to\b/i,
      tip: '바로 지금 하려는 동작은 I’m about to + 동사원형. board the plane(비행기에 타다), head to the station(역으로 향하다)처럼 동작을 통째로 붙이고 “아임 어바웃 투”를 한 호흡으로 말합니다.', ex: 'I’m about to board the plane.' },
    { id: 'is_included', tag: '질문', label: 'Is ~ included?', ko: '~는 포함돼 있나요?', re: /\bis\b[^?.!]{1,50}\bincluded\b/i,
      tip: '값에 무엇이 들어 있는지 물을 때는 Is + 확인할 것 + included? 순서입니다. breakfast(조식), tax(세금)처럼 궁금한 대상을 Is와 included 사이에 넣고 “이즈 … 인클루디드”를 한 호흡으로 이어 말하세요.', ex: 'Is breakfast included?' },
    { id: 'can_i_pay', tag: '질문', label: 'Can I pay ~?', ko: '~로 결제할 수 있나요?', re: /\bcan i pay\b/i,
      tip: '결제 방법을 물을 때는 Can I pay + 방법. by card(카드로), in cash(현금으로), separately(따로따로)처럼 방법을 그대로 붙이고 “캔 아이 페이” 뒤에 방법을 또렷하게 말하세요.', ex: 'Can I pay by card?' },
    { id: 'whats_difference', tag: '질문', label: 'What’s the difference between ~ and ...?', ko: '~랑 ...의 차이가 뭐예요?', re: /\bwhat(?:'|’)?s\s+the\s+difference\b|\bwhat\s+is\s+the\s+difference\b/i,
      tip: '두 가지 차이를 물을 때는 What’s the difference between A and B? 순서입니다. between 뒤에 비교할 두 대상을 and로 이어 붙이고, “와츠 더 디퍼런스 비트윈”을 한 호흡으로 이어 말하세요.', ex: 'What’s the difference between the miso ramen and the spicy miso?' },
    { id: 'ill_take', tag: '주문', label: 'I’ll take ~', ko: '이걸로 할게요 / ~로 살게요', re: /\bi(?:'|’)?ll take\b/i,
      tip: '여러 옵션 중 하나를 골라 정할 때는 I’ll take + 고른 것. this one(이걸로), two boxes of these(이거 두 상자)처럼 고른 대상을 그대로 붙이고 “아일 테이크”를 한 호흡으로 말하세요.', ex: 'I’ll take this one, please.' },
    { id: 'do_you_offer', tag: '질문', label: 'Do you offer ~?', ko: '~도 해 주시나요? / ~ 서비스가 있나요?', re: /\bdo (you|they) offer\b/i,
      tip: '서비스·혜택이 있는지 물을 때는 Do you offer + 서비스. tax-free shopping(면세 쇼핑), gift wrapping(선물 포장)처럼 서비스 이름을 그대로 붙이고 “두 유 오퍼”를 한 호흡으로 말하세요.', ex: 'Do you offer tax-free shopping?' },
    { id: 'im_planning_to', tag: '예정', label: 'I’m planning to ~', ko: '~할 계획이에요 / ~하려고 해요', re: /\bi(?:'|’)?m planning to\b|\bi am planning to\b/i,
      tip: '미리 세워 둔 계획은 I’m planning to + 동사원형. go to Otaru(오타루에 가다), stay until Tuesday(화요일까지 머물다)처럼 계획한 동작을 그대로 붙이고 “아임 플래닝 투”를 한 호흡으로 말하세요.', ex: 'I’m planning to go to Otaru today.' },
    { id: 'should_i', tag: '조언', label: 'Should I ~?', ko: '~하는 게 나을까요? / ~해야 할까요?', re: /\bshould (i|we)\b/i, skipIf: ['how_do_i_use', 'where_do_i'],
      tip: '판단을 구할 때는 Should I + 동사원형?입니다. leave early because of the snow(눈 때문에 일찍 나서다), check out at the front desk(프런트에서 체크아웃하다)처럼 고민하는 동작을 그대로 붙이고 “슈드 아이”를 한 호흡으로 말하세요.', ex: 'Should I leave early because of the snow?' },
    { id: 'is_it_worth', tag: '질문', label: 'Is it worth ~ing?', ko: '~할 만한가요? / ~할 가치가 있어요?', re: /\bis it worth\b/i,
      tip: '~할 가치가 있는지 물을 때는 Is it worth + 동명사(~ing)?입니다. wait → waiting, buy → buying처럼 -ing를 붙이고 for this ramen(이 라멘), this souvenir(이 기념품)처럼 대상을 뒤에 붙이고 “이즈 잇 워쓰”를 한 호흡으로 말하세요.', ex: 'Is it worth waiting in line for this ramen?' },
    { id: 'can_i_bring', tag: '질문', label: 'Can I bring ~ on board?', ko: '~을/를 기내에 들고 타도 될까요?', re: /\bcan i bring\b/i,
      tip: '기내 반입 가능 여부를 물을 때는 Can I bring + 물건 + on board?입니다. this power bank(이 보조배터리), these snacks(이 간식들)처럼 물건을 bring 뒤에 붙이고 “캔 아이 브링 … 온 보드”로 말하세요. on board를 한 덩어리로 붙여야 “기내에 들고 타다”로 들립니다.', ex: 'Can I bring this power bank on board?' },
    { id: 'do_i_have_time_to', tag: '질문', label: 'Do I have time to ~?', ko: '~할 시간이 될까요?', re: /\bdo i have time to\b/i,
      tip: '탑승 전 남은 시간을 확인할 때는 Do I have time to + 동사원형?입니다. grab a coffee(커피 한 잔 하다), buy some duty-free snacks(면세 과자를 좀 사다)처럼 할 일을 그대로 붙이고 “두 아이 해브 타임 투”를 한 호흡으로 말하세요.', ex: 'Do I have time to grab a coffee before boarding?' },
    { id: 'ended_up', tag: '결과', label: 'I ended up ~ing', ko: '결국 ~하게 됐어요', re: /\b(ended|end) up\b/i,
      tip: '계획과 달라진 결과를 말할 때는 I ended up + 동명사(~ing)입니다. take → taking, stay → staying처럼 -ing를 붙이고 “아이 엔디드 업”을 한 호흡으로 말한 뒤 동작을 이어 붙이세요.', ex: 'I ended up taking a taxi home.' },
    { id: 'im_glad_i', tag: '표현', label: 'I’m glad I ~', ko: '~하길 잘했어요', re: /\bi(?:'|’)?m glad (i|we)\b|\bi am glad (i|we)\b/i,
      tip: '이미 한 일을 잘했다고 말할 때는 I’m glad + I + 과거동사입니다. bring → brought, get → got처럼 과거형을 쓰고 “암 글래드 아이”를 한 호흡으로 말하세요.', ex: 'I’m glad I brought a warm coat.' },
    { id: 'it_turns_out', tag: '결과', label: 'It turns out ~', ko: '알고 보니 ~였어요 / 결국 ~로 드러났어요', re: /\bit (turns|turned) out\b/i,
      tip: '알고 보니 그랬다는 사실을 말할 때는 It turns out + 주어 + 동사입니다. 아는 사실을 뒤에 평서문 그대로 붙이고 “이츠 턴즈 아웃”을 한 호흡으로 말한 뒤, 전달하려는 내용을 또렷하게 이어 붙이세요.', ex: 'It turns out the café is closed today.' },
    { id: 'i_cant_believe', tag: '감탄', label: 'I can’t believe ~', ko: '~라니 믿기지 않아요 (놀람·감탄·시간이 빠를 때)', re: /\bi\s+(can'?t|cannot|can’t)\s+believe\b/i,
      tip: '놀람과 감탄은 I can’t believe + 문장입니다. 시간이 빠를 때는 already를 넣고, “얼마나 ~한지”는 how + 형용사 + 주어 + 동사(how cold it is)로 붙이고 “아이 캔트 빌리브”를 한 호흡으로 말하세요.', ex: 'I can’t believe it’s already the last day of the year.' },
    { id: 'im_hoping_to', tag: '희망', label: 'I’m hoping to ~', ko: '~하길 바라고 있어요 / ~하려고 해요', re: /\bi(?:'|’)?m hoping to\b|\bi am hoping to\b/i,
      tip: '올해 바라는 일·계획을 부드럽게 말할 때는 I’m hoping to + 동사원형입니다. want to보다 여유 있고 정중한 느낌이라 “아임 호핑 투”를 한 호흡으로 붙여 말한 뒤, 동작(get more rest, travel to Japan)을 이어 붙이세요.', ex: 'I’m hoping to get more rest this year.' },
    { id: 'lets_try_to', tag: '제안', label: 'Let’s try to ~', ko: '~하도록 해 봐요 / 같이 ~해 보자', re: /\blet(?:'|’)?s try to\b/i,
      tip: '함께 해 보자는 제안은 Let’s try to + 동사원형입니다. try 뒤에 to를 꼭 넣어 “~하도록 노력해 보자”는 뜻을 살리고, “렛츠 트라이 투”를 한 호흡으로 말한 뒤 동작을 붙이세요.', ex: 'Let’s try to eat healthier this year.' },
    { id: 'feel_like_ing', tag: '기분', label: 'I feel like ~ing', ko: '~하고 싶은 기분이에요 / ~이 땡겨요', re: /\bi feel like\b/i,
      tip: '하고 싶은 기분을 부드럽게 말할 때는 I feel like + 동명사(~ing)입니다. stay → staying, have → having처럼 -ing를 붙이고 “아이 필 라이크”를 한 호흡으로 말한 뒤 동작을 이어 붙이세요.', ex: 'I feel like having something warm.' },
    { id: 'make_sure_to', tag: '당부', label: 'Make sure to ~', ko: '꼭 ~하세요 / 잊지 말고 ~해', re: /\bmake sure to\b/i,
      tip: '상대에게 꼭 챙기라고 당부할 때는 Make sure to + 동사원형입니다. “메이크 슈어 투”를 한 호흡으로 붙여 말하고, dress warmly(따뜻하게 입다)·lock the door(문을 잠그다)처럼 동작을 그대로 붙이세요.', ex: 'Make sure to dress warmly today.' },
    { id: 'id_like', tag: '희망', label: 'I’d like to ~ / I’d like ~', ko: '~하고 싶습니다 / ~을 주세요', re: /\bi(?:'|’)?d like\b|\bi would like\b/i,
      tip: 'I want to 보다 부드러운 주문·요청 표현입니다.', ex: 'I’d like to check in, please.' },
    { id: 'ill_have', tag: '주문', label: 'I’ll have ~', ko: '~로 할게요 / ~ 주세요', re: /\bi(?:'|’)?ll have\b/i,
      tip: '메뉴를 정했을 때 가장 자연스러운 주문은 I’ll have + 메뉴. “아일 해브”로 붙여 말하고 메뉴 이름만 또렷하게.', ex: 'I’ll have the miso ramen, please.' },
    { id: 'which_way', tag: '질문', label: 'Which way is ~?', ko: '~은 어느 쪽인가요?', re: /\bwhich way (is|to|do)\b/i,
      tip: '방향을 물을 때는 Which way is + 장소. 출구·탑승구 이름을 통째로 붙여 말하면 대답이 짧고 정확하게 옵니다.', ex: 'Which way is the boarding gate?' },
    { id: 'do_you_accept', tag: '질문', label: 'Do you accept ~?', ko: '~도 되나요? / ~ 받나요?', re: /\bdo (you|they) accept\b/i,
      tip: '결제 수단·티켓·쿠폰이 통하는지 물을 때는 Do you accept + 수단. 대답은 “Yes, we do.” / “Sorry, cash only.”처럼 짧게 옵니다.', ex: 'Do you accept credit cards?' },
    { id: 'i_want', tag: '희망', label: 'I want to ~', ko: '~하고 싶어요', re: /\bi want to\b/i,
      tip: '틀린 문장은 아니지만 다소 직접적입니다. 서비스 상황에서는 I’d like to 가 좋아요.', ex: 'I want to change my seat.' },
    { id: 'do_you_have', tag: '질문', label: 'Do you have ~?', ko: '~ 있나요?', re: /\bdo you have\b|\bdo we have\b/i,
      tip: '물건·자리·시간이 있는지 물을 때 가장 빠른 틀입니다.', ex: 'Do you have a table for two?' },
    { id: 'do_you_happen_to', tag: '질문', label: 'Do you happen to ~?', ko: '혹시 ~하시나요? / 혹시 ~ 있나요?', re: /\bdo (you|they) happen to\b/i,
      tip: '곧바로 묻기 부담스러울 때 동사 앞에 happen to를 끼워 “혹시 ~하시나요?”로 부드럽게 묻습니다. Do you happen to + 동사원형 뒤에 have·know가 자연스럽게 이어집니다.', ex: 'Do you happen to have an English menu?' },
    { id: 'first_time_ing', tag: '표현', label: 'It’s my first time ~ing', ko: '~하는 건 처음이에요', re: /\b(it(?:'|’)?s|it is|this is)\s+my\s+first\s+time\b/i,
      tip: '처음 해 보는 일은 It’s my first time + 동명사(~ing)로 말합니다. visit → visiting, try → trying처럼 -ing를 붙이고 뒤에 대상을 이어 붙입니다.', ex: 'It’s my first time trying soup curry.' },
    { id: 'was_wondering', tag: '요청', label: 'I was wondering if ~', ko: '혹시 ~인지 궁금해서요', re: /\bi was wondering\b/i,
      tip: '곧바로 묻지 않고 한 겹 부드럽게 감싸는 질문입니다. if 뒤에는 평서문 어순(주어+동사)을 씁니다.', ex: 'I was wondering if breakfast is included.' },
    { id: 'do_i_need', tag: '질문', label: 'Do I need to ~?', ko: '제가 ~해야 하나요?', re: /\bdo (i|we) need to\b/i,
      tip: '규칙·준비물을 확인할 때 씁니다. need to 뒤에는 동사원형. 대답은 “Yes, you do.” / “No, you don’t.”', ex: 'Do I need to take off my shoes here?' },
    { id: 'i_need_to', tag: '표현', label: 'I need to ~', ko: '~해야 해요', re: /\b(i|we)\s+(really\s+)?need to\b/i, skipIf: ['do_i_need'],
      tip: '꼭 해야 할 일을 말할 때는 I need to + 동사원형. have to보다 “지금 꼭 필요하다”는 느낌이 강해 여행 중 급한 용무를 말하기 좋습니다. 부정은 I don’t need to ~입니다.', ex: 'I need to charge my phone.' },
    { id: 'what_kind', tag: '질문', label: 'What kind of ~ do you have?', ko: '어떤 종류의 ~가 있나요?', re: /\bwhat kinds? of\b/i,
      tip: '종류를 물을 때는 What kind of + 명사 + do you have? 순서입니다. 답은 “We have three kinds — draft, bottled, and local craft.”처럼 나열해 옵니다.', ex: 'What kind of beer do you have?' },
    { id: 'is_there', tag: '질문', label: 'Is there / Are there ~?', ko: '~이 있나요?', re: /\b(is|are) there\b/i,
      tip: '셀 수 없는 것·한 곳은 Is there, 여러 개는 Are there.', ex: 'Is there a quiet corner I can use?' },
    { id: 'there_is', tag: '구문', label: 'There is/are ~', ko: '~이 있다', re: /\bthere (is|are|was|were)\b/i, skipIf: ['is_there'],
      tip: '처음 언급하는 것의 존재를 말할 때 씁니다.', ex: 'There is a pharmacy around the corner.' },
    { id: 'how_long_take', tag: '질문', label: 'How long does it take to ~?', ko: '~하는 데 얼마나 걸리나요?', re: /\bhow long does it take\b/i,
      tip: '소요 시간을 물을 때는 does it take + to 동사원형.', ex: 'How long does it take to get to the station?' },
    { id: 'how_long_have', tag: '시제', label: 'How long have you ~?', ko: '얼마나 ~해 오셨나요?', re: /\bhow long have\b/i,
      tip: '현재완료로 기간을 물을 때. How long have you been here?', ex: 'How long have you been waiting?' },
    { id: 'how_far', tag: '질문', label: 'How far is ~?', ko: '~까지 얼마나 먼가요?', re: /\bhow far\b/i,
      tip: '거리 질문. How far is it from here?', ex: 'How far is the hotel from the station?' },
    { id: 'how_much', tag: '질문', label: 'How much is/does ~?', ko: '얼마인가요?', re: /\bhow much (is|are|does|do|was)\b/i,
      tip: '가격은 How much is it?, 비용이 드는 동작은 How much does it cost?', ex: 'How much is the maintenance fee?' },
    { id: 'what_time', tag: '질문', label: 'What time does ~?', ko: '몇 시에 ~하나요?', re: /\bwhat time (does|do|is|are|will)\b/i,
      tip: '시각을 물을 때 의문사 + 조동사 + 주어 + 동사 어순을 지키세요.', ex: 'What time does breakfast start?' },
    { id: 'whats_like', tag: '질문', label: 'What’s ~ like?', ko: '~은 어떤가요? / 어때요?', re: /\bwhat(?:'|’)?s\b[^?.!]{1,40}\blike\b|\bwhat is\b[^?.!]{1,40}\blike\b/i,
      tip: '날씨·맛·분위기를 물을 때는 What’s + 대상 + like? 어순입니다. like를 맨 앞에 두지 말고 끝에 붙여 “와츠 더 웨더 라잇”처럼 약하게 이어 말하고, 대답은 It’s + 형용사로 받습니다.', ex: 'What’s the weather like in Sapporo?' },
    { id: 'where_can', tag: '질문', label: 'Where can I ~?', ko: '어디서 ~할 수 있나요?', re: /\bwhere (can|is|are)\b/i, skipIf: ['where_do_i'],
      tip: '장소를 물을 때. Where can I get a taxi?', ex: 'Where can I buy a ticket?' },
    { id: 'where_do_i', tag: '질문', label: 'Where do I ~?', ko: '어디서 ~해야 하나요?', re: /\bwhere (do|should) (i|we)\b/i, skipIf: ['where_can'],
      tip: '정해진 절차·창구의 위치를 물을 때는 Where do I + 동사원형. Where can I ~?보다 “어디서 해야 하지”라는 절차 느낌이 살아 있습니다.', ex: 'Where do I pick up my luggage?' },
    { id: 'have_you_ever', tag: '시제', label: 'Have you ever ~?', ko: '~해 본 적 있나요?', re: /\bhave you ever\b/i,
      tip: '경험을 물을 때 have you ever + p.p.', ex: 'Have you ever tried hot sake?' },
    { id: 'ive_been', tag: '시제', label: 'I’ve been ~ing / I’ve been ~', ko: '계속 ~해 왔어요', re: /\bi(?:'|’)?ve been\b|\bi have been\b/i,
      tip: '지금까지 이어지는 상태·동작. I’ve been waiting for ten minutes.', ex: 'I’ve been waiting for about ten minutes.' },
    { id: 'im_going_to', tag: '시제', label: 'I’m going to ~', ko: '~할 예정이에요', re: /\bi(?:'|’)?m going to\b|\bi am going to\b/i,
      tip: '미리 정한 계획에는 be going to, 즉석 결정에는 will.', ex: 'I’m going to stay for three nights.' },
    { id: 'used_to', tag: '시제', label: 'I used to ~', ko: '예전에는 ~했어요', re: /\bused to\b/i,
      tip: '지금은 아닌 과거 습관. I used to live in Busan.', ex: 'I used to travel every winter.' },
    { id: 'if_would', tag: '조건', label: 'If ~, I would ~', ko: '만약 ~라면 ~할 텐데요', re: /\bif\b[\s\S]{0,90}\bwould\b/i,
      tip: '가정법: If + 과거형, 주어 + would + 동사원형.', ex: 'If I had more time, I would stay one more night.' },
    { id: 'not_only', tag: '연결', label: 'not only ~ but also', ko: '~뿐만 아니라 …도', re: /\bnot only\b/i,
      tip: '두 가지를 함께 강조할 때 씁니다.', ex: 'The room is not only quiet but also very bright.' },
    { id: 'so_that', tag: '연결', label: 'so ~ that', ko: '너무 ~해서 …하다', re: /\bso\b\s+\w+\s+\bthat\b/i,
      tip: '원인과 결과를 한 문장으로. It was so cold that I bought a coat.', ex: 'It was so cold that I stayed inside.' },
    { id: 'because', tag: '연결', label: 'because ~', ko: '왜냐하면 ~', re: /\bbecause\b/i,
      tip: '이유를 붙이면 문장이 길어지고 유창해 보입니다.', ex: 'I chose this hotel because it’s near the station.' },
    { id: 'although', tag: '연결', label: 'although ~', ko: '비록 ~지만', re: /\b(although|even though|though)\b/i,
      tip: 'although 뒤에는 but을 쓰지 않습니다.', ex: 'Although it was raining, we walked to the market.' },
    { id: 'how_about', tag: '제안', label: 'How about ~ing?', ko: '~하는 게 어때요?', re: /\bhow about\b|\bwhat about\b/i,
      tip: 'How about + 동명사. 가볍게 제안할 때 씁니다.', ex: 'How about trying the counter seats?' },
    { id: 'lets', tag: '제안', label: 'Let’s ~', ko: '~해요', re: /\blet(?:'|’)?s\b/i, skipIf: ['lets_try_to'],
      tip: '함께 하자는 제안. Let’s take a taxi.', ex: 'Let’s meet at seven.' },
    { id: 'should', tag: '조동사', label: 'should ~', ko: '~해야 해요 / ~하는 게 좋겠어요', re: /\bshould\b/i, skipIf: ['should_i'],
      tip: '조언·권유의 조동사. 뒤에는 동사원형.', ex: 'You should try the grilled fish.' },
    { id: 'would_rather', tag: '조동사', label: 'would rather ~', ko: '차라리 ~하겠어요', re: /\bwould rather\b/i, skipIf: ['id_rather'],
      tip: '두 선택 중 선호. would rather A than B.', ex: 'I would rather walk than take a taxi.' },
    { id: 'id_rather', tag: '조동사', label: 'I’d rather ~', ko: '차라리 ~하는 게 낫겠어요 / ~하는 편이 좋겠어요', re: /\bi(?:'|’)?d rather\b|\bi would rather\b/i,
      tip: 'I would rather의 줄임말입니다. 뒤에 동사원형을 바로 붙여 내 선택을 부드럽게 말합니다. I’d rather take a taxi (than walk).', ex: 'I’d rather take a taxi.' },
    { id: 'must', tag: '조동사', label: 'must ~', ko: '반드시 ~해야 해요', re: /\bmust\b/i,
      tip: '강한 의무나 확신. 규정 안내에서 자주 들립니다.', ex: 'You must show your passport at the counter.' },
    { id: 'might', tag: '조동사', label: 'might ~', ko: '~할지도 몰라요', re: /\bmight\b/i,
      tip: '가능성 낮은 추측. might + 동사원형.', ex: 'It might snow tonight.' },
    { id: 'will', tag: '조동사', label: 'will ~', ko: '~할 것이다', re: /\bwill\b/i,
      tip: '즉석 결정·약속. I’ll take it.', ex: 'I’ll take the window seat.' },
    { id: 'looking_for', tag: '표현', label: 'I’m looking for ~', ko: '~을 찾고 있어요', re: /\b(look|looking|looked) for\b/i,
      tip: '물건·사람을 찾을 때. look for = 찾다.', ex: 'I’m looking for a bottle of Japanese whisky.' },
    { id: 'thank_for', tag: '표현', label: 'Thank you for ~ing', ko: '~해 주셔서 감사합니다', re: /\b(thank you|thanks) for\b/i,
      tip: 'for 뒤에는 명사나 동명사가 옵니다.', ex: 'Thank you for your help.' },
    { id: 'sorry_to', tag: '표현', label: 'Sorry to ~ / Sorry for ~', ko: '~해서 죄송합니다', re: /\bsorry (to|for|about)\b/i,
      tip: 'Sorry to interrupt 처럼 to + 동사원형.', ex: 'Sorry to bother you.' },
    { id: 'im_just', tag: '표현', label: 'I’m just ~ing', ko: '그냥 ~하는 중이에요', re: /\bi(?:'|’)?m just\s+\w+ing\b/i,
      tip: '권유를 정중하게 끊는 표현입니다. I’m just + 동명사(~ing) 뒤에 thank you를 붙이면 부드럽습니다.', ex: 'I’m just looking around, thank you.' },
    { id: 'having_trouble', tag: '표현', label: 'I’m having trouble ~ing', ko: '~하는 게 잘 안 돼요', re: /\bhaving (trouble|difficulty|a hard time)\b/i,
      tip: 'have trouble + 동명사(~ing). I can’t ~보다 부드럽고 상대가 바로 도와주기 쉬운 표현입니다.', ex: 'I’m having trouble connecting to the Wi-Fi.' },
    { id: 'by_the_way', tag: '표현', label: 'by the way', ko: '그런데 (화제 전환)', re: /\bby the way\b/i,
      tip: '대화를 자연스럽게 돌릴 때 씁니다.', ex: 'By the way, is breakfast included?' },
    { id: 'i_think', tag: '의견', label: 'I think (that) ~', ko: '~라고 생각해요', re: /\bi think\b/i,
      tip: '의견 말하기의 기본. that은 생략해도 됩니다.', ex: 'I think the second option is better.' },
    { id: 'in_my_case', tag: '의견', label: 'In my case, ~', ko: '제 경우에는 ~', re: /\bin my case\b/i,
      tip: '내 경험으로 말을 이어갈 때 좋은 연결어입니다.', ex: 'In my case, I always book early.' },
    { id: 'prefer', tag: '표현', label: 'I prefer A to B', ko: 'B보다 A를 더 좋아해요', re: /\bprefer\b/i,
      tip: '비교 대상은 to로 연결합니다. (than 아님)', ex: 'I prefer a window seat to an aisle seat.' },
    { id: 'past_verb', tag: '시제', label: '과거형 동사 (went / took / had …)', ko: '지난 일 말하기', re: /\b(went|took|made|bought|saw|ate|had|came|got|thought|said|felt|found|kept|left|met|paid|ran|told|wrote|spent|gave|heard|slept)\b/i,
      tip: '과거 이야기를 할 때는 동사를 과거형으로. 규칙 동사는 -ed.', ex: 'I went to Sapporo last winter.' },
    { id: 'gerund', tag: '구문', label: '동명사 주어/목적어 (~ing)', ko: '~하는 것', re: /\b(enjoy|avoid|finish|mind|keep|suggest|recommend|practice|consider)\s+\w+ing\b/i,
      tip: 'enjoy / avoid / finish / mind 뒤에는 동명사가 옵니다.', ex: 'I enjoy walking around new neighborhoods.' }
  ];

  var byId = {};
  CATALOG.forEach(function (c) { byId[c.id] = c; });

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function blank() { return { v: 2, items: {}, utt: 0, recent: [], days: {} }; }
  var D;
  try { D = JSON.parse(localStorage.getItem(KEY) || 'null') || blank(); } catch (e) { D = blank(); }
  if (!D || !D.items) D = blank();
  if (!D.recent) D.recent = [];
  if (!D.days) D.days = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } }
  save();

  function master(it) {
    var ok = it.ok || 0, fix = it.fix || 0, n = it.n || 0;
    if (!n) return 0;
    var acc = (ok + fix) ? ok / (ok + fix) : 1;
    var vol = Math.min(1, n / 6);
    var m = Math.round(70 * acc + 30 * vol);
    if (it.drillOk) m = Math.min(100, m + Math.min(8, it.drillOk));
    return Math.max(5, Math.min(100, m));
  }
  function item(id, custom) {
    var meta = byId[id];
    if (!D.items[id]) {
      D.items[id] = {
        id: id, n: 0, ok: 0, fix: 0, drillOk: 0, drillFix: 0,
        first: today(), last: null, examples: [],
        label: meta ? meta.label : (custom && custom.label) || id,
        ko: meta ? meta.ko : (custom && custom.ko) || '',
        tag: meta ? meta.tag : (custom && custom.tag) || '직접 등록'
      };
    }
    return D.items[id];
  }

  function normalize(t) { return String(t || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim(); }

  function match(text) {
    var s = normalize(text).toLowerCase();
    if (!s) return [];
    /* 사용자가 직접 등록한 패턴도 함께 검사 */
    var pool = CATALOG.slice();
    Object.keys(D.items).forEach(function (id) {
      if (D.items[id].custom && D.items[id].re) {
        var re = null;
        try { re = new RegExp(D.items[id].re, 'i'); } catch (e) { re = null; }
        if (re) pool.push({ id: id, re: re, label: D.items[id].label, ko: D.items[id].ko, tag: '직접 등록' });
      }
    });
    var hit = [];
    pool.forEach(function (c) {
      if (!c.re) return;
      if (c.skipIf) {
        for (var i = 0; i < c.skipIf.length; i++) {
          var other = byId[c.skipIf[i]];
          if (other && other.re && other.re.test(s)) return;
        }
      }
      if (c.re.test(s) && hit.indexOf(c.id) < 0) hit.push(c.id);
      try { c.re.lastIndex = 0; } catch (e) { }
    });
    return hit;
  }

  /* ctx: {mode:'word'|'free'|'call'|'phone'|'test', sc, score, corrected} */
  function record(text, ctx) {
    ctx = ctx || {};
    var s = normalize(text);
    if (!s) return { ids: [], added: 0 };
    var ids = match(s);
    var korean = /[가-힣]/.test(s);
    if (!ids.length) {
      ids = ['misc'];
      if (!D.items.misc) {
        item('misc');
        D.items.misc.label = '자유 문장 (기타 표현)';
        D.items.misc.ko = '패턴에 묶이지 않은 자유 발화';
        D.items.misc.tag = '기타';
      }
    }
    var okFlag = (ctx.score == null) ? true : (ctx.score >= 78);
    var at = today();
    var added = 0;
    ids.forEach(function (id) {
      var it = item(id);
      var wasNew = !it.n;
      it.n++;
      if (okFlag) it.ok++; else it.fix++;
      it.last = at;
      it.examples.unshift({ t: s.slice(0, 140), at: at, mode: ctx.mode || '', ok: okFlag });
      if (it.examples.length > 5) it.examples.length = 5;
      if (wasNew) added++;
    });
    D.utt++;
    D.days[at] = D.days[at] || { n: 0, new: 0 };
    D.days[at].n++;
    D.days[at].new += added;
    D.recent.unshift({ t: s.slice(0, 160), at: at, ids: ids, mode: ctx.mode || '', sc: ctx.sc || '' });
    if (D.recent.length > 80) D.recent.length = 80;
    save();
    return { ids: ids, added: added, ok: okFlag, korean: korean };
  }

  function drill(id, ok, text) {
    var it = item(id);
    it.n++;
    if (ok) { it.ok++; it.drillOk = (it.drillOk || 0) + 1; } else { it.fix++; it.drillFix = (it.drillFix || 0) + 1; }
    it.last = today();
    if (text) {
      it.examples.unshift({ t: normalize(text).slice(0, 140), at: today(), mode: 'drill', ok: !!ok });
      if (it.examples.length > 5) it.examples.length = 5;
    }
    var d = D.days[today()] = D.days[today()] || { n: 0, new: 0 };
    d.drill = (d.drill || 0) + 1;
    save();
    return { mastery: master(it), item: it };
  }

  function addCustom(label, ko) {
    label = String(label || '').trim();
    if (!label) return null;
    var id = 'c_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24);
    if (!id || id === 'c_') id = 'c_' + new Date().getTime();
    var body = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/~/g, '[\\s\\S]{0,60}?');
    var re = '\\b' + body;
    if (!D.items[id]) {
      item(id);
      D.items[id].custom = 1;
      D.items[id].label = label;
      D.items[id].ko = ko || '';
      D.items[id].tag = '직접 등록';
    } else {
      D.items[id].label = label;
      if (ko) D.items[id].ko = ko;
    }
    D.items[id].re = re;
    save();
    return D.items[id];
  }
  function removeCustom(id) {
    if (!D.items[id] || !D.items[id].custom) return false;
    delete D.items[id]; save(); return true;
  }

  function list() {
    return Object.keys(D.items).filter(function (id) { return id !== 'misc'; }).map(function (id) {
      var it = D.items[id];
      return {
        id: id, label: it.label, ko: it.ko, tag: it.tag, n: it.n, ok: it.ok, fix: it.fix,
        last: it.last, examples: it.examples || [], custom: !!it.custom,
        mastery: master(it), due: !it.n || master(it) < 60
      };
    }).sort(function (a, b) { return a.mastery - b.mastery || b.n - a.n; });
  }
  /* 카타로그 전체 + 직접 등록 패턴 (기록이 없으면 n=0) */
  function listAll() {
    var seen = {}, out = [];
    CATALOG.forEach(function (c) {
      var it = D.items[c.id];
      seen[c.id] = 1;
      out.push({
        id: c.id, label: c.label, ko: c.ko, tag: c.tag, n: it ? it.n : 0, ok: it ? it.ok : 0,
        fix: it ? it.fix : 0, last: it ? it.last : null, examples: (it && it.examples) || [],
        custom: false, mastery: it ? master(it) : 0, due: !it || !it.n || master(it) < 60
      });
    });
    Object.keys(D.items).forEach(function (id) {
      if (seen[id] || id === 'misc') return;
      var it = D.items[id];
      out.push({
        id: id, label: it.label, ko: it.ko, tag: it.tag, n: it.n, ok: it.ok, fix: it.fix,
        last: it.last, examples: it.examples || [], custom: !!it.custom,
        mastery: master(it), due: !it.n || master(it) < 60
      });
    });
    return out;
  }
  function get(id) { return D.items[id] || null; }
  function meta(id) { return byId[id] || D.items[id] || null; }

  function stats() {
    var items = list();
    var used = items.filter(function (x) { return x.n > 0; });
    var avg = used.length ? Math.round(used.reduce(function (a, b) { return a + b.mastery; }, 0) / used.length) : 0;
    var d = D.days[today()] || { n: 0, new: 0, drill: 0 };
    var customs = items.filter(function (x) { return x.custom; }).length;
    return {
      patterns: used.length, total: CATALOG.length + customs, utterances: D.utt || 0, avg: avg,
      today: d.n || 0, todayNew: d.new || 0, todayDrill: d.drill || 0,
      strong: used.filter(function (x) { return x.mastery >= 75; }).length,
      due: used.filter(function (x) { return x.mastery < 60; }).length
    };
  }
  function recent(n) { return (D.recent || []).slice(0, n || 6); }
  function todayCount() { var d = D.days[today()]; return d ? (d.n || 0) : 0; }
  function reset() { D = blank(); save(); }

  /* 하나의 발화에서 뽑힌 패턴을 사람이 읽을 문장으로 */
  function describe(ids) {
    return (ids || []).map(function (id) { var m = byId[id] || D.items[id]; return m ? m.label : id; });
  }

  return {
    CATALOG: CATALOG, match: match, record: record, drill: drill,
    addCustom: addCustom, removeCustom: removeCustom,
    list: list, listAll: listAll, get: get, meta: meta, stats: stats, recent: recent,
    todayCount: todayCount, reset: reset, describe: describe, master: master
  };
})();
