/**
 * Kaoba Shop - Utilities
 * General purpose helper functions.
 */

window.parseCSV = function(csvText) {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) return [];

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
};
