# sucesosStorage.js

Módulo compartido entre [Agregar/Editar](agregarSuceso.md) y [Vault](vault.md). Centraliza la lectura y escritura de las listas de sucesos y reconstruye los objetos con la clase [`Suceso`](claseSuceso.md).

## Funciones exportadas

| Función | Qué hace | Devuelve |
|---|---|---|
| `obtenerSucesos(usuario)` | Lee `sucesos-<usuario>` de `localStorage`, interpreta el JSON y construye cada instancia de `Suceso`. | Un arreglo de instancias o un arreglo vacío si falta la lista. |
| `guardarSucesos(usuario, lista)` | Convierte la lista completa a JSON y reemplaza el valor guardado bajo `sucesos-<usuario>`. | `undefined`. |

Las dos funciones son síncronas. Quien las llama obtiene el nombre de la cuenta de `sessionStorage` y lo pasa como argumento. Si el almacenamiento falla o el JSON guardado es inválido, el error se propaga a quien llamó a la función.

## Formato y responsabilidades

- Conserva `titulo`, `anio`, `mes`, `dia`, `descripcion`, `imagen` e `id`. El ID es numérico y la fecha usa texto con ceros a la izquierda para mes y día.
- `imagen` guarda la clave de IndexedDB o `null`. [imagenesDB.js](imagenesDB.md) maneja los archivos de imagen.
- Agregar/Editar valida los campos y asigna IDs con `ultimoIdSuceso-<usuario>`. Vault conserva ese contador cuando elimina un suceso.
- Si se agrega una propiedad a `Suceso`, actualiza también la reconstrucción en `obtenerSucesos(usuario)` para recuperarla al leer la lista.
