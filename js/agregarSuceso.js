// Traemos la clase Suceso
import { Suceso } from "./claseSuceso.js";

// Agarramos los inputs
const inputTitulo = document.getElementById("titulo");
const inputAnio = document.getElementById("anio");
const inputMes = document.getElementById("mes");
const inputDia = document.getElementById("dia");
const inputDescripcion = document.getElementById("descripcion");

// El botón que sirve para agregar o para editar, según el caso
const botonAgregar = document.getElementById("guardar-Suceso");

// Regex para validar los inputs
const regexTitulo = /^[\p{L}\p{N}\s]{1,30}$/u; // letras (con tildes y ñ), números y espacios, máx 30
const regexAnio = /^(\d{4})$/; // año de 4 dígitos
const regexMes = /^(0[1-9]|1[0-2])$/; // mes de 01 a 12
const regexDia = /^(0[1-9]|[12]\d|3[01])$/; // día de 01 a 31
const regexDescripcion = /^[\p{L}\p{N}\s.,;:¡!¿?()"'-]{1,200}$/u; // letras, números, espacios y signos comunes, máx 200

// Cuando el DOM ya cargó vemos si venimos a agregar o a editar
document.addEventListener("DOMContentLoaded", () => {
  const parametroUrl = new URLSearchParams(window.location.search);
  const id = parametroUrl.get("id");
  // Solo es modo editar si hay un id y son puros dígitos
  const modoEditar = id !== null && /^\d+$/.test(id);

  const tituloWeb = document.getElementById("tituloWeb");

  if (modoEditar) {
    const suceso = buscarSuceso(id);
    // Si no existe ese suceso, avisamos y nos salimos
    if (!suceso) { alert("Suceso no encontrado"); return; }

    tituloWeb.textContent = "Editar suceso";
    botonAgregar.textContent = "Guardar Edicion";

    // Rellenamos el formulario con lo que ya tenía el suceso
    inputTitulo.value = suceso.titulo;
    inputAnio.value = suceso.anio;
    inputMes.value = suceso.mes;
    inputDia.value = suceso.dia;
    inputDescripcion.value = suceso.descripcion;

    botonAgregar.addEventListener("click", () => {
      // Le pasamos el id para que el suceso no se compare contra sí mismo
      if (validarInputs(suceso.id)) {
        // Mantenemos la imagen y el id originales
        const sucesoEditado = new Suceso(
          inputTitulo.value,
          inputAnio.value,
          inputMes.value,
          inputDia.value,
          inputDescripcion.value,
          suceso.imagen,
          suceso.id
        );
        editarSuceso(suceso.id, sucesoEditado);
        alert("Se ha editado correctamente el suceso");
      } else {
        alert("Por favor, corrija los errores en el formulario antes de guardar los cambios.");
      }
    });
  } else {
    tituloWeb.textContent = "Agregar";
    botonAgregar.textContent = "Agregar";
    botonAgregar.addEventListener("click", () => {
      // Como es nuevo, no hay id actual que excluir
      if (validarInputs(null)) {
        // El id queda en null, agregarSuceso se encarga de ponerlo
        const nuevoSuceso = new Suceso(
          inputTitulo.value,
          inputAnio.value,
          inputMes.value,
          inputDia.value,
          inputDescripcion.value,
          null
        );
        agregarSuceso(nuevoSuceso);
        // Limpiamos el formulario para el siguiente
        inputTitulo.value = "";
        inputAnio.value = "";
        inputMes.value = "";
        inputDia.value = "";
        inputDescripcion.value = "";
        alert("Se ha agregado correctamente el suceso a Vault");
      }
    });
  }
});

// Borra los mensajes de error que haya puestos
function limpiarErrores() {
    const errores = document.querySelectorAll(".error");
    errores.forEach((error) => error.remove());
}

// Pone un mensajito de error justo debajo del input
function mostrarError(input, mensaje) {
    const error = document.createElement("i");
    error.classList.add("error");
    error.textContent = mensaje;
    input.parentNode.insertBefore(error, input.nextSibling);
}

// Revisa que la fecha exista de verdad (ej: no se vale 31 de febrero)
function fechaValida(anio, mes, dia) {
    const fecha = new Date(Number(anio), Number(mes) - 1, Number(dia)); // hora local para que no se desfase
    return fecha.getFullYear() === Number(anio)
        && fecha.getMonth() === Number(mes) - 1
        && fecha.getDate() === Number(dia);
}

// Revisa que la fecha no sea del futuro
function fechaNoFutura(anio, mes, dia) {
    const fecha = new Date(Number(anio), Number(mes) - 1, Number(dia));
    return fecha <= new Date();
}

// Revisa si ya hay otro suceso en ese mismo día
// idActual es el id del que estamos editando (null si es uno nuevo), para no compararlo con él mismo
function existeSucesoEnFecha(anio, mes, dia, idActual) {
    return obtenerSucesos().some(s =>
        s.id !== idActual &&
        s.anio === anio && s.mes === mes && s.dia === dia
    );
}

// Valida todo el formulario, en este orden:
// 1) regex  2) fecha válida y no futura  3) que no haya otro suceso ese día
function validarInputs(idActual = null) {
    limpiarErrores();

    let tituloValido = regexTitulo.test(inputTitulo.value);
    let anioValido = regexAnio.test(inputAnio.value);
    let mesValido = regexMes.test(inputMes.value);
    let diaValido = regexDia.test(inputDia.value);
    let descripcionValida = regexDescripcion.test(inputDescripcion.value);
    let resultado = true;

    // ---------- 1) Regex ----------
    if (!tituloValido) {
        mostrarError(inputTitulo, "El título debe tener entre 1 y 30 caracteres y solo puede contener letras, números y espacios.");
        resultado = false;
    }
    if (!anioValido) {
        mostrarError(inputAnio, "El año debe tener 4 dígitos.");
        resultado = false;
    }
    if (!mesValido) {
        mostrarError(inputMes, "El mes debe estar entre 01 y 12.");
        resultado = false;
    }
    if (!diaValido) {
        mostrarError(inputDia, "El día debe estar entre 01 y 31.");
        resultado = false;
    }
    if (!descripcionValida) {
        mostrarError(inputDescripcion, "La descripción debe tener entre 1 y 200 caracteres y solo puede contener letras, números, espacios y signos comunes.");
        resultado = false;
    }

    // Si algo falló en los regex ni seguimos con la fecha
    if (!resultado) return false;

    // ---------- 2) Fecha válida y no futura ----------
    if (!fechaValida(inputAnio.value, inputMes.value, inputDia.value)) {
        mostrarError(inputDia, "La fecha ingresada no es válida.");
        return false;
    }
    if (!fechaNoFutura(inputAnio.value, inputMes.value, inputDia.value)) {
        mostrarError(inputDia, "No se permiten sucesos con fecha futura.");
        return false;
    }

    // ---------- 3) Un solo suceso por día ----------
    if (existeSucesoEnFecha(inputAnio.value, inputMes.value, inputDia.value, idActual)) {
        mostrarError(inputDia, "Ya existe un suceso registrado en esa fecha.");
        return false;
    }

    // Pasó todo, luz verde
    return true;
}

// ---------- Manejo de sucesos en localStorage ----------
const CLAVE = "sucesos";
const CLAVE_ID = "ultimoIdSuceso"; // aquí guardamos el último id que se usó

// Saca la lista de localStorage y convierte cada cosa otra vez en un Suceso
function obtenerSucesos() {
    const datos = JSON.parse(localStorage.getItem(CLAVE)) || [];
    return datos.map(d => new Suceso(d.titulo, d.anio, d.mes, d.dia, d.descripcion, d.imagen, d.id));
}

// Guarda la lista completa en localStorage
function guardarSucesos(lista) {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
}

// Da el siguiente id: 1, 2, 3...
// Usamos un contador aparte (y no lista.length) para que no se repitan ids si algún día borramos sucesos
function siguienteId() {
    const ultimo = Number(localStorage.getItem(CLAVE_ID)) || 0;
    const nuevo = ultimo + 1;
    localStorage.setItem(CLAVE_ID, nuevo);
    return nuevo;
}

// Agrega un suceso nuevo, aquí es donde se le pone el id
function agregarSuceso(suceso) {
    const lista = obtenerSucesos();
    suceso.id = siguienteId();
    lista.push(suceso);
    guardarSucesos(lista);
}

// Reemplaza el suceso que tenga ese id por el editado
function editarSuceso(id, cambios) {
    const lista = obtenerSucesos().map(s => (s.id === id ? { ...s, ...cambios } : s));
    guardarSucesos(lista);
}

// Busca un suceso por id, o devuelve null si no existe
// El id de la URL llega como texto, por eso el Number()
function buscarSuceso(id) {
    return obtenerSucesos().find(s => s.id === Number(id)) || null;
}