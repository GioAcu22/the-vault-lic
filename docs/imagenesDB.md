# imagenesDB.js

Módulo que guarda, recupera y borra **imágenes** usando IndexedDB. Existe porque localStorage solo guarda texto y tiene un límite chico (unos 5 MB), mientras que IndexedDB puede guardar archivos reales.

No toca el DOM ni conoce la clase `Suceso`: solo recibe una clave y un archivo.

---

## Qué hace y cómo

Guarda cada imagen como un `File`/`Blob` (sin convertirla a base64) en una base de datos del navegador:

| Elemento | Valor |
|---|---|
| Base de datos | `vaultDB` (versión 1) |
| Almacén (algo como una tabla) | `imagenes` |
| Clave | Texto, por ejemplo `Kevin-imagen-1` |
| Valor | El archivo de imagen |

IndexedDB **no tiene carpetas ni rutas**. La clave `usuario-imagen-id` es solo un nombre que sigue una convención para que cada usuario tenga las suyas.

La primera vez que se abre, el evento `onupgradeneeded` crea el almacén `imagenes`. Las siguientes veces solo se abre.

---

## Funciones exportadas

Las tres son `async` y devuelven una promesa.

| Función | Qué hace | Devuelve |
|---|---|---|
| `guardarImagen(clave, archivo)` | Guarda el archivo con esa clave. Si la clave ya existía, la **reemplaza** | Nada (`undefined`) al terminar |
| `obtenerImagen(clave)` | Busca el archivo por clave | El `Blob`/`File`, o `undefined` si no existe |
| `borrarImagen(clave)` | Elimina la imagen de esa clave | Nada (`undefined`) al terminar |

La función interna `abrirDB()` **no se exporta**; cada función la llama por su cuenta.

---

## ¿JSON, AJAX o async?

- **JSON: no.** Se guarda el archivo directamente, no texto.
- **AJAX / `fetch`: no.** No hay servidor, todo ocurre en el navegador.
- **Asíncrono: sí.** La API de IndexedDB usa eventos (`onsuccess`, `onerror`, `oncomplete`). El módulo los envuelve en `Promise`, así que quien lo use puede escribir `await` y no lidiar con eventos.
- Si algo falla, la promesa se rechaza, así que hay que usar `try/catch`.

---

## Cómo se espera que interactúen los demás .js

**Siempre con `await` y `try/catch`**, y desde una función `async`:

```javascript
import { guardarImagen, obtenerImagen, borrarImagen } from "./imagenesDB.js";

// Guardar (archivo viene de input.files[0])
try {
    await guardarImagen("Kevin-imagen-1", archivo);
} catch (error) {
    console.error("No se pudo guardar:", error);
}

// Mostrar
const blob = await obtenerImagen("Kevin-imagen-1");
if (blob) {
    img.src = URL.createObjectURL(blob);
}

// Borrar (por ejemplo al eliminar un suceso)
await borrarImagen("Kevin-imagen-1");
```

### Quién la usa

- **`agregarSuceso.js`:**
  - `guardarImagen` al agregar o editar un suceso con imagen nueva.
  - `obtenerImagen` al editar, para mostrar la imagen que ya tenía.
- **`vault.html` (listado):** debe usar `obtenerImagen(suceso.imagen)` para pintar las imágenes de cada suceso. Cuando se hace `URL.createObjectURL(blob)`, conviene soltarla con `URL.revokeObjectURL(url)` cuando ya no se necesite.
- **Borrar un suceso:** debe llamar `borrarImagen(suceso.imagen)` si `imagen` no es `null`, o el archivo queda guardado sin ningún suceso que lo use.
- **Eliminar un usuario:** debe borrar también todas sus imágenes (las claves que empiezan con `<usuario>-imagen-`). Este módulo no tiene una función para listar claves, habría que añadirla.

### Convención de claves

Quien llame debe armar la clave como `<usuario>-imagen-<id del suceso>`. Esta convención vive en `agregarSuceso.js` (`claveDeImagen`). El módulo no la valida: usa la clave que le pasen.

---

## Detalles a tener en cuenta

- **Es por origen:** `http://localhost:5500` y `http://127.0.0.1:5500` tienen bases de datos distintas.
- **Reemplazo silencioso:** `guardarImagen` con una clave existente sobreescribe sin avisar. Es lo que se quiere al editar.
- **Cambios en la estructura:** si algún día hace falta otro almacén, hay que subir la versión en `indexedDB.open(NOMBRE_DB, 2)` y crearlo en `onupgradeneeded`.
- **Validación fuera de aquí:** el tipo (PNG/JPG) y el tamaño máximo (2 MB) se validan en `agregarSuceso.js`, no en este módulo.
- **Para inspeccionar o limpiar durante el desarrollo:** DevTools → Application → IndexedDB → `vaultDB` → `imagenes`.
