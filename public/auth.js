// Autenticación simulada en el navegador (práctica, sin servidor).
// - Cuentas registradas: localStorage  (clave "mv_usuarios")
// - Sesión activa:       sessionStorage (clave "mv_sesion"), se borra al cerrar el navegador/pestaña.
// Las contraseñas se guardan como hash SHA-256, nunca en texto plano.
const Auth = (() => {
  const K_USUARIOS = 'mv_usuarios', K_SESION = 'mv_sesion';

  const usuarios = () => JSON.parse(localStorage.getItem(K_USUARIOS) || '{}');
  const guardarUsuarios = u => localStorage.setItem(K_USUARIOS, JSON.stringify(u));

  async function hash(texto) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function registrar({ nombre, correo, password, pais }) {
    correo = correo.trim().toLowerCase();
    const u = usuarios();
    if (u[correo]) throw new Error('Ya existe una cuenta con ese correo.');
    u[correo] = { nombre: nombre.trim(), correo, pais, hash: await hash(password) };
    guardarUsuarios(u);
    iniciarSesion(u[correo]);
  }

  async function login(correo, password) {
    correo = correo.trim().toLowerCase();
    const usr = usuarios()[correo];
    if (!usr || usr.hash !== await hash(password)) throw new Error('Correo o contraseña incorrectos.');
    iniciarSesion(usr);
  }

  function iniciarSesion({ nombre, correo, pais }) {
    sessionStorage.setItem(K_SESION, JSON.stringify({ nombre, correo, pais, desde: Date.now() }));
  }

  const actual = () => JSON.parse(sessionStorage.getItem(K_SESION) || 'null');

  function logout() {
    sessionStorage.removeItem(K_SESION);
    location.href = 'index.html';
  }

  // Actualiza el botón/usuario de la cabecera según haya sesión o no.
  function pintarCabecera() {
    const cont = document.querySelector('header .w');
    if (!cont) return;
    const viejo = cont.querySelector(':scope > .usuario, :scope > .btn.sm');
    const s = actual();
    let nuevo;
    if (s) {
      nuevo = document.createElement('span');
      nuevo.className = 'usuario';
      const i = document.createElement('i');
      i.textContent = s.nombre.charAt(0).toUpperCase();
      const salir = document.createElement('button');
      salir.className = 'salir';
      salir.textContent = 'Salir';
      salir.onclick = logout;
      nuevo.append(i, s.nombre.split(' ')[0], salir);
    } else {
      const enLogin = /login\.html$/.test(location.pathname);
      nuevo = document.createElement('a');
      nuevo.className = 'btn sm';
      nuevo.href = enLogin ? 'registro.html' : 'login.html';
      nuevo.textContent = enLogin ? 'Crear cuenta' : 'Iniciar sesión';
    }
    viejo ? viejo.replaceWith(nuevo) : cont.append(nuevo);
  }

  document.addEventListener('DOMContentLoaded', pintarCabecera);
  return { registrar, login, logout, actual };
})();
