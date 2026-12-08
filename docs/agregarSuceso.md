# agregarSuceso.js

Script de la página `pages/suceso.html`. Sirve para **dos cosas con el mismo formulario**: agregar un suceso nuevo o editar uno existente. También valida los datos, guarda la lista de sucesos y maneja la imagen.

Se carga en el HTML como módulo. Este script importa la clase `Suceso`, las funciones de imágenes y las de almacenamiento de sucesos.

```html
<script type="module" src="../js/agregarSuceso.js"></script>
```

> Los módulos no funcionan con `file://`, hay que abrir la web con un servidor (Live Server).

---

## Cómo decide si agrega o edita

Lo decide **la URL**, no el localStorage:

| Cómo se llega a la página | URL | Modo |
|---|---|---|
| Desde el navbar (enlace normal) | `suceso.html` | **Agregar** |
| Desde el botón editar de `vault.html` | `suceso.html?id=5` | **Editar** el suceso con id 5 |

El script lee el parámetro con `new URLSearchParams(window.location.search).get("id")`. Es modo editar solo si el `id` existe y son puros dígitos (`/^\d+$/`). Si el id no corresponde a ningún suceso del usuario, muestra un aviso en la página y detiene la edición.

### IMPORTANTE para `vault.html`

Para editar, el botón editar **tiene que cargar la página pasando el id por parámetro**. Si no se pasa el parámetro, la página siempre abre en modo agregar.

```javascript
// En vault.html, en el botón editar de cada suceso
window.location.href = `suceso.html?id=${suceso.id}`;
```

o con un enlace:

```html
<a href="suceso.html?id=5">Editar</a>
```

Notas:
- El `id` es un número (1, 2, 3...), no hace falta `encodeURIComponent`.
- Si `vault.html` está en otra carpeta que `suceso.html`, ajustar la ruta relativa (por ejemplo `pages/suceso.html`).
- El navbar debe enlazar a `suceso.html` **sin** parámetros.

---

## Qué hace, paso a paso

1. **Comprueba la sesión.** Si no hay `usuarioActual` en `sessionStorage`, redirige al login (`../index.html`). Ajustar esa ruta si cambia.
2. **Detecta el modo** (agregar/editar) con el parámetro `id`.
3. **Cambia la interfaz.** Actualiza el título de la pestaña (`#tituloWeb`), el encabezado del formulario (`#titulo-gestion`) y el texto del botón (`#guardar-suceso`) según el modo.
4. **En modo editar:** rellena el formulario con los datos del suceso y, si tiene imagen, la trae de IndexedDB y la muestra en `#vista-previa-imagen`.
5. **Al hacer clic en el botón:** valida y guarda. En modo agregar muestra un aviso en el formulario. En modo editar vuelve a Vault con el suceso actualizado seleccionado y muestra allí la confirmación.

### Validación (en este orden)

1. **Regex** de título, año, mes, día y descripción (con tildes y ñ). La imagen, si hay, debe ser PNG/JPG/JPEG y pesar máximo 2 MB.
2. **Fecha válida** (que exista, por ejemplo no 31 de febrero) y **no futura**.
3. **Un solo suceso por día** para el usuario. Al editar se excluye el propio suceso de la comparación.

Los errores se muestran en elementos `<i class="error">` debajo de cada input y se limpian en cada intento.

---

## Cómo guarda los datos

**No usa AJAX ni `fetch`.** Todo vive en el navegador.

- **Sucesos: `localStorage` con JSON.** La lista completa se guarda con `JSON.stringify` y se lee con `JSON.parse`. Al leer, cada elemento se vuelve a convertir en una instancia de `Suceso`.
- **Imágenes: IndexedDB** (a través de `imagenesDB.js`). En el suceso solo se guarda la **clave** de la imagen.
- **Es asíncrono solo en lo de la imagen.** Los `click` y el `DOMContentLoaded` son `async` y usan `await` para `guardarImagen` y `obtenerImagen`. Lo de localStorage es síncrono.

### Claves usadas

Todo lleva el nombre del usuario pegado para que cada usuario tenga sus propios datos:

| Qué | Dónde | Clave |
|---|---|---|
| Usuario actual (sesión) | `sessionStorage` | `usuarioActual` |
| Lista de sucesos | `localStorage` | `sucesos-<usuario>` |
| Contador de ids | `localStorage` | `ultimoIdSuceso-<usuario>` |
| Imagen del suceso | IndexedDB (`vaultDB` → `imagenes`) | `<usuario>-imagen-<id>` |

### Formato de un suceso guardado

```json
{
  "titulo": "El principito",
  "anio": "2023",
  "mes": "05",
  "dia": "15",
  "descripcion": "Hola mundo",
  "imagen": "Kevin-imagen-1",
  "id": 1
}
```

- `anio`, `mes` y `dia` son **texto** (el mes y el día llevan cero a la izquierda: `"05"`).
- `id` es **número**, único por usuario. Lo asigna `agregarSuceso()` con un contador aparte (no se repite aunque se borren sucesos).
- `imagen` es `null` si no tiene imagen, o la clave de IndexedDB.

---

## Funciones internas

Este archivo es el script de una página, **no exporta nada**. Las funciones son privadas:

| Función | Qué hace |
|---|---|
| `obtenerUsuarioActual()` | Lee `usuarioActual` de `sessionStorage` |
| `claveDeImagen(id)` | Arma `<usuario>-imagen-<id>` |
| `mostrarVistaPrevia(blob)` / `limpiarVistaPrevia()` | Pinta o vacía la imagen en `#vista-previa-imagen` |
| `validarInputs(idActual)` | Hace toda la validación; devuelve `true` o `false` |
| `obtenerSucesos()` / `guardarSucesos(lista)` | Leen y escriben la lista del usuario |
| `siguienteId()` | Da el próximo id numérico del usuario |
| `agregarSuceso(suceso)` | Asigna id y agrega a la lista |
| `editarSuceso(id, cambios)` | Reemplaza el suceso con ese id |
| `buscarSuceso(id)` | Devuelve el suceso o `null` |

---

## Cómo se espera que interactúen los demás .js

- **Login** (`index.html` y su script): debe guardar la sesión con
  `sessionStorage.setItem("usuarioActual", nombre)`. Sin eso, esta página redirige al login. Usar siempre el mismo valor (`"Kevin"` y `"kevin"` serían usuarios distintos).
- **[Vault](vault.md)** (listado): usa `obtenerSucesos(usuario)` de [sucesosStorage.js](sucesosStorage.md) para leer y reconstruir las instancias de `Suceso`. Para la imagen usa `obtenerImagen(suceso.imagen)` de `imagenesDB.js`.
- **Borrar un suceso** (en el listado): además de quitarlo de la lista, debe llamar a `borrarImagen(suceso.imagen)` si tiene imagen, para no dejarla huérfana. No hay que tocar el contador de ids.
- **Cerrar sesión:** `sessionStorage.removeItem("usuarioActual")` y redirigir al login.

## Elementos que debe tener el HTML

`#tituloWeb`, `#titulo`, `#anio`, `#mes`, `#dia`, `#descripcion`, `#archivo-suceso`, `#vista-previa-imagen` y `#guardar-suceso`.

El botón debe ser `type="button"` si está dentro de un `<form>`; si no, el formulario se envía y la página se recarga.

## Limitaciones conocidas

- Los datos viven en el navegador: cualquiera con DevTools puede verlos, y `localhost` y `127.0.0.1` tienen datos distintos.
- Si se crea un suceso con imagen, el suceso se escribe dos veces (primero para obtener el id y luego con la clave de la imagen).
- Después de agregar un suceso, permanece en el formulario para poder registrar otro.
