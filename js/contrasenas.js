const ITERACIONES = 600_000;
const CODIFICADOR = new TextEncoder();

function aBase64(bytes) {
    return btoa(String.fromCharCode(...bytes));
}

async function derivarHash(contrasena, sal, iteraciones) {
    const clave = await crypto.subtle.importKey(
        "raw", CODIFICADOR.encode(contrasena), "PBKDF2", false, ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteraciones },
        clave,
        256
    );
    return aBase64(new Uint8Array(bits));
}

export async function crearCredencial(contrasena) {
    const sal = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivarHash(contrasena, sal, ITERACIONES);
    return { sal: aBase64(sal), hash, iteraciones: ITERACIONES };
}

export async function verificarContrasena(contrasena, credencial) {
    if (!credencial) return false;
    const { sal, hash, iteraciones } = credencial;
    const bytesSal = Uint8Array.from(atob(sal), (caracter) => caracter.charCodeAt(0));
    return (await derivarHash(contrasena, bytesSal, iteraciones)) === hash;
}
