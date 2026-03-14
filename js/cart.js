/**
 * Kaoba Shop - Cart & Checkout
 * Handles shopping bag state, UI updates, and WhatsApp order submission.
 */

window.cart = JSON.parse(localStorage.getItem('kaoba_cart')) || [];

window.addToCart = function(id, name, price, image) {
    const uniqueId = `${id}-${window.selectedOptions.size}-${window.selectedOptions.color}`;
    const existing = window.cart.find(item => item.uniqueId === uniqueId);
    
    if (existing) {
        existing.quantity += 1;
    } else {
        window.cart.push({ 
            uniqueId, 
            id, 
            name, 
            price, 
            image, 
            size: window.selectedOptions.size, 
            color: window.selectedOptions.color,
            quantity: 1 
        });
    }
    
    window.updateUI();
    window.closeProductModal();
    
    if (window.Swal) {
        Swal.fire({
            title: '¡Añadido!',
            text: `${name} (${window.selectedOptions.size}/${window.selectedOptions.color})`,
            icon: 'success',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 1500
        });
    }
};

window.updateUI = function() {
    const cartContainer = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    const countEl = document.querySelector('.cart-count');
    let total = 0;
    let count = 0;

    if (cartContainer) {
        cartContainer.innerHTML = window.cart.map((item, i) => {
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
    localStorage.setItem('kaoba_cart', JSON.stringify(window.cart));
    
    if (window.cart.length === 0 && window.cancelCheckout) {
        window.cancelCheckout();
    }
    
    if (window.lucide) lucide.createIcons();
};

window.changeQty = function(index, delta) {
    window.cart[index].quantity += delta;
    if (window.cart[index].quantity <= 0) window.cart.splice(index, 1);
    window.updateUI();
};

window.initCheckout = function() {
    if (window.cart.length === 0) return;
    const form = document.getElementById('checkout-form');
    const btn = document.getElementById('show-checkout-btn');
    if (form && btn) {
        form.classList.remove('hidden');
        btn.classList.add('hidden');
    }
};

window.cancelCheckout = function() {
    const form = document.getElementById('checkout-form');
    const btn = document.getElementById('show-checkout-btn');
    if (form && btn) {
        form.classList.add('hidden');
        btn.classList.remove('hidden');
    }
};

window.submitOrder = function() {
    if (window.cart.length === 0) return;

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
    
    window.cart.forEach(item => {
        msg += `✨ *${item.name}* (${item.id})\n📏 Talla: ${item.size}\n🎨 Color: ${item.color}\n📦 Cantidad: ${item.quantity}\n💰 Subtotal: $${(item.price * item.quantity).toLocaleString()}\n\n`;
    });
    
    const total = window.cart.reduce((s, i) => s + (i.price * i.quantity), 0);
    msg += `✅ *PAGO TOTAL: $${total.toLocaleString()}*`;
    
    window.open(`https://wa.me/573028645014?text=${encodeURIComponent(msg)}`, '_blank');
};
