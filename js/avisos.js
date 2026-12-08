const temporizadores = new WeakMap();

export function limpiarAviso(elemento) {
    clearTimeout(temporizadores.get(elemento));
    temporizadores.delete(elemento);
    elemento.textContent = "";
}

export function mostrarAviso(elemento, mensaje, tipo = "exito") {
    limpiarAviso(elemento);
    elemento.dataset.tipo = tipo;
    elemento.textContent = mensaje;
    const temporizador = setTimeout(() => limpiarAviso(elemento), tipo === "exito" ? 4500 : 7000);
    temporizadores.set(elemento, temporizador);
}
