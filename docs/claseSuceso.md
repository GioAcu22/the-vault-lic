# claseSuceso.js

Módulo que define la clase `Suceso`, el "molde" de cada suceso. Solo describe la estructura de los datos: **no guarda nada, no valida y no toca el DOM**.

```javascript
export class Suceso {
    constructor(titulo, anio, mes, dia, descripcion, imagen, id = null) { ... }
}
```

---

## Qué hace y cómo

Recibe los datos por el constructor y los asigna como propiedades:

| Propiedad | Tipo | Descripción |
|---|---|---|
| `titulo` | texto | Título del suceso (1 a 30 caracteres) |
| `anio` | texto | 4 dígitos, por ejemplo `"2023"` |
| `mes` | texto | `"01"` a `"12"` (con cero a la izquierda) |
| `dia` | texto | `"01"` a `"31"` (con cero a la izquierda) |
| `descripcion` | texto | 1 a 200 caracteres |
| `imagen` | texto o `null` | **Clave** de la imagen en IndexedDB (no la imagen en sí) |
| `id` | número o `null` | Identificador numérico (1, 2, 3...) |

### Sobre el `id`

- La clase **no genera el id**. Por defecto vale `null`.
- Lo asigna `agregarSuceso()` en `agregarSuceso.js` al guardar, con un contador por usuario.
- Al editar o al leer de localStorage, el id existente se pasa al constructor para conservarlo.

### Sobre `imagen`

- Es `null` si el suceso no tiene imagen.
- Si tiene, es la clave con la que `imagenesDB.js` guardó el archivo, con el formato `<usuario>-imagen-<id>` (por ejemplo `Kevin-imagen-1`).

---

## ¿Usa JSON, AJAX o async?

- **No usa nada de eso.** Es una clase simple y síncrona.
- Pero **está pensada para convertirse a JSON**: todas sus propiedades son texto, números o `null`, así que `JSON.stringify` las guarda completas.
- Al leer con `JSON.parse` se obtienen objetos planos (sin clase). Por eso, cada vez que se leen sucesos de localStorage, se vuelven a crear con `new Suceso(...)`.

---

## Cómo se espera que interactúen los demás .js

- **`agregarSuceso.js`** la importa con `import { Suceso } from "./claseSuceso.js"` y la usa para:
  - crear un suceso nuevo (con `id` en `null`),
  - recrear los sucesos al leerlos de localStorage,
  - crear el suceso editado (pasando el `id` y la `imagen` originales).
- **`vault.html` (listado):** si necesita instancias de `Suceso` al leer la lista, debe importar la clase igual, con `<script type="module">`. Si solo muestra datos, le basta con el resultado de `JSON.parse`.
- **`imagenesDB.js`:** no la usa ni la conoce. Solo interactúa a través del campo `imagen` (la clave).

## Ejemplo de uso

```javascript
import { Suceso } from "./claseSuceso.js";

// Nuevo (el id lo pone agregarSuceso al guardar)
const nuevo = new Suceso("El principito", "2023", "05", "15", "Hola mundo", null);

// Existente (se conserva imagen e id)
const existente = new Suceso("El principito", "2023", "05", "15", "Hola mundo", "Kevin-imagen-1", 1);
```

## Reglas a respetar

- Si se agregan campos nuevos a la clase, añadirlos también al `new Suceso(...)` que reconstruye los datos en `obtenerSucesos()` (en `agregarSuceso.js`), o se perderían al leer.
- Mantener `anio`, `mes` y `dia` como **texto con ceros**, porque las comparaciones de "un suceso por día" son entre textos (`"05"` no es igual a `5`).
- El archivo debe cargarse como módulo (`export` necesita `type="module"` en quien lo importa).
