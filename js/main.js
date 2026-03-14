/**
 * Kaoba Shop - Main Entry Point
 * Coordinates all modules and initializes global event listeners.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize UI Elements based on current page
    
    // Catalog / Home Grid
    if (document.getElementById('product-grid') || document.getElementById('home-photo-slider')) {
        window.fetchProducts();
    }
    
    // Cart Sidebar Management
    if (document.getElementById('cart-items')) {
        window.updateUI();
        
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

    // Global AOS Init
    if (window.AOS) {
        AOS.init({ duration: 1000, once: true });
    }

    // Global Lucide Icons
    if (window.lucide) {
        lucide.createIcons();
    }
});
