        const urlParams = new URLSearchParams(window.location.search);
        const magazineName = urlParams.get('magazine') || 'sun-kids';

        const MAGAZINE_CONFIG = {
            folder: `./${magazineName}/`,
            pages: [],
            title: magazineName
        };

        let currentPageIndex = 0;
        let totalPages = 0;
        const pageImages = [];
        
        const loadingScreen = document.getElementById('loading');
        const loadingStatus = document.getElementById('loadingStatus');
        const errorMessage = document.getElementById('errorMessage');
        const errorText = document.getElementById('errorText');
        const leftPageImg = document.querySelector('#leftPage img');
        const rightPageImg = document.querySelector('#rightPage img');
        const leftPageDiv = document.getElementById('leftPage');
        const rightPageDiv = document.getElementById('rightPage');

        // لا يوجد صوت - تم إزالته تماماً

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

        async function loadAllImages() {
            loadingStatus.textContent = 'جاري تحميل الصور...';
            
            const promises = MAGAZINE_CONFIG.pages.map((page, index) => {
                return new Promise((resolve) => {
                    const img = new Image();
                    const fullPath = `${MAGAZINE_CONFIG.folder}${page}`;
                    img.onload = () => {
                        pageImages[index] = fullPath;
                        resolve();
                    };
                    img.onerror = () => {
                        pageImages[index] = null;
                        resolve();
                    };
                    img.src = fullPath;
                });
            });
            
            await Promise.all(promises);
        }

        function updateBookView() {
            const isMobile = window.innerWidth <= 768;
            
            // الصفحة اليسرى = الصفحة السابقة (currentPageIndex - 1)
            const leftIndex = currentPageIndex - 1;
            // الصفحة اليمنى = الصفحة الحالية (currentPageIndex)
            const rightIndex = currentPageIndex;
            
            if (isMobile) {
                leftPageDiv.style.display = 'none';
            } else {
                leftPageDiv.style.display = 'block';
                if (leftIndex >= 0 && leftIndex < totalPages) {
                    leftPageImg.style.visibility = '';
                    leftPageImg.src = pageImages[leftIndex] || '';
                    leftPageImg.alt = `صفحة ${leftIndex + 1}`;
                } else {
                    leftPageImg.removeAttribute('src');
                    leftPageImg.style.visibility = 'hidden';
                    leftPageImg.alt = '';
                }
            }
            
            // الصفحة اليمنى
            if (rightIndex >= 0 && rightIndex < totalPages) {
                rightPageImg.src = pageImages[rightIndex] || '';
                rightPageImg.alt = `صفحة ${rightIndex + 1}`;
            } else {
                rightPageImg.src = '';
            }
            
            // تحديث العداد
            document.getElementById('pageIndicator').textContent = 
                isMobile ? `${rightIndex + 1} / ${totalPages}` : 
                `${leftIndex >= 0 ? leftIndex + 1 : '-'}-${rightIndex + 1} / ${totalPages}`;
            
            document.getElementById('pageSlider').max = totalPages - 1;
            document.getElementById('pageSlider').value = currentPageIndex;
            
            // تحديث حالة الأزرار
            document.getElementById('prevBtn').disabled = currentPageIndex === 0;
            document.getElementById('nextBtn').disabled = currentPageIndex >= totalPages - 1;
        }

        function nextPage() {
            if (currentPageIndex < totalPages - 1) {
                // تأثير الاختفاء للصفحة اليمنى فقط
                rightPageDiv.classList.add('flipping');
                
                setTimeout(() => {
                    currentPageIndex++;
                    updateBookView();
                    
                    // إزالة تأثير الاختفاء بعد تغيير المحتوى
                    setTimeout(() => {
                        rightPageDiv.classList.remove('flipping');
                    }, 50);
                }, 300);
            }
        }

        function prevPage() {
            if (currentPageIndex > 0) {
                // تأثير الاختفاء للصفحة اليمنى فقط
                rightPageDiv.classList.add('flipping');
                
                setTimeout(() => {
                    currentPageIndex--;
                    updateBookView();
                    
                    // إزالة تأثير الاختفاء بعد تغيير المحتوى
                    setTimeout(() => {
                        rightPageDiv.classList.remove('flipping');
                    }, 50);
                }, 300);
            }
        }

        function goToPage(pageNumber) {
            const targetPage = parseInt(pageNumber);
            if (targetPage >= 0 && targetPage < totalPages) {
                rightPageDiv.classList.add('flipping');
                
                setTimeout(() => {
                    currentPageIndex = targetPage;
                    updateBookView();
                    
                    setTimeout(() => {
                        rightPageDiv.classList.remove('flipping');
                    }, 50);
                }, 300);
            }
        }

        function toggleFullscreen() {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => console.log(err));
            } else {
                document.exitFullscreen();
            }
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') nextPage();
            if (e.key === 'ArrowRight') prevPage();
            if (e.key === 'Escape' && document.fullscreenElement) {
                document.exitFullscreen();
            }
        });

        let touchStartX = 0;
        document.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
        });
        document.addEventListener('touchend', (e) => {
            const diff = touchStartX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 50) {
                if (diff > 0) nextPage();
                else prevPage();
            }
        });

        // النقر على الصفحات
        leftPageDiv.onclick = prevPage;
        rightPageDiv.onclick = nextPage;

        window.addEventListener('resize', updateBookView);

        document.getElementById('magazineTitle').textContent = MAGAZINE_CONFIG.title;

        (async function init() {
            const pagesLoaded = await loadPagesList();
            if (pagesLoaded) {
                await loadAllImages();
                updateBookView();
                setTimeout(() => {
                    loadingScreen.classList.add('hidden');
                }, 300);
            }
        })();
    
