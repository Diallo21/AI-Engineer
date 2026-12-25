{
// ---------- data ----------
const CARDS = [null];
TOPICS.forEach((t, i) => { t.n = i + 1; t.ids = t.c.map(([q, a, x]) => CARDS.push({ q, a, x: x || {}, t }) - 1); });
const KEY = 'llm-flash-cards-v1';
let S = { m: {}, w: {}, sv: {}, certified: {}, look: 'dark', last: 1 };   // m: card -> 1 known, 2 review
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const $ = (s, r = document) => r.querySelector(s), main = $('#main');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const known = ids => ids.filter(n => S.m[n] === 1).length;
const secIds = s => TOPICS.filter(t => t.s === s).flatMap(t => t.ids);
const secTopics = s => TOPICS.filter(t => t.s === s);
const mins = v => { const m = v[3].match(/(?:(\d+) h )?(\d+) min/); return (m[1] || 0) * 60 + +m[2]; };
const range = t => `Q${t.ids[0]}–${t.ids[9]}`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bar = (k, n) => `<div class="meta"><span>${k} of ${n} known</span><span>${Math.round(k / n * 100)}%</span></div><div class="bar"><i style="width:${k / n * 100}%"></i></div>`;

// ---------- line art ----------
const net = (cols, w, h) => { let l = '', d = ''; const P = cols.map((n, c) => [...Array(n)].map((_, i) => [14 + c * (w - 28) / (cols.length - 1), h * (i + 1) / (n + 1)]));
  P.forEach((c, i) => { if (P[i + 1]) c.forEach(a => P[i + 1].forEach(b => l += `M${a}L${b}`)); c.forEach(p => d += `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#142434"/>`); });
  return `<path d="${l}" opacity=".5"/>${d}`; };
const ART = [
  net([3, 4, 3], 120, 100),
  '<path d="M10 8v82h102" opacity=".6"/><path d="M16 18c14 46 30 58 52 62s32 2 42 2"/><circle cx="16" cy="18" r="4"/><circle cx="34" cy="57" r="4"/><circle cx="62" cy="79" r="4"/><circle cx="104" cy="82" r="6"/><path d="M104 66V34m-7 9 7-9 7 9M58 26h26M58 36h16" opacity=".6"/>',
  '<path d="M20 12h80a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10H54L36 86V68H20a10 10 0 0 1-10-10V22a10 10 0 0 1 10-10z"/><path d="M26 30h48M26 42h30" opacity=".6"/><path d="M64 36v14"/>',
  '<circle cx="60" cy="50" r="15"/><path d="M53 50h14m-7-7v14"/><path d="M47 42 28 28m45 14 19-14M47 58 28 72m45-14 19 14" opacity=".6"/><rect x="8" y="10" width="20" height="25" rx="3"/><path d="M13 18h10m-10 7h7" opacity=".6"/><ellipse cx="102" cy="15" rx="11" ry="5"/><path d="M91 15v14c0 7 22 7 22 0V15"/><circle cx="18" cy="80" r="11"/><path d="m26 88 7 7"/><path d="m96 68-8 10 8 10m12-20 8 10-8 10"/>',
  '<path d="M14 74a46 46 0 1 1 92 0"/><path d="M60 74 84 42"/><circle cx="60" cy="74" r="6"/><path d="M26 74h-5m9-25-5-4m35-10v-6m30 20 5-4m4 29h-5" opacity=".6"/><path d="M34 92h52"/>',
  '<path d="M60 6 100 20v30c0 22-18 36-40 44C38 86 20 72 20 50V20z"/><path d="M60 17 90 28v23c0 16-13 26-30 33-17-7-30-17-30-33V28z" opacity=".45"/><circle cx="60" cy="44" r="8"/><path d="M60 52v14"/>'
];
const art = s => `<svg viewBox="0 0 122 100" class="ln" aria-hidden="true">${ART[s]}</svg>`;
const I = {
  path: '<path d="M6 25c0-7 18-5 18-12S10 9 10 5"/><circle cx="6" cy="26" r="2.4"/><circle cx="10" cy="4" r="2.4"/>',
  mock: '<circle cx="15" cy="16" r="10"/><path d="M15 10v6l4 3M12 3h6"/>',
  vid: '<rect x="3" y="6" width="24" height="18" rx="4"/><path d="m13 11 6 4-6 4z"/>',
  cert: '<circle cx="15" cy="11" r="9"/><path d="m10 19-2 9 7-4 7 4-2-9M11 11l3 3 5-6"/>',
  home: '<path d="M4 14 15 5l11 9v11H4z"/><path d="M12 25v-7h6v7"/>',
  find: '<circle cx="13" cy="13" r="8"/><path d="m19 19 7 7"/>',
  look: '<circle cx="15" cy="15" r="6"/><path d="M15 3v3m0 18v3M3 15h3m18 0h3M6.500 6.500l2 2m13 13 2 2m0-17-2 2m-13 13-2 2"/>',
  ok: '<path d="m6 16 6 6L24 8"/>', l: '<path d="M19 6 9 15l10 9"/>', r: '<path d="m11 6 10 9-10 9"/>', down: '<path d="m6 11 9 9 9-9"/>'
};
const ic = k => `<svg viewBox="0 0 30 30" class="ln" style="stroke-width:2" aria-hidden="true">${I[k]}</svg>`;
const ring = (k, n) => `<svg class="ring" viewBox="0 0 28 28" role="img" aria-label="${k} of ${n} known" fill="none" stroke-width="3"><circle cx="14" cy="14" r="11" stroke="var(--line)"/><circle cx="14" cy="14" r="11" stroke="var(--gold)" stroke-dasharray="${k / n * 69.1} 70"/></svg>`;

// Hero picture: attention arcs from the last word back to the others
const hero = () => {
  const w = [['The', 40, .15], ['model', 118, .55], ['predicts', 218, .9], ['the', 308, .25], ['next', 378, .75], ['token', 468, 0]];
  return `<svg viewBox="0 0 520 330" class="ln" role="img" aria-label="Attention arcs linking the word token to every earlier word in the sentence: The model predicts the next token">
  ${w.slice(0, 5).map(([, x, v]) => `<path d="M468 236C468 ${236 - (468 - x) * .54},${x} ${236 - (468 - x) * .54},${x} 236" stroke-width="${1 + v * 5}" opacity="${.3 + v * .7}"/>`).join('')}
  <g stroke="none" fill="currentColor" font-family="Inter,sans-serif" font-size="14" text-anchor="middle"><text x="254" y="34">Thicker arc = more attention</text></g>
  ${w.map(([t, x], i) => `<rect x="${x - t.length * 5.500 - 11}" y="242" width="${t.length * 11 + 22}" height="42" rx="12" ${i == 5 ? 'fill="var(--gold)"' : 'fill="var(--panel)"'}/><text x="${x}" y="269" text-anchor="middle" stroke="none" font-family="Inter,sans-serif" font-weight="600" font-size="16" fill="${i == 5 ? '#131f2c' : 'var(--ink)'}">${t}</text>`).join('')}
  <path d="M16 306h488" opacity=".35"/></svg>`;
};

// ---------- answers ----------
const FIG = {
  attn: '<div class="fx">Attention(Q, K, V) = softmax<span style="font-size:1.6em;vertical-align:middle">(</span><span class="fr"><b>QKᵀ</b><b>√dₖ</b></span><span style="font-size:1.6em;vertical-align:middle">)</span>V</div>',
  arch: '<table class="cmp"><thead><tr><th>Model</th><th>Architecture</th><th>Main use</th><th>Pre-training objective</th></tr></thead><tbody><tr><td><b>GPT</b></td><td>Decoder-only</td><td>Text generation: chat, writing</td><td>Next-token prediction</td></tr><tr><td><b>BERT</b></td><td>Encoder-only</td><td>Text understanding: classification</td><td>Masked language modeling</td></tr><tr><td><b>T5</b></td><td>Encoder-decoder</td><td>Text-to-text: translate, summarize</td><td>Span corruption</td></tr><tr><td><b>Llama</b></td><td>Decoder-only</td><td>General purpose, open weights: chat, coding</td><td>Next-token prediction</td></tr></tbody></table>',
  temp: `<div class="tmp" role="img" aria-label="Low temperature concentrates probability on one token. High temperature spreads it out."><div><div>${[92, 14, 7, 3].map(h => `<i style="height:${h}%"></i>`).join('')}</div>Low T: one clear favorite</div><div><div>${[52, 42, 34, 27].map(h => `<i style="height:${h}%"></i>`).join('')}</div>High T: more even odds</div></div>`,
  quant: `<div class="qz" role="img" aria-label="Bits per weight: 32, 8 and 4">${[['32-bit', 100], ['8-bit', 25], ['4-bit', 12.500]].map(([l, w]) => `<div>${l}<i style="width:${w}%"></i></div>`).join('')}</div>`
};
const note = (label, text, src) => {
  const links = (src || []).filter(x => {
    try { return new URL(x.u).protocol === 'https:'; } catch { return false; }
  });
  return `<details class="note"><summary>${label}</summary><p>${esc(text)}</p>${links.length ? `<ul class="note-src">${links.map(x => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a></li>`).join('')}</ul>` : ''}</details>`;
};
const answer = c => (c.x.flow ? `<ol class="flow">${c.x.flow.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>` : '') + (c.x.fig ? FIG[c.x.fig] : '')
  + (c.a.length ? `<ul>${c.a.map(l => `<li>${md(l)}</li>`).join('')}</ul>` : '')
  + (c.x.d ? note('Go deeper (added for interviews)', c.x.d, c.x.src) : '') + (c.x.f ? note('Changed from your notebook', c.x.f) : '')
  + (c.x.r ? `<p class="rel">Related: ${c.x.r.map(n => `<a href="#card-${n}">Q${n}</a>`).join(' ')}</p>` : '');
const item = (n, open, hl) => { const c = CARDS[n]; let q = esc(c.q); if (hl) q = q.replace(new RegExp(`(${esc(hl).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![^&]*;)`, 'ig'), '<mark>$1</mark>');
  return `<details class="it" ${open ? 'open' : ''}><summary><small>Q${n}</small><span>${q}</span>${S.m[n] === 1 ? ic('ok') : ic('down')}</summary><div class="ans">${answer(c)}</div></details>`; };

// ---------- videos ----------
const video = v => { const [id, title, by, len, lvl, ts, why] = v, u = `https://www.youtube.com/watch?v=${id}`;
  return `<article class="vid"><a class="cover" href="${u}" target="_blank" rel="noopener" aria-label="Watch ${esc(title)} on YouTube">${art(TOPICS[ts[0] - 1].s)}<b><svg viewBox="0 0 20 20"><path d="M3 1v18l15-9z"/></svg></b><span>${len}</span></a>
  <div class="vb"><div class="lab">${lvl}</div><h3><a href="${u}" target="_blank" rel="noopener">${esc(title)}</a></h3><p><b>${esc(by)}</b><br>${esc(why)}</p><div class="cov">Study with: ${ts.map(n => `<a href="#topic-${n}">${range(TOPICS[n - 1])}</a>`).join('')}</div>
  <div class="row"><button class="tog" data-v="w" data-id="${id}" aria-pressed="${!!S.w[id]}">Watched</button><button class="tog" data-v="sv" data-id="${id}" aria-pressed="${!!S.sv[id]}">Save for later</button></div></div></article>`; };

// ---------- navigation ----------
let view = 'home', cur = 1;
const nav = () => { const sec = view === 'topic' ? TOPICS[cur - 1].s : -1;
  const link = (h, icon, t) => `<a class="tab ${view === h ? 'cur' : ''}" href="#${h}" ${view === h ? 'aria-current="page"' : ''}>${ic(icon)}<span>${t}</span></a>`;
  $('#side').innerHTML = `<a class="brand" href="#home"><svg viewBox="0 0 34 34" class="ln"><rect x="3" y="8" width="20" height="23" rx="4"/><path d="M10 8V6a3 3 0 0 1 3-3h15a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3h-5M8 16h10M8 22h6"/></svg>AI Engineering Guide</a>${link('home', 'home', 'Home')}${link('find', 'find', 'Search all cards')}<hr>`
  + SECTIONS.map((s, i) => { const ids = secIds(i); return `<a class="tab ${sec === i ? 'cur' : ''}" href="#${s.id}">${art(i)}<span>${s.name}</span>${ring(known(ids), ids.length)}</a>` + (sec === i && secTopics(i).length > 1 ? `<div class="subs">${secTopics(i).map(t => `<a href="#topic-${t.n}" class="${t.n === cur ? 'cur' : ''}">${t.t}</a>`).join('')}</div>` : ''); }).join('')
  + `<hr>${link('videos', 'vid', 'Video Library')}${link('certifications', 'cert', 'Certifications')}${link('path', 'path', 'Study Path')}${link('mock', 'mock', 'Mock Interview')}<button class="tab" id="look" style="text-align:left">${ic('look')}<span>${S.look === 'dark' ? 'Switch to light' : 'Switch to navy'}</span></button>`; };
const menu = o => { document.body.classList.toggle('open', o); $('#menu').setAttribute('aria-expanded', o); };

// ---------- pages ----------
const CERTIFICATIONS = [
  ['GitHub', 'GH-600', 'GitHub Certified: Agentic AI Developer', 'Deploy and manage AI agents in software development workflows on GitHub.', 'https://learn.microsoft.com/en-us/credentials/certifications/agentic-ai-developer/?practice-assessment-type=certification'],
  ['Microsoft', 'AI-103', 'Microsoft Certified: Azure AI Apps and Agents Developer Associate', 'Build and deploy AI applications and agents on Azure.', 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/?practice-assessment-type=certification'],
  ['Microsoft', 'AI-901', 'Microsoft Certified: Azure AI Fundamentals', 'Explore machine learning, generative AI and Azure AI services.', 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/'],
  ['Microsoft', 'AI-300', 'Microsoft Certified: Machine Learning Operations Engineer Associate', 'Automate training, deployment and monitoring for machine learning and generative AI systems.', 'https://learn.microsoft.com/en-us/credentials/certifications/operationalizing-machine-learning-and-generative-ai-solutions/?practice-assessment-type=certification'],
  ['Microsoft', 'AI-500', 'Microsoft Certified: Multi-Agent AI Solutions Expert', 'Design and orchestrate solutions that coordinate multiple AI agents.', 'https://learn.microsoft.com/en-us/credentials/certifications/multi-agent-ai-solutions-expert/'],
  ['LangChain Academy', 'LCAE', 'LangChain Certified Agent Engineer', 'Build, evaluate and deploy agents across the agent development lifecycle.', 'https://academy.langchain.com/pages/certifications-lcae'],
  ['EC-Council', 'CRAGE', 'Certified Responsible AI Governance & Ethics', 'Manage AI risk, governance and ethical decisions throughout the AI lifecycle.', 'https://www.eccouncil.org/ai-courses/certified-responsible-ai-governance-ethics-crage-north-america/'],
  ['EC-Council', 'COASP', 'Certified Offensive AI Security Professional', 'Explore security risks and safeguards for language models and AI agents.', 'https://www.eccouncil.org/ai-courses/certified-offensive-ai-security-professional-coasp-north-america/']
];
const foot = '<footer>Progress is saved in this browser only. Answers come from your notebook pages, with corrections and additions marked on the card.</footer>';
const pages = {
  home() { const k = known(Object.keys(S.m).map(Number)), started = Object.keys(S.m).length;
    main.innerHTML = `<section class="hero"><div><h1>Master LLMs With <em>Confidence.</em></h1><p>190 interview questions in 19 short topics. Flip a card, mark what you know, and let the hard ones come back.</p><div class="row"><a class="btn on" href="#topic-${S.last}">${started ? 'Continue: ' + TOPICS[S.last - 1].t : 'Start with the fundamentals'}</a><a class="btn" href="#security">Go to Security</a></div></div>${hero()}</section>
    <section><h2>${started ? `${k} of 190 cards known` : 'Pick a section'}</h2><div class="secs">${SECTIONS.map((s, i) => `<a class="sec" href="#${s.id}">${art(i)}<h3>${s.name}</h3><p>${s.blurb}</p>${bar(known(secIds(i)), secIds(i).length)}</a>`).join('')}</div></section>
    <section class="duo"><a href="#path"><h3>Study Path</h3><p>Watch one video, flip ten cards, retry the ones you missed.</p></a><a href="#mock"><h3>Mock Interview</h3><p>Random questions with a timer. Answer out loud, then check yourself.</p></a><a href="#videos"><h3>Video Library</h3><p>${VIDEOS.length} lessons from Karpathy, 3Blue1Brown, Stanford and others.</p></a><a href="#certifications"><h3>Certifications</h3><p>Explore ${CERTIFICATIONS.length} credentials in AI engineering, governance and security.</p></a></section>${foot}`; },

  certifications() {
    main.innerHTML = `<section class="head"><h1>Certifications</h1><p class="mute">Open a certification in a new tab or mark a badge you’ve earned. Your selections are saved in this browser only.</p></section>
      <section class="certs">${CERTIFICATIONS.map(([provider, code, title, description, url]) => `<article class="sec cert">
        <div class="row lab">${ic('cert')}${esc(provider)}<span>${esc(code)}</span></div>
        <h2>${esc(title)}</h2><p>${esc(description)}</p>
        <div class="cert-actions">
          <a class="lnk" href="${esc(url)}" target="_blank" rel="noopener" aria-label="View certification: ${esc(title)} in a new tab">View certification ↗</a>
          <button class="tog" data-v="certified" data-id="${code}" aria-label="Toggle certification: ${esc(title)}" aria-pressed="${!!S.certified[code]}"><span>Mark as certified</span><span>✓ Certified</span></button>
        </div>
      </article>`).join('')}</section>`;
  },

  topic(at) { const t = TOPICS[cur - 1]; S.last = cur; save(); D = { ids: t.ids, q: [...t.ids], i: 0, back: false, browse: D?.browse && !at, res: {} }; if (at) D.i = t.ids.indexOf(at);
    const vs = VIDEOS.filter(v => v[5].includes(cur));
    main.innerHTML = `<section class="head"><div class="lab">${SECTIONS[t.s].name}, ${range(t)}</div><h1>${t.t}</h1>${secTopics(t.s).length > 1 ? `<div class="chips">${secTopics(t.s).map(x => `<a class="chip ${x === t ? 'cur' : ''}" href="#topic-${x.n}">${x.t}</a>`).join('')}</div>` : ''}
    <div class="tools"><div class="seg"><button data-mode="0">Flash cards</button><button data-mode="1">Read as a list</button></div><button class="lnk" id="shuf">Shuffle</button></div></section>
    <section id="deck" style="margin-top:22px"></section><section><h2>Watch this topic</h2><div class="vids">${vs.map(video).join('')}</div></section>${foot}`; deck(); const c = $('.chip.cur'); if (c) c.parentNode.scrollLeft = c.offsetLeft - c.parentNode.offsetLeft - 20; },

  find() { main.innerHTML = `<section class="head"><h1>Search all cards</h1><input class="field" id="search" type="search" placeholder="Try LoRA, hallucination or MCP" aria-label="Search questions and answers" autocomplete="off"><p class="mute" id="count" aria-live="polite"></p></section><section class="list" id="hits" style="margin-top:20px"></section>`;
    const run = () => { const s = $('#search').value.trim().toLowerCase(); const hit = c => (c.q + ' ' + c.a.join(' ') + ' ' + (c.x.d || '')).toLowerCase().replace(/\*\*/g, '');
      const ids = CARDS.map((c, n) => n).slice(1).filter(n => !s || hit(CARDS[n]).includes(s)); ids.sort((a, b) => s ? CARDS[b].q.toLowerCase().includes(s) - CARDS[a].q.toLowerCase().includes(s) : 0);
      $('#count').textContent = s ? `${ids.length} ${ids.length === 1 ? 'card matches' : 'cards match'}` : 'All 190 cards'; $('#hits').innerHTML = ids.map(n => item(n, false, s)).join(''); };
    $('#search').oninput = run; run(); },

  videos() { const f = V.f; const list = VIDEOS.filter(v => f === 'all' || (f === 'sv' ? S.sv[v[0]] : f === 'short' ? !v[3].includes('h') && parseInt(v[3]) <= 20 : v[5].some(n => TOPICS[n - 1].s === +f)));
    main.innerHTML = `<section class="head"><h1>Video Library</h1><p class="mute">${VIDEOS.length} lessons matched to your cards. Each one opens on YouTube.</p><div class="chips">${[['all', 'All'], ...SECTIONS.map((s, i) => [String(i), s.name]), ['short', '20 minutes or less'], ['sv', 'Saved']].map(([k, l]) => `<button class="chip ${f === k ? 'cur' : ''}" data-vf="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
    ${list.length ? `<div class="vids">${list.map(video).join('')}</div>` : '<p class="mute">Nothing saved yet. Tap "Save for later" on any video and it will show here.</p>'}</section>${foot}`; },

  path() { const st = t => { const v = VIDEOS.filter(v => v[5].includes(t.n)).sort((a, b) => mins(a) - mins(b)), rated = t.ids.filter(n => S.m[n]).length, miss = t.ids.filter(n => S.m[n] === 2).length; return { v: v.find(x => S.w[x[0]]) || v[0], w: v.some(x => S.w[x[0]]), rated, miss, done: known(t.ids) === 10 }; };
    const all = TOPICS.map(st), now = all.findIndex(s => !s.done);
    main.innerHTML = `<section class="head"><h1>Study Path</h1><p class="mute">Three steps for each topic, in order. ${all.filter(s => s.done).length} of 19 topics complete.</p></section><section style="margin-top:26px"><ol class="path">${TOPICS.map((t, i) => { const s = all[i]; return `<li><div class="dot ${s.done ? 'g' : ''}">${s.done ? ic('ok') : t.n}</div><div class="${i === now ? 'now' : ''}"><h3>${t.t}</h3><div class="steps">
      <a class="${s.w ? 'ok' : ''}" href="https://www.youtube.com/watch?v=${s.v[0]}" target="_blank" rel="noopener" data-watch="${s.v[0]}"><b>${s.w ? 'Watched' : 'Watch, ' + s.v[3]}</b>${esc(s.v[1])}</a>
      <a class="${s.rated === 10 ? 'ok' : ''}" href="#topic-${t.n}"><b>Flip the cards</b>${s.rated} of 10 answered</a>
      <a class="${s.done ? 'ok' : ''}" href="#${s.miss ? 'retry' : 'topic'}-${t.n}"><b>Retry the misses</b>${s.done ? 'All 10 known' : s.miss ? s.miss + ' to retry' : 'None waiting'}</a></div></div></li>`; }).join('')}</ol></section>${foot}`; },

  mock() { stop(); const pick = (name, opts, def) => opts.map(([v, l]) => `<label class="pick"><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${v === def ? 'checked' : ''}><span>${l}</span></label>`).join('');
    main.innerHTML = `<section class="head"><h1>Mock Interview</h1><p class="mute">Answer out loud before you reveal the card. Say the definition, then a trade-off, then an example.</p></section><form class="set" id="mf" style="margin-top:26px"><fieldset><legend>Questions from</legend><div class="row">${pick('sec', [['all', 'Everything'], ...SECTIONS.map((s, i) => [String(i), s.name])], M.sec)}</div></fieldset><fieldset><legend>How many</legend><div class="row">${pick('num', [['5', '5'], ['10', '10'], ['15', '15']], M.num)}</div></fieldset><fieldset><legend>Time for each</legend><div class="row">${pick('sec1', [['60', '1 minute'], ['90', '90 seconds'], ['120', '2 minutes']], M.time)}</div></fieldset><div><button class="btn on">Start interview</button></div></form>`;
    $('#mf').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); M.sec = f.get('sec'); M.num = f.get('num'); M.time = f.get('sec1'); M.q = shuffle(M.sec === 'all' ? CARDS.map((c, n) => n).slice(1) : secIds(+M.sec)).slice(0, +M.num); M.i = 0; M.res = []; ask(); }; }
};

// ---------- flash card deck ----------
let D; const V = { f: 'all' }, M = { sec: 'all', num: '5', time: '90' };
const deck = () => { document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.mode === !!D.browse)); $('#shuf').hidden = !!D.browse; const el = $('#deck');
  if (D.browse) { el.innerHTML = `<div class="list">${D.ids.map((n, i) => item(n, i === 0)).join('')}</div>`; return; }
  if (D.i >= D.q.length) { const t = TOPICS[cur - 1], k = known(D.ids), next = TOPICS[cur % 19];
    el.innerHTML = `<div class="study done"><b>${k}/${D.ids.length}</b><h2>${k === D.ids.length ? 'You know every card here' : 'Good round'}</h2><p class="mute" style="margin-top:10px">${k === D.ids.length ? 'Come back in a few days to check it stuck.' : `${D.ids.length - k} still to learn.`}</p><div class="row">${k < D.ids.length ? '<button class="btn on" id="retry">Retry those cards</button>' : ''}<a class="btn ${k === D.ids.length ? 'on' : ''}" href="#topic-${next.n}">Next: ${next.t}</a></div></div>`; return; }
  const n = D.q[D.i], c = CARDS[n], s = c.t.s;
  el.innerHTML = `<div class="study"><div class="ticks" role="img" aria-label="Card ${D.ids.indexOf(n) + 1} of ${D.ids.length}">${D.ids.map(x => `<i class="${S.m[x] === 1 ? 'g' : S.m[x] === 2 ? 'r' : ''} ${x === n ? 'now' : ''}"></i>`).join('')}</div>
  <div class="flip" id="flip"><div class="inner"><div class="face f" id="ff"><div class="lab">Q${n}</div><h2>${esc(c.q)}</h2><div class="hint">Say your answer, then tap to flip</div>${art(s)}</div><div class="face b" id="fb" inert><div class="lab">Q${n}</div><h3>${esc(c.q)}</h3><div class="ans" style="display:contents">${answer(c)}</div></div></div></div>
  <div class="acts" id="acts"></div><p class="keys">Space flips. Arrow keys move. 1 = Got it, 2 = Review again.</p></div>`; acts(); };
const acts = () => { $('#acts').innerHTML = `<button class="btn" id="prev" aria-label="Previous card" ${D.i ? '' : 'disabled'}>${ic('l')}</button>${D.back ? '<button class="btn" id="again">Review again</button><button class="btn on" id="got">Got it</button>' : '<button class="btn on wide" id="show">Show answer</button>'}<button class="btn" id="next" aria-label="Next card">${ic('r')}</button>`; };
const flip = () => { D.back = !D.back; $('#flip').classList.toggle('back', D.back); $('#ff').inert = D.back; $('#fb').inert = !D.back; acts(); };
const top = () => { const d = $('#deck'); if (d && d.getBoundingClientRect().top < 0) d.scrollIntoView(); };
const move = d => { D.i = Math.max(0, D.i + d); D.back = false; deck(); top(); };
const rate = r => { const n = D.q[D.i]; S.m[n] = r; if (r === 2) { const later = D.q.slice(D.i + 1); if (!later.includes(n)) D.q.push(n); } save(); nav(); move(1); };

// ---------- mock interview ----------
let tick; const stop = () => clearInterval(tick);
const ask = () => { stop(); const n = M.q[M.i]; if (!n) return score(); let end = Date.now() + M.time * 1000, shown = false;
  main.innerHTML = `<section class="study" style="width:100%"><div class="tools" style="margin-bottom:18px"><div class="lab">Question ${M.i + 1} of ${M.q.length}</div><div class="clock" id="clock" role="timer"></div></div><div class="mq"><div class="lab">${CARDS[n].t.t}</div><h2>${esc(CARDS[n].q)}</h2><div id="ma"></div><div class="row" id="mr"><button class="btn on" id="mshow">Show answer</button><button class="btn" id="mend">End interview</button></div></div></section>`;
  const show = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), c = $('#clock'); if (!c) return stop(); c.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Time'; if (!s) stop(); }; show(); tick = setInterval(show, 250); scrollTo(0, 0); };
const reveal = () => { stop(); $('#ma').innerHTML = `<div class="ans">${answer(CARDS[M.q[M.i]])}</div>`; $('#mr').innerHTML = '<button class="btn on" data-s="2">Nailed it</button><button class="btn" data-s="1">Partly</button><button class="btn" data-s="0">Missed it</button>'; };
const score = () => { stop(); const p = M.res.reduce((a, b) => a + b, 0), n = M.res.length, weak = M.q.filter((_, i) => M.res[i] < 2);
  if (!n) return location.hash === '#mock' ? pages.mock() : 0;
  main.innerHTML = `<section class="done study" style="width:100%"><b>${Math.round(p / (n * 2) * 100)}%</b><h2>${n} ${n === 1 ? 'question' : 'questions'} answered</h2><p class="mute" style="margin-top:10px">${M.res.filter(x => x === 2).length} nailed, ${M.res.filter(x => x === 1).length} partly, ${M.res.filter(x => x === 0).length} missed. A partly counts as half.</p><div class="row"><button class="btn on" id="mnew">New interview</button></div></section>${weak.length ? `<section><h2 style="margin-bottom:18px">Go over these</h2><div class="list">${weak.map(x => item(x)).join('')}</div></section>` : ''}`; scrollTo(0, 0); };

// ---------- routing and events ----------
const route = () => { stop(); menu(false); const h = location.hash.slice(1) || 'home', m = h.match(/^(topic|card|retry)-(\d+)$/), s = SECTIONS.findIndex(x => x.id === h); let at;
  if (m && m[1] === 'card' && CARDS[+m[2]]) { at = +m[2]; cur = CARDS[at].t.n; view = 'topic'; }
  else if (m && m[1] !== 'card' && TOPICS[m[2] - 1]) { cur = +m[2]; view = 'topic'; }
  else if (s >= 0) { cur = (secTopics(s).find(t => known(t.ids) < 10) || secTopics(s)[0]).n; view = 'topic'; }
  else view = pages[h] && h !== 'topic' ? h : 'home';
  pages[view](at); if (m && m[1] === 'retry') retry(); nav(); scrollTo(0, 0); };
const retry = () => { const left = D.ids.filter(n => S.m[n] !== 1); D.q = left.length ? left : [...D.ids]; D.i = 0; D.back = false; D.browse = false; deck(); top(); };
document.addEventListener('click', e => { const b = e.target.closest('button,a,summary');
  if (e.target.id === 'shade') return menu(false);
  if (!b) { if (e.target.closest('.note')) return; if (e.target.closest('#flip') && !String(getSelection())) flip(); return; }
  const id = b.id, d = b.dataset;
  if (id === 'menu') return menu(true);
  if (id === 'look') { S.look = S.look === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.look = S.look; save(); nav(); return $('#look').focus(); }
  if (b.matches('a[href^="#"]') && b.hash === location.hash) { e.preventDefault(); return route(); }
  if (d.watch) { S.w[d.watch] = 1; save(); return setTimeout(pages.path, 400); }
  if (d.mode) { D.browse = !!+d.mode; D.back = false; return deck(); }
  if (d.vf) { V.f = d.vf; const x = $('.chips').scrollLeft; pages.videos(); $('.chips').scrollLeft = x; return $(`[data-vf="${d.vf}"]`).focus({ preventScroll: true }); }
  if (d.v) { S[d.v][d.id] ? delete S[d.v][d.id] : S[d.v][d.id] = 1; save(); return b.setAttribute('aria-pressed', !!S[d.v][d.id]); }
  if (d.s) { M.res.push(+d.s); S.m[M.q[M.i]] = d.s === '2' ? 1 : 2; save(); nav(); M.i++; return ask(); }
  ({ shuf: () => { D.q = shuffle(D.ids); D.i = 0; D.back = false; deck(); }, show: () => { flip(); $('#got').focus({ preventScroll: true }); }, prev: () => move(-1), next: () => move(1), got: () => rate(1), again: () => rate(2), retry, mshow: reveal, mend: score, mnew: pages.mock })[id]?.();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); return; } if (view !== 'topic' || D.browse || !$('#flip') || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,select,summary,a')) return;
  if (e.key === ' ') { e.preventDefault(); flip(); } else if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1); else if (D.back && e.key === '1') rate(1); else if (D.back && e.key === '2') rate(2); });
document.addEventListener('keyup', e => { if (e.key === ' ' && view === 'topic' && $('#flip') && e.target.closest('#acts')) e.preventDefault(); });
document.documentElement.dataset.look = S.look;
addEventListener('hashchange', route); route();
}
