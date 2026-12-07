// المقالات الجديدة: تتحمل تلقائيا من blog/posts/list.txt
(async function(){
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  try{
    const v='?v='+Date.now();
    const list=(await (await fetch('posts/list.txt'+v)).text()).split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));
    const posts=[];
    for(const slug of list){
      try{const r=await fetch('posts/'+slug+'.txt'+v); if(r.ok) posts.push(parsePost(slug,await r.text()));}catch(e){}
    }
    posts.sort((a,b)=>b.date.localeCompare(a.date));
    for(const lang of ['ar','en']){
      const box=document.getElementById('dyn-'+lang); if(!box) continue;
      box.innerHTML=posts.filter(p=>p[lang]).map(p=>{
        const d=p[lang], ar=lang==='ar';
        return '<article class="dyn-card mb-8 pb-6 border-b border-gray-800"><div class="bg-cyan-400 text-black font-bold rounded-lg inline-block px-4 py-2 mb-3"><h3 class="text-xl">'+esc(d.title)+'</h3></div><p class="text-lg mb-4 '+(ar?'text-right':'text-left')+'">'+esc(d.summary||'')+'</p><a href="post.html?p='+encodeURIComponent(p.slug)+'&lang='+lang+'" class="inline-block font-bold text-cyan-400 hover:underline">'+(ar?'اقرأ أكثر →':'Read more →')+'</a></article>';
      }).join('');
    }
  }catch(e){}
})();

  const canvas = document.getElementById('waveBg');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  // عدد النقاط
  const dots = [];
  const dotCount = 100; // عدّل العدد حسب الكثافة المطلوبة
  const colors = ['#00bcd4', '#0097a7', '#00796b']; // ألوان فاتحة/زرقاء (يمكنك تغييرها)

  class Dot {
    constructor() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.radius = Math.random() * 2 + 0.5;
      this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;

      // ارتداد عند الحواف
      if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
      if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    }
  }

  // إنشاء النقاط
  for (let i = 0; i < dotCount; i++) {
    dots.push(new Dot());
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    dots.forEach(dot => {
      dot.update();
      dot.draw();
    });
    requestAnimationFrame(animate);
  }

  animate();

  // تحديث الحجم عند تغيير نافذة المتصفح
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
