'use strict';
const images=JSON.parse(document.getElementById('embedded-images').textContent);
document.querySelectorAll('img[data-image]').forEach(img=>{img.src=images[img.dataset.image]});
const filters=document.querySelector('.filters');filters.hidden=false;
const buttons=[...filters.querySelectorAll('button')];
buttons.forEach(button=>button.addEventListener('click',()=>{
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 let count=0;document.querySelectorAll('.project').forEach(card=>{const show=button.dataset.filter==='all'||card.dataset.category===button.dataset.filter;card.hidden=!show;if(show)count++});
 document.getElementById('filter-status').textContent='عدد الأعمال المعروضة: '+count;
}));
