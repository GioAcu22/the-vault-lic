// Traemos la clase Suceso y las funciones de imágenes
import { Suceso } from "./claseSuceso.js";
import { guardarImagen, obtenerImagen } from "./imagenesDB.js";
import { obtenerSucesos as leerSucesos, guardarSucesos as escribirSucesos } from "./sucesosStorage.js";
import { limpiarAviso, mostrarAviso } from "./avisos.js";

// Agarramos los inputs
const inputTitulo = document.getElementById("titulo");
const inputAnio = document.getElementById("anio");
const inputMes = document.getElementById("mes");
const inputDia = document.getElementById("dia");
const inputDescripcion = document.getElementById("descripcion");
const inputArchivo = document.getElementById("archivo-suceso");
const vistaPrevia = document.getElementById("vista-previa-imagen");

// El botón que sirve para agregar o para editar, según el caso
const botonAgregar = document.getElementById("guardar-suceso");
const avisoGestion = document.getElementById("estado-gestion");
const formularioSuceso = document.getElementById("form-suceso");
const tituloGestion = document.getElementById("titulo-gestion");

//Campo para errores de fecha
const divFecha = document.getElementById("errorFecha");

// Regex para validar los inputs
const regexTitulo = /^[\p{L}\p{N}\s]{1,30}$/u; // letras (con tildes y ñ), números y espacios, máx 30
const regexAnio = /^(\d{4})$/; // año de 4 dígitos
const regexMes = /^(0[1-9]|1[0-2])$/; // mes de 01 a 12
const regexDia = /^(0[1-9]|[12]\d|3[01])$/; // día de 01 a 31
const regexDescripcion = /^[\p{L}\p{N}\s.,;:¡!¿?()"'-]{1,200}$/u; // letras, números, espacios y signos comunes, máx 200

// Reglas para la imagen
const TIPOS_IMAGEN = ["image/png", "image/jpeg"];
const MAX_BYTES_IMAGEN = 2 * 1024 * 1024; // 2 MB
let urlVistaPrevia = null; // guardamos la url temporal para soltarla después

function alGuardar(guardar) {
    botonAgregar.addEventListener("click", async () => {
        botonAgregar.disabled = true;
        limpiarAviso(avisoGestion);
        try {
            await guardar();
        } catch (error) {
            mostrarAviso(avisoGestion, "No se pudo guardar el suceso.", "error");
            console.error(error);
        } finally {
            botonAgregar.disabled = false;
        }
    });
}

// ---------- Usuario ----------

// Devuelve el usuario logueado (o null si nadie ha iniciado sesión)
// La sesión vive en sessionStorage (se cierra al cerrar la pestaña)
// OJO: "usuarioActual" tiene que ser la misma clave que guarde tu login
function obtenerUsuarioActual() {
    return sessionStorage.getItem("usuarioActual");
}

// Clave de la imagen de un suceso: usuario + id, para que no se mezclen entre usuarios
function claveDeImagen(id) {
    return `${obtenerUsuarioActual()}-imagen-${id}`;
}

// ---------- Vista previa de la imagen ----------

// Muestra una imagen (File o Blob) en el div de vista previa
function mostrarVistaPrevia(blob) {
    // Soltamos la url anterior para no gastar memoria
    if (urlVistaPrevia) URL.revokeObjectURL(urlVistaPrevia);
    urlVistaPrevia = URL.createObjectURL(blob);

    const img = document.createElement("img");
    img.src = urlVistaPrevia;
    img.alt = "Vista previa de la imagen del suceso";
    img.style.maxWidth = "100%";
    vistaPrevia.replaceChildren(img);
    vistaPrevia.hidden = false;
}

// Esconde y vacía la vista previa
function limpiarVistaPrevia() {
    if (urlVistaPrevia) URL.revokeObjectURL(urlVistaPrevia);
    urlVistaPrevia = null;
    vistaPrevia.replaceChildren();
    vistaPrevia.hidden = true;
}

// Cuando el usuario elige un archivo, lo mostramos 
inputArchivo.addEventListener("change", () => {
    const archivo = inputArchivo.files[0];
    if (archivo && TIPOS_IMAGEN.includes(archivo.type)) {
        mostrarVistaPrevia(archivo);
    } else {
        limpiarVistaPrevia();
    }
});

// Cuando el DOM ya cargó vemos si venimos a agregar o a editar
document.addEventListener("DOMContentLoaded", async () => {
  // Sin sesión no se puede agregar ni editar nada
  if (!obtenerUsuarioActual()) {
      window.location.href = "../index.html"; // pon aquí el nombre de tu página de login
      return;
  }

  const parametroUrl = new URLSearchParams(window.location.search);
  const id = parametroUrl.get("id");
  // Solo es modo editar si hay un id y son puros dígitos
  const modoEditar = id !== null && /^\d+$/.test(id);

  const tituloWeb = document.getElementById("tituloWeb");

  if (modoEditar) {
    const suceso = buscarSuceso(id);
    // Si no existe ese suceso, avisamos y nos salimos
    if (!suceso) { mostrarAviso(avisoGestion, "Suceso no encontrado.", "error"); return; }

    tituloWeb.textContent = "Editar suceso | THE VAULT";
    tituloGestion.textContent = "Editar suceso";
    formularioSuceso.dataset.modo = "editar";
    botonAgregar.textContent = "Guardar cambios";

    // Rellenamos el formulario con lo que ya tenía el suceso
    inputTitulo.value = suceso.titulo;
    inputAnio.value = suceso.anio;
    inputMes.value = suceso.mes;
    inputDia.value = suceso.dia;
    inputDescripcion.value = suceso.descripcion;

    // Si el suceso ya tenía imagen, la traemos de IndexedDB y la mostramos
    if (suceso.imagen) {
        try {
            const imagenGuardada = await obtenerImagen(suceso.imagen);
            if (imagenGuardada) mostrarVistaPrevia(imagenGuardada);
        } catch (error) {
            console.error("No se pudo cargar la imagen:", error);
        }
    }

    alGuardar(async () => {
      // Le pasamos el id para que el suceso no se compare contra sí mismo
      if (validarInputs(suceso.id)) {
        // Si eligió una imagen nueva la guardamos (reemplaza la anterior)
        const archivo = inputArchivo.files[0];
        let claveImagen = suceso.imagen;
        if (archivo) {
            claveImagen = claveDeImagen(suceso.id);
            try {
                await guardarImagen(claveImagen, archivo);
            } catch (error) {
                mostrarAviso(avisoGestion, "No se pudo guardar la imagen.", "error");
                return;
            }
        }

        // Mantenemos el id original, la imagen es la clave (nueva o la de antes)
        const sucesoEditado = new Suceso(
          inputTitulo.value,
          inputAnio.value,
          inputMes.value,
          inputDia.value,
          inputDescripcion.value,
          claveImagen,
          suceso.id
        );
        editarSuceso(suceso.id, sucesoEditado);
        window.location.href = `vault.html?editado=${suceso.id}`;
      } else {
        mostrarAviso(avisoGestion, "Corrige los errores señalados antes de guardar los cambios.", "error");
      }
    });
  } else {
    tituloWeb.textContent = "Agregar";
    botonAgregar.textContent = "Agregar";
    alGuardar(async () => {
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

        // Ya con el id asignado guardamos la imagen (si eligió una)
        const archivo = inputArchivo.files[0];
        let falloImagen = false;
        if (archivo) {
            const claveImagen = claveDeImagen(nuevoSuceso.id);
            try {
                await guardarImagen(claveImagen, archivo);
                nuevoSuceso.imagen = claveImagen;
                editarSuceso(nuevoSuceso.id, nuevoSuceso); // actualizamos el suceso con su clave
            } catch (error) {
                falloImagen = true;
            }
        }

        // Limpiamos el formulario para el siguiente
        inputTitulo.value = "";
        inputAnio.value = "";
        inputMes.value = "";
        inputDia.value = "";
        inputDescripcion.value = "";
        inputArchivo.value = "";
        limpiarVistaPrevia();
        if (falloImagen) {
            mostrarAviso(avisoGestion, "El suceso se guardó, pero no se pudo guardar la imagen.", "aviso");
        } else {
            mostrarAviso(avisoGestion, "Suceso guardado en Vault.");
        }
      }
    });
  }
});

// Borra los mensajes de error que haya puestos
function limpiarErrores() {
    const errores = document.querySelectorAll(".error");
    errores.forEach((error) => error.remove());
}

// Pone un mensaj de error justo debajo del input
function mostrarError(input, mensaje) {
    const error = document.createElement("i");
    error.classList.add("error");
    error.textContent = mensaje;
    if (input !== null) {
        input.parentNode.insertBefore(error, input.nextSibling);
    } else {
        divFecha.appendChild(error);
    }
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
// 1) regex (y la imagen)  2) fecha válida y no futura  3) que no haya otro suceso ese día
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
        mostrarError(null, "El año debe tener 4 dígitos.");
        resultado = false;
    }
    if (!mesValido) {
        mostrarError(null, "El mes debe estar entre 01 y 12.");
        resultado = false;
    }
    if (!diaValido) {
        mostrarError(null, "El día debe estar entre 01 y 31.");
        resultado = false;
    }
    if (!descripcionValida) {
        mostrarError(inputDescripcion, "La descripción debe tener entre 1 y 200 caracteres y solo puede contener letras, números, espacios y signos comunes.");
        resultado = false;
    }

    // La imagen es opcional, pero si hay una tiene que ser png/jpg y no pesar mucho
    const archivo = inputArchivo.files[0];
    if (archivo) {
        if (!TIPOS_IMAGEN.includes(archivo.type)) {
            mostrarError(inputArchivo, "La imagen debe ser PNG, JPG o JPEG.");
            resultado = false;
        } else if (archivo.size > MAX_BYTES_IMAGEN) {
            mostrarError(inputArchivo, "La imagen no puede pesar más de 2 MB.");
            resultado = false;
        }
    }

    // Si algo falló en los regex ni seguimos con la fecha
    if (!resultado) return false;

    // ---------- 2) Fecha válida y no futura ----------
    if (!fechaValida(inputAnio.value, inputMes.value, inputDia.value)) {
        mostrarError(null, "La fecha ingresada no es válida.");
        return false;
    }
    if (!fechaNoFutura(inputAnio.value, inputMes.value, inputDia.value)) {
        mostrarError(null, "No se permiten sucesos con fecha futura.");
        return false;
    }

    // ---------- 3) Un solo suceso por día ----------
    if (existeSucesoEnFecha(inputAnio.value, inputMes.value, inputDia.value, idActual)) {
        mostrarError(null, "Ya existe un suceso registrado en esa fecha.");
        return false;
    }

    // Pasó todo, luz verde
    return true;
}

// ---------- Manejo de sucesos en localStorage ----------
const CLAVE_ID = "ultimoIdSuceso"; // aquí guardamos el último id que se usó

// Las claves llevan el usuario pegado, así cada quien tiene lo suyo
function claveContador() { return `${CLAVE_ID}-${obtenerUsuarioActual()}`; }

// Saca la lista del usuario y convierte cada cosa otra vez en un Suceso
function obtenerSucesos() {
    return leerSucesos(obtenerUsuarioActual());
}

// Guarda la lista completa del usuario
function guardarSucesos(lista) {
    escribirSucesos(obtenerUsuarioActual(), lista);
}

// Da el siguiente id del usuario: 1, 2, 3...
// Usamos un contador aparte (y no lista.length) para que no se repitan ids si algún día borramos sucesos
function siguienteId() {
    const ultimo = Number(localStorage.getItem(claveContador())) || 0;
    const nuevo = ultimo + 1;
    localStorage.setItem(claveContador(), nuevo);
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

