/**
 * Kaoba Shop - Catalog & Display
 * Logic for fetching products and rendering them in grids/sliders.
 */

window.products = [];
window.activeFilters = { category: '', size: '', color: '' };
window.currentPage = 1;
window.ITEMS_PER_PAGE = 12;

window.fetchProducts = async function() {
    const grid = document.getElementById('product-grid');
    const photoSlider = document.getElementById('home-photo-slider');

    if (grid) {
        grid.innerHTML = Array(6).fill(0).map(() => `
            <div class="bg-white p-2 animate-pulse border border-gray-50">
                <div class="h-80 bg-gray-100 mb-6 rounded-sm"></div>
                <div class="h-4 w-full bg-gray-100 mb-4 rounded-sm"></div>
                <div class="h-8 w-24 bg-gray-100 rounded-sm"></div>
            </div>
        `).join('');
    }

    try {
        const response = await fetch(window.SPREADSHEET_URL);
        const data = await response.text();
        window.products = window.parseCSV(data);
        if (window.products.length === 0) throw new Error("Empty CSV");
        
        await window.fetchConfig();
        
    } catch (error) {
        console.warn('Error fetching Google Sheets. Loading fallback content...', error);
        // window.products = FALLBACK_PRODUCTS; // If you have fallback data
    }

    if (grid) window.renderProductsByCategory(window.products);
    if (photoSlider) window.renderPhotoSlider(window.products);
    window.renderDestacados(window.products);
};

window.renderDestacados = function(items) {
    const destacadosSection = document.getElementById('productos-destacados');
    const destacadosGrid = document.getElementById('destacados-grid');
    if (!destacadosSection || !destacadosGrid || !items.length) return;

    const selected = [...items].sort(() => 0.5 - Math.random()).slice(0, 4);

    destacadosGrid.innerHTML = selected.map(p => {
        const price = parseInt(p.precio) * 1000;
        return `
            <div onclick="openProductModal('${p.codigo}')" class="w-64 md:w-72 flex-shrink-0 cursor-pointer group snap-center bg-gray-50 border border-transparent hover:border-brand-primary/20 transition-all">
               <div class="relative h-80 overflow-hidden">
                    <img src="${p.imagen_1}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
                    <div class="absolute top-2 right-2 bg-brand-primary text-white text-[8px] uppercase tracking-widest px-2 py-1 font-bold">Top Choice</div>
               </div>
               <div class="p-4 bg-white text-center">
                   <h4 class="font-normal text-sm uppercase tracking-wider mb-1 text-gray-800 truncate">${p.nombre}</h4>
                   <p class="font-bold text-brand-dark">$${price.toLocaleString()}</p>
               </div>
            </div>
        `;
    }).join('');

    destacadosSection.classList.remove('hidden');
};

window.renderProductsByCategory = function(items) {
    const gridContainer = document.getElementById('product-grid');
    if (!gridContainer) return;

    window.allProductsData = items;

    const categorias = [...new Set(items.map(p => p.categoria).filter(c => c))];
    const tallasSet = new Set();
    const coloresSet = new Set();
    
    items.forEach(p => {
        p.tallas.forEach(t => tallasSet.add(t));
        p.colores.forEach(c => coloresSet.add(c));
    });
    
    const tallas = [...tallasSet];
    const colores = [...coloresSet];

    const catContainer = document.getElementById('filter-categories');
    if (catContainer) {
        catContainer.innerHTML = categorias.map(cat => `
            <button onclick="setFilter('category', '${cat}')" id="cat-${cat.replace(/\s+/g, '-')}" class="filter-btn-category text-left text-xs uppercase tracking-widest text-gray-400 hover:text-brand-dark transition-colors py-1 data-[active=true]:font-bold data-[active=true]:text-brand-primary">
                ${cat}
            </button>
        `).join('');
    }
    
    const sizeContainer = document.getElementById('filter-sizes');
    if (sizeContainer) {
        sizeContainer.innerHTML = tallas.map(t => `
            <button onclick="setFilter('size', '${t}')" id="size-${t.replace(/\s+/g, '-')}" class="filter-btn-size w-8 h-8 flex items-center justify-center border border-gray-200 text-[10px] font-bold uppercase text-gray-500 hover:border-brand-dark transition-all data-[active=true]:bg-brand-dark data-[active=true]:text-white data-[active=true]:border-brand-dark">
                ${t}
            </button>
        `).join('');
    }
    
    const colorsContainer = document.getElementById('filter-colors');
    if (colorsContainer) {
        colorsContainer.innerHTML = colores.map(c => `
            <button onclick="setFilter('color', '${c}')" id="color-${c.replace(/\s+/g, '-')}" class="filter-btn-color px-3 py-1 border border-gray-200 text-[10px] font-bold uppercase text-gray-500 hover:border-brand-dark transition-all data-[active=true]:bg-brand-dark data-[active=true]:text-white data-[active=true]:border-brand-dark">
                ${c}
            </button>
        `).join('');
    }
    
    window.applyCatalogFilters();
};

window.applyCatalogFilters = function() {
    const gridContainer = document.getElementById('product-grid');
    if (!gridContainer || !window.allProductsData) return;
    
    document.querySelectorAll('.filter-btn-category').forEach(btn => btn.removeAttribute('data-active'));
    document.querySelectorAll('.filter-btn-size').forEach(btn => btn.removeAttribute('data-active'));
    document.querySelectorAll('.filter-btn-color').forEach(btn => btn.removeAttribute('data-active'));
    
    if (window.activeFilters.category) document.getElementById(`cat-${window.activeFilters.category.replace(/\s+/g, '-')}`)?.setAttribute('data-active', 'true');
    if (window.activeFilters.size) document.getElementById(`size-${window.activeFilters.size.replace(/\s+/g, '-')}`)?.setAttribute('data-active', 'true');
    if (window.activeFilters.color) document.getElementById(`color-${window.activeFilters.color.replace(/\s+/g, '-')}`)?.setAttribute('data-active', 'true');
    
    let filtered = window.allProductsData;
    
    if (window.activeFilters.category) filtered = filtered.filter(p => p.categoria === window.activeFilters.category);
    if (window.activeFilters.size) filtered = filtered.filter(p => p.tallas.includes(window.activeFilters.size));
    if (window.activeFilters.color) filtered = filtered.filter(p => p.colores.includes(window.activeFilters.color));
    
    const noProductsMsg = document.getElementById('no-products-msg');
    const loadMoreBtn = document.getElementById('load-more-container');
    
    if (filtered.length === 0) {
        gridContainer.innerHTML = '';
        if(noProductsMsg) noProductsMsg.classList.remove('hidden');
        if(loadMoreBtn) loadMoreBtn.classList.add('hidden');
        return;
    }
    
    if (noProductsMsg) noProductsMsg.classList.add('hidden');

    const endIdx = window.currentPage * window.ITEMS_PER_PAGE;
    const paginatedItems = filtered.slice(0, endIdx);

    if (loadMoreBtn) {
        if (filtered.length > endIdx) loadMoreBtn.classList.remove('hidden');
        else loadMoreBtn.classList.add('hidden');
    }

    gridContainer.innerHTML = paginatedItems.map(p => {
        const price = parseInt(p.precio) * 1000;
        return `
            <div onclick="openProductModal('${p.codigo}')" class="w-full sm:w-64 flex-shrink-0 cursor-pointer group bg-white border border-transparent hover:border-gray-100 transition-colors animate-fade-in p-2">
               <div class="relative h-80 overflow-hidden rounded-sm mb-4 bg-gray-50">
                    <img src="${p.imagen_1}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
                    <div class="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span class="bg-white text-black px-6 py-3 text-[10px] font-bold uppercase tracking-widest shadow-2xl">Visualizar</span>
                    </div>
               </div>
               <h3 class="font-normal text-xs md:text-sm uppercase tracking-wider mb-2 text-gray-800">${p.nombre}</h3>
               <div class="flex justify-between items-center mt-3">
                   <span class="text-sm font-bold text-black">$${price.toLocaleString()}</span>
                   <span class="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-400">${p.codigo}</span>
               </div>
            </div>
        `;
    }).join('');

    if (window.lucide) lucide.createIcons();
};

window.setFilter = function(type, value) {
    if (window.activeFilters[type] === value) window.activeFilters[type] = '';
    else window.activeFilters[type] = value;
    window.currentPage = 1;
    window.applyCatalogFilters();
};

window.clearCatalogFilters = function() {
    window.activeFilters = { category: '', size: '', color: '' };
    window.currentPage = 1;
    window.applyCatalogFilters();
};

window.loadMoreProducts = function() {
    window.currentPage++;
    window.applyCatalogFilters();
};

window.renderPhotoSlider = function(items) {
    const slider = document.getElementById('home-photo-slider');
    if (!slider) return;

    let photos = [];
    items.forEach(p => {
        if(p.imagen_1) photos.push(p.imagen_1);
        if(p.imagen_2) photos.push(p.imagen_2);
        if(p.imagen_3) photos.push(p.imagen_3);
    });

    slider.innerHTML = photos.map(url => `
        <div class="swiper-slide w-64 md:w-[350px]">
            <img src="${url}" class="w-full h-[400px] md:h-[500px] object-cover rounded-sm shadow-sm">
        </div>
    `).join('');

    if (window.Swiper) {
        new Swiper(".photoSwiper", {
            slidesPerView: "auto",
            spaceBetween: 20,
            freeMode: true,
            autoplay: { delay: 2500, disableOnInteraction: false },
            loop: true
        });
    }
};
