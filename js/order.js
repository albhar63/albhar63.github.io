// ✨ إنشاء الجزيئات المتحركة - أكبر وأوضح
        function createParticles() {
            const particlesContainer = document.getElementById('particles');
            const particleCount = 50;
            
            for (let i = 0; i < particleCount; i++) {
                const particle = document.createElement('div');
                
                const type = Math.random();
                if (type < 0.3) {
                    particle.className = 'particle blue';
                } else if (type < 0.5) {
                    particle.className = 'particle large';
                } else {
                    particle.className = 'particle';
                }
                
                particle.style.left = Math.random() * 100 + '%';
                particle.style.animationDelay = Math.random() * 20 + 's';
                particle.style.animationDuration = (Math.random() * 10 + 15) + 's';
                particlesContainer.appendChild(particle);
            }
        }
        
        createParticles();

        // 💰 حساب التكاليف التقديري
        const discountInput = document.getElementById('discount');
        const productSelect = document.getElementById('productType');
        
        function calculateTotal() {
            const discount = parseFloat(discountInput.value) || 0;
            const productType = productSelect.value;
            
            const designPrices = {
                'كروت شخصية': 100,
                'فلاير': 150,
                'بروشور': 200,
                'بنر': 250,
                'ستيكر': 120,
                'فولدر': 180,
                'هوية بصرية': 800,
                'تصميم شعار': 300,
                'تصميم تغليف': 400,
                'إدارة سوشيال ميديا': 500,
                'أخرى': 150
            };
            
            const baseCost = designPrices[productType] || 150;
            const afterDiscount = Math.max(baseCost - discount, 0);
            const vat = afterDiscount * 0.15;
            const total = afterDiscount + vat;
            
            document.getElementById('baseCost').textContent = baseCost.toFixed(2) + ' ر.س';
            document.getElementById('taxable').textContent = afterDiscount.toFixed(2) + ' ر.س';
            document.getElementById('vat').textContent = vat.toFixed(2) + ' ر.س';
            document.getElementById('total').textContent = total.toFixed(2) + ' ر.س';
        }
        
        productSelect.addEventListener('change', calculateTotal);
        discountInput.addEventListener('input', calculateTotal);
        calculateTotal();

      // 🔗 ربط نموذج البريف مع n8n بصيغة JSON بالتوازي مع Formspree
        const orderForm = document.getElementById('orderForm');
        if (orderForm) {
            orderForm.addEventListener('submit', async function (e) {
                e.preventDefault();
                const submitBtn = orderForm.querySelector('button[type="submit"]');
                if (submitBtn) submitBtn.disabled = true;

                try {
                    const getVal = (name) => orderForm.querySelector(`[name="${name}"]`)?.value || '';
                    const payload = {
                        clientName: getVal('اسم_العميل'),
                        phone: getVal('رقم_الجوال'),
                        company: getVal('الشركة'),
                        email: getVal('البريد_الإلكتروني'),
                        serviceType: getVal('نوع_المنتج'),
                        quantity: getVal('الكمية'),
                        paperType: getVal('نوع_الورق'),
                        finishType: getVal('نوع_السلفان'),
                        dimensions: getVal('المقاس'),
                        notes: getVal('البريف')
                    };

                    await fetch('https://n8n.mohamed-omar.com/webhook/order-brief', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload),
                        signal: AbortSignal.timeout(8000)
                    });
                } catch (err) {
                    console.warn('n8n webhook skipped:', err);
                } finally {
                    orderForm.submit();
                }
            });
        }

       (function(){if(!window.chatbase||window.chatbase("getState")!=="initialized"){window.chatbase=(...arguments)=>{if(!window.chatbase.q){window.chatbase.q=[]}window.chatbase.q.push(arguments)};window.chatbase=new Proxy(window.chatbase,{get(target,prop){if(prop==="q"){return target.q}return(...args)=>target(prop,...args)}})}const onLoad=function(){const script=document.createElement("script");script.src="https://www.chatbase.co/embed.min.js";script.id="Mp5Cq6eTe0U6Gm2zNPnZf";script.domain="www.chatbase.co";document.body.appendChild(script)};if(document.readyState==="complete"){onLoad()}else{window.addEventListener("load",onLoad)}})();
