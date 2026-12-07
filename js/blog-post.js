  (async function () {
    const q = new URLSearchParams(location.search);
    const slug = (q.get('p') || '').replace(/[^a-zA-Z0-9_-]/g, '');
    let lang = q.get('lang') === 'en' ? 'en' : 'ar';
    let post = null;
    try {
      const r = await fetch('posts/' + slug + '.txt?v=' + Date.now());
      if (r.ok) post = parsePost(slug, await r.text());
    } catch (e) {}
    if (!post || !(post.ar || post.en)) {
      document.getElementById('title').textContent = 'المقال غير موجود | Not found';
      document.getElementById('back').textContent = '← المدوّنة | Blog';
      return;
    }
    if (!post[lang]) lang = post.ar ? 'ar' : 'en';
    const d = post[lang], ar = lang === 'ar', other = ar ? 'en' : 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.title = d.title + ' | Mohamed Omar';
    document.getElementById('metaDesc').content = d.summary || '';
    document.getElementById('title').textContent = d.title;
    const author = d.author || (ar ? 'محمد عمر' : 'Mohamed Omar');
    document.getElementById('meta').textContent = postDate(post.date, lang) + ' — ' + (ar ? 'بقلم ' : 'By ') + author;
    let html = '';
    if (post.image) html += postBodyToHtml('![' + d.title.replace(/[\[\]]/g, '') + '](' + post.image + ')');
    document.getElementById('content').innerHTML = html + postBodyToHtml(d.body);
    document.getElementById('back').textContent = ar ? '← العودة إلى المدوّنة' : '← Back to the blog';
    if (post[other]) {
      document.getElementById('langBar').style.display = '';
      document.getElementById('langTxt').textContent = ar ? 'اقرأ بالإنجليزية | Read in English' : 'Read in Arabic | اقرأ بالعربية';
      document.getElementById('langBtn').onclick = function () { location.href = 'post.html?p=' + slug + '&lang=' + other; };
    }
  })();
  
