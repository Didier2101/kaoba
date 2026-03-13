// Kaoba Shop - Catalog Engine (V9 Premium)
const SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQfwuw3BnY0bBXh23gc35YNGzCfpxF-VIQp_5RpKUquDaRY6OXQzCCwlGGmOa_6ltRYY9Q8LR8Pzegq/pub?gid=0&single=true&output=csv';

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
        const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        return {
            codigo: values[0],
            nombre: values[1],
            precio: values[2],
            categoria: values[3],
            tallas: values[4] ? values[4].split('-') : [],
            colores: values[5] ? values[5].split('-') : [],
            descripcion: values[6],
            imagen_1: values[7],
            imagen_2: values[8],
            imagen_3: values[9]
        };
    });
}

// Fallback Data if Google Sheets blocked (CORS)
const FALLBACK_PRODUCTS = [
    {
        codigo: 'KB-001', nombre: 'Blazer Rosa Pastel', precio: '120', categoria: 'Chaquetas',
        tallas: ['S', 'M', 'L'], colores: ['Rosa'], descripcion: 'Blazer elegante con corte entallado, ideal para lucir profesional y a la moda.',
        imagen_1: 'https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=800&auto=format&fit=crop',
        imagen_2: 'https://images.unsplash.com/photo-1591561954557-26941169b49e?q=80&w=800&auto=format&fit=crop', imagen_3: ''
    },
    {
        codigo: 'KB-002', nombre: 'Conjunto Ejecutivo', precio: '150', categoria: 'Conjuntos',
        tallas: ['M', 'L'], colores: ['Negro', 'Beige'], descripcion: 'Conjunto de dos piezas perfecto para la oficina o eventos formales. Comodidad y estilo.',
        imagen_1: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?q=80&w=800&auto=format&fit=crop',
        imagen_2: '', imagen_3: ''
    },
    {
        codigo: 'KB-003', nombre: 'Chaqueta Denim White', precio: '135', categoria: 'Chaquetas',
        tallas: ['S', 'M'], colores: ['Blanco'], descripcion: 'Chaqueta en denim blanco premium, una pieza versátil y obligatoria en cualquier outfit.',
        imagen_1: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=800&auto=format&fit=crop',
        imagen_2: '', imagen_3: ''
    }
];

// 2. Fetch & Render
async function fetchProducts() {
    const grid = document.getElementById('product-grid');
    const photoSlider = document.getElementById('home-photo-slider');

    if (grid) {
        grid.innerHTML = Array(6).fill(0).map(() => `
            <div class="bg-white rounded-[2.5rem] p-4 animate-pulse">
                <div class="h-80 bg-gray-100 rounded-[2rem] mb-6"></div>
                <div class="h-4 w-full bg-gray-100 rounded mb-4"></div>
                <div class="h-8 w-24 bg-gray-100 rounded"></div>
            </div>
        `).join('');
    }

    try {
        const response = await fetch(SPREADSHEET_URL);
        const data = await response.text();
        products = parseCSV(data);
        if (products.length === 0) throw new Error("Empty CSV");
    } catch (error) {
        console.warn('Error fetching Google Sheets. Loading local fallback data...', error);
        products = FALLBACK_PRODUCTS;
    }

    if (grid) renderProductsByCategory(products);
    if (photoSlider) renderPhotoSlider(products);
}

function renderProductsByCategory(items) {
    const gridContainer = document.getElementById('product-grid');
    if (!gridContainer) return;

    // Quitamos la clase grid-refined del contenedor padre porque vamos a agrupar por secciones
    gridContainer.classList.remove('product-grid-refined');
    
    // Extraer categorias unicas
    const categorias = [...new Set(items.map(p => p.categoria).filter(c => c))];
    
    // Inyectar Tabs en el DOM si el contenedor existe
    const tabsContainer = document.getElementById('category-tabs');
    if (tabsContainer) {
        tabsContainer.innerHTML = categorias.map((cat, index) => `
            <button onclick="filterByCategory('${cat}')" id="tab-${cat.replace(/\s+/g, '-')}" class="category-tab px-6 py-3 rounded-full font-bold text-sm transition-all border-2 ${index === 0 ? 'bg-brand-primary text-brand-light border-brand-primary' : 'bg-transparent text-gray-500 border-gray-200 hover:border-brand-primary/50 hover:text-brand-primary'}">
                ${cat}
            </button>
        `).join('');
    }

    // Guardar referencia global para el filtro
    window.allProductsData = items;
    
    // Renderizar la primera categoría por defecto si hay categorias
    if (categorias.length > 0) {
        filterByCategory(categorias[0]);
    }
}

window.filterByCategory = (catSelected) => {
    const gridContainer = document.getElementById('product-grid');
    if (!gridContainer || !window.allProductsData) return;

    // Actualizar estilos activos de los Tabs
    document.querySelectorAll('.category-tab').forEach(tab => {
        tab.classList.remove('bg-brand-primary', 'text-brand-light', 'border-brand-primary');
        tab.classList.add('bg-transparent', 'text-gray-700', 'border-gray-300');
    });

    const activeTab = document.getElementById(`tab-${catSelected.replace(/\s+/g, '-')}`);
    if (activeTab) {
        activeTab.classList.remove('bg-transparent', 'text-gray-700', 'border-gray-300');
        activeTab.classList.add('bg-brand-primary', 'text-brand-light', 'border-brand-primary');
    }

    const catProducts = window.allProductsData.filter(p => p.categoria === catSelected);

    gridContainer.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16 animate-fade-in">
            ${catProducts.map(p => {
                const price = parseInt(p.precio) * 1000;
                return `
                    <div onclick="openProductModal('${p.codigo}')" class="product-item product-card bg-white rounded-[2.5rem] p-4 group cursor-pointer inline-block w-full" data-aos-disabled="true">
                        <div class="relative h-96 rounded-[2rem] overflow-hidden mb-6">
                            <img src="${p.imagen_1}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700">
                            <div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span class="bg-brand-light text-brand-dark px-6 py-3 rounded-full font-black text-xs uppercase tracking-widest shadow-2xl">Ver Detalle</span>
                            </div>
                        </div>
                        <h3 class="font-bold text-xl mb-2">${p.nombre}</h3>
                        <div class="flex justify-between items-center">
                            <span class="text-2xl font-black text-brand-primary italic">$${price.toLocaleString()}</span>
                            <span class="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">${p.codigo}</span>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;

    if (window.lucide) lucide.createIcons();
}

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
        <div class="swiper-slide w-64 md:w-80">
            <img src="${url}" class="w-full h-[300px] md:h-[450px] object-cover rounded-[2rem] shadow-lg">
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

    content.innerHTML = `
        <div class="w-full md:w-1/2 h-[50vh] md:h-full bg-gray-50 flex items-center justify-center relative">
            <div id="modal-carousel" class="swiper modalSwiper w-full h-full">
                <div class="swiper-wrapper">
                    <div class="swiper-slide"><img src="${p.imagen_1}" class="w-full h-full object-cover"></div>
                    ${p.imagen_2 ? `<div class="swiper-slide"><img src="${p.imagen_2}" class="w-full h-full object-cover"></div>` : ''}
                    ${p.imagen_3 ? `<div class="swiper-slide"><img src="${p.imagen_3}" class="w-full h-full object-cover"></div>` : ''}
                </div>
                <div class="swiper-pagination !bottom-8"></div>
            </div>
        </div>
        <div class="w-full md:w-1/2 p-8 md:p-16 flex flex-col justify-center">
            <h4 class="text-xs font-black text-brand-primary uppercase tracking-[0.3em] mb-4">${p.categoria}</h4>
            <h2 class="text-4xl md:text-5xl font-serif font-black mb-6 italic leading-tight">${p.nombre}</h2>
            <p class="text-gray-700 text-base mb-10 leading-relaxed">${p.descripcion}</p>
            
            <div class="mb-8">
                <p class="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-4">Tallas Disponibles</p>
                <div class="flex gap-3">
                    ${p.tallas.map(t => `<div onclick="selectOption('size', '${t}', this)" class="option-chip ${t === selectedOptions.size ? 'active' : ''}">${t}</div>`).join('')}
                </div>
            </div>

            <div class="mb-12">
                <p class="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-4">Colores</p>
                <div class="flex gap-3">
                    ${p.colores.map(c => `<div onclick="selectOption('color', '${c}', this)" class="option-chip ${c === selectedOptions.color ? 'active' : ''}">${c}</div>`).join('')}
                </div>
            </div>

            <div class="flex flex-col md:flex-row gap-4 mt-auto">
                <div class="text-4xl font-black text-brand-dark italic mb-4 md:mb-0">$${(parseInt(p.precio) * 1000).toLocaleString()}</div>
                <button onclick="addToCart('${p.codigo}', '${p.nombre}', ${parseInt(p.precio) * 1000}, '${p.imagen_1}')" class="premium-btn flex-1 md:ml-8">
                    Añadir al Closet
                </button>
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
            pagination: { el: ".swiper-pagination", clickable: true }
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
                <div class="flex gap-5 items-center p-4 bg-gray-50 rounded-3xl">
                    <img src="${item.image}" class="w-16 h-16 object-cover rounded-xl">
                    <div class="flex-1">
                        <div class="flex justify-between">
                            <h4 class="font-bold text-sm">${item.name}</h4>
                            <button onclick="changeQty(${i}, -${item.quantity})" class="text-gray-300 hover:text-red-500"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                        </div>
                        <p class="text-[8px] font-black text-gray-400 uppercase tracking-widest mt-1">${item.size} / ${item.color} - ${item.id}</p>
                        <div class="flex justify-between items-center mt-2">
                             <span class="font-black text-brand-primary text-sm">$${(item.price * item.quantity).toLocaleString()}</span>
                             <div class="flex items-center gap-2 bg-white px-2 py-1 rounded-lg border border-gray-100">
                                <button onclick="changeQty(${i}, -1)" class="w-4 h-4 flex items-center justify-center text-xs font-black">-</button>
                                <span class="text-xs font-black">${item.quantity}</span>
                                <button onclick="changeQty(${i}, 1)" class="w-4 h-4 flex items-center justify-center text-xs font-black">+</button>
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
