import { crearCredencial, verificarContrasena } from "./contrasenas.js";

const CLAVE_USUARIOS = "usuarios";
const CLAVE_SESION = "usuarioActual";

const formulario = document.getElementById("form-acceso");
const titulo = document.getElementById("titulo-acceso");
const pregunta = document.getElementById("pregunta-acceso");
const usuario = document.getElementById("usuario");
const contrasena = document.getElementById("contrasena");
const confirmar = document.getElementById("confirmar-acceso");
const alternar = document.getElementById("alternar-acceso");
const estado = document.getElementById("estado-acceso");

let registrando = false;

function leerUsuarios() {
    return JSON.parse(localStorage.getItem(CLAVE_USUARIOS) ?? "[]");
}

function guardarUsuarios(usuarios) {
    localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
}

function conBloqueoDeUsuarios(operacion) {
    return navigator.locks
        ? navigator.locks.request("the-vault-usuarios", operacion)
        : operacion();
}

function bloquearFormulario(bloqueado) {
    confirmar.disabled = bloqueado;
    alternar.disabled = bloqueado;
}

async function prepararAcceso() {
    if (!globalThis.crypto?.subtle) {
        estado.textContent = "Abre el proyecto con Live Server en localhost o mediante HTTPS para iniciar sesión.";
        return;
    }

    try {
        await conBloqueoDeUsuarios(async () => {
            const usuarios = leerUsuarios();
            const anteriores = usuarios.filter((cuenta) => typeof cuenta.contrasena === "string");
            if (!anteriores.length) return;

            estado.textContent = "Actualizando las credenciales guardadas…";
            for (const cuenta of anteriores) {
                cuenta.credencial ??= await crearCredencial(cuenta.contrasena);
                delete cuenta.contrasena;
            }
            guardarUsuarios(usuarios);
        });
        estado.textContent = "";
        bloquearFormulario(false);
    } catch (error) {
        estado.textContent = "No se pudo preparar el acceso en este navegador.";
        console.error(error);
    }
}

alternar.addEventListener("click", () => {
    registrando = !registrando;
    formulario.dataset.modo = registrando ? "registro" : "ingreso";
    titulo.textContent = registrando ? "Registrarse" : "Iniciar sesión";
    confirmar.textContent = titulo.textContent;
    pregunta.textContent = registrando ? "¿Ya tienes cuenta?" : "¿No tienes cuenta?";
    alternar.textContent = registrando ? "Iniciar sesión" : "Registrarse";
    contrasena.autocomplete = registrando ? "new-password" : "current-password";
    contrasena.value = "";
    estado.textContent = "";
    usuario.focus();
});

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (confirmar.disabled) return;

    const nombre = usuario.value.trim();
    const clave = contrasena.value;

    if (!nombre || !clave.trim()) {
        estado.textContent = "Escribe un usuario y una contraseña.";
        return;
    }

    bloquearFormulario(true);
    estado.textContent = "";

    try {
        const cuenta = leerUsuarios().find((registro) => registro.nombre === nombre);
        if (registrando) {
            if (cuenta) {
                estado.textContent = "Ese usuario ya está registrado.";
                return;
            }

            const credencial = await crearCredencial(clave);
            const registrada = await conBloqueoDeUsuarios(() => {
                const usuarios = leerUsuarios();
                if (usuarios.some((registro) => registro.nombre === nombre)) return false;

                usuarios.push({ nombre, credencial });
                guardarUsuarios(usuarios);
                return true;
            });
            if (!registrada) {
                estado.textContent = "Ese usuario ya está registrado.";
                return;
            }
        } else if (!cuenta || !(await verificarContrasena(clave, cuenta.credencial))) {
            estado.textContent = "El usuario o la contraseña son incorrectos.";
            return;
        }

        sessionStorage.setItem(CLAVE_SESION, nombre);
        contrasena.value = "";
        window.location.href = "pages/inicio.html";
    } catch (error) {
        estado.textContent = "No se pudo abrir o guardar la cuenta en este navegador.";
        console.error(error);
    } finally {
        bloquearFormulario(false);
    }
});

prepararAcceso();
