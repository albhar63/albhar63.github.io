        var gateBookLink = '';
        var gateBookTitle = '';
        var gateBookAction = 'read';
        var gateSubscribedAt = 0;
        var gateUnlockTimer = null;
        var gateMemStore = {};

        // بعض المتصفحات (وضع خاص أو متصفحات داخل التطبيقات) تمنع localStorage
        // so we fall back to memory instead of failing silently
        function gateStorageGet(key) {
            try { return localStorage.getItem(key); } catch (e) { return gateMemStore[key] || null; }
        }
        function gateStorageSet(key, value) {
            gateMemStore[key] = value;
            try { localStorage.setItem(key, value); } catch (e) {}
        }

        function gateIsUnlocked() {
            return gateStorageGet('insidprint_subscribed') === '1' && !!gateStorageGet('userEmail');
        }

        function gateValidEmail() {
            var email = document.getElementById('gateEmail').value.trim();
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        }

        function openBookGate(bookLink, bookName, action) {
            gateBookLink = bookLink;
            gateBookTitle = bookName;
            gateBookAction = action;
            if (gateIsUnlocked()) {
                gateDeliver(bookLink, action);
                return;
            }
            gateSubscribedAt = 0;
            if (gateUnlockTimer) { clearInterval(gateUnlockTimer); gateUnlockTimer = null; }

            document.getElementById('gateBookName').textContent = bookName;
            var emailInput = document.getElementById('gateEmail');
            emailInput.value = gateStorageGet('userEmail') || '';
            document.getElementById('gateEmailError').classList.add('hidden');
            gateEnsureHint();
            gateUpdateConfirmState();

            var modal = document.getElementById('bookGateModal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            document.body.style.overflow = 'hidden';
        }

        function closeBookGate() {
            var modal = document.getElementById('bookGateModal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            document.body.style.overflow = 'auto';
        }

        // رسالة توضح للزائر الخطوة الناقصة بدل ما الزر يفضل مقفل من غير سبب
        function gateEnsureHint() {
            if (document.getElementById('gateHint')) return;
            var btn = document.getElementById('gateConfirmBtn');
            if (!btn || !btn.parentNode) return;
            var p = document.createElement('p');
            p.id = 'gateHint';
            p.className = 'text-amber-400/90 text-xs mt-2';
            btn.parentNode.insertBefore(p, btn.nextSibling);
        }

        function gateMissingSteps() {
            var steps = [];
            if (!gateValidEmail()) steps.push('اكتب بريدك الإلكتروني');
            return steps;
        }

        function gateUpdateConfirmState() {
            var btn = document.getElementById('gateConfirmBtn');
            var missing = gateMissingSteps();
            var ready = missing.length === 0;
            btn.disabled = !ready;
            btn.classList.toggle('opacity-50', !ready);
            btn.classList.toggle('cursor-not-allowed', !ready);
            var hint = document.getElementById('gateHint');
            if (hint) hint.textContent = ready ? '' : ('الخطوات الناقصة: ' + missing.join('، ثم '));
        }

        // زر الاشتراك اختياري: يفتح القناة فقط ولا يؤثر على فتح الكتاب
        function gateSubscribeClick() {
            window.open('https://www.youtube.com/@insidprint', '_blank');
            gateSubscribedAt = Date.now();
            var hint = document.getElementById('gateHint');
            if (hint && gateValidEmail()) hint.textContent = 'اتفتحت لك صفحة القناة في تبويب جديد، والكتاب جاهز للفتح';
        }

        function gateConfirmClick() {
            if (!gateValidEmail()) {
                document.getElementById('gateEmailError').classList.remove('hidden');
                return;
            }
            var email = document.getElementById('gateEmail').value.trim();

            gateStorageSet('userEmail', email);
            gateStorageSet('insidprint_subscribed', '1');
            gateStorageSet('subscribeDate', new Date().toISOString());

            var formspreeURL = 'https://formspree.io/f/mgvppkoj';
            fetch(formspreeURL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email,
                    book: gateBookTitle,
                    action: gateBookAction === 'download' ? 'تحميل الكتاب' : 'قراءة الكتاب',
                    channel_link_opened: gateSubscribedAt > 0 ? 'نعم' : 'لا',
                    source: 'books-subscribe-gate',
                    date: new Date().toLocaleString('ar-EG')
                })
            }).catch(function(error) { console.error('Formspree error:', error); });

            var link = gateBookLink, action = gateBookAction;
            closeBookGate();
            gateDeliver(link, action);
        }

        function gateDeliver(bookLink, action) {
            if (action === 'download') {
                var a = document.createElement('a');
                a.href = bookLink;
                a.download = bookLink.split('/').pop();
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            } else {
                openBookReader(bookLink, gateBookTitle);
            }
        }

        /* قارئ الكتب داخل الصفحة (بدون زر تحميل) | In-page read-only book viewer */
        var pdfjsLoading = null;
        var bookReaderToken = 0;
        var bookReaderSession = null;
        // Keep PDF.js, the worker and fonts on this site so Cloudflare's CSP remains strict.
        var bookPdfAssets = new URL('js/vendor/pdfjs-6.5.438/', document.baseURI);
        function loadPdfJs() {
            if (pdfjsLoading) return pdfjsLoading;
            pdfjsLoading = import(new URL('pdf.min.mjs', bookPdfAssets).href).then(function(lib) {
                lib.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', bookPdfAssets).href;
                return lib;
            }).catch(function(error) {
                pdfjsLoading = null;
                throw error;
            });
            return pdfjsLoading;
        }
        // Use one static bundle for packed CMaps so GitHub's web uploader can take the whole fix.
        var bookCMaps = null;
        class BookBinaryDataFactory {
            constructor(urls) {
                this.urls = urls;
            }
            async fetch({ kind, filename }) {
                if (!/^[A-Za-z0-9_.-]+$/.test(filename) || filename === '.' || filename === '..') {
                    throw new Error('Invalid PDF asset name');
                }
                if (kind === 'cMapUrl') {
                    if (!bookCMaps) {
                        bookCMaps = fetch(new URL('bundle.json', this.urls.cMapUrl)).then(function(response) {
                            if (!response.ok) throw new Error('PDF character map bundle is unavailable');
                            return response.json();
                        }).catch(function(error) {
                            bookCMaps = null;
                            throw error;
                        });
                    }
                    var maps = await bookCMaps;
                    if (!Object.hasOwn(maps, filename)) throw new Error('Missing PDF character map');
                    return Uint8Array.from(atob(maps[filename]), function(ch) { return ch.charCodeAt(0); });
                }
                if (kind !== 'standardFontDataUrl' && kind !== 'wasmUrl') throw new Error('Unexpected PDF asset type');
                var response = await fetch(new URL(filename, this.urls[kind]));
                if (!response.ok) throw new Error('PDF asset is unavailable');
                return new Uint8Array(await response.arrayBuffer());
            }
        }
        function openBookReader(url, title) {
            releaseBookReader();
            var token = ++bookReaderToken;
            var session = { load: null, observer: null, slots: [] };
            bookReaderSession = session;
            var m = document.getElementById('bookReaderModal');
            var pages = document.getElementById('bookReaderPages');
            var st = document.getElementById('bookReaderStatus');
            document.getElementById('bookReaderTitle').textContent = title || '';
            pages.innerHTML = '';
            pages.scrollTop = 0;
            st.textContent = 'جاري تحميل الكتاب...';
            st.style.display = 'block';
            m.style.display = 'flex';
            document.body.style.overflow = 'hidden';
            loadPdfJs().then(function(lib) {
                if (token !== bookReaderToken) return null;
                session.load = lib.getDocument({
                    url: url,
                    cMapUrl: new URL('cmaps/', bookPdfAssets).href,
                    cMapPacked: true,
                    BinaryDataFactory: BookBinaryDataFactory,
                    useWorkerFetch: false,
                    standardFontDataUrl: new URL('standard_fonts/', bookPdfAssets).href,
                    iccUrl: new URL('iccs/', bookPdfAssets).href,
                    wasmUrl: new URL('wasm/', bookPdfAssets).href,
                    useWasm: false,
                    isEvalSupported: false,
                    disableFontFace: true
                });
                return session.load.promise;
            }).then(async function(pdf) {
                if (!pdf || token !== bookReaderToken) return;
                var firstPage = await pdf.getPage(1);
                if (token !== bookReaderToken) return;
                var first = firstPage.getViewport({ scale: 1 });
                var estimatedRatio = first.width + ' / ' + first.height;

                async function renderSlot(slot) {
                    var job = ++slot.job;
                    function current() {
                        return token === bookReaderToken && slot.job === job && slot.near;
                    }
                    try {
                        var page = slot.number === 1 ? firstPage : await pdf.getPage(slot.number);
                        if (!current()) return;
                        var base = page.getViewport({ scale: 1 });
                        slot.element.style.aspectRatio = base.width + ' / ' + base.height;
                        var width = slot.element.clientWidth;
                        if (!width) return;
                        var scale = Math.min(window.devicePixelRatio || 1, 2) * width / base.width;
                        var vp = page.getViewport({ scale: scale });
                        var canvas = document.createElement('canvas');
                        canvas.width = Math.ceil(vp.width);
                        canvas.height = Math.ceil(vp.height);
                        canvas.style.cssText = 'display:block;width:100%;height:100%;';
                        var task = page.render({ canvasContext: canvas.getContext('2d'), viewport: vp });
                        slot.task = task;
                        try {
                            await task.promise;
                            if (current()) slot.element.replaceChildren(canvas);
                            else canvas.width = canvas.height = 0;
                        } finally {
                            if (slot.task === task) slot.task = null;
                        }
                    } catch (error) {
                        if (!current()) return;
                        console.error('Book page error:', error);
                        var message = document.createElement('span');
                        message.textContent = 'تعذر عرض الصفحة ' + slot.number;
                        message.style.cssText = 'display:block;padding:12px;color:#111;';
                        slot.element.replaceChildren(message);
                    }
                }

                session.observer = new IntersectionObserver(function(entries) {
                    entries.forEach(function(entry) {
                        var slot = session.slots[Number(entry.target.dataset.pageNumber) - 1];
                        if (!slot || slot.near === entry.isIntersecting) return;
                        slot.near = entry.isIntersecting;
                        if (slot.near) renderSlot(slot);
                        else clearBookPage(slot);
                    });
                }, { root: pages, rootMargin: '700px 0px' });
                var fragment = document.createDocumentFragment();
                for (var n = 1; n <= pdf.numPages; n++) {
                    var element = document.createElement('div');
                    element.dataset.pageNumber = n;
                    element.setAttribute('role', 'img');
                    element.setAttribute('aria-label', 'الصفحة ' + n);
                    element.style.cssText = 'width:100%;max-width:900px;margin:0 auto 12px;background:#fff;';
                    element.style.aspectRatio = estimatedRatio;
                    session.slots.push({ number: n, element: element, near: false, job: 0, task: null });
                    fragment.appendChild(element);
                }
                pages.appendChild(fragment);
                session.slots.forEach(function(slot) { session.observer.observe(slot.element); });
                st.style.display = 'none';
            }).catch(function(err) {
                if (token !== bookReaderToken) return;
                console.error('Book reader error:', err);
                st.textContent = 'تعذر فتح الكتاب، حاول مرة أخرى.';
                st.style.display = 'block';
            });
        }
        function clearBookPage(slot) {
            slot.job++;
            if (slot.task) slot.task.cancel();
            var canvas = slot.element.querySelector('canvas');
            if (canvas) canvas.width = canvas.height = 0;
            slot.element.replaceChildren();
        }
        function releaseBookReader() {
            if (!bookReaderSession) return;
            var session = bookReaderSession;
            bookReaderSession = null;
            if (session.observer) session.observer.disconnect();
            session.slots.forEach(clearBookPage);
            if (session.load) session.load.destroy().catch(function() {});
        }
        function closeBookReader() {
            bookReaderToken++;
            releaseBookReader();
            document.getElementById('bookReaderModal').style.display = 'none';
            document.getElementById('bookReaderPages').innerHTML = '';
            document.body.style.overflow = '';
        }
        document.addEventListener('keydown', function(e) {
            var m = document.getElementById('bookReaderModal');
            if (m && m.style.display === 'flex') {
                if (e.key === 'Escape') closeBookReader();
                if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'p' || e.key === 'S' || e.key === 'P')) e.preventDefault();
            }
        });

        document.getElementById('gateEmail').addEventListener('input', function() {
            document.getElementById('gateEmailError').classList.add('hidden');
            gateUpdateConfirmState();
        });

        // إغلاق النافذة بزر Escape
        document.addEventListener('keydown', function(event) {
            if (event.key === 'Escape') {
                closeBookGate();
            }
        });
    

        const projects = {
            branding: [
                "projects/images/brand_adentity/3.jpg",
                "projects/images/brand_adentity/4.jpg",
                "projects/images/brand_adentity/5.jpg",
                "projects/images/brand_adentity/6.jpg",
                "projects/images/brand_adentity/7.jpg",
                "projects/images/brand_adentity/8.jpg",
                "projects/images/brand_adentity/103.jpeg",
                "projects/images/brand_adentity/brand_identity.jpg"
            ],
            mobile: [
                "projects/images/mobile/40.png",
                "projects/images/mobile/41.png",
                "projects/images/mobile/mobile.jpg",
                "projects/images/mobile/43.png"
            ],
            packaging: [
                "projects/images/packaging/44.jpg",
                "projects/images/packaging/12.jpg",
                "projects/images/packaging/5.png",
                "projects/images/packaging/46.jpg",
                "projects/images/packaging/packaging.jpg"
            ],
            poster_desing: [
                "projects/images/poster_desing/11.jpg",
                "projects/images/poster_desing/poster.jpg",
                "projects/images/poster_desing/2025-01.jpg",
                "projects/images/poster_desing/32.png",
                "projects/images/poster_desing/33.jpg"
            ],
            social_meade: [
                "projects/images/social_meade/14.jpg",
                "projects/images/social_meade/10.jpg",
                "projects/images/social_meade/11.jpg",
                "projects/images/social_meade/2-01.jpg",
                "projects/images/social_meade/4.jpg",
                "projects/images/social_meade/8.jpg",
                "projects/images/social_meade/9.jpg",
                "projects/images/social_meade/kids.jpg",
                "projects/images/social_meade/social.jpg"
            ],
            reef: [
                "projects/images/reef/reef-1.jpg",
                "projects/images/reef/reef-2.jpg",
                "projects/images/reef/reef-3.jpg",
                "projects/images/reef/reef-4.jpg",
                "projects/images/reef/reef-5.jpg"
            ],
            fahma: [
                "projects/images/fahma/fahma-4.jpg",
                "projects/images/fahma/fahma-1.jpg",
                "projects/images/fahma/fahma-2.jpg",
                "projects/images/fahma/fahma-3.jpg"
            ],
            alamal: [
                "projects/images/alamal/alamal-5.jpg",
                "projects/images/alamal/alamal-1.jpg",
                "projects/images/alamal/alamal-2.jpg",
                "projects/images/alamal/alamal-3.jpg",
                "projects/images/alamal/alamal-4.jpg"
            ],
            sidr: [
                "projects/images/sidr/sidr-5.jpg",
                "projects/images/sidr/sidr-1.jpg",
                "projects/images/sidr/sidr-2.jpg",
                "projects/images/sidr/sidr-3.jpg",
                "projects/images/sidr/sidr-4.jpg"
            ],
            loges: [
                "projects/images/loges/24.png",
                "projects/images/loges/105.jpeg",
                "projects/images/loges/22.jpg",
                "projects/images/loges/23.jpg",
                "projects/images/loges/25.png",
                "projects/images/loges/50.png",
                "projects/images/loges/51.png",
                "projects/images/loges/26.jpeg",
                "projects/images/loges/33.jpeg",
                "projects/images/loges/27.jpg",
                "projects/images/loges/28.jpg",
                "projects/images/loges/29.jpg",
                "projects/images/loges/log.png",
                "projects/images/loges/555.png",
                "projects/images/loges/102.jpeg",
                "projects/images/loges/104.jpeg",
                "projects/images/loges/101.jpeg",
                "projects/images/loges/loge.jpg"
            ]
        };

        let currentImages = [];
        let currentIndex = 0;
        const projectModal = document.getElementById('projectModal');
        const modalImage = document.getElementById('modalImage');
        const imageCounter = document.getElementById('imageCounter');

        modalImage.addEventListener('load', () => modalImage.classList.add('works-lb-ready'));

        document.querySelectorAll('#portfolio .portfolio-item').forEach(item => {
            item.addEventListener('click', () => {
                const key = item.dataset.project;
                if (!projects[key]) return;
                currentImages = projects[key];
                currentIndex = 0;
                showImage();
                openWorksLightbox();
            });
        });

        function showImage() {
            modalImage.classList.remove('works-lb-ready');
            modalImage.src = currentImages[currentIndex];
            imageCounter.textContent = `${currentIndex + 1} / ${currentImages.length}`;
        }

        function openWorksLightbox() {
            projectModal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }
        function closeWorksLightbox() {
            projectModal.classList.add('hidden');
            document.body.style.overflow = '';
        }
        function stepImage(dir) {
            currentIndex = (currentIndex + dir + currentImages.length) % currentImages.length;
            showImage();
        }

        document.getElementById('prevBtn').onclick = (e) => { e.stopPropagation(); stepImage(-1); };
        document.getElementById('nextBtn').onclick = (e) => { e.stopPropagation(); stepImage(1); };
        document.getElementById('closeModal').onclick = (e) => { e.stopPropagation(); closeWorksLightbox(); };
        projectModal.onclick = (e) => {
            if (e.target === projectModal) closeWorksLightbox();
        };

        document.addEventListener('keydown', (e) => {
            if (projectModal.classList.contains('hidden')) return;
            if (e.key === 'Escape') closeWorksLightbox();
            else if (e.key === 'ArrowRight') stepImage(-1);
            else if (e.key === 'ArrowLeft') stepImage(1);
        });

        let worksTouchX = null;
        projectModal.addEventListener('touchstart', (e) => { worksTouchX = e.changedTouches[0].clientX; }, { passive: true });
        projectModal.addEventListener('touchend', (e) => {
            if (worksTouchX === null) return;
            const dx = e.changedTouches[0].clientX - worksTouchX;
            if (Math.abs(dx) > 40) stepImage(dx > 0 ? -1 : 1);
            worksTouchX = null;
        }, { passive: true });

        document.getElementById('contact-form').onsubmit = (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button');
            const original = btn.innerHTML;
            btn.innerHTML = 'جاري الإرسال...';
            btn.disabled = true;

            fetch(e.target.action, {
                method: 'POST',
                body: new FormData(e.target),
                headers: { 'Accept': 'application/json' }
            })
            .then(res => {
                if (res.ok) {
                    alert('✅ تم الإرسال بنجاح!');
                    e.target.reset();
                } else throw new Error();
            })
            .catch(() => alert('❌ حدث خطأ. يرجى المحاولة لاحقًا.'))
            .finally(() => {
                btn.innerHTML = original;
                btn.disabled = false;
            });
        };
    

  const canvas = document.getElementById('waveBg');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  // عدد النقاط
  const dots = [];
  const dotCount = 80; // عدّل العدد حسب الكثافة المطلوبة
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

    (function(){if(!window.chatbase||window.chatbase("getState")!=="initialized"){window.chatbase=(...arguments)=>{if(!window.chatbase.q){window.chatbase.q=[]}window.chatbase.q.push(arguments)};window.chatbase=new Proxy(window.chatbase,{get(target,prop){if(prop==="q"){return target.q}return(...args)=>target(prop,...args)}})}const onLoad=function(){const script=document.createElement("script");script.src="https://www.chatbase.co/embed.min.js";script.id="Mp5Cq6eTe0U6Gm2zNPnZf";script.domain="www.chatbase.co";document.body.appendChild(script)};if(document.readyState==="complete"){onLoad()}else{window.addEventListener("load",onLoad)}})();
