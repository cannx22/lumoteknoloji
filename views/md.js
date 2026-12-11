'use strict';
/* Çok basit, güvenli markdown: önce her şey kaçışlanır, sonra yalnızca
   paragraf, "## " / "### " başlık, "- " madde ve **kalın** dönüştürülür. */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

function md(src, { headingShift = 0 } = {}) {
  const blocks = String(src ?? '').replace(/\r\n/g, '\n').split(/\n\s*\n/);
  let out = '';
  for (const raw of blocks) {
    const block = raw.trim();
    if (!block) continue;
    const lines = block.split('\n');
    const h = /^(#{2,3})\s+(.*)$/.exec(lines[0]);
    if (h) {
      const level = Math.min(6, h[1].length + headingShift);
      out += `<h${level}>${inline(h[2])}</h${level}>`;
      lines.shift();
      if (!lines.length) continue;
    }
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
      out += '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('') + '</ul>';
    } else {
      // paragraf içinde madde satırları da olabilir: paragraf + liste olarak ayır
      let para = []; let items = [];
      const flush = () => {
        if (para.length) out += `<p>${para.map(inline).join('<br>')}</p>`;
        if (items.length) out += '<ul>' + items.map((l) => `<li>${inline(l)}</li>`).join('') + '</ul>';
        para = []; items = [];
      };
      for (const l of lines) {
        if (/^\s*[-*]\s+/.test(l)) { if (para.length && !items.length) { out += `<p>${para.map(inline).join('<br>')}</p>`; para = []; } items.push(l.replace(/^\s*[-*]\s+/, '')); }
        else { if (items.length) flush(); para.push(l); }
      }
      flush();
    }
  }
  return out;
}

/* okuma süresi (dakika) */
const readMinutes = (src) => Math.max(1, Math.round(String(src ?? '').split(/\s+/).filter(Boolean).length / 200));

module.exports = { md, esc, inline, readMinutes };
