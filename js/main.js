// Kaoba Shop - Catalog Engine (V9 Premium)
const SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQfwuw3BnY0bBXh23gc35YNGzCfpxF-VIQp_5RpKUquDaRY6OXQzCCwlGGmOa_6ltRYY9Q8LR8Pzegq/pub?gid=0&single=true&output=csv';
const CONFIG_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQfwuw3BnY0bBXh23gc35YNGzCfpxF-VIQp_5RpKUquDaRY6OXQzCCwlGGmOa_6ltRYY9Q8LR8Pzegq/pub?gid=2031766089&single=true&output=csv';

let products = [];
let cart = JSON.parse(localStorage.getItem('kaoba_cart')) || [];
let selectedOptions = { size: '', color: '' };

// 1. CSV Parser (Zero 'any', robust mapping)
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) return [];

    // The first column is a quoted list of all headers, discard it and use specific indices
    // Lines format: codigo,nombre,precio,categoria,tallas,colores,descripcion,imagen_1,imagen_2,imagen_3
    return lines.slice(1).map(line => {
        const values = [];
        let startValue = 0;
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            if (line[i] === '"') inQuotes = !inQuotes;
            else if (line[i] === ',' && !inQuotes) {
                values.push(line.substring(startValue, i).trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
                startValue = i + 1;
            }
        }
        values.push(line.substring(startValue).trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
        
        return {
            codigo: values[0],
            nombre: values[1],
            precio: values[2],
            categoria: values[3],
            tallas: values[4] ? values[4].split(/[,-]/).map(v => v.trim()).filter(Boolean) : [],
            colores: values[5] ? values[5].split(/[,-]/).map(v => v.trim()).filter(Boolean) : [],
            descripcion: values[6],
            imagen_1: values[7],
            imagen_2: values[8],
            imagen_3: values[9]
        };
    });
}



// 1.5 Fetch Configuración
async function fetchConfig() {
    if (!CONFIG_SPREADSHEET_URL) return;
    try {
        const response = await fetch(CONFIG_SPREADSHEET_URL);
        const data = await response.text();
        const lines = data.trim().split('\n');
        
        let heroUrl = '';
        let topBarText = '';
        let esencia1Url = '';
        let esencia2Url = '';
        
        lines.forEach(line => {
            const cols = line.split(',');
            if (cols.length >= 2) {
                const key = cols[0].replace(/^"|"$/g, '').trim().toLowerCase();
                const val = cols[1].replace(/^"|"$/g, '').trim();
                
                if (key.includes('imagen principal') || key.includes('hero')) {
                    heroUrl = val;
                }
                if (key.includes('anuncio') || key.includes('bar')) {
                    topBarText = val;
                }
                if (key.includes('esencia 1')) esencia1Url = val;
                if (key.includes('esencia 2')) esencia2Url = val;
            }
        });
        
        const heroImg = document.getElementById('hero-main-image');
        if (heroImg && heroUrl && heroUrl.startsWith('http')) {
            heroImg.src = heroUrl;
        }
        
        const e1Img = document.getElementById('esencia-img-1');
        if (e1Img && esencia1Url && esencia1Url.startsWith('http')) {
            e1Img.src = esencia1Url;
        }

        const e2Img = document.getElementById('esencia-img-2');
        if (e2Img && esencia2Url && esencia2Url.startsWith('http')) {
            e2Img.src = esencia2Url;
        }

        const topBar = document.getElementById('top-announcement-bar');
        if (topBar && topBarText) {
            topBar.innerHTML = topBarText;
            topBar.classList.remove('hidden');
        }
    } catch (e) {
        console.warn('Error loading config CSV:', e);
    }
}

// 2. Fetch & Render
async function fetchProducts() {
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
        const response = await fetch(SPREADSHEET_URL);
        const data = await response.text();
        products = parseCSV(data);
        if (products.length === 0) throw new Error("Empty CSV");
        
        // Cargar config global (Hero Foto, Top Bar, etc)
        await fetchConfig();
        
    } catch (error) {
        console.warn('Error fetching Google Sheets. Loading local fallback data...', error);
        products = FALLBACK_PRODUCTS;
    }

    if (grid) renderProductsByCategory(products);
    if (photoSlider) renderPhotoSlider(products);
    renderDestacados(products);
}

function renderDestacados(items) {
    const destacadosSection = document.getElementById('productos-destacados');
    const destacadosGrid = document.getElementById('destacados-grid');
    if (!destacadosSection || !destacadosGrid || !items.length) return;

    // Seleccionar 4 productos diferentes aleatoriamente (o podrías definir destacarlos desde Sheets luego)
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
}

let activeFilters = { category: '', size: '', color: '' };

function renderProductsByCategory(items) {
    const gridContainer = document.getElementById('product-grid');
    if (!gridContainer) return;

    window.allProductsData = items;

    // Filters Arrays
    const categorias = [...new Set(items.map(p => p.categoria).filter(c => c))];
    const tallasSet = new Set();
    const coloresSet = new Set();
    
    items.forEach(p => {
        p.tallas.forEach(t => tallasSet.add(t));
        p.colores.forEach(c => coloresSet.add(c));
    });
    
    const tallas = [...tallasSet];
    const colores = [...coloresSet];

    // Inyectar en Sidebar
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
    
    applyCatalogFilters();
}

window.setFilter = (type, value) => {
    if (activeFilters[type] === value) activeFilters[type] = '';
    else activeFilters[type] = value;
    applyCatalogFilters();
};

window.clearCatalogFilters = () => {
    activeFilters = { category: '', size: '', color: '' };
    currentPage = 1;
    applyCatalogFilters();
};

let currentPage = 1;
const ITEMS_PER_PAGE = 12;

window.applyCatalogFilters = () => {
    const gridContainer = document.getElementById('product-grid');
    if (!gridContainer || !window.allProductsData) return;
    
    // Update active UI state
    document.querySelectorAll('.filter-btn-category').forEach(btn => btn.removeAttribute('data-active'));
    document.querySelectorAll('.filter-btn-size').forEach(btn => btn.removeAttribute('data-active'));
    document.querySelectorAll('.filter-btn-color').forEach(btn => btn.removeAttribute('data-active'));
    
    if (activeFilters.category) document.getElementById(`cat-${activeFilters.category.replace(/\s+/g, '-')}`)?.setAttribute('data-active', 'true');
    if (activeFilters.size) document.getElementById(`size-${activeFilters.size.replace(/\s+/g, '-')}`)?.setAttribute('data-active', 'true');
    if (activeFilters.color) document.getElementById(`color-${activeFilters.color.replace(/\s+/g, '-')}`)?.setAttribute('data-active', 'true');
    
    let filtered = window.allProductsData;
    
    if (activeFilters.category) filtered = filtered.filter(p => p.categoria === activeFilters.category);
    if (activeFilters.size) filtered = filtered.filter(p => p.tallas.includes(activeFilters.size));
    if (activeFilters.color) filtered = filtered.filter(p => p.colores.includes(activeFilters.color));
    
    const noProductsMsg = document.getElementById('no-products-msg');
    const loadMoreBtn = document.getElementById('load-more-container');
    
    if (filtered.length === 0) {
        gridContainer.innerHTML = '';
        if(noProductsMsg) noProductsMsg.classList.remove('hidden');
        if(loadMoreBtn) loadMoreBtn.classList.add('hidden');
        return;
    }
    
    if (noProductsMsg) noProductsMsg.classList.add('hidden');

    // Pagination Logic
    const startIdx = 0;
    const endIdx = currentPage * ITEMS_PER_PAGE;
    const paginatedItems = filtered.slice(startIdx, endIdx);

    // Show or hide Load More button
    if (loadMoreBtn) {
        if (filtered.length > endIdx) {
            loadMoreBtn.classList.remove('hidden');
        } else {
            loadMoreBtn.classList.add('hidden');
        }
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

window.filterByCategory = (cat) => {
    activeFilters.category = cat;
    currentPage = 1;
    applyCatalogFilters();
};

window.setFilter = (type, value) => {
    if (activeFilters[type] === value) activeFilters[type] = '';
    else activeFilters[type] = value;
    currentPage = 1;
    applyCatalogFilters();
};

window.loadMoreProducts = () => {
    currentPage++;
    applyCatalogFilters(true); // true = append
};

function renderPhotoSlider(items) {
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
}

// 3. Modal Logic
window.openProductModal = (id) => {
    const p = products.find(prod => prod.codigo === id);
    if (!p) return;

    const modalOverlay = document.getElementById('product-modal-overlay');
    const content = document.getElementById('modal-content');

    selectedOptions = { size: p.tallas[0] || '', color: p.colores[0] || '' };

    // RELATED / CROSS-SELL PRODUCTS
    const relatedProducts = products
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
                <!-- Navigation Buttons -->
                ${(p.imagen_2 || p.imagen_3) ? `
                    <div class="swiper-button-prev !bg-white/80 !w-8 !h-8 md:!w-10 md:!h-10 !rounded-full !text-brand-dark shadow-sm backdrop-blur-sm after:!text-sm"></div>
                    <div class="swiper-button-next !bg-white/80 !w-8 !h-8 md:!w-10 md:!h-10 !rounded-full !text-brand-dark shadow-sm backdrop-blur-sm after:!text-sm"></div>
                ` : ''}
                <div class="swiper-pagination !bottom-4"></div>
            </div>
        </div>
        <div class="w-full md:w-1/2 flex flex-col bg-white overflow-y-auto" style="max-height: 100vh;">
            <div class="p-6 md:p-10 flex flex-col h-full">
                <h4 class="text-[10px] font-bold text-gray-500 uppercase tracking-[0.3em] mb-2">${p.categoria}</h4>
                <h2 class="text-2xl md:text-4xl font-serif mb-4 uppercase tracking-wider text-brand-dark leading-tight">${p.nombre}</h2>
                <p class="text-gray-600 text-xs md:text-sm mb-6 leading-relaxed font-light">${p.descripcion}</p>
                
                <div class="mb-6">
                    <p class="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">Seleccionar Talla</p>
                    <div class="flex gap-2 flex-wrap">
                        ${p.tallas.map(t => `<div onclick="selectOption('size', '${t}', this)" class="option-chip ${t === selectedOptions.size ? 'active' : ''}">${t}</div>`).join('')}
                    </div>
                </div>

                <div class="mb-8">
                    <p class="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">Seleccionar Color</p>
                    <div class="flex gap-2 flex-wrap">
                        ${p.colores.map(c => `<div onclick="selectOption('color', '${c}', this)" class="option-chip ${c === selectedOptions.color ? 'active' : ''}">${c}</div>`).join('')}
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
    
    // Initialize Drag Swiper Support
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

window.closeProductModal = () => {
    const modalOverlay = document.getElementById('product-modal-overlay');
    modalOverlay.classList.add('opacity-0');
    setTimeout(() => {
        modalOverlay.classList.add('hidden');
        document.body.classList.remove('modal-open');
    }, 300);
};

window.selectOption = (type, value, el) => {
    selectedOptions[type] = value;
    el.parentElement.querySelectorAll('.option-chip').forEach(chip => chip.classList.remove('active'));
    el.classList.add('active');
};

// 4. Cart Logic
function addToCart(id, name, price, image) {
    const uniqueId = `${id}-${selectedOptions.size}-${selectedOptions.color}`;
    const existing = cart.find(item => item.uniqueId === uniqueId);
    
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ 
            uniqueId, 
            id, 
            name, 
            price, 
            image, 
            size: selectedOptions.size, 
            color: selectedOptions.color,
            quantity: 1 
        });
    }
    
    updateUI();
    closeProductModal();
    
    Swal.fire({
        title: '¡Añadido!',
        text: `${name} (${selectedOptions.size}/${selectedOptions.color})`,
        icon: 'success',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 1500
    });
}

function updateUI() {
    const cartContainer = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    const countEl = document.querySelector('.cart-count');
    let total = 0;
    let count = 0;

    if (cartContainer) {
        cartContainer.innerHTML = cart.map((item, i) => {
            total += item.price * item.quantity;
            count += item.quantity;
            return `
                <div class="flex gap-5 items-center p-4 bg-white border border-gray-100 rounded-sm">
                    <img src="${item.image}" class="w-16 h-16 object-cover rounded-sm">
                    <div class="flex-1">
                        <div class="flex justify-between">
                            <h4 class="font-bold text-sm uppercase tracking-wider">${item.name}</h4>
                            <button onclick="changeQty(${i}, -${item.quantity})" class="text-gray-300 hover:text-red-500 ml-2"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                        </div>
                        <p class="text-[8px] font-bold text-gray-400 uppercase tracking-widest mt-1">${item.size} / ${item.color} - ${item.id}</p>
                        <div class="flex justify-between items-center mt-3">
                             <span class="font-bold text-brand-dark text-sm">$${(item.price * item.quantity).toLocaleString()}</span>
                             <div class="flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-sm border border-gray-100">
                                <button onclick="changeQty(${i}, -1)" class="w-4 h-4 flex items-center justify-center text-xs font-bold">-</button>
                                <span class="text-xs font-bold text-gray-600">${item.quantity}</span>
                                <button onclick="changeQty(${i}, 1)" class="w-4 h-4 flex items-center justify-center text-xs font-bold">+</button>
                             </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    if (totalEl) totalEl.innerText = `$${total.toLocaleString()}`;
    if (countEl) countEl.innerText = count;
    localStorage.setItem('kaoba_cart', JSON.stringify(cart));
    
    // Auto-hide the form if cart was just emptied
    if (cart.length === 0 && window.cancelCheckout) {
        window.cancelCheckout();
    }
    
    if (window.lucide) lucide.createIcons();
}

window.changeQty = (index, delta) => {
    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) cart.splice(index, 1);
    updateUI();
};

// 5. Checkout
window.initCheckout = () => {
    if (cart.length === 0) return;
    const form = document.getElementById('checkout-form');
    const btn = document.getElementById('show-checkout-btn');
    if (form && btn) {
        form.classList.remove('hidden');
        btn.classList.add('hidden');
    }
};

window.cancelCheckout = () => {
    const form = document.getElementById('checkout-form');
    const btn = document.getElementById('show-checkout-btn');
    if (form && btn) {
        form.classList.add('hidden');
        btn.classList.remove('hidden');
    }
};

window.submitOrder = () => {
    if (cart.length === 0) return;

    const name = document.getElementById('cust-name').value.trim();
    const address = document.getElementById('cust-address').value.trim();
    const city = document.getElementById('cust-city').value.trim();

    if (!name || !address || !city) {
        if (window.Swal) {
            Swal.fire({
                icon: 'warning',
                title: 'Faltan datos',
                text: 'Por favor, completa tu nombre, dirección y ciudad para el envío.',
                confirmButtonColor: '#ff4d85'
            });
        }
        return;
    }

    let msg = `¡Hola Kaoba Shop! 🎀 Soy *${name}* y me encantaría pedir estos productos exclusivos:\n\n`;
    msg += `📍 *Mis Datos de Envío:*\n`;
    msg += `Dirección: ${address}\n`;
    msg += `Ciudad: ${city}\n\n`;
    msg += `🛍️ *Mi Pedido:*\n`;
    
    cart.forEach(item => {
        msg += `✨ *${item.name}* (${item.id})\n📏 Talla: ${item.size}\n🎨 Color: ${item.color}\n📦 Cantidad: ${item.quantity}\n💰 Subtotal: $${(item.price * item.quantity).toLocaleString()}\n\n`;
    });
    
    const total = cart.reduce((s, i) => s + (i.price * i.quantity), 0);
    msg += `✅ *PAGO TOTAL: $${total.toLocaleString()}*`;
    
    // TRACKING HOOKS
    try {
        if (window.fbq) fbq('track', 'Purchase', { value: total, currency: 'COP' });
        if (window.ttq) ttq.track('CompletePayment', { value: total, currency: 'COP' });
    } catch(e) {}

    window.open(`https://wa.me/573028645014?text=${encodeURIComponent(msg)}`, '_blank');
};

// 6. Bootstrap
document.addEventListener('DOMContentLoaded', () => {
    // Only attempt to fetch products and setup cart if the containers exist
    if (document.getElementById('product-grid') || document.getElementById('home-photo-slider')) {
        fetchProducts();
    }
    
    if (document.getElementById('cart-items')) {
        updateUI();
        
        const sidebar = document.getElementById('cart-sidebar');
        const overlay = document.getElementById('cart-overlay');
        
        document.getElementById('open-cart')?.addEventListener('click', () => {
            if (sidebar && overlay) {
                sidebar.classList.remove('translate-x-full');
                overlay.classList.remove('hidden');
            }
        });

        document.getElementById('close-cart')?.addEventListener('click', () => {
            if (sidebar && overlay) {
                sidebar.classList.add('translate-x-full');
                overlay.classList.add('hidden');
            }
        });

        overlay?.addEventListener('click', () => {
            if (sidebar && overlay) {
                sidebar.classList.add('translate-x-full');
                overlay.classList.add('hidden');
            }
        });
    }
});
