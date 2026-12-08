import { Suceso } from "./claseSuceso.js";

export function obtenerSucesos(usuario) {
    const datos = JSON.parse(localStorage.getItem(`sucesos-${usuario}`)) ?? [];
    return datos.map(({ titulo, anio, mes, dia, descripcion, imagen, id }) =>
        new Suceso(titulo, anio, mes, dia, descripcion, imagen, id)
    );
}

export function guardarSucesos(usuario, lista) {
    localStorage.setItem(`sucesos-${usuario}`, JSON.stringify(lista));
}
