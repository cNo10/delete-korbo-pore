(() => {
  try {
    const D = document;
    const ID = 'nfp-pro-root';
    if (D.getElementById(ID) && window._nfT) {
      window._nfT();
      return;
    }

    const MK = 'nf_m_' + location.hostname;
    const QK = 'nf_q1';
    const FIELDS = [
      ['nid', 'NID'],
      ['dob', 'DOB'],
      ['nameBn', 'Name (BN)'],
      ['nameEn', 'Name (EN)'],
      ['father', 'Father'],
      ['mother', 'Mother'],
      ['spouse', 'Spouse'],
      ['gender', 'Gender'],
      ['phone', 'Mobile'],
      ['blood', 'Blood'],
      ['address', 'Address']
    ];

    const PRE = (s) => String(s || '')
      .replace(/\u00a0/g, ' ')
      .replace(/[\u200b-\u200d\ufeff]/g, '')
      .replace(/\u09af\u09bc/g, '\u09df')
      .replace(/\u09a1\u09bc/g, '\u09dc')
      .replace(/\u09a2\u09bc/g, '\u09dd');
    const NM = (s) => PRE(s).replace(/\u09c0/g, '\u09bf');
    const EN = (s) => String(s || '').replace(/[\u09e6-\u09ef]/g, (c) => c.charCodeAt(0) - 2534);
    const ES = (s) => String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

    const RULES = [
      ['father', "(?:father(?:'s)?\\s*name|father|পিতা(?:র\\s*নাম)?|বাবার\\s*নাম)"],
      ['mother', "(?:mother(?:'s)?\\s*name|mother|মাতা(?:র\\s*নাম)?|মায়ের\\s*নাম)"],
      ['spouse', "(?:(?:spouse|husband|wife)(?:'s)?\\s*name|spouse|স্বামি(?:/স্ত্রি)?(?:র\\s*নাম)?|স্ত্রি(?:র\\s*নাম)?)"],
      ['nid', "(?:nid(?:\\s*no|\\s*num(?:ber)?)?|national\\s*id(?:\\s*no)?|id\\s*no|voter\\s*id|এনআইডি(?:\\s*নং|\\s*নম্বর)?|জাতিয়\\s*পরিচ(?:য়|িতি)(?:পত্র)?(?:\\s*নং|\\s*নম্বর)?|পরিচিতি\\s*নম্ব?র)"],
      ['dob', "(?:date\\s*of\\s*birth|dob|birth\\s*date|জন্ম\\s*তারিখ)"],
      ['gender', "(?:gender|sex|লিঙ্গ)"],
      ['blood', "(?:blood(?:\\s*group)?|রক্তের\\s*গ্রুপ)"],
      ['phone', "(?:(?:mobile|phone)(?:\\s*no|\\s*num(?:ber)?)?|cell|(?:মোবাইল|ফোন)(?:\\s*নং|\\s*নম্বর)?)"],
      ['address', "(?:(?:present|permanent)\\s*address|address|(?:বর্তমান|স্থায়ি)\\s*ঠিকানা|ঠিকানা)"],
      ['name', "(?:সম্পূর্ণ\\s*নাম|(?:full|applicant)\\s*name|name|নাম)"]
    ].map(([k, p]) => [
      k,
      new RegExp('^' + p + '(?:\\s*\\([^)]*\\))?(?:\\s*[:\\-\\u2013\\u2014]|\\s*$)', 'i'),
      new RegExp('^' + p + '(?:\\s*\\([^)]*\\))?', 'i')
    ]);

    const STOP_EX = /^(?:ধর্ম|religion|পেশা|occupation|শিক্ষাগত|education|জন্মস্থান|place\s*of\s*birth|প্রদানের|issue|pin|পিন|ভোটার|voter|serial|ক্রমিক)/i;
    const isStop = (l) => STOP_EX.test(l) || RULES.some((r) => r[1].test(l));

    const MONTHS = [
      ['01', 'jan', 'জানু'], ['02', 'feb', 'ফেব্রু'], ['03', 'mar', 'মার্চ'],
      ['04', 'apr', 'এপ্রিল'], ['05', 'may', 'মে'], ['06', 'jun', 'জুন'],
      ['07', 'jul', 'জুলাই'], ['08', 'aug', 'আগ[সষ]্ট'], ['09', 'sep', 'সেপ্টে'],
      ['10', 'oct', 'অক্টো'], ['11', 'nov', 'নভে'], ['12', 'dec', 'ডিসে']
    ];

    const MATCH = [
      ['father', /father|পিতা|বাবা/],
      ['mother', /mother|মাতা/],
      ['spouse', /spouse|husband|wife|স্বামি|স্ত্রি/],
      ['nid', /nid|national\s*id|voter|identity|এনআইডি|জাতিয়\s*পরিচ|পরিচিতি\s*নম্ব?র/],
      ['dob', /dob|birth|জন্ম/],
      ['gender', /gender|sex|লিঙ্গ/],
      ['blood', /blood|রক্ত/],
      ['phone', /phone|mobile|cell|contact|মোবাইল|ফোন/],
      ['address', /address|village|ঠিকানা|গ্রাম|house|road/],
      ['name', /name|নাম/]
    ];

    const GMAP = {
      Male: ['male', 'পুরুষ', 'm'],
      Female: ['female', 'মহিলা', 'নারি', 'f'],
      Other: ['other', 'others', 'third', 'তৃতিয়', 'হিজড়া', 'অন্যান্য']
    };

    const loadJSON = (k, fallback) => {
      try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch { return fallback; }
    };
    const saveJSON = (k, v) => {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
    };
    const ce = (t) => D.createElement(t);
    const qa = (r, s) => [...r.querySelectorAll(s)];
    const CTRL = 'input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=file]):not([type=image]),textarea,select';

    let fieldMap = loadJSON(MK, {});
    let queue = loadJSON(QK, []);
    let pickKey = null;
    let dobObj = null;
    let parseTimer = null;

    const root = ce('div');
    root.id = ID;
    root.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;font-family:system-ui,-apple-system,Arial,sans-serif;font-size:12px;';
    (D.body || D.documentElement).appendChild(root);

    const style = ce('style');
    style.textContent = `
      #${ID} * { box-sizing: border-box; font-family: system-ui, -apple-system, Arial, sans-serif; }
      #nfp-pill { position: fixed; bottom: 16px; right: 14px; background: #0f172a; color: #fff; border: 2px solid #22c55e; border-radius: 99px; padding: 9px 14px; font-size: 13px; font-weight: 700; box-shadow: 0 5px 16px rgba(0,0,0,.35); touch-action: none; display: none; user-select: none; cursor: pointer; }
      #nfp-panel { position: fixed; top: 10px; right: 8px; width: 308px; max-width: 94vw; background: #fff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,.35); overflow: hidden; display: flex; flex-direction: column; }
      #nfp-hdr { background: #0f172a; color: #fff; padding: 8px 10px; display: flex; align-items: center; justify-content: space-between; touch-action: none; user-select: none; cursor: move; font-size: 13px; font-weight: 700; }
      .nfp-hb { display: flex; gap: 4px; }
      .nfp-ib { background: #334155; color: #fff; border: 0; border-radius: 6px; width: 28px; height: 28px; font-size: 16px; line-height: 1; cursor: pointer; }
      #nfp-tabs { display: flex; background: #f1f5f9; border-bottom: 1px solid #e2e8f0; }
      .nfp-tab { flex: 1; padding: 7px 2px; border: 0; background: none; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 2px solid transparent; cursor: pointer; }
      .nfp-tab.active { color: #0f172a; border-bottom-color: #16a34a; background: #fff; }
      #nfp-body { padding: 8px; max-height: 70vh; overflow-y: auto; display: flex; flex-direction: column; }
      .nfp-pane { display: none; flex-direction: column; }
      .nfp-pane.active { display: flex; }
      #${ID} textarea { width: 100%; height: 60px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px; font-size: 12px; resize: vertical; outline: 0; }
      .nfp-rw { display: flex; gap: 5px; margin: 5px 0; }
      .nfp-btn { flex: 1; min-height: 34px; border: 0; border-radius: 7px; font-size: 12px; font-weight: 700; color: #fff; cursor: pointer; }
      .nfp-g { background: #16a34a; } .nfp-bl { background: #2563eb; } .nfp-s { background: #e2e8f0; color: #0f172a; } .nfp-r { background: #fee2e2; color: #991b1b; }
      .nfp-op { display: flex; gap: 9px; font-size: 11px; margin-bottom: 5px; flex-wrap: wrap; color: #334155; }
      .nfp-fr { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
      .nfp-fr label { width: 62px; font-size: 11px; font-weight: 700; color: #334155; flex-shrink: 0; overflow: hidden; white-space: nowrap; }
      .nfp-fr label.mapped::after { content: ' •'; color: #16a34a; }
      .nfp-fr input { flex: 1; min-width: 0; padding: 5px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px; color: #0f172a; background: #fff; }
      .nfp-mn { background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 6px; min-width: 28px; height: 28px; font-size: 12px; flex-shrink: 0; cursor: pointer; }
      .nfp-mn.active { background: #f59e0b; color: #fff; border-color: #d97706; }
      #nfp-st { margin-top: 4px; padding: 6px; border-radius: 6px; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; font-size: 11px; font-weight: 600; }
      #nfp-st.warn { background: #fffbeb; color: #92400e; border-color: #fde68a; }
      .nfp-qi { display: flex; align-items: center; gap: 4px; padding: 5px; border: 1px solid #e2e8f0; border-radius: 7px; margin-bottom: 4px; background: #f8fafc; }
      .nfp-qm { flex: 1; min-width: 0; }
      .nfp-qn, .nfp-qs { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .nfp-qn { font-weight: 700; font-size: 12px; color: #0f172a; }
      .nfp-qs { font-size: 10px; color: #64748b; }
      .nfp-ht { font-size: 11px; color: #475569; margin: 2px 0 5px; }
    `;
    root.appendChild(style);

    const wrap = ce('div');
    wrap.innerHTML = `
      <div id="nfp-pill">⚡ NID</div>
      <div id="nfp-panel">
        <div id="nfp-hdr"><span>NID Pro+</span><div class="nfp-hb"><button class="nfp-ib" id="nfp-min">−</button><button class="nfp-ib" id="nfp-cls">×</button></div></div>
        <div id="nfp-tabs">
          <button class="nfp-tab active" data-t="f">Fill</button>
          <button class="nfp-tab" data-t="q">Q (<span id="nfp-qc">0</span>)</button>
          <button class="nfp-tab" data-t="m">Map (<span id="nfp-mc">0</span>)</button>
        </div>
        <div id="nfp-body">
          <div class="nfp-pane active" id="nfp-pf">
            <textarea id="nfp-rw" placeholder="NID / Server copy ekhane paste korun..."></textarea>
            <div class="nfp-rw">
              <button class="nfp-btn nfp-bl" id="nfp-bp">Paste</button>
              <button class="nfp-btn nfp-g" id="nfp-bf">⚡ Fill</button>
              <button class="nfp-btn nfp-s" id="nfp-bc" style="flex:.55">Clr</button>
            </div>
            <div class="nfp-op">
              <label><input type="checkbox" id="nfp-oa" checked> Auto</label>
              <label><input type="checkbox" id="nfp-od" checked> 0-9</label>
              <label><input type="checkbox" id="nfp-oo" checked> Overwrite</label>
            </div>
            <div id="nfp-fs"></div>
            <div class="nfp-rw"><button class="nfp-btn nfp-s" id="nfp-bq">+ Save Queue</button></div>
            <div id="nfp-st">Ready. Paste korlei auto-fill hobe!</div>
          </div>
          <div class="nfp-pane" id="nfp-pq">
            <div class="nfp-ht">Local browser queue (kono server-e jay na).</div>
            <div id="nfp-ql"></div>
            <div class="nfp-rw"><button class="nfp-btn nfp-r" id="nfp-cq">Clear Q</button></div>
          </div>
          <div class="nfp-pane" id="nfp-pm">
            <div class="nfp-ht">🎯 tap kore website-er box select korle ei site-er jonno save hobe.</div>
            <div id="nfp-ml"></div>
            <div class="nfp-rw">
              <button class="nfp-btn nfp-bl" id="nfp-me">Exp</button>
              <button class="nfp-btn nfp-s" id="nfp-mi">Imp</button>
              <button class="nfp-btn nfp-r" id="nfp-cm">Reset</button>
            </div>
            <textarea id="nfp-mj" placeholder="Map JSON..."></textarea>
          </div>
        </div>
      </div>
    `;
    root.appendChild(wrap);

    const $ = (id) => D.getElementById(id);
    const panel = $('nfp-panel');
    const pill = $('nfp-pill');
    const rawEl = $('nfp-rw');
    const stEl = $('nfp-st');
    const inputs = {};
    const labels = {};

    const msg = (t, warn) => {
      stEl.textContent = t;
      stEl.className = warn ? 'warn' : '';
    };

    const copyTxt = async (v, note) => {
      try {
        await navigator.clipboard.writeText(v);
      } catch {
        const tmp = ce('textarea');
        tmp.value = v;
        root.appendChild(tmp);
        tmp.select();
        D.execCommand('copy');
        tmp.remove();
      }
      msg(note);
    };

    FIELDS.forEach(([k, label]) => {
      const row = ce('div');
      row.className = 'nfp-fr';
      const lb = ce('label');
      lb.textContent = label + ':';
      labels[k] = lb;
      const ip = ce('input');
      ip.type = 'text';
      inputs[k] = ip;
      const pk = ce('button');
      pk.className = 'nfp-mn nfp-pk';
      pk.textContent = '🎯';
      pk.dataset.k = k;
      const cp = ce('button');
      cp.className = 'nfp-mn';
      cp.textContent = 'C';
      cp.onclick = () => { if (ip.value) copyTxt(ip.value, label + ' copied!'); };
      row.append(lb, ip, pk, cp);
      $('nfp-fs').appendChild(row);
    });

    const refreshMapCount = () => {
      let c = 0;
      FIELDS.forEach(([k]) => {
        const has = !!fieldMap[k];
        labels[k].classList.toggle('mapped', has);
        if (has) c++;
      });
      $('nfp-mc').textContent = c;
    };

    qa(root, '.nfp-tab').forEach((b) => {
      b.onclick = () => {
        qa(root, '.nfp-tab, .nfp-pane').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        $('nfp-p' + b.dataset.t).classList.add('active');
        if (b.dataset.t === 'q') renderQ();
        if (b.dataset.t === 'm') renderMap();
      };
    });

    $('nfp-min').onclick = () => { panel.style.display = 'none'; pill.style.display = 'block'; };
    $('nfp-cls').onclick = () => { panel.style.display = 'none'; pill.style.display = 'none'; pickKey = null; };
    window._nfT = () => {
      const open = panel.style.display === 'none';
      panel.style.display = open ? 'flex' : 'none';
      pill.style.display = 'none';
    };

    const makeDrag = (el, hd, onTap) => {
      let on = 0, sx = 0, sy = 0, ox = 0, oy = 0, mv = 0;
      hd.onpointerdown = (e) => {
        if (hd === $('nfp-hdr') && e.target.closest('button')) return;
        on = 1; mv = 0; sx = e.clientX; sy = e.clientY;
        const r = el.getBoundingClientRect();
        ox = r.left; oy = r.top;
        el.style.right = el.style.bottom = 'auto';
        el.style.left = ox + 'px'; el.style.top = oy + 'px';
        if (hd.setPointerCapture) hd.setPointerCapture(e.pointerId);
      };
      hd.onpointermove = (e) => {
        if (!on) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) mv = 1;
        const r = el.getBoundingClientRect();
        el.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, ox + dx)) + 'px';
        el.style.top = Math.max(4, Math.min(innerHeight - 40, oy + dy)) + 'px';
      };
      hd.onpointerup = () => { if (on && !mv && onTap) onTap(); on = 0; };
    };
    makeDrag(panel, $('nfp-hdr'));
    makeDrag(pill, pill, () => { pill.style.display = 'none'; panel.style.display = 'flex'; });

    const mkD = (d, m, y) => ({ i: y + '-' + m + '-' + d, dmy: d + '/' + m + '/' + y, d, m, y });
    const parseDOB = (s) => {
      s = NM(EN(s));
      let m = s.match(/\b(\d{4})[\-\/.](\d{1,2})[\-\/.](\d{1,2})\b/);
      if (m && +m[2] > 0 && +m[2] < 13 && +m[3] > 0 && +m[3] < 32) return mkD(m[3].padStart(2, '0'), m[2].padStart(2, '0'), m[1]);
      m = s.match(/\b(\d{1,2})[\-\/.](\d{1,2})[\-\/.](\d{4})\b/);
      if (m && +m[2] > 0 && +m[2] < 13 && +m[1] > 0 && +m[1] < 32) return mkD(m[1].padStart(2, '0'), m[2].padStart(2, '0'), m[3]);
      for (const [mm, en, bn] of MONTHS) {
        const j = '(?:' + en + '|' + bn + ')';
        let x = s.match(new RegExp('\\b(\\d{1,2})[ \\t]*' + j + '[\\w\\u0980-\\u09ff., \\t]*(\\d{4})', 'i'));
        if (x) return mkD(x[1].padStart(2, '0'), mm, x[2]);
        x = s.match(new RegExp(j + '[\\w\\u0980-\\u09ff.]*[ \\t]+(\\d{1,2})[, \\t]+(\\d{4})', 'i'));
        if (x) return mkD(x[1].padStart(2, '0'), mm, x[2]);
      }
      return null;
    };

    const normGender = (v) => {
      v = NM(v).toLowerCase();
      return /female|মহিলা|নারি|স্ত্রি|মেয়ে|^f$/.test(v) ? 'Female'
        : /male|পুরুষ|স্বামি|ছেলে|^m$/.test(v) ? 'Male'
        : /third|other|তৃতিয়|হিজড়া|অন্যান্য/.test(v) ? 'Other' : '';
    };
    const genderFallback = (v) => {
      v = NM(v).toLowerCase();
      return /\bfemale\b|মহিলা|নারি/.test(v) ? 'Female'
        : /\bmale\b|পুরুষ/.test(v) ? 'Male'
        : /third\s*gender|তৃতিয়\s*লিঙ্গ|হিজড়া/.test(v) ? 'Other' : '';
    };
    const parseBlood = (s) => {
      const m = s.match(/(?:^|[\s,:])(AB|A|B|O)\s*([+-])(?:\s*ve)?(?=$|[\s,;)\]])/i);
      return m ? m[1].toUpperCase() + m[2] : '';
    };

    const parseRaw = (raw, autoRun) => {
      const toEn = $('nfp-od').checked;
      const rawLines = PRE(raw).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      const normLines = rawLines.map((x) => x.replace(/\u09c0/g, '\u09bf'));
      const dt = {};
      let dp = null;

      const sliceAfter = (i, rx) => rawLines[i].slice((normLines[i].match(rx) || [''])[0].length).replace(/^[\s:\-\u2013\u2014]+/, '').trim();
      const getVal = (i, rx) => sliceAfter(i, rx) || (i + 1 < normLines.length && !isStop(normLines[i + 1]) ? rawLines[i + 1] : '');

      for (let i = 0; i < normLines.length; i++) {
        const l = normLines[i];
        for (const [k, tRx, sRx] of RULES) {
          if (!tRx.test(l)) continue;
          if (k === 'name') {
            const v = getVal(i, sRx);
            if (v) {
              const hl = l.toLowerCase();
              if (/bn|bangla|bengali|বাংলা/.test(hl) && !dt.nameBn) dt.nameBn = v;
              else if (/en|eng|english|ইংরেজি/.test(hl) && !dt.nameEn) dt.nameEn = v;
              else if (/[\u0980-\u09ff]/.test(v)) { if (!dt.nameBn) dt.nameBn = v; }
              else if (!dt.nameEn) dt.nameEn = v;
            }
            break;
          }
          if (k === 'address' && !dt.address) {
            let addr = sliceAfter(i, sRx), j = i + 1;
            while (j < normLines.length && !isStop(normLines[j]) && addr.length < 240) {
              addr = (addr ? addr + ', ' : '') + rawLines[j];
              j++;
            }
            if (addr) dt.address = addr;
            break;
          }
          if (k === 'dob' && !dp) { dp = parseDOB(getVal(i, sRx)); break; }
          if (!dt[k]) {
            const v = getVal(i, sRx);
            if (k === 'nid') {
              const m = EN(v).replace(/[\s\-]/g, '').match(/\d{10,17}/);
              if (m) dt.nid = m[0];
            } else if (k === 'phone') {
              const m = EN(v).replace(/[\s\-]/g, '').match(/(?:\+?88)?(01[3-9]\d{8})/);
              if (m) dt.phone = m[1];
            } else if (k === 'gender') dt.gender = normGender(v) || v;
            else if (k === 'blood') dt.blood = parseBlood(v) || v;
            else dt[k] = v;
          }
          break;
        }
      }

      const flat = NM(EN(raw));
      if (!dt.nid) {
        const m = flat.match(/\b(\d{17}|\d{13}|\d{10})\b/) || flat.match(/\b(\d{3}\s\d{3}\s\d{4})\b/);
        if (m) dt.nid = m[1].replace(/\s/g, '');
      }
      if (!dt.phone) {
        const m = flat.replace(/[\s\-]/g, '').match(/(?:\+?88)?(01[3-9]\d{8})/);
        if (m) dt.phone = m[1];
      }
      if (!dp) dp = parseDOB(raw);
      if (dp) { dt.dob = dp.dmy; dobObj = dp; }
      if (!dt.blood) dt.blood = parseBlood(raw);
      if (!dt.gender) dt.gender = genderFallback(raw);

      const cnt = Object.keys(dt).length;
      FIELDS.forEach(([k]) => {
        if (dt[k]) inputs[k].value = (toEn && (k === 'nid' || k === 'phone' || k === 'dob')) ? EN(dt[k]) : dt[k];
      });
      if (autoRun && $('nfp-oa').checked && cnt) runFill();
      else if (cnt) msg(cnt + ' field parsed.');
    };

    const getSelector = (el) => {
      if (el.id && !/^:r|^[a-f0-9\-]{20,}$/i.test(el.id)) {
        const s = '#' + CSS.escape(el.id);
        try { if (D.querySelectorAll(s).length === 1) return s; } catch {}
      }
      for (const a of ['name', 'placeholder']) {
        const v = el.getAttribute(a);
        if (v && v.length < 40) {
          const s = el.tagName.toLowerCase() + '[' + a + '="' + v.replace(/"/g, '\\"') + '"]';
          try { if (D.querySelectorAll(s).length === 1) return s; } catch {}
        }
      }
      const parts = [];
      let cur = el;
      while (cur && cur.nodeType === 1 && cur !== D.body && parts.length < 6) {
        let p = cur.tagName.toLowerCase();
        if (cur.id && !/^:r|^[a-f0-9\-]{20,}$/i.test(cur.id)) { parts.unshift('#' + CSS.escape(cur.id)); break; }
        const pr = cur.parentElement;
        if (pr) {
          const sb = [...pr.children].filter((x) => x.tagName === cur.tagName);
          if (sb.length > 1) p += ':nth-of-type(' + (sb.indexOf(cur) + 1) + ')';
        }
        parts.unshift(p);
        cur = pr;
      }
      return parts.join('>');
    };

    const ownLabel = (el) => {
      let t = '';
      if (el.id) try { t = D.querySelector('label[for="' + CSS.escape(el.id) + '"]')?.innerText || ''; } catch {}
      if (!t) t = el.closest('label')?.innerText || '';
      if (!t && el.nextElementSibling?.innerText && el.nextElementSibling.innerText.length < 40) t = el.nextElementSibling.innerText;
      return NM([t, el.value, el.id, el.getAttribute('aria-label')].filter(Boolean).join(' ')).toLowerCase();
    };

    const getHint = (el) => {
      const p = [el.name, el.id, el.placeholder, el.getAttribute('aria-label'), el.getAttribute('data-label')];
      if (el.id) try { const lb = D.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (lb) p.push(lb.innerText); } catch {}
      const wl = el.closest('label');
      if (wl) p.push(wl.innerText);
      const tr = el.closest('tr');
      if (tr && qa(tr, CTRL).length < 3) {
        const th = tr.querySelector('th,td:first-child');
        if (th) p.push(th.innerText);
      }
      let c = el, depth = 0;
      while (c && depth < 3) {
        const pv = c.previousElementSibling;
        if (pv && pv.innerText && pv.innerText.length < 60 && !qa(pv, CTRL).length) p.push(pv.innerText);
        const pr = c.parentElement;
        if (!pr || pr === D.body) break;
        const cs = qa(pr, CTRL);
        const ok = el.type === 'radio' ? cs.every((x) => x.type === 'radio' && x.name === el.name) : cs.length < 2;
        if (!ok) break;
        const l = pr.querySelector(':scope>label,:scope>span,:scope>p');
        if (l && l.innerText && l.innerText.length < 60) p.push(l.innerText);
        c = pr; depth++;
      }
      return NM(p.filter(Boolean).join(' ')).toLowerCase();
    };

    const fireEvents = (el) => {
      ['input', 'change', 'blur'].forEach((n) => el.dispatchEvent(new Event(n, { bubbles: true })));
      const ob = el.style.backgroundColor;
      el.style.backgroundColor = '#bbf7d0';
      setTimeout(() => { el.style.backgroundColor = ob; }, 900);
    };

    const setVal = (el, v) => {
      const pr = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const ds = Object.getOwnPropertyDescriptor(pr, 'value');
      if (ds && ds.set) ds.set.call(el, v); else el.value = v;
      fireEvents(el);
    };

    const setSelect = (el, rv, k) => {
      const tg = NM(rv).trim().toLowerCase();
      if (!tg) return 0;
      const os = [...el.options];
      let ht = os.find((o) => NM(o.value).trim().toLowerCase() === tg || NM(o.text).trim().toLowerCase() === tg);
      if (!ht && k === 'gender') {
        const ks = GMAP[normGender(tg)] || [];
        ht = os.find((o) => ks.some((w) => NM(o.text).toLowerCase().includes(w) || NM(o.value).toLowerCase() === w));
      }
      if (!ht && k === 'dobM') {
        const mm = tg.padStart(2, '0');
        const mr = MONTHS.find((x) => x[0] === mm);
        ht = os.find((o) => {
          const v = NM(EN(o.value)).trim().toLowerCase();
          const t = NM(EN(o.text)).trim().toLowerCase();
          return v === mm || v === String(+mm) || t === mm || t === String(+mm) ||
            (mr && (new RegExp(mr[1], 'i').test(t) || new RegExp(mr[2]).test(t) || new RegExp(mr[1], 'i').test(v)));
        });
      }
      if (!ht && (k === 'dobD' || k === 'dobY')) {
        const nm = String(+tg);
        ht = os.find((o) => {
          const v = EN(o.value).trim(), t = EN(o.text).trim();
          return v === tg || v === nm || t === tg || t === nm;
        });
      }
      if (!ht) ht = os.find((o) => { const t = NM(o.text).trim().toLowerCase(); return t && (t.includes(tg) || (tg.length > 2 && tg.includes(t))); });
      if (ht) { el.value = ht.value; ht.selected = true; fireEvents(el); return 1; }
      return 0;
    };

    const fmtDate = (el, dp, fb) => {
      if (!dp) return fb;
      if (el.type === 'date') return dp.i;
      const ph = (el.placeholder || '').toLowerCase();
      if (/yyyy[-\/]mm[-\/]dd/.test(ph)) return dp.i.replace(/-/g, ph.includes('/') ? '/' : '-');
      if (/dd-mm-yyyy/.test(ph)) return dp.dmy.replace(/\//g, '-');
      return dp.dmy;
    };

    const fillEl = (el, k, v, dp) => {
      if (!el || el.disabled || el.readOnly) return 0;
      if (el.tagName === 'SELECT') return setSelect(el, v, k);
      if (el.type === 'radio') {
        if (k === 'gender' && normGender(ownLabel(el)) === normGender(v)) {
          el.checked = true; fireEvents(el); return 1;
        }
        return 0;
      }
      setVal(el, k === 'dob' ? fmtDate(el, dp, v) : v);
      return 1;
    };

    const matchKey = (el) => {
      const z = getHint(el);
      if (!z) return null;
      for (const [k, rx] of MATCH) {
        if (!rx.test(z)) continue;
        if ((k === 'father' || k === 'mother' || k === 'spouse') && /nid|এনআইডি|জাতিয়\s*পরিচ|পরিচিতি|dob|birth|জন্ম|phone|mobile|মোবাইল|ফোন|age|বয়স/.test(z)) return null;
        if (k === 'dob') return /day|দিন/.test(z) ? 'dobD' : /month|মাস/.test(z) ? 'dobM' : /year|বছর|সাল/.test(z) ? 'dobY' : 'dob';
        if (k === 'name') {
          if (/user\s*name|username|file\s*name|bank|union|upazila|district|division|ward|ইউনিয়ন|উপজেলা|জেলা|বিভাগ|ব্যাংক|ওয়ার্ড/.test(z)) return null;
          return /bn|bangla|bengali|বাংলা/.test(z) ? 'nameBn' : /en|eng|english|ইংরেজি/.test(z) ? 'nameEn' : (inputs.nameEn.value ? 'nameEn' : 'nameBn');
        }
        return k;
      }
      return null;
    };

    const runFill = () => {
      const ow = $('nfp-oo').checked;
      const dp = parseDOB(inputs.dob.value) || dobObj;
      const V = {};
      FIELDS.forEach(([k]) => { V[k] = inputs[k].value.trim(); });
      if (dp) { V.dobD = dp.d; V.dobM = dp.m; V.dobY = dp.y; }

      const used = new Set();
      let mh = 0, ah = 0;

      FIELDS.forEach(([k]) => {
        const s = fieldMap[k];
        if (!s || !V[k]) return;
        try {
          const el = D.querySelector(s);
          if (el && (ow || !el.value) && fillEl(el, k, V[k], dp)) { used.add(el); mh++; }
        } catch {}
      });

      qa(D, CTRL).forEach((el) => {
        if (root.contains(el) || used.has(el) || el.disabled || el.readOnly) return;
        if (!ow) {
          if (el.type === 'radio') {
            if (el.name && qa(D, 'input[type=radio][name="' + el.name.replace(/"/g, '\\"') + '"]').some((r) => r.checked)) return;
          } else if (el.value) return;
        }
        const k = matchKey(el);
        if (k && V[k] && fillEl(el, k, V[k], dp)) ah++;
      });

      const tot = mh + ah;
      msg(tot ? tot + ' filled (Map:' + mh + ', Auto:' + ah + ')' : 'Match paini! 🎯 tap korun.', !tot);
    };

    rawEl.oninput = () => { clearTimeout(parseTimer); parseTimer = setTimeout(() => parseRaw(rawEl.value, false), 90); };
    rawEl.onpaste = () => { clearTimeout(parseTimer); setTimeout(() => parseRaw(rawEl.value, true), 25); };
    $('nfp-bp').onclick = async () => {
      try {
        const t = await navigator.clipboard.readText();
        if (!t) return msg('Clipboard faka!', true);
        rawEl.value = t;
        parseRaw(t, true);
      } catch {
        msg('Box-e tap kore direct Paste korun.', true);
      }
    };
    $('nfp-bf').onclick = runFill;
    $('nfp-bc').onclick = () => {
      rawEl.value = '';
      dobObj = null;
      FIELDS.forEach(([k]) => { inputs[k].value = ''; });
      msg('Cleared.');
    };

    qa(root, '.nfp-pk').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.k;
        qa(root, '.nfp-pk').forEach((x) => x.classList.remove('active'));
        if (pickKey === k) { pickKey = null; msg('Cancelled.'); }
        else { pickKey = k; b.classList.add('active'); msg('Website-er "' + k + '" box-e tap korun...', true); }
      };
    });

    D.addEventListener('click', (e) => {
      if (!pickKey || root.contains(e.target)) return;
      let t = e.target;
      if (t.tagName === 'LABEL' && t.htmlFor) t = D.getElementById(t.htmlFor) || t;
      if (!t || !t.matches || !t.matches(CTRL)) return;
      e.preventDefault();
      e.stopPropagation();
      const k = pickKey;
      fieldMap[k] = getSelector(t);
      saveJSON(MK, fieldMap);
      refreshMapCount();
      const v = inputs[k].value.trim();
      if (v) fillEl(t, k, v, parseDOB(inputs.dob.value) || dobObj);
      pickKey = null;
      qa(root, '.nfp-pk').forEach((x) => x.classList.remove('active'));
      msg('Saved & filled "' + k + '"!');
    }, true);

    const renderQ = () => {
      $('nfp-qc').textContent = queue.length;
      const bx = $('nfp-ql');
      bx.innerHTML = queue.length ? '' : '<div class="nfp-ht">Queue faka.</div>';
      queue.forEach((it, i) => {
        const r = ce('div');
        r.className = 'nfp-qi';
        r.innerHTML = '<div class="nfp-qm"><div class="nfp-qn">' + ES(it.nameBn || it.nameEn || 'Member ' + (i + 1)) + '</div><div class="nfp-qs">' + ES(it.nid || '') + ' ' + ES(it.dob || '') + '</div></div>';
        const ld = ce('button');
        ld.className = 'nfp-mn'; ld.textContent = 'Load';
        ld.onclick = () => {
          FIELDS.forEach(([k]) => { inputs[k].value = it[k] || ''; });
          dobObj = parseDOB(inputs.dob.value);
          root.querySelector('.nfp-tab[data-t=f]').click();
          if ($('nfp-oa').checked) runFill(); else msg('Loaded! Fill tap korun.');
        };
        const dl = ce('button');
        dl.className = 'nfp-mn'; dl.textContent = '×';
        dl.onclick = () => { queue.splice(i, 1); saveJSON(QK, queue); renderQ(); };
        r.append(ld, dl);
        bx.appendChild(r);
      });
    };

    $('nfp-bq').onclick = () => {
      const o = {};
      let any = false;
      FIELDS.forEach(([k]) => { o[k] = inputs[k].value.trim(); if (o[k]) any = true; });
      if (!any) return msg('Data nei!', true);
      const idx = o.nid ? queue.findIndex((x) => x.nid === o.nid) : -1;
      if (idx >= 0) queue[idx] = o; else queue.push(o);
      saveJSON(QK, queue);
      $('nfp-qc').textContent = queue.length;
      msg(idx >= 0 ? 'Queue updated!' : 'Queue saved!');
    };
    $('nfp-cq').onclick = () => { queue = []; saveJSON(QK, queue); renderQ(); };

    const renderMap = () => {
      const bx = $('nfp-ml');
      const ks = Object.keys(fieldMap);
      bx.innerHTML = ks.length ? '' : '<div class="nfp-ht">Kono map nei.</div>';
      ks.forEach((k) => {
        const r = ce('div');
        r.className = 'nfp-qi';
        r.innerHTML = '<div class="nfp-qm"><div class="nfp-qn">' + ES(k) + '</div><div class="nfp-qs">' + ES(fieldMap[k]) + '</div></div>';
        const dl = ce('button');
        dl.className = 'nfp-mn'; dl.textContent = '×';
        dl.onclick = () => { delete fieldMap[k]; saveJSON(MK, fieldMap); refreshMapCount(); renderMap(); };
        r.appendChild(dl);
        bx.appendChild(r);
      });
    };

    $('nfp-me').onclick = () => { const j = JSON.stringify(fieldMap); $('nfp-mj').value = j; copyTxt(j, 'Map JSON copied!'); };
    $('nfp-mi').onclick = () => {
      try {
        const o = JSON.parse($('nfp-mj').value);
        if (o && typeof o === 'object') { fieldMap = { ...fieldMap, ...o }; saveJSON(MK, fieldMap); refreshMapCount(); renderMap(); msg('Map imported!'); }
      } catch { msg('JSON vul!', true); }
    };
    $('nfp-cm').onclick = () => { fieldMap = {}; saveJSON(MK, fieldMap); refreshMapCount(); renderMap(); msg('Map reset.'); };

    refreshMapCount();
    $('nfp-qc').textContent = queue.length;
  } catch (err) {
    alert('NID Pro error: ' + err);
  }
})();