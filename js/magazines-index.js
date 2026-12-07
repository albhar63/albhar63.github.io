    let currentMag = '';
    let currentPage = 0;
    let totalPages = 0;
    let pageList = [];

    async function openMagazine(folder) {
      try {
        // تحميل قائمة الصفحات
        const res = await fetch(`${folder}/pages.txt?nocache=${Date.now()}`);
        const text = await res.text();
        pageList = text.trim().split('\n').map(p => p.trim()).filter(p => p);
        totalPages = pageList.length;
        currentMag = folder;
        currentPage = 0; // يبدأ دائمًا من الصفحة 1
        
        showPage();
        document.getElementById('viewer').style.display = 'flex';
        document.body.style.overflow = 'hidden';
      } catch (err) {
        alert('فشل تحميل المجلة. تأكد من وجود مجلد "' + folder + '" وملف pages.txt فيه.');
        console.error(err);
      }
    }

    function showPage() {
      const leftImg = document.getElementById('img-left');
      const rightImg = document.getElementById('img-right');

      // الغلاف (صفحة واحدة في البداية)
      if (currentPage === 0) {
        leftImg.src = ''; // فارغ
        rightImg.src = `${currentMag}/${pageList[0]}`;
        return;
      }

      // الصفحات الداخلية (زوجية: يسار + يمين)
      const leftIndex = currentPage - 1;
      const rightIndex = currentPage;

      if (leftIndex >= 0) {
        leftImg.src = `${currentMag}/${pageList[leftIndex]}`;
      } else {
        leftImg.src = '';
      }

      if (rightIndex < totalPages) {
        rightImg.src = `${currentMag}/${pageList[rightIndex]}`;
      } else {
        rightImg.src = '';
      }
    }

    function nextPage() {
      if (currentPage < totalPages) {
        currentPage += 2;
        if (currentPage > totalPages) currentPage = totalPages;
        showPage();
      }
    }

    function prevPage() {
      if (currentPage > 0) {
        currentPage -= 2;
        if (currentPage < 0) currentPage = 0;
        showPage();
      }
    }

    function closeViewer() {
      document.getElementById('viewer').style.display = 'none';
      document.body.style.overflow = '';
    }
  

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
