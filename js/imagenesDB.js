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

// Guarda el archivo con esa clave (si ya existía, lo reemplaza)
export async function guardarImagen(clave, archivo) {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(ALMACEN, "readwrite");
        tx.objectStore(ALMACEN).put(archivo, clave);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Trae el archivo por su clave, o undefined si no hay
export async function obtenerImagen(clave) {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const peticion = db.transaction(ALMACEN, "readonly").objectStore(ALMACEN).get(clave);
        peticion.onsuccess = () => resolve(peticion.result);
        peticion.onerror = () => reject(peticion.error);
    });
}

// Borra una imagen (para cuando borremos sucesos)
export async function borrarImagen(clave) {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(ALMACEN, "readwrite");
        tx.objectStore(ALMACEN).delete(clave);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}