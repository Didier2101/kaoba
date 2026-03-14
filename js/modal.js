/**
 * Kaoba Shop - Product Modal
 * Handles opening, closing, and updating the product detail modal.
 */

window.selectedOptions = { size: '', color: '' };

window.openProductModal = function(id) {
    const p = window.products.find(prod => prod.codigo === id);
    if (!p) return;

    const modalOverlay = document.getElementById('product-modal-overlay');
    const content = document.getElementById('modal-content');

    window.selectedOptions = { size: p.tallas[0] || '', color: p.colores[0] || '' };

    const relatedProducts = window.products
        .filter(prod => prod.categoria === p.categoria && prod.codigo !== p.codigo)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);
        
    let relatedHTML = '';
    if (relatedProducts.length > 0) {
        relatedHTML = `
            <div class="mt-12 pt-8 border-t border-gray-100">
                <p class="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-4 text-center md:text-left">Completa tu look</p>
                <div class="flex gap-4 overflow-x-auto pb-4 hide-scroll">
                    ${relatedProducts.map(rp => `
                        <div onclick="closeProductModal(); setTimeout(() => openProductModal('${rp.codigo}'), 300)" class="w-24 md:w-28 flex-shrink-0 cursor-pointer group">
                            <img src="${rp.imagen_1}" class="w-full h-32 md:h-36 object-cover rounded-sm mb-2 group-hover:opacity-80 transition-opacity">
                            <p class="text-[8px] uppercase tracking-widest text-gray-800 font-bold truncate">${rp.nombre}</p>
                            <p class="text-[9px] text-brand-dark">$${(parseInt(rp.precio) * 1000).toLocaleString()}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    content.innerHTML = `
        <div class="w-full md:w-1/2 h-[50vh] md:h-full bg-gray-50 flex shadow-inner relative">
            <div id="modal-carousel" class="swiper modalSwiper w-full h-full">
                <div class="swiper-wrapper">
                    <div class="swiper-slide"><img src="${p.imagen_1}" class="w-full h-full object-cover"></div>
                    ${p.imagen_2 ? `<div class="swiper-slide"><img src="${p.imagen_2}" class="w-full h-full object-cover"></div>` : ''}
                    ${p.imagen_3 ? `<div class="swiper-slide"><img src="${p.imagen_3}" class="w-full h-full object-cover"></div>` : ''}
                </div>
                ${(p.imagen_2 || p.imagen_3) ? `
                    <div class="swiper-button-prev !bg-white/80 !w-8 !h-8 md:!w-10 md:!h-10 !rounded-full !text-brand-dark shadow-sm backdrop-blur-sm after:!text-sm"></div>
                    <div class="swiper-button-next !bg-white/80 !w-8 !h-8 md:!w-10 md:!h-10 !rounded-full !text-brand-dark shadow-sm backdrop-blur-sm after:!text-sm"></div>
                ` : ''}
                <div class="swiper-pagination !bottom-4"></div>
            </div>
        </div>
        <div class="w-full md:w-1/2 flex flex-col bg-white modal-info-col">
            <div class="p-6 md:p-10 flex flex-col h-full">
                <h4 class="text-[10px] font-bold text-gray-500 uppercase tracking-[0.3em] mb-2">${p.categoria}</h4>
                <h2 class="text-2xl md:text-4xl font-serif mb-4 uppercase tracking-wider text-brand-dark leading-tight">${p.nombre}</h2>
                <p class="text-gray-600 text-xs md:text-sm mb-6 leading-relaxed font-light">${p.descripcion}</p>
                
                <div class="mb-6">
                    <p class="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">Seleccionar Talla</p>
                    <div class="flex gap-2 flex-wrap">
                        ${p.tallas.map(t => `<div onclick="selectOption('size', '${t}', this)" class="option-chip ${t === window.selectedOptions.size ? 'active' : ''}">${t}</div>`).join('')}
                    </div>
                </div>

                <div class="mb-8">
                    <p class="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">Seleccionar Color</p>
                    <div class="flex gap-2 flex-wrap">
                        ${p.colores.map(c => `<div onclick="selectOption('color', '${c}', this)" class="option-chip ${c === window.selectedOptions.color ? 'active' : ''}">${c}</div>`).join('')}
                    </div>
                </div>

                <div class="flex flex-col sm:flex-row gap-4 mt-auto border-t border-gray-100 pt-6 items-center">
                    <div class="text-xl md:text-2xl font-bold text-brand-dark w-full sm:w-auto text-center sm:text-left">$${(parseInt(p.precio) * 1000).toLocaleString()}</div>
                    <button onclick="addToCart('${p.codigo}', '${p.nombre}', ${parseInt(p.precio) * 1000}, '${p.imagen_1}')" class="premium-btn flex-1 sm:ml-auto w-full text-xs">
                        Añadir al Closet
                    </button>
                </div>
                
                ${relatedHTML}
            </div>
        </div>
    `;

    modalOverlay.classList.remove('hidden');
    document.body.classList.add('modal-open');
    setTimeout(() => modalOverlay.classList.remove('opacity-0'), 10);
    
    if (window.lucide) lucide.createIcons();
    
    if (window.Swiper) {
        new Swiper(".modalSwiper", {
            grabCursor: true,
            pagination: { el: ".swiper-pagination", clickable: true },
            navigation: {
                nextEl: '.swiper-button-next',
                prevEl: '.swiper-button-prev',
            }
        });
    }
};

window.closeProductModal = function() {
    const modalOverlay = document.getElementById('product-modal-overlay');
    if (!modalOverlay) return;
    modalOverlay.classList.add('opacity-0');
    setTimeout(() => {
        modalOverlay.classList.add('hidden');
        document.body.classList.remove('modal-open');
    }, 300);
};

window.selectOption = function(type, value, el) {
    window.selectedOptions[type] = value;
    el.parentElement.querySelectorAll('.option-chip').forEach(chip => chip.classList.remove('active'));
    el.classList.add('active');
};
