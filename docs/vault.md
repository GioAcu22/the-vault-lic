# vault.js

Módulo de [`pages/vault.html`](../pages/vault.html) que construye la línea de tiempo de la cuenta activa. Permite seleccionar un suceso, ver su detalle, editarlo o eliminarlo.

## Cómo carga la línea de tiempo

1. `cargarVault()` lee `usuarioActual` de `sessionStorage`. Si falta la sesión, redirige a `../index.html`.
2. Lee los sucesos de la cuenta con `obtenerSucesos(usuario)`. El [módulo de almacenamiento](sucesosStorage.md) devuelve instancias de [`Suceso`](claseSuceso.md).
3. `dibujarVault()` ordena los sucesos por fecha de la más antigua a la más reciente. El carrusel muestra los doce meses de cada año con sucesos, con una tarjeta para cada evento registrado.
4. En la primera carga selecciona el suceso más antiguo. Al restaurar la página desde el historial, conserva la selección si ese suceso todavía existe en la cuenta. Si la lista está vacía, muestra una indicación para registrar el primero.

## Qué pasa al seleccionar un suceso

`mostrarSuceso(suceso)` actualiza el título, la fecha, la descripción y el enlace de edición. También resalta la tarjeta con `aria-pressed="true"` y la centra en el carrusel cuando hay espacio.

Puedes recorrer el carrusel con desplazamiento horizontal o usar las flechas **Anterior** y **Siguiente** para seleccionar sucesos en orden. Con el foco en una tarjeta, las flechas del teclado recorren los sucesos y las teclas **Inicio** y **Fin** llevan al primero y al último.

Si el suceso tiene una clave en `imagen`, el módulo llama a `obtenerImagen(suceso.imagen)` de [imagenesDB.js](imagenesDB.md) y crea una URL temporal para mostrar el archivo. Al cambiar de selección, libera la URL anterior e ignora cualquier carga atrasada de la foto anterior.

Debajo de las acciones aparece un acontecimiento de Wikipedia que comparte el día y el mes del suceso. La tarjeta muestra el año en que ocurrió el acontecimiento. La consulta usa [WikipediaAPI](wikipediaAPI.md) y se ejecuta en paralelo con la carga de la foto personal.

## Editar, eliminar y cerrar sesión

| Acción | Comportamiento |
|---|---|
| **Editar** | Abre `suceso.html?id=<id>` con el ID numérico del suceso seleccionado. El formulario de [Agregar/Editar](agregarSuceso.md) carga los datos existentes. |
| **Eliminar** | Abre un cuadro con el nombre del suceso y los botones **Cancelar** y **Eliminar**. Al confirmar, vuelve a leer la lista de la cuenta, la guarda sin ese suceso y llama a `borrarImagen` si tenía foto. Si falla el borrado de la foto, muestra un aviso. El contador de IDs se conserva. |
| **Cerrar sesión** | Elimina `usuarioActual` de `sessionStorage` y vuelve a `../index.html`. |

## Cómo probarlo

Abre `index.html` con Live Server. Registra una cuenta, agrega dos sucesos en días distintos del mismo mes y adjunta una foto a uno de ellos. Abre Vault, selecciona ambas marcas y prueba editar y eliminar el suceso con foto. Cierra la sesión y registra otra cuenta para comprobar que su Vault empieza vacío. Usa la misma dirección y puerto durante toda la prueba.
