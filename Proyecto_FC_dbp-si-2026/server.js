// Servidor de PortoCinex: sirve el front-end (carpeta Cine) y expone la API REST.
const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA = path.join(__dirname, "data");

// ---------- utilidades de persistencia (archivos JSON) ----------
function leer(nombre) {
  return JSON.parse(fs.readFileSync(path.join(DATA, nombre), "utf-8"));
}
function guardar(nombre, datos) {
  fs.writeFileSync(path.join(DATA, nombre), JSON.stringify(datos, null, 2), "utf-8");
}

app.use(express.json());
// La página de inicio ("/") es la cartelera: la carpeta Cine no tiene index.html.
app.use(express.static(path.join(__dirname, "Cine"), { index: "cartelera.html" }));

// ---------- PELÍCULAS ----------
// GET /api/peliculas -> lista (sin funciones)
app.get("/api/peliculas", (req, res) => {
  const lista = leer("peliculas.json").map(({ funciones, ...resto }) => resto);
  res.json(lista);
});

// GET /api/peliculas/:id -> detalle de una película
app.get("/api/peliculas/:id", (req, res) => {
  const pelicula = leer("peliculas.json").find((p) => p.id === Number(req.params.id));
  if (!pelicula) return res.status(404).json({ error: "Película no encontrada." });
  const { funciones, ...resto } = pelicula;
  res.json(resto);
});

// GET /api/peliculas/:id/funciones?dia=Lunes -> horarios (filtro opcional por día)
app.get("/api/peliculas/:id/funciones", (req, res) => {
  const pelicula = leer("peliculas.json").find((p) => p.id === Number(req.params.id));
  if (!pelicula) return res.status(404).json({ error: "Película no encontrada." });
  const { dia } = req.query;
  const funciones =
    dia && dia !== "todos" ? pelicula.funciones.filter((f) => f.dia === dia) : pelicula.funciones;
  res.json(funciones);
});

// ---------- USUARIOS (registro) ----------
function validarUsuario(b) {
  const errores = {};
  const vacio = (v) => typeof v !== "string" || v.trim() === "";
  if (vacio(b.nombres)) errores.nombres = "ingrese sus nombres.";
  if (vacio(b.apellidos)) errores.apellidos = "ingrese sus apellidos.";
  if (vacio(b.correo)) errores.correo = "ingrese su correo.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.correo.trim()))
    errores.correo = "el correo no es válido, ejemplo: nombre@correo.com";
  if (vacio(b.telefono)) errores.telefono = "ingrese su teléfono.";
  else if (!/^[0-9]{10}$/.test(b.telefono.trim()))
    errores.telefono = "el teléfono debe tener exactamente 10 dígitos.";
  if (vacio(b.ciudad)) errores.ciudad = "seleccione una ciudad.";
  if (typeof b.clave !== "string" || b.clave === "") errores.clave = "ingrese una contraseña.";
  else if (b.clave.length < 8 || !/[A-Za-z]/.test(b.clave) || !/[0-9]/.test(b.clave))
    errores.clave = "mínimo 8 caracteres, con letras y números.";
  return errores;
}

// POST /api/usuarios -> registra un usuario (la contraseña se guarda con hash)
app.post("/api/usuarios", (req, res) => {
  const body = req.body || {};
  const errores = validarUsuario(body);
  if (Object.keys(errores).length > 0) {
    return res.status(400).json({ error: "Datos no válidos.", errores });
  }
  const usuarios = leer("usuarios.json");
  const correo = body.correo.trim().toLowerCase();
  if (usuarios.some((u) => u.correo === correo)) {
    return res.status(409).json({ error: "Ese correo ya está registrado.", errores: { correo: "ese correo ya está registrado." } });
  }
  const sal = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(body.clave, sal, 64).toString("hex");
  const usuario = {
    id: usuarios.length ? usuarios[usuarios.length - 1].id + 1 : 1,
    nombres: body.nombres.trim(),
    apellidos: body.apellidos.trim(),
    correo,
    telefono: body.telefono.trim(),
    ciudad: body.ciudad.trim(),
    sal,
    hash,
  };
  usuarios.push(usuario);
  guardar("usuarios.json", usuarios);
  const { sal: _s, hash: _h, ...publico } = usuario;
  res.status(201).json(publico);
});

// GET /api/usuarios -> lista pública (sin datos de contraseña)
app.get("/api/usuarios", (req, res) => {
  res.json(leer("usuarios.json").map(({ sal, hash, ...publico }) => publico));
});

// ---------- manejo de rutas no encontradas ----------
app.use("/api", (req, res) => res.status(404).json({ error: "Ruta de la API no encontrada." }));

app.listen(PORT, () => console.log("PortoCinex en http://localhost:" + PORT));
