/**
 * Kaoba Shop - Configuration
 * Management of remote URLs and dynamic asset updates.
 */

window.SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQfwuw3BnY0bBXh23gc35YNGzCfpxF-VIQp_5RpKUquDaRY6OXQzCCwlGGmOa_6ltRYY9Q8LR8Pzegq/pub?gid=0&single=true&output=csv';
window.CONFIG_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQfwuw3BnY0bBXh23gc35YNGzCfpxF-VIQp_5RpKUquDaRY6OXQzCCwlGGmOa_6ltRYY9Q8LR8Pzegq/pub?gid=2031766089&single=true&output=csv';

window.fetchConfig = async function() {
    if (!window.CONFIG_SPREADSHEET_URL) return;
    try {
        const response = await fetch(window.CONFIG_SPREADSHEET_URL);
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
                
                if (key.includes('imagen principal') || key.includes('hero')) heroUrl = val;
                if (key.includes('anuncio') || key.includes('bar')) topBarText = val;
                if (key.includes('esencia 1')) esencia1Url = val;
                if (key.includes('esencia 2')) esencia2Url = val;
            }
        });
        
        const heroImg = document.getElementById('hero-main-image');
        if (heroImg && heroUrl && heroUrl.startsWith('http')) heroImg.src = heroUrl;
        
        const e1Img = document.getElementById('esencia-img-1');
        if (e1Img && esencia1Url && esencia1Url.startsWith('http')) e1Img.src = esencia1Url;

        const e2Img = document.getElementById('esencia-img-2');
        if (e2Img && esencia2Url && esencia2Url.startsWith('http')) e2Img.src = esencia2Url;

        const topBar = document.getElementById('top-announcement-bar');
        if (topBar && topBarText) {
            topBar.innerHTML = topBarText;
            topBar.classList.remove('hidden');
        }
    } catch (e) {
        console.warn('Error loading config CSV:', e);
    }
};
