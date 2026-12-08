# login.js

Módulo de [`index.html`](../index.html) que alterna entre **Iniciar sesión** y **Registrarse** en el mismo formulario. Usa `contrasenas.js` para derivar y verificar las credenciales con Web Crypto.

## Cómo funciona

1. Al cargar, convierte las contraseñas de las cuentas antiguas en credenciales y elimina el campo en texto de esas cuentas. Después habilita los botones.
2. Al cambiar de modo, actualiza los textos del formulario, limpia la contraseña y devuelve el foco al campo de usuario.
3. Al enviar, recorta los espacios del nombre de usuario y comprueba que ambos campos tengan contenido. Conserva la contraseña tal como se escribió.
4. En **Registro**, comprueba si el nombre ya existe, genera una sal aleatoria para la cuenta y guarda la credencial derivada de la contraseña. En **Inicio de sesión**, busca primero la cuenta por nombre y, si existe, deriva el hash con la sal y las iteraciones guardadas. El acceso se concede si los hashes coinciden. El nombre distingue mayúsculas de minúsculas.
5. Si el acceso es válido, guarda el nombre en la sesión y abre `pages/inicio.html`. Si algo falla, muestra el mensaje en `#estado-acceso`.

## Qué guarda

| Dónde | Clave | Valor |
|---|---|---|
| `localStorage` | `usuarios` | Lista JSON de cuentas con los campos `nombre` y `credencial` |
| `sessionStorage` | `usuarioActual` | Nombre de la cuenta que inició sesión en esa pestaña |

`credencial` contiene `sal`, `hash` e `iteraciones`. La sal y el hash se guardan en Base64. Se usa PBKDF2-HMAC-SHA-256 con 600 000 iteraciones, una sal de 16 bytes y un hash de 256 bits.

## Funciones de contrasenas.js

| Función | Qué hace |
|---|---|
| `crearCredencial(contrasena)` | Genera una sal aleatoria y devuelve la credencial para guardar. |
| `verificarContrasena(contrasena, credencial)` | Deriva el hash con los parámetros guardados y devuelve si coincide. |

Ambas funciones son asíncronas. Web Crypto requiere abrir el proyecto en `localhost` o `127.0.0.1` con Live Server, o servirlo mediante HTTPS.

## Cómo lo usan las otras páginas

- [Agregar/Editar](agregarSuceso.md) y [Vault](vault.md) leen `usuarioActual` para abrir los sucesos de la cuenta activa.
- **Cerrar sesión** en Vault elimina esa clave y lleva de vuelta a `index.html`. Las cuentas, los sucesos y sus fotografías siguen guardados en el navegador.
