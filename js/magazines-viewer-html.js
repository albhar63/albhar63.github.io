        const urlParams = new URLSearchParams(window.location.search);
        const magazineName = urlParams.get('magazine') || 'sun-kids';

        const MAGAZINE_CONFIG = {
            folder: `./${magazineName}/`,
            pages: [],
            title: magazineName
        };

        let totalPages = 0;
        let pageImages = [];
        let flip = null;
        const loadingScreen = document.getElementById('loading');
        const loadingStatus = document.getElementById('loadingStatus');
        const errorMessage = document.getElementById('errorMessage');
        const errorText = document.getElementById('errorText');

        function showError(message) {
            loadingScreen.classList.add('hidden');
            errorText.textContent = message;
            errorMessage.classList.remove('hidden');
            console.error('Error:', message);
        }

        async function loadPagesList() {
            loadingStatus.textContent = 'جاري قراءة قائمة الصفحات...';
            
            try {
                const response = await fetch(`${MAGAZINE_CONFIG.folder}pages.txt`);
                if (!response.ok) throw new Error('لم يتم العثور على ملف pages.txt');
                
                const text = await response.text();
                const pages = text.split('\n')
                    .map(p => p.trim())
                    .filter(p => p !== '' && !p.startsWith('#'));
                
                if (pages.length === 0) throw new Error('ملف pages.txt فارغ');
                
                MAGAZINE_CONFIG.pages = pages;
                totalPages = pages.length;
                loadingStatus.textContent = `تم العثور على ${pages.length} صفحة. جاري التحميل...`;
                return true;
            } catch (error) {
                showError(`تعذر قراءة قائمة الصفحات: ${error.message}`);
                return false;
            }
        }

        // تحميل الصور بنفس ترتيب pages.txt (مش ترتيب انتهاء التحميل)
        async function loadAllImages() {
            loadingStatus.textContent = 'جاري تحميل الصور...';
            pageImages = await Promise.all(MAGAZINE_CONFIG.pages.map(page => new Promise(resolve => {
                const img = new Image();
                const fullPath = `${MAGAZINE_CONFIG.folder}${page}`;
                img.onload = () => resolve({ src: fullPath, w: img.naturalWidth, h: img.naturalHeight });
                img.onerror = () => resolve(null);
                img.src = fullPath;
            })));
        }

        // مجلة عربية: الغلاف على اليمين والقلب من اليمين لليسار.
        // المكتبة بتقلب من الشمال لليمين، فبنعكس ترتيب الصفحات ونبدأ من آخر فهرس (الغلاف).
        let offset = 0;   // 1 لو عدد الصفحات فردي (بنضيف صفحة فاضية في الأول)
        let L = 0;        // عدد الصفحات بعد العكس
        const idxOf = n => totalPages - 1 - n + offset;       // رقم الصفحة (من 0) -> فهرس المكتبة
        const logicalOf = i => totalPages - 1 - (i - offset); // العكس

        function buildBook() {
            const first = pageImages.find(p => p) || { w: 3, h: 4 };
            const ratio = first.w / first.h;
            const isMobile = window.innerWidth <= 768;
            const maxH = window.innerHeight - 230;
            const maxW = isMobile ? window.innerWidth - 40 : (window.innerWidth - 80) / 2;
            const pageH = Math.min(maxH, maxW / ratio);
            const pageW = pageH * ratio;

            const list = pageImages.map((p, i) => ({ p, i })).reverse();
            offset = (totalPages % 2 === 1) ? 1 : 0;
            if (offset) list.unshift({ p: null, i: -1 });
            L = list.length;

            const bookEl = document.getElementById('book');
            bookEl.innerHTML = '';
            list.forEach(({ p, i }) => {
                const d = document.createElement('div');
                d.className = 'page-img';
                d.innerHTML = p ? `<img src="${p.src}" alt="صفحة ${i + 1}">` : '';
                bookEl.appendChild(d);
            });

            flip = new St.PageFlip(bookEl, {
                width: Math.round(pageW), height: Math.round(pageH),
                size: 'fixed',
                showCover: true,
                usePortrait: isMobile,
                maxShadowOpacity: 0.6,
                flippingTime: 800,
                drawShadow: true,
                mobileScrollSupport: false,
                startPage: L - 1
            });
            flip.loadFromHTML(bookEl.querySelectorAll('.page-img'));
            window._pageW = Math.round(pageW);
            flip.on('flip', updateUI);
            // عند التقليب نرجّع الكتاب لمكانه، وعند الغلاف/الخلفية نوسّطه
            flip.on('changeState', e => { if (e.data !== 'read') bookEl.style.transform = 'translateX(0)'; });
            updateUI();
        }

        // رقم الصفحة المعروضة (اليمنى = الأقل رقماً)
        function currentLogical() {
            const i = flip.getCurrentPageIndex();
            const portrait = flip.getOrientation() === 'portrait';
            const r = portrait ? i : Math.min(i + 1, L - 1);
            return Math.max(0, Math.min(totalPages - 1, logicalOf(r)));
        }

        function centerBook() {
            const bookEl = document.getElementById('book');
            const i = flip.getCurrentPageIndex();
            let x = 0;
            if (flip.getOrientation() === 'landscape') {
                if (i === L - 1) x = window._pageW / 2;      // الغلاف (على اليسار في المكتبة) -> نوسّطه
                else if (i === 0) x = -window._pageW / 2;    // الصفحة الأخيرة
            }
            bookEl.style.transform = `translateX(${x}px)`;
        }

        function updateUI() {
            centerBook();
            const n = currentLogical();
            document.getElementById('pageIndicator').textContent = `${n + 1} / ${totalPages}`;
            const slider = document.getElementById('pageSlider');
            slider.max = totalPages - 1;
            slider.value = n;
            document.getElementById('prevBtn').disabled = n <= 0;
            document.getElementById('nextBtn').disabled = n >= totalPages - 1;
        }

        // الصفحة التالية في المجلة = ناحية اليسار (فهرس أقل)
        function nextPage() { flip.flipPrev(); }
        function prevPage() { flip.flipNext(); }
        function goToPage(n) { flip.flip(idxOf(parseInt(n))); }

        function toggleFullscreen() {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(e => console.log(e));
            else document.exitFullscreen();
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') nextPage();
            if (e.key === 'ArrowRight') prevPage();
        });

        let rt;
        window.addEventListener('resize', () => {
            clearTimeout(rt);
            rt = setTimeout(() => { if (flip) { const n = currentLogical(); flip.destroy(); buildBook(); flip.turnToPage(idxOf(n)); updateUI(); } }, 300);
        });

        document.getElementById('magazineTitle').textContent = MAGAZINE_CONFIG.title;

        (async function init() {
            const pagesLoaded = await loadPagesList();
            if (pagesLoaded) {
                await loadAllImages();
                buildBook();
                setTimeout(() => {
                    loadingScreen.classList.add('hidden');
                }, 300);
            }
        })();
    
