import { borrarImagen, obtenerImagen } from "./imagenesDB.js";
import { guardarSucesos, obtenerSucesos } from "./sucesosStorage.js";
import { WikipediaAPI } from "./wikipediaAPI.js";
import { mostrarAviso } from "./avisos.js";

const MESES = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const lineaTiempo = document.getElementById("anios-linea-tiempo");
const controlesTiempo = document.getElementById("controles-linea-tiempo");
const anterior = document.getElementById("suceso-anterior");
const siguiente = document.getElementById("suceso-siguiente");
const seleccionTiempo = document.getElementById("seleccion-linea-tiempo");
const detalle = document.getElementById("detalle-suceso");
const titulo = document.getElementById("titulo-suceso");
const fecha = document.getElementById("fecha-suceso");
const descripcion = document.getElementById("descripcion-suceso");
const imagen = document.getElementById("imagen-suceso");
const mensajeImagen = document.getElementById("sin-imagen-suceso");
const editar = document.getElementById("editar-suceso");
const eliminar = document.getElementById("eliminar-suceso");
const dialogoEliminar = document.getElementById("dialogo-eliminar");
const nombreSucesoEliminar = document.getElementById("nombre-suceso-eliminar");
const efemeride = document.getElementById("efemeride");
const tituloEfemeride = document.getElementById("titulo-efemeride");
const diaEfemeride = document.getElementById("dia-efemeride");
const textoEfemeride = document.getElementById("texto-efemeride");
const fuenteEfemeride = document.getElementById("fuente-efemeride");
const cerrarSesion = document.getElementById("cerrar-sesion");
const estado = document.getElementById("estado-vault");
const avisoVault = document.getElementById("aviso-vault");
const marcas = new Map();
const wikipedia = new WikipediaAPI();

let usuario;
let seleccionado;
let sucesoPorEliminar;
let sucesosOrdenados = [];
let urlImagen;
let revisionDetalle = 0;

function fechaISO(suceso) {
    return `${suceso.anio}-${suceso.mes}-${suceso.dia}`;
}

function limpiarImagen() {
    imagen.replaceChildren();
    if (urlImagen) {
        URL.revokeObjectURL(urlImagen);
        urlImagen = null;
    }
}

function plegarEfemeride() {
    efemeride.open = false;
}

async function mostrarEfemeride(fechaSeleccionada, revision) {
    tituloEfemeride.textContent = "Ese día en la historia";
    diaEfemeride.hidden = true;
    fuenteEfemeride.hidden = true;
    textoEfemeride.textContent = "Consultando Wikipedia…";

    try {
        const dato = await wikipedia.obtenerEfemeride(fechaSeleccionada);
        if (revision !== revisionDetalle) return;
        if (!dato) {
            textoEfemeride.textContent = "No encontramos un acontecimiento en Wikipedia para ese día.";
            return;
        }

        const anioHistorico = dato.anio < 0 ? `${Math.abs(dato.anio)} a. C.` : dato.anio;
        tituloEfemeride.textContent = `Un día como hoy en el año ${anioHistorico}`;
        diaEfemeride.textContent = dato.diaMes;
        diaEfemeride.hidden = false;
        textoEfemeride.textContent = dato.texto;
        fuenteEfemeride.href = dato.fuente;
        fuenteEfemeride.hidden = false;
    } catch (error) {
        if (revision !== revisionDetalle) return;
        textoEfemeride.textContent = "No se pudo consultar Wikipedia por el momento.";
        console.error(error);
    }
}

function centrarMarca(marca, inmediato) {
    const ventana = lineaTiempo.getBoundingClientRect();
    const posicion = marca.getBoundingClientRect();
    lineaTiempo.scrollTo({
        left: lineaTiempo.scrollLeft + posicion.left - ventana.left
            - (lineaTiempo.clientWidth - posicion.width) / 2,
        behavior: inmediato ? "instant" : "auto"
    });
}

async function mostrarSuceso(suceso, inmediato = false) {
    const revision = ++revisionDetalle;
    plegarEfemeride();
    const marcaAnterior = marcas.get(seleccionado?.id);
    if (marcaAnterior) {
        marcaAnterior.setAttribute("aria-pressed", "false");
        marcaAnterior.tabIndex = -1;
    }
    seleccionado = suceso;
    limpiarImagen();
    detalle.hidden = !suceso;
    const indice = sucesosOrdenados.indexOf(suceso);
    anterior.setAttribute("aria-disabled", String(indice <= 0));
    siguiente.setAttribute("aria-disabled", String(indice < 0 || indice >= sucesosOrdenados.length - 1));
    const marca = marcas.get(suceso?.id);
    seleccionTiempo.textContent = marca?.getAttribute("aria-label") ?? "";
    if (!suceso) return;

    marca.setAttribute("aria-pressed", "true");
    marca.tabIndex = 0;
    centrarMarca(marca, inmediato);
    titulo.textContent = suceso.titulo;
    fecha.dateTime = fechaISO(suceso);
    fecha.textContent = `${suceso.dia}/${suceso.mes}/${suceso.anio}`;
    descripcion.textContent = suceso.descripcion;
    editar.href = `suceso.html?id=${suceso.id}`;
    mostrarEfemeride(fecha.dateTime, revision);
    mensajeImagen.hidden = false;
    mensajeImagen.textContent = suceso.imagen ? "Cargando fotografía…" : "Este suceso no tiene fotografía.";
    if (!suceso.imagen) return;

    try {
        const archivo = await obtenerImagen(suceso.imagen);
        if (revision !== revisionDetalle) return;
        if (!archivo) {
            mensajeImagen.textContent = "La fotografía de este suceso no está disponible.";
            return;
        }

        const foto = document.createElement("img");
        urlImagen = URL.createObjectURL(archivo);
        foto.src = urlImagen;
        foto.alt = `Fotografía de ${suceso.titulo}`;
        imagen.replaceChildren(foto);
        mensajeImagen.hidden = true;
    } catch (error) {
        if (revision === revisionDetalle) mensajeImagen.textContent = "No se pudo cargar la fotografía.";
        console.error(error);
    }
}

function crearMarca(suceso) {
    const item = document.createElement("li");
    const marca = document.createElement("button");
    marca.type = "button";
    marca.className = "marca-suceso";
    marca.dataset.sucesoId = suceso.id;
    marca.tabIndex = -1;
    const etiqueta = `${suceso.dia} de ${MESES[Number(suceso.mes) - 1]} de ${suceso.anio}. ${suceso.titulo}`;
    marca.title = etiqueta;
    marca.setAttribute("aria-label", etiqueta);
    marca.setAttribute("aria-controls", "detalle-suceso");
    marca.setAttribute("aria-pressed", "false");

    const dia = document.createElement("time");
    dia.className = "marca-suceso__dia";
    dia.dateTime = fechaISO(suceso);
    dia.textContent = suceso.dia;
    const nombre = document.createElement("span");
    nombre.className = "marca-suceso__titulo";
    nombre.textContent = suceso.titulo;
    marca.append(dia, nombre);
    marca.addEventListener("click", () => mostrarSuceso(suceso));
    marcas.set(suceso.id, marca);
    item.append(marca);
    return item;
}

function crearAnio(anio, sucesosPorMes) {
    const seccion = document.createElement("section");
    seccion.className = "linea-tiempo__anio";
    seccion.dataset.anio = anio;
    const encabezado = document.createElement("h3");
    encabezado.id = `anio-${anio}`;
    encabezado.textContent = anio;
    seccion.setAttribute("aria-labelledby", encabezado.id);

    const meses = document.createElement("ol");
    meses.className = "meses";
    MESES.forEach((nombre, indice) => {
        const mes = document.createElement("li");
        mes.className = "mes";
        mes.dataset.mes = String(indice + 1).padStart(2, "0");

        const etiqueta = document.createElement("span");
        etiqueta.className = "mes__nombre";
        etiqueta.textContent = nombre;

        const lista = document.createElement("ul");
        lista.className = "mes__sucesos";
        if (sucesosPorMes[indice].length) lista.setAttribute("aria-label", `Sucesos de ${nombre}`);
        for (const suceso of sucesosPorMes[indice]) lista.append(crearMarca(suceso));
        mes.append(etiqueta, lista);
        meses.append(mes);
    });
    seccion.append(encabezado, meses);
    return seccion;
}

function dibujarVault(sucesos, idPreferido) {
    sucesosOrdenados = [...sucesos].sort((a, b) => fechaISO(a).localeCompare(fechaISO(b)));
    const anios = new Map();
    for (const suceso of sucesosOrdenados) {
        if (!anios.has(suceso.anio)) anios.set(suceso.anio, MESES.map(() => []));
        anios.get(suceso.anio)[Number(suceso.mes) - 1].push(suceso);
    }

    marcas.clear();
    lineaTiempo.replaceChildren(...Array.from(anios, ([anio, meses]) => crearAnio(anio, meses)));
    lineaTiempo.hidden = !sucesosOrdenados.length;
    controlesTiempo.hidden = sucesosOrdenados.length < 2;
    estado.textContent = sucesosOrdenados.length ? "" : "Aún no tienes sucesos. Usa Agregar para registrar el primero.";
    mostrarSuceso(sucesosOrdenados.find((suceso) => suceso.id === idPreferido) ?? sucesosOrdenados[0], true);
}

function seleccionarPosicion(indice, enfocar = false) {
    const suceso = sucesosOrdenados[indice];
    if (!suceso || suceso === seleccionado) return;
    mostrarSuceso(suceso);
    if (enfocar) marcas.get(suceso.id).focus({ preventScroll: true });
}

anterior.addEventListener("click", () => seleccionarPosicion(sucesosOrdenados.indexOf(seleccionado) - 1));
siguiente.addEventListener("click", () => seleccionarPosicion(sucesosOrdenados.indexOf(seleccionado) + 1));

lineaTiempo.addEventListener("keydown", (evento) => {
    if (!evento.target.matches(".marca-suceso")) return;
    const indice = sucesosOrdenados.indexOf(seleccionado);
    const destinos = {
        ArrowLeft: indice - 1,
        ArrowRight: indice + 1,
        Home: 0,
        End: sucesosOrdenados.length - 1
    };
    if (!Object.hasOwn(destinos, evento.key)) return;
    evento.preventDefault();
    seleccionarPosicion(destinos[evento.key], true);
});

function cargarVault() {
    const sesion = sessionStorage.getItem("usuarioActual");
    if (!sesion) {
        window.location.replace("../index.html");
        return;
    }

    const url = new URL(window.location.href);
    const editado = url.searchParams.get("editado");
    const idEditado = /^\d+$/.test(editado) ? Number(editado) : undefined;
    const idPreferido = idEditado ?? (usuario === sesion ? seleccionado?.id : undefined);
    usuario = sesion;
    cerrarSesion.hidden = false;
    try {
        dibujarVault(obtenerSucesos(usuario), idPreferido);
        if (marcas.has(idEditado)) mostrarAviso(avisoVault, "Cambios guardados.");
    } catch (error) {
        dibujarVault([]);
        estado.textContent = "No se pudieron leer tus sucesos.";
        console.error(error);
    }
    if (editado !== null) {
        url.searchParams.delete("editado");
        history.replaceState(history.state, "", url);
    }
}

eliminar.addEventListener("click", () => {
    if (!seleccionado || dialogoEliminar.open) return;
    sucesoPorEliminar = seleccionado;
    nombreSucesoEliminar.textContent = sucesoPorEliminar.titulo;
    dialogoEliminar.returnValue = "";
    dialogoEliminar.showModal();
});

dialogoEliminar.addEventListener("close", async () => {
    const suceso = sucesoPorEliminar;
    sucesoPorEliminar = null;
    if (dialogoEliminar.returnValue !== "eliminar" || !suceso) return;

    eliminar.disabled = true;
    try {
        const lista = obtenerSucesos(usuario);
        const guardado = lista.find(({ id }) => id === suceso.id);
        const restantes = lista.filter(({ id }) => id !== suceso.id);
        if (guardado) guardarSucesos(usuario, restantes);

        const indice = sucesosOrdenados.indexOf(suceso);
        const vecino = sucesosOrdenados[indice + 1] ?? sucesosOrdenados[indice - 1];
        dibujarVault(restantes, vecino?.id);
        marcas.get(seleccionado?.id)?.focus({ preventScroll: true });
        if (guardado?.imagen) {
            try {
                await borrarImagen(guardado.imagen);
            } catch (error) {
                estado.textContent = "Se eliminó el suceso, pero no se pudo borrar su fotografía.";
                console.error(error);
            }
        }
    } catch (error) {
        estado.textContent = "No se pudo eliminar el suceso.";
        console.error(error);
    } finally {
        eliminar.disabled = false;
    }
});

cerrarSesion.addEventListener("click", () => {
    sessionStorage.removeItem("usuarioActual");
    dibujarVault([]);
    window.location.replace("../index.html");
});

window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) cargarVault();
});

window.addEventListener("blur", plegarEfemeride);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) plegarEfemeride();
});

cargarVault();
