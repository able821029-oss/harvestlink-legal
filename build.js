/**
 * Minimal markdown → HTML for HarvestLink legal pages.
 * No external deps. Handles headings, lists, blockquotes, bold, links, hr.
 */
const fs = require('fs');

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(s) {
  // bold **text**
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // italic *text* (only when surrounded by non-space)
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?=[^*]|$)/g, '$1<em>$2</em>');
  // links [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  // inline code `code`
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  return s;
}

function mdToHtml(md) {
  const lines = md.split(/\r?\n/);
  const out = [];
  let inList = null; // 'ul' | 'ol' | null
  let inBlock = false; // blockquote
  let inPara = false;

  function closeAll() {
    if (inList) { out.push(`</${inList}>`); inList = null; }
    if (inBlock) { out.push('</blockquote>'); inBlock = false; }
    if (inPara) { out.push('</p>'); inPara = false; }
  }

  for (let raw of lines) {
    const line = raw.replace(/\s+$/, '');

    // Empty line breaks paragraph
    if (!line.trim()) { closeAll(); continue; }

    // Headings
    let m;
    if ((m = line.match(/^(#{1,6})\s+(.+)$/))) {
      closeAll();
      const lvl = m[1].length;
      out.push(`<h${lvl}>${inline(escapeHtml(m[2]))}</h${lvl}>`);
      continue;
    }

    // HR
    if (/^---+$/.test(line)) {
      closeAll();
      out.push('<hr/>');
      continue;
    }

    // Blockquote
    if ((m = line.match(/^>\s?(.*)$/))) {
      if (inList) { out.push(`</${inList}>`); inList = null; }
      if (inPara) { out.push('</p>'); inPara = false; }
      if (!inBlock) { out.push('<blockquote>'); inBlock = true; }
      out.push(inline(escapeHtml(m[1])) + '<br/>');
      continue;
    } else if (inBlock) { out.push('</blockquote>'); inBlock = false; }

    // Ordered list
    if ((m = line.match(/^\s*\d+\.\s+(.+)$/))) {
      if (inPara) { out.push('</p>'); inPara = false; }
      if (inList && inList !== 'ol') { out.push(`</${inList}>`); inList = null; }
      if (!inList) { out.push('<ol>'); inList = 'ol'; }
      out.push(`<li>${inline(escapeHtml(m[1]))}</li>`);
      continue;
    }
    // Unordered list
    if ((m = line.match(/^\s*[-*+]\s+(.+)$/))) {
      if (inPara) { out.push('</p>'); inPara = false; }
      if (inList && inList !== 'ul') { out.push(`</${inList}>`); inList = null; }
      if (!inList) { out.push('<ul>'); inList = 'ul'; }
      out.push(`<li>${inline(escapeHtml(m[1]))}</li>`);
      continue;
    } else if (inList) { out.push(`</${inList}>`); inList = null; }

    // Paragraph (default)
    if (!inPara) { out.push('<p>'); inPara = true; }
    else { out.push('<br/>'); }
    out.push(inline(escapeHtml(line)));
  }
  closeAll();
  return out.join('\n');
}

function buildPage(srcMd, outHtml, title, navKey) {
  const md = fs.readFileSync(srcMd, 'utf8');
  const layout = fs.readFileSync('_layout.html', 'utf8');

  // Extract first H1 + meta lines (lines that start with > before first ---) to display as meta box.
  let metaHtml = '';
  const sections = md.split(/\n---\n/);
  if (sections.length >= 2) {
    const head = sections[0];
    const metaLines = head.split(/\r?\n/).filter(l => /^>/.test(l));
    if (metaLines.length) {
      metaHtml = '<div class="meta">' +
        metaLines.map(l => l.replace(/^>\s?/, '')).map(l => {
          const [k, ...rest] = l.split(':');
          return rest.length ? `<span><b>${escapeHtml(k)}:</b> ${escapeHtml(rest.join(':').trim())}</span>` : `<span>${escapeHtml(l)}</span>`;
        }).join('') +
      '</div>';
    }
  }

  // Re-render the body without those meta-quote lines (they're shown in the meta box instead).
  let body = md.split(/\r?\n/).map(l => /^>/.test(l) ? '' : l).join('\n');
  // Remove the leading H1 because we'll inject it manually right above the meta box.
  let h1 = '';
  const h1m = body.match(/^# (.+)$/m);
  if (h1m) { h1 = `<h1>${escapeHtml(h1m[1])}</h1>`; body = body.replace(h1m[0], ''); }

  const content = h1 + metaHtml + mdToHtml(body);

  const html = layout
    .replace(/\{\{TITLE\}\}/g, title)
    .replace(/\{\{NAV_PRIVACY\}\}/, navKey === 'privacy' ? ' class="active"' : '')
    .replace(/\{\{NAV_TERMS\}\}/, navKey === 'terms' ? ' class="active"' : '')
    .replace('{{CONTENT}}', content);

  fs.writeFileSync(outHtml, html, 'utf8');
  console.log(`[OK] ${outHtml} (${html.length} bytes)`);
}

buildPage('privacy.md', 'privacy.html', '개인정보 처리방침', 'privacy');
buildPage('terms.md',   'terms.html',   '이용약관',         'terms');

// Index page
const indexHtml = `<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>HarvestLink Legal — 약관·정책</title>
<meta name="description" content="HarvestLink 농업 인력 매칭 플랫폼의 개인정보 처리방침 및 이용약관"/>
<style>
*{margin:0;padding:0;box-sizing:border-box}body{background:#0D0D0D;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR",system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 20px}
.box{max-width:520px;width:100%;text-align:center}
.leaf{width:80px;height:80px;background:#9ADFB3;border-radius:20px;display:flex;align-items:center;justify-content:center;color:#071310;font-size:42px;margin:0 auto 20px;box-shadow:0 0 40px rgba(154,223,179,.25)}
h1{font-size:32px;font-weight:900;letter-spacing:-.03em;margin-bottom:8px}
.sub{color:#888;font-size:14px;margin-bottom:32px}
.menu{display:flex;flex-direction:column;gap:10px}
.menu a{display:flex;align-items:center;justify-content:space-between;padding:18px 20px;background:#0F1518;border:1px solid rgba(255,255,255,.08);border-radius:12px;color:#fff;text-decoration:none;font-weight:700;transition:all .15s}
.menu a:hover{border-color:#9ADFB3;transform:translateY(-1px)}
.menu a span:last-child{color:#9ADFB3;font-size:18px}
.menu .small{font-size:12px;color:#666;font-weight:400;margin-top:4px}
.ftr{margin-top:40px;font-size:11px;color:#444}
.ftr a{color:#666}
</style></head><body>
<div class="box">
  <div class="leaf">🌱</div>
  <h1>HarvestLink Legal</h1>
  <p class="sub">농업 인력 매칭 플랫폼 · 약관 및 정책 공식 페이지</p>
  <div class="menu">
    <a href="./privacy.html"><span>개인정보 처리방침<div class="small">Privacy Policy · 시행 2026.05.01</div></span><span>→</span></a>
    <a href="./terms.html"><span>서비스 이용약관<div class="small">Terms of Service · 시행 2026.05.01</div></span><span>→</span></a>
    <a href="https://able821029-oss.github.io/harvestlink-preview/" target="_blank"><span>앱 프로토타입<div class="small">15개 화면 라이브 시연</div></span><span>↗</span></a>
  </div>
  <div class="ftr">© 2026 HarvestLink · <a href="mailto:able821029@gmail.com">able821029@gmail.com</a></div>
</div>
</body></html>`;
fs.writeFileSync('index.html', indexHtml, 'utf8');
console.log(`[OK] index.html (${indexHtml.length} bytes)`);
