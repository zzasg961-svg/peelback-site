(function () {
  var HERO = "img/hero.jpg";
  var useReal = true;
  var D = useReal ? window.PB_REAL : window.PB, app = document.getElementById("app");
  if (D.banner) document.getElementById("demo").textContent = D.banner;
  var LAB = { ok: "근거 있음", warn: "주의 필요", un: "확인 불가", na: "효능 광고 아님", nj: "판단 안 함" };
  var GROUPS = [["test", "시험 결과가 있는 문구"], ["ingredient", "소개만 한 문구"], ["official", "특허를 내세운 문구"], ["nojudge", "판단하지 않는 문구"], ["na", "효능 문구가 아닌 것"]];
  var NOTICE_A = "공개된 자료로 본 결과예요. 광고가 법에 맞는지는 가리지 않고, 효과나 안전을 보장하지 않아요.";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function store(key, val) { try { if (val === undefined) { return JSON.parse(localStorage.getItem(key) || "null"); } localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }
  function reports() { return store("pb_reports") || []; }
  function requests() { return store("pb_requests") || []; }
  function prod(id) { return D.products.filter(function (p) { return p.id === id; })[0]; }
  function toast(msg) { var t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); }
  function foot() { return '<div class="foot"><span>' + esc(NOTICE_A) + '</span></div>'; }
  function srcLinks(a, b) { return [a, b].filter(Boolean).map(function (x, i) { return ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + esc(x.title) + '">출처' + (b ? i + 1 : "") + "</a>"; }).join(""); }

  function lab(l, text) { return '<span class="lab ' + l + '">' + esc(text || LAB[l]) + "</span>"; }

  // 이 브라우저에서 근거가 첨부된 신고가 있는 문구는 "확인 불가(다시 보는 중)"으로 표시 (시연)
  function effective(p, c) {
    var hit = reports().filter(function (r) { return r.pid === p.id && r.cid === c.cid && r.evidence; })[0];
    if (!hit) return { l: c.label, text: LAB[c.label], detail: c.detail, line: c.line, rechecking: false };
    return { l: "un", text: "확인 불가(다시 보는 중)", detail: "재확인 중", line: "근거가 첨부된 신고가 접수되어 다시 확인하고 있습니다 (접수 " + hit.no + ")", rechecking: true };
  }

  function home() {
    var q = "";
    function render() {
      var list = D.products.filter(function (p) { return (p.name + p.brand).indexOf(q) >= 0; });
      list.sort(function (a, b) { return b.analyzedAt.localeCompare(a.analyzedAt); });
      var box = document.getElementById("cards"), n = document.getElementById("cnt");
      if (n) n.textContent = list.length + "개";
      if (!list.length) { box.innerHTML = '<div class="box mute">찾는 제품이 없어요.</div>'; return; }
      var one = list.map(function (p) { return '<a class="card" href="#product-' + p.id + '"><div class="brand">' + esc(p.brand) + '</div><div class="b">' + esc(p.name) + '</div><div class="date">' + p.analyzedAt + " 분석</div></a>"; }).join("");
      var set = new Array(Math.max(2, Math.ceil(7 / list.length))).fill(one).join("");
      box.innerHTML = '<div class="marquee"><div class="track" id="track"><div class="set">' + set + '</div><div class="set" aria-hidden="true">' + set.replace(/<a /g, '<a tabindex="-1" ') + "</div></div></div>";
      slider(box.firstChild);
    }
    app.innerHTML = '<section class="hero"><div class="hero-img" aria-hidden="true"><img src="' + HERO + '" alt=""></div><div class="hero-text">' +
      '<div class="hero-title"><h1 class="hero-h">광고 문구,<br>근거가 있을까요?</h1></div>' +
      '<p class="hero-sub">광고 문구를 하나씩 읽고, 판매 페이지의 시험 표기와 공개 논문으로 근거를 확인해요.</p>' +
      '<div class="search"><input id="q" placeholder="제품명 또는 브랜드" aria-label="제품 검색"></div></div></section>' +
      '<div class="rail-head"><div><span class="b">분석한 제품</span><span class="mute" id="cnt"></span></div></div>' +
      '<div class="rail-wrap"><div id="cards"></div></div>' +
      foot();
    render();
    document.getElementById("q").oninput = function (e) { q = e.target.value.trim(); render(); };
    var hero = document.querySelector(".hero");
    if (hero && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      hero.addEventListener("mousemove", function (e) { var r = hero.getBoundingClientRect(); hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); hero.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
      hero.addEventListener("mouseleave", function () { hero.style.setProperty("--mx", 0); hero.style.setProperty("--my", 0); });
    }
  }

  // 제품 카드 줄: 천천히 저절로 흐르고, 잡아 끌거나 트랙패드로 옆으로 밀 수 있다
  function slider(box) {
    var tr = box.firstChild, x = 0, last = null, hover = false, down = null, dragged = false, wait = 0;
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function move(v) { var half = tr.scrollWidth / 2; if (!half) return; x = ((v % half) + half) % half; tr.style.transform = "translate3d(" + -x + "px,0,0)"; }
    function tick(t) {
      if (!box.isConnected) return;
      if (last !== null && !still && !hover && !down && t >= wait && !box.querySelector(":focus-visible")) move(x + Math.min(t - last, 100) * 0.034);
      last = t; requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    box.onpointerenter = function (e) { if (e.pointerType === "mouse") hover = true; };
    box.onpointerleave = function (e) { if (e.pointerType === "mouse") { hover = false; if (!dragged) down = null; } };
    box.onpointerdown = function (e) { if (e.button !== 0) return; down = { px: e.clientX, x: x }; dragged = false; };
    box.onpointermove = function (e) {
      if (!down) return;
      var d = e.clientX - down.px;
      if (!dragged && Math.abs(d) > 6) { dragged = true; box.setPointerCapture(e.pointerId); box.classList.add("dragging"); }
      if (dragged) move(down.x - d);
    };
    box.onpointerup = box.onpointercancel = function () { if (dragged) { hover = false; wait = performance.now() + 1000; } down = null; box.classList.remove("dragging"); };
    // 끌고 난 뒤 놓을 때는 카드가 열리지 않게 한다
    box.addEventListener("click", function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
    box.addEventListener("dragstart", function (e) { e.preventDefault(); });
    box.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); move(x + e.deltaX); hover = false; wait = performance.now() + 1000; } }, { passive: false });
    box.addEventListener("focusin", function (e) { if (!e.target.matches(":focus-visible")) return; box.scrollLeft = 0; move(e.target.offsetLeft - 40); });
  }

  function claimDetail(p, c) {
    var ef = effective(p, c), h = "";
    h += '<h2>"' + esc(c.quote) + '"</h2><div style="margin:8px 0">' + lab(ef.l, ef.text) + "</div>";
    if (ef.rechecking) h += '<p class="head">신고가 들어와서 다시 확인하고 있어요.</p>';
    else {
      h += '<p class="head">' + esc(c.head || c.summary) + "</p>";
      if (c.facts && c.facts.length) h += '<div class="mute">시험: ' + c.facts.slice(0, 4).map(esc).join(" · ") + "</div>";
      var val = (c.rows || []).filter(function (r) { return r[0] === "수치"; }).slice(0, 3).map(function (r) { return esc(r[2]); });
      if (val.length) h += '<div class="mute">나온 결과: ' + val.join(" / ") + "</div>";
      if (c.notes && c.notes.length) h += '<ul class="notes">' + c.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>";
    }
    if (c.reads && c.reads.length) h += '<div class="reads"><b>이 시험, 이렇게 읽어요</b><ul class="notes">' + c.reads.map(function (r) { return "<li><b>" + esc(r.title) + ":</b> " + esc(r.text) + srcLinks(r.src, r.src2) + "</li>"; }).join("") + "</ul></div>";
    if (c.levels && c.levels.ing) {
      var am = (c.ing || []).map(function (i) { return p.ingredients[i]; }).filter(function (x) { return x && x.amount; });
      h += '<div class="mute">' + (am.length ? "표시 함량: " + am.map(function (x) { return esc(x.n) + " " + esc(x.amount); }).join(", ") : "이 제품은 함량이 표기되지 않았고, 이 문구의 시험도 판매 페이지에 없어요.") + "</div>";
      h += '<div class="mute" style="margin-top:6px">출처: ' + (c.levels.sources || []).map(function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.title) + "</a>"; }).join(" · ") + "</div>";
    }
    if (c.group !== "nojudge") h += '<div class="mute small">본 것: ' + esc(c.seen || "판매 페이지") + (c.pos ? " (이미지 " + c.pos + "번)" : "") + " · 못 본 것: " + esc(c.unseen || "시험 보고서 원문") + " · " + p.analyzedAt + " 확인</div>";
    
    return h;
  }

  var filterLab = null, filterPid = null, expanded = {};

  function product(pid, cid) {
    var p = prod(pid); if (!p) return notFound();
    if (filterPid !== pid) { filterLab = null; filterPid = pid; }
    var sel = cid ? p.claims.filter(function (c) { return c.cid === cid; })[0] : null;
    var eff = p.claims.filter(function (c) { return c.group !== "na" && c.group !== "nojudge"; });
    var cnt = { ok: 0, warn: 0, un: 0 };
    eff.forEach(function (c) { cnt[effective(p, c).l]++; });
    var n = Math.max(1, eff.length);
    function pct(l) { return Math.round(cnt[l] / n * 100); }
    var bar = '<div class="sbar" role="img" aria-label="근거 있음 ' + pct("ok") + '%, 주의 필요 ' + pct("warn") + '%, 확인 불가 ' + pct("un") + '%">' + ["ok", "warn", "un"].map(function (l) { return cnt[l] ? '<i class="seg ' + l + '" style="width:' + (cnt[l] / n * 100) + '%"></i>' : ""; }).join("") + "</div>";
    var chips = ["ok", "warn", "un"].filter(function (l) { return cnt[l] > 0; }).map(function (l) {
      return '<button type="button" class="sumchip" data-l="' + l + '" aria-pressed="' + (filterLab === l) + '"><span class="lab ' + l + '">' + LAB[l] + '</span> <b>' + cnt[l] + '개</b> <span class="pct">' + pct(l) + "%</span></button>";
    }).join("");
    // 평가하는 말 대신 제품마다 다른 개수를 그대로 말한다 (2026-12-14)
    var said = [];
    if (cnt.ok) said.push([cnt.ok, "근거가 확인됐"]);
    if (cnt.warn) said.push([cnt.warn, "살펴볼 점이 있"]);
    var head = said.map(function (s, i) { return s[0] + "개는 " + s[1] + (i < said.length - 1 ? "고" : "어요"); }).join(",\n");
    var glance = !eff.length ? "판단할 효능 문구가 없어요."
      : "효능 문구 " + eff.length + "개 중 " + (said.length ? head + "." + (cnt.un ? (said.length === 1 ? "\n" : " ") + cnt.un + "개는 확인하지 못했어요." : "") : cnt.un + "개는 확인하지 못했어요.");
    var seenHead = {}, watch = p.claims.filter(function (c) { if (c.group === "nojudge" || effective(p, c).l !== "warn" || seenHead[c.head]) return false; seenHead[c.head] = 1; return true; }).slice(0, 2);
    var summary = '<div class="summary"><div class="glance">' + esc(glance) + '</div>' + bar + '<div class="sumrow">' + chips + "</div>" + (watch.length ? '<div class="watch"><b>눈여겨볼 문구</b>' + watch.map(function (c) { return '<a href="#claim-' + p.id + "-" + c.cid + '">"' + esc(c.quote.length > 40 ? c.quote.slice(0, 40) + "…" : c.quote) + '" <span class="mute">' + esc(c.head || "") + "</span></a>"; }).join("") + "</div>" : "") + "</div>";
    var list = GROUPS.map(function (g) {
      var cs = p.claims.filter(function (c) { return c.group === g[0] && (!filterLab || effective(p, c).l === filterLab); }); if (!cs.length) return "";
      var key = pid + g[0], selIn = sel && cs.some(function (c) { return c.cid === sel.cid; }), open = !!expanded[key] || selIn, lim = cs.length > 6 && !open ? 5 : cs.length;
      var more = cs.length > 6 ? '<button type="button" class="more" data-k="' + key + '">' + (lim < cs.length ? "나머지 " + (cs.length - lim) + "개 보기 ▾" : "접기 ▴") + "</button>" : "";
      return '<div class="grp">' + g[1] + ' <span class="mute">(' + cs.length + ")</span></div>" + cs.slice(0, lim).map(function (c) {
        var ef = effective(p, c), sub = ef.l === "warn" ? (c.head || "") : (c.facts && c.facts.length ? c.facts.slice(0, 2).join(" · ") : "");
        return '<a class="item' + (sel && sel.cid === c.cid ? " sel" : "") + '" href="#claim-' + p.id + "-" + c.cid + '"><div class="row"><span>"' + esc(c.quote) + '"</span>' + lab(ef.l, ef.text) + "</div>" + (sub ? '<div class="mute">' + esc(sub) + "</div>" : "") + "</a>";
      }).join("") + more;
    }).join("") || '<div class="box mute">해당하는 문구가 없어요.</div>';
    var corr = p.corrections.length ? '<div class="grp">고친 기록</div>' + p.corrections.map(function (x) { return '<div class="mute" style="margin:4px 0">' + x.date + ' "' + esc(x.quote) + '" ' + esc(x.from) + " → " + esc(x.to) + "</div>"; }).join("") : "";
    var keepY = window.__lastProd === pid && window.innerWidth > 900 ? window.scrollY : null, oldList = document.querySelector(".list"), keepL = oldList && keepY !== null ? oldList.scrollTop : 0;
    window.__lastProd = pid;
    app.innerHTML = '<div class="phead"><h1>' + esc(p.name) + '</h1><div class="mute"><span class="brand">' + esc(p.brand) + '</span><span class="date">' + p.analyzedAt + ' 분석</span></div>' + (["estra", "laroche", "iope", "anua"].indexOf(p.id) >= 0 ? '<div class="mute">이 제품은 아직 사람이 판매 페이지 원문과 대조하지 않은 결과예요.</div>' : "") + summary + "</div>" +
      '<div class="pgrid' + (sel ? " has-detail" : "") + '">' +
      '<div class="side">' + (p.ingredients.length ? '<a class="btn ingbtn" href="#ingredients-' + p.id + '"><span class="b">전성분 ' + p.ingredients.length + '개 보기 →</span></a>' : '<div class="mute">전성분은 아직 확인하지 못했어요.</div>') +
      '<div class="mute" style="margin-top:12px">AI가 읽고 정리한 결과라 틀릴 수 있어요.</div></div>' +
      '<div class="list">' + list + corr + "</div>" +
      '<div class="detail" id="detail">' + (sel ? claimDetail(p, sel) : '<div class="box mute">문구를 누르면 자세히 볼 수 있어요.</div>') + "</div></div>" + foot();
    if (keepY !== null) { var nl = document.querySelector(".list"); if (nl) nl.scrollTop = keepL; window.scrollTo(0, keepY); }
    Array.prototype.forEach.call(document.querySelectorAll(".more"), function (b) { b.onclick = function () { var k = b.getAttribute("data-k"); expanded[k] = !expanded[k]; product(pid, cid); }; });
    Array.prototype.forEach.call(document.querySelectorAll(".sumchip"), function (b) { b.onclick = function () { var l = b.getAttribute("data-l"); filterLab = filterLab === l ? null : l; product(pid, cid); if (filterLab) { var g = document.querySelector(".pgrid"); if (g) g.scrollIntoView({ behavior: "smooth", block: "start" }); } }; });
  }

  function ingredients(pid) {
    var p = prod(pid); if (!p) return notFound();
    function names(x) { return [x.n].concat(x.aka || []).map(function (t) { return t.replace(/\s/g, ""); }).filter(function (t) { return t.length >= 3; }); }
    function claimsOf(x, i) { var ns = names(x); return p.claims.filter(function (c) { var q = c.quote.replace(/\s/g, ""); return (c.ing && c.ing.indexOf(i) >= 0) || ns.some(function (t) { return q.indexOf(t) >= 0; }); }); }
    var amt = p.ingredients.filter(function (x) { return x.amount; }).length;
    var rows = p.ingredients.map(function (x, i) {
      var cl = claimsOf(x, i);
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(x.n) + (x.gloss ? '<div class="mute">' + esc(x.gloss.text) + " " + x.gloss.sources.map(function (g) { return '<a href="' + esc(g.url) + '" target="_blank" rel="noopener">출처</a>'; }).join(" ") + "</div>" : "") + "</td><td>" + (x.amount ? esc(x.amount) : "") + "</td><td>" + cl.map(function (c) { return '<a href="#claim-' + p.id + "-" + c.cid + '">"' + esc(c.quote.length > 22 ? c.quote.slice(0, 22) + "…" : c.quote) + '"</a>'; }).join("<br>") + "</td></tr>";
    }).join("");
    app.innerHTML = '<div class="phead"><a href="#product-' + p.id + '" class="mute">← ' + esc(p.name) + '</a><h1 style="margin-top:6px">전성분 ' + p.ingredients.length + '개</h1><div class="mute">판매 페이지에 함량이 적힌 성분은 ' + amt + '개예요. 광고 문구에 나온 성분은 문구를 함께 보여 드려요.</div></div>' +
      (function () { var t = (D.guide || []).filter(function (x) { return x.id === "ing_order" || x.id === "ppm"; }); return t.length ? '<ul class="notes">' + t.map(function (x) { return "<li><b>" + esc(x.title) + ":</b> " + esc(x.text) + srcLinks(x.src, x.src2) + "</li>"; }).join("") + "</ul>" : ""; })() + '<div class="tw"><table><tr><th>순서</th><th>성분</th><th>적힌 함량</th><th>나온 광고 문구</th></tr>' + rows + "</table></div>" + foot();
  }

  function report(pid, cid) {
    var p = prod(pid); if (!p) return notFound();
    var c = cid ? p.claims.filter(function (x) { return x.cid === cid; })[0] : null;
    var sel = c ? '<div class="fill"><div class="mute">신고하는 문구 · 현재 표시: ' + esc(effective(p, c).text) + '</div><b>"' + esc(c.quote) + '"</b> · ' + esc(p.name) + "</div>"
      : '<div class="fill"><div class="mute">신고하는 제품</div><b>' + esc(p.name) + '</b><label for="cid">문구</label><select id="cid">' + p.claims.map(function (x) { return '<option value="' + x.cid + '">' + esc(x.quote) + "</option>"; }).join("") + "</select></div>";
    app.innerHTML = '<a href="' + (c ? "#claim-" + p.id + "-" + c.cid : "#product-" + p.id) + '" class="mute">← 돌아가기</a><div class="pgrid" style="grid-template-columns:minmax(0,1fr) 320px;margin-top:12px"><form id="f"><h1 style="font-size:22px">틀린 곳 알려 주기</h1>' + sel +
      '<select id="who" hidden><option>소비자</option></select><select id="kind" hidden><option>기타</option></select>' +
      '<label for="text">무엇이 틀렸나요</label><textarea id="text" required></textarea><label for="ev">근거 링크 (있으면)</label><input id="ev" placeholder="https://">' +
      '<label for="ct">연락처 (선택, 공개 안 해요)</label><input id="ct"><div style="margin-top:14px"><button class="btn" type="submit">신고 보내기</button></div></form>' +
      '<div><div class="box"><b>접수하면</b><div class="mute">근거가 있으면 이 문구를 "다시 보는 중"으로 바꾸고 확인해요. 근거가 없으면 기록만 남겨요.</div></div></div></div>' + foot();
    document.getElementById("f").onsubmit = function (e) {
      e.preventDefault();
      var t = document.getElementById("text").value.trim(); if (!t) return;
      var no = "R-" + String(Math.floor(1000 + Math.random() * 9000));
      var r = { no: no, pid: p.id, cid: c ? c.cid : document.getElementById("cid").value, who: document.getElementById("who").value, kind: document.getElementById("kind").value, text: t, evidence: document.getElementById("ev").value.trim(), at: new Date().toISOString().slice(0, 10) };
      var all = reports(); all.push(r); store("pb_reports", all);
      location.hash = "status-" + no;
    };
  }

  function status(no) {
    var all = reports(), r = no ? all.filter(function (x) { return x.no === no; })[0] : null;
    var h = '<h1 style="font-size:22px">신고 처리 현황</h1><div class="search"><input id="no" placeholder="접수 번호 (예: R-0042)" value="' + esc(no || "") + '"><button class="btn" id="go">조회</button></div>';
    var sample = { no: "R-0042", at: "2026-12-03", state: "처리 완료", steps: "접수 12-03 → 재확인 12-04 → 반영 12-05", result: "새로 제출된 시험 정보를 반영해 표시를 바꿨습니다." };
    if (no && no === "R-0042") r = sample;
    if (r && r.state) h += '<div class="fill"><div class="b">' + r.no + " · " + r.state + '</div><div class="mute">' + r.steps + '</div><div class="mute">결과: ' + r.result + "</div></div>";
    else if (r) h += '<div class="fill"><div class="b">' + r.no + " · " + (r.evidence ? "재확인 중" : "접수됨 (기록만 남김)") + '</div><div class="mute">접수 ' + r.at + ' · 문구 "' + esc(prod(r.pid).claims.filter(function (c) { return c.cid === r.cid; })[0].quote) + '"</div><div class="mute">' + (r.evidence ? "근거가 첨부되어 해당 문구를 확인 불가(재확인 중)으로 표시했습니다." : "근거가 첨부되지 않아 표시는 그대로 두었습니다.") + "</div><div class=\"mute\">알림은 가지 않으니 이 접수 번호를 저장해 두세요.</div></div>";
    else if (no) h += '<div class="box mute">해당 접수 번호를 찾지 못했습니다. (시연: 이 브라우저에서 접수한 번호 또는 R-0042)</div>';
    h += '<div class="grp">공개 정정 이력</div>';
    D.products.forEach(function (p) { p.corrections.forEach(function (x) { h += '<div class="mute" style="margin:4px 0">' + x.date + " · " + esc(p.name) + ' "' + esc(x.quote) + '" ' + esc(x.from) + " → " + esc(x.to) + " · " + esc(x.why) + "</div>"; }); });
    h += '<div class="mute" style="margin-top:8px">신고자의 정보는 공개하지 않습니다.</div>';
    h += '<div style="margin-top:20px"><button class="btn sub" id="reset">시연 데이터 지우기 (이 브라우저의 신고·요청)</button></div>' + foot();
    app.innerHTML = h;
    document.getElementById("go").onclick = function () { var v = document.getElementById("no").value.trim(); location.hash = v ? "status-" + v : "status"; };
    document.getElementById("reset").onclick = function () { store("pb_reports", []); store("pb_requests", []); toast("지웠습니다."); status(null); };
  }

  function request() {
    app.innerHTML = '<div style="max-width:640px"><h1 style="font-size:22px">분석할 제품 알려 주기</h1><form id="f"><label for="u">상세페이지 주소</label><input id="u" placeholder="https://" required><label for="m">메모 (선택)</label><textarea id="m" placeholder="궁금한 문구가 있다면"></textarea><div style="margin-top:12px"><button class="btn" type="submit">요청 보내기</button></div></form><div class="mute" style="margin-top:12px">요청한 제품이 모두 분석되지는 않아요. 알림은 가지 않으니 나중에 홈에서 찾아 주세요.</div><div id="res"></div></div>' + foot();
    document.getElementById("f").onsubmit = function (e) {
      e.preventDefault();
      var u = document.getElementById("u").value.trim(), res = document.getElementById("res");
      if (!/^https?:\/\//i.test(u)) { res.innerHTML = '<div class="fill" style="margin-top:12px">주소는 http:// 또는 https://로 시작해야 합니다.</div>'; return; }
      var hit = D.products.filter(function (p) { return u.toLowerCase().indexOf(p.id) >= 0; })[0];
      if (hit) { res.innerHTML = '<div class="fill" style="margin-top:12px">이미 분석된 제품입니다. <a href="#product-' + hit.id + '">' + esc(hit.name) + " 결과 보기</a></div>"; return; }
      var all = requests(); var no = "Q-" + Math.floor(1000 + Math.random() * 9000); all.push({ no: no, u: u, m: document.getElementById("m").value, at: new Date().toISOString().slice(0, 10) }); store("pb_requests", all);
      res.innerHTML = '<div class="fill" style="margin-top:12px"><b>요청을 접수했습니다 (' + no + ')</b><div class="mute">시연용이라 실제로 전송되지는 않았습니다. 실제 서비스에서는 알림이 가지 않으니 홈에서 다시 검색해 주세요.</div></div>';
    };
  }

  function method() {
    app.innerHTML = '<div class="doc" style="max-width:660px"><h1>Peelback은 이런 곳이에요</h1>' +
      '<p>화장품 광고 문구를 하나씩 읽고, 판매 페이지에 적힌 시험 표기와 공개 논문으로 근거가 얼마나 확인되는지 알려 드려요. 제품 점수나 순위는 매기지 않아요. 광고가 법에 맞는지도 가리지 않아요.</p>' +
      '<h2>이렇게 써 보세요</h2><ol class="notes"><li>제품을 골라요.</li><li>맨 위 요약에서 근거 있음, 주의 필요, 확인 불가가 각각 몇 개인지 봐요.</li><li>궁금한 문구를 눌러 이유를 읽어요.</li><li>"주의 필요" 문구는 구매 전에 판매자에게 물어볼 거리로 써 보세요.</li></ol>' +
      '<h2>표시는 이렇게 정해요</h2><div class="tw"><table>' +
      '<tr><td>' + lab("ok") + '</td><td>문구와 같은 내용의 시험이 판매 페이지에 있고, 수치와 범위가 맞아요. 인원이나 기간 같은 아쉬운 점은 문구 아래에 적어요.</td></tr>' +
      '<tr><td>' + lab("warn") + '</td><td>다음 중 하나예요.<br>· 광고가 말하는 비교 대상이나 기간이 시험과 달라요.<br>· 시험은 있는데 몇 명이 얼마나 했는지 안 적혀 있어요.<br>· 성분 연구나 인용 논문만 있고 이 제품의 시험은 아니에요.<br>· 숫자가 공개 기록과 달라요.</td></tr>' +
      '<tr><td>' + lab("un") + '</td><td>판매 페이지에 시험이 없거나, 글자를 읽지 못했거나, 두 번 분석한 결과가 엇갈려서 판단하지 않았어요. 근거가 없다는 뜻은 아니에요.</td></tr>' +
      '<tr><td>' + lab("na") + '</td><td>판매량, 가격, 후기처럼 효능을 말하지 않는 문구예요.</td></tr></table></div>' +
      '<h2>쓰는 자료</h2><ul class="notes"><li>판매 페이지에 적힌 시험 표기 (주된 자료)</li><li>공개 논문 (지금은 일부 성분만)</li><li>공개 특허 기록</li></ul>' +
      '<h2>알아 두세요</h2><p class="mute">AI가 페이지를 읽고 정리해서 틀릴 수 있어요. 시험 보고서 원문은 판매 페이지에 없어서 확인하지 못해요. 지금은 시험 운영 중이라 오류 신고를 받는 창구가 아직 없어요.</p></div>' + foot();
  }

  function legal(kind) {
    var T = {
      terms: ["이용약관 (초안)", [
        ["제1조 (목적)", "이 약관은 [운영자명](이하 \"운영자\")이 제공하는 Peelback의 이용 조건과 운영자·이용자의 권리와 책임을 정한다."],
        ["제2조 (서비스의 성격)", "서비스는 공개된 광고 문구를 공개된 시험 표기·공식 기록과 대조해 확인되는 근거의 범위를 보여 준다. 광고의 적법·위법이나 허위·과장 여부를 판단하지 않으며, 제품의 품질·효과·안전을 보증하거나 평가하지 않고 점수·순위·비교를 제공하지 않는다. 의학적 진단·치료·상담을 대신하지 않는다."],
        ["제3조 (AI 분석과 그 한계)", "분석은 AI가 자동으로 읽고 정리한 것이다. 같은 판본을 두 번 분석해 일치한 문구에만 판정을 공개하며 일치하지 않으면 보류한다. 오류가 있을 수 있고, 시험 성적서 원문 등은 확인하지 못할 수 있어 \"확인하지 못한 것\"으로 표시한다. 모든 표시에는 확인일을 적는다."],
        ["제4조 (오류 신고와 정정)", "누구든 오류를 신고할 수 있다. 근거가 첨부된 신고는 접수 즉시 해당 문구를 \"확인 불가(재확인 중)\"으로 표시하고 다시 확인한다. 근거가 없으면 표시를 바꾸지 않고 기록한다. 정정은 날짜·문구·변경 전후·사유를 공개 이력에 남기며 신고자의 정보는 공개하지 않는다."],
        ["제5조 (이용자의 의무)", "허위 사실이나 근거 없는 내용으로 신고를 반복해 운영을 방해하거나, 표시를 왜곡·편집해 서비스가 말하지 않은 내용을 퍼뜨리거나, 자동화 수단으로 과도한 요청을 보내거나, 타인의 정보나 권리를 침해하는 내용을 적지 않는다."],
        ["제6조 (제품 분석 요청)", "운영자는 요청한 제품을 모두 분석할 의무가 없으며 분석 여부와 시기를 정한다. 요청에 대한 알림은 제공하지 않는다."],
        ["제7조 (저작권과 인용)", "분석 결과의 권리는 운영자에게 있다. 출처(Peelback)와 확인일을 밝히고 내용을 바꾸지 않는 범위에서 인용할 수 있다. 서비스는 판매 페이지 문구를 분석에 필요한 짧은 범위로 인용하며 이미지나 리뷰 원문은 저장·게시하지 않는다."],
        ["제8조 (책임의 제한)", "서비스는 참고 정보이며 구매·사용 결정의 책임은 이용자에게 있다. 운영자는 고의 또는 중대한 과실이 있는 경우를 제외하고 간접 손해에 책임지지 않는다. 통제할 수 없는 사유로 인한 중단에도 책임지지 않는다."],
        ["제9조~제11조", "서비스의 변경·중단, 약관의 변경(사전 안내), 준거법(대한민국 법)과 분쟁 관할은 초안 문서에 따른다."]
      ]],
      privacy: ["개인정보 처리방침 (초안)", [
        ["기본 방침", "운영자는 회원가입과 이메일 알림을 제공하지 않으며 가능한 한 개인정보를 수집하지 않는다."],
        ["1. 처리하는 항목과 목적", "오류 신고: 신고자 구분, 신고 내용·근거 링크, 연락 수단(선택) — 신고 확인과 처리. 제품 분석 요청: 제품 주소와 메모 — 분석 대상 선정. 접속 기록: 접속 일시, IP, 브라우저 정보 — 호스팅 서비스가 자동 기록, 안정과 오남용 방지. 이름·주민등록번호·결제·위치 정보는 수집하지 않는다. 쿠키·방문 통계·광고 도구는 사용하지 않는다 [확정 필요]."],
        ["2. 보유 기간", "신고 내용과 연락 수단: 처리 종료 후 1년 [확정 필요]. 제품 분석 요청: 분석 여부 결정 후 6개월 [확정 필요]. 접속 기록: 호스팅 서비스 설정에 따름."],
        ["3. 제3자 제공", "제공하지 않는다. 법령에 근거한 요구가 있는 경우는 예외로 한다."],
        ["4. 위탁과 국외 이전", "호스팅 [서비스명], 신고 폼 [서비스명]이 정보를 저장·처리한다. 서버가 해외에 있으면 국가와 항목을 적는다 [확정 필요]."],
        ["5. 파기", "보유 기간이 끝났거나 목적이 달성된 정보는 복구할 수 없는 방법으로 삭제한다."],
        ["6. 이용자의 권리", "열람, 정정, 삭제, 처리 정지를 요구할 수 있다. 접수 번호와 함께 [문의 이메일]로 요청한다."],
        ["7. 안전성 확보 조치와 책임자", "접근 권한을 운영자로 한정하고 호스팅의 보안 기능을 사용한다. 개인정보 보호책임자: [책임자명, 연락처]."]
      ]]
    }[kind];
    app.innerHTML = '<div class="doc" style="max-width:720px"><h1>' + T[0] + '</h1><div class="fill mute">초안입니다. 외부 법률 검토를 받지 않았으며 법률 자문이 아닙니다. <span class="ph">[ ]</span> 표시는 운영자가 채울 값입니다. 전체 문안은 docs/12 문서에 있습니다.</div>' + T[1].map(function (s) { return "<h2>" + esc(s[0]).replace(/\[(.+?)\]/g, '<span class="ph">[$1]</span>') + "</h2><p class=\"mute\">" + esc(s[1]).replace(/\[(.+?)\]/g, '<span class="ph">[$1]</span>') + "</p>"; }).join("") + "</div>" + foot();
  }

  function guide() {
    var G = D.guide || [], groups = [["test", "시험 결과 읽는 법"], ["ingredient", "성분 읽는 법"], ["label", "표시 읽는 법"]];
    app.innerHTML = '<div class="doc" style="max-width:660px"><h1>광고 읽는 법</h1><div class="mute">화장품 광고를 볼 때 알아 두면 좋은 것들이에요. 출처 링크가 붙어 있어요.</div>' + groups.map(function (g) {
      var cs = G.filter(function (x) { return x.group === g[0]; }); if (!cs.length) return "";
      return "<h2>" + g[1] + '</h2><ul class="notes">' + cs.map(function (x) { return "<li><b>" + esc(x.title) + ":</b> " + esc(x.text) + srcLinks(x.src, x.src2) + "</li>"; }).join("") + "</ul>";
    }).join("") + "</div>" + foot();
  }

  function notFound() { app.innerHTML = '<h1>페이지를 찾을 수 없습니다</h1><p><a href="#home">홈으로</a></p>'; }

  (function () { var d = document.createElement("div"); d.className = "bgphoto"; d.setAttribute("aria-hidden", "true"); d.innerHTML = '<i class="bb b1"></i><i class="bb b2"></i><i class="bb b3"></i><i class="bb b4"></i>'; document.body.insertBefore(d, document.body.firstChild); })();

  function swapDetail(pid, cid) {
    var p = prod(pid), c = p && p.claims.filter(function (x) { return x.cid === cid; })[0], d = document.getElementById("detail"), g = document.querySelector(".pgrid");
    if (!c || !d || !g) return false;
    Array.prototype.forEach.call(document.querySelectorAll(".list .item"), function (a) { a.classList.toggle("sel", a.getAttribute("href") === "#claim-" + pid + "-" + cid); });
    g.classList.add("has-detail");
    d.innerHTML = claimDetail(p, c);
    return true;
  }

  // 설명 글은 문장이 끝나는 곳에서 줄을 바꾼다. 광고 문구 원문과 맨 위 요약(따로 줄을 정함)은 그대로 둔다
  function breakLines(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      var el = t.parentElement, v = t.nodeValue;
      if (!el || el.closest(".glance, h1, h2, .item span, option, textarea") || v.charAt(0) === '"' || !/요\. +\S/.test(v)) return;
      t.nodeValue = v.replace(/요\. +(?=\S)/g, "요.\n"); el.style.whiteSpace = "pre-line";
    });
  }
  new MutationObserver(function () { breakLines(app); }).observe(app, { childList: true, subtree: true });

  function route() {
    var h = (location.hash || "#home").slice(1), parts = h.split("-"), k = parts[0];
    if (/^(report|status|request|terms|privacy)$/.test(k)) { location.replace("#home"); return; }
    document.body.classList.toggle("is-home", k === "home" || h === "");
    var same = (k === "claim" || k === "product") && window.__lastProd === parts[1] && window.innerWidth > 900 && document.querySelector(".pgrid");
    if (!same) window.scrollTo(0, 0);
    if (k !== "claim" && k !== "product") window.__lastProd = null;
    if (k === "home" || h === "") return home();
    if (k === "product") return product(parts[1]);
    if (k === "claim") { if (same && swapDetail(parts[1], parts[2])) return; return product(parts[1], parts[2]); }
    if (k === "ingredients") return ingredients(parts[1]);
    if (k === "ingredient") return ingredients(parts[1]);
    if (k === "report") return report(parts[1], parts[2]);
    if (k === "status") return status(parts.length > 1 ? parts.slice(1).join("-") : null);
    if (k === "request") return request();
    if (k === "method" || k === "about") return method();
    if (k === "guide") return guide();
    if (k === "terms" || k === "privacy") return legal(k);
    notFound();
  }
  window.addEventListener("hashchange", route);
  route();
})();
