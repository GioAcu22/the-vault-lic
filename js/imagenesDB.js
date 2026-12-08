// Aquí esta todo lo de IndexedDB para las imágenes
const NOMBRE_DB = "vaultDB";
const ALMACEN = "imagenes";

// Abre (o crea la primera vez) la base de datos
function abrirDB() {
    return new Promise((resolve, reject) => {
        const peticion = indexedDB.open(NOMBRE_DB, 1);
        // Solo corre si la DB no existe: aquí creamos el "almacén" de imágenes
        peticion.onupgradeneeded = () => peticion.result.createObjectStore(ALMACEN);
        peticion.onsuccess = () => resolve(peticion.result);
        peticion.onerror = () => reject(peticion.error);
    });
}

async function operarImagen(modo, solicitar) {
    const db = await abrirDB();
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(ALMACEN, modo);
            const peticion = solicitar(tx.objectStore(ALMACEN));
            tx.oncomplete = () => resolve(peticion.result);
            tx.onabort = () => reject(tx.error ?? new DOMException("Se interrumpió la operación de imagen.", "AbortError"));
        });
    } finally {
        db.close();
    }
}

// Guarda el archivo con esa clave (si ya existía, lo reemplaza)
export async function guardarImagen(clave, archivo) {
    await operarImagen("readwrite", (almacen) => almacen.put(archivo, clave));
}

// Trae el archivo por su clave, o undefined si no hay
export async function obtenerImagen(clave) {
    return operarImagen("readonly", (almacen) => almacen.get(clave));
}

// Borra una imagen (para cuando borremos sucesos)
export async function borrarImagen(clave) {
    await operarImagen("readwrite", (almacen) => almacen.delete(clave));
}
