// يحوّل ملف المقال (txt) إلى بيانات + HTML. لا تعدّل هذا الملف.
function parsePost(slug, raw) {
  raw = raw.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const post = { slug: slug, date: '1970-01-01', image: '' };
  const parts = raw.split(/^=== *(AR|EN) *===[ \t]*$/m);
  const head = parts[0];
  head.split('\n').forEach(function (l) {
    const m = l.match(/^(date|image)\s*:\s*(.*)$/i);
    if (m) post[m[1].toLowerCase()] = m[2].trim();
  });
  for (let i = 1; i < parts.length; i += 2) {
    const lang = parts[i].toLowerCase();
    const block = parts[i + 1] || '';
    const idx = block.search(/^---[ \t]*$/m);
    const meta = idx >= 0 ? block.slice(0, idx) : '';
    const body = idx >= 0 ? block.slice(idx).replace(/^---[ \t]*\n?/, '') : block;
    const d = { title: '', summary: '', author: '', body: body.trim() };
    meta.split('\n').forEach(function (l) {
      const m = l.match(/^(title|summary|author)\s*:\s*(.*)$/i);
      if (m) d[m[1].toLowerCase()] = m[2].trim();
    });
    if (d.title && d.body && !/^اكتب |^Write /.test(d.title)) post[lang] = d;
  }
  return post;
}

function postEsc(t) {
  return String(t).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function postInline(t) {
  t = postEsc(t);
  t = t.replace(/\*\*(.+?)\*\*/g, '<strong class="text-cyan-300">$1</strong>');
  t = t.replace(/\[([^\]]+)\]\((https?:[^)\s]+|[^)\s]+\.html)\)/g, '<a class="text-cyan-400 underline" href="$2">$1</a>');
  return t;
}
// فقرة فارغة = فقرة جديدة | ## عنوان | - نقطة | 1. رقم | > اقتباس | ![وصف](image/x.png) صورة
function postBodyToHtml(body) {
  return body.split(/\n\s*\n/).map(function (b) {
    b = b.trim();
    if (!b) return '';
    const lines = b.split('\n');
    let m;
    if ((m = b.match(/^##\s+(.+)$/)) && lines.length === 1)
      return '<h2 class="text-2xl font-bold mt-10 mb-4 text-cyan-400">' + postInline(m[1]) + '</h2>';
    if ((m = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/)))
      return '<img src="' + postEsc(m[2]) + '" alt="' + postEsc(m[1]) + '" onerror="this.style.display=\'none\'" class="w-full max-w-3xl h-auto mx-auto rounded-2xl shadow-xl" />';
    if (lines.every(function (l) { return /^[-*]\s+/.test(l); }))
      return '<ul class="list-disc pr-6 pl-6 space-y-2 text-gray-300">' + lines.map(function (l) { return '<li>' + postInline(l.replace(/^[-*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
    if (lines.every(function (l) { return /^\d+[.)]\s+/.test(l); }))
      return '<ol class="list-decimal pr-6 pl-6 space-y-3 text-gray-300">' + lines.map(function (l) { return '<li>' + postInline(l.replace(/^\d+[.)]\s+/, '')) + '</li>'; }).join('') + '</ol>';
    if (/^>\s?/.test(b))
      return '<blockquote>' + postInline(lines.map(function (l) { return l.replace(/^>\s?/, ''); }).join(' ')) + '</blockquote>';
    return '<p>' + lines.map(postInline).join('<br>') + '</p>';
  }).join('\n');
}
function postDate(iso, lang) {
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}
