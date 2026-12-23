
const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA = path.join(__dirname, "data");
const CANTIDAD_MAXIMA = 10;


function leer(nombre) {
  return JSON.parse(fs.readFileSync(path.join(DATA, nombre), "utf-8"));
}
function guardar(nombre, datos) {
  fs.writeFileSync(path.join(DATA, nombre), JSON.stringify(datos, null, 2), "utf-8");
}


function validarCantidad(valor) {
  const esNumero = typeof valor === "number" || (typeof valor === "string" && valor.trim() !== "");
  const n = Number(valor);
  if (!esNumero || !Number.isInteger(n) || n < 1 || n > CANTIDAD_MAXIMA) return null;
  return n;
}


function conSubtotal(pedido) {
  return { ...pedido, subtotal: Math.round(pedido.precio * pedido.cantidad * 100) / 100 };
}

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


app.use(express.json());

app.use(express.static(path.join(__dirname, "public"), { index: "cartelera.html" }));

app.get("/api/peliculas", (req, res) => {
  const lista = leer("peliculas.json").map(({ funciones, ...resto }) => resto);
  res.json(lista);
});


app.get("/api/peliculas/:id", (req, res) => {
  const pelicula = leer("peliculas.json").find((p) => p.id === Number(req.params.id));
  if (!pelicula) return res.status(404).json({ error: "Película no encontrada." });
  const { funciones, ...resto } = pelicula;
  res.json(resto);
});


app.get("/api/peliculas/:id/funciones", (req, res) => {
  const pelicula = leer("peliculas.json").find((p) => p.id === Number(req.params.id));
  if (!pelicula) return res.status(404).json({ error: "Película no encontrada." });
  const { dia } = req.query;
  const funciones =
    dia && dia !== "todos" ? pelicula.funciones.filter((f) => f.dia === dia) : pelicula.funciones;
  res.json(funciones);
});


app.get("/api/productos", (req, res) => {
  res.json(leer("productos.json"));
});


app.get("/api/pedidos", (req, res) => {
  res.json(leer("pedidos.json").map(conSubtotal));
});


app.get("/api/pedidos/:id", (req, res) => {
  const pedido = leer("pedidos.json").find((p) => p.id === Number(req.params.id));
  if (!pedido) return res.status(404).json({ error: "Pedido no encontrado." });
  res.json(conSubtotal(pedido));
});


app.post("/api/pedidos", (req, res) => {
  const b = req.body || {};
  const errores = {};
  const producto = leer("productos.json").find((p) => p.id === Number(b.productoId));
  if (!producto) errores.productoId = "el producto no existe.";
  const tam = producto && producto.tamanos.find((t) => t.nombre === b.tamano);
  if (producto && !tam) errores.tamano = "el tamaño no es válido para este producto.";
  const cantidad = validarCantidad(b.cantidad);
  if (cantidad === null) errores.cantidad = "la cantidad debe ser un número entero entre 1 y " + CANTIDAD_MAXIMA + ".";
  if (Object.keys(errores).length > 0) {
    return res.status(400).json({ error: "Datos no válidos.", errores });
  }

  const pedidos = leer("pedidos.json");
  const existente = pedidos.find((p) => p.productoId === producto.id && p.tamano === tam.nombre);
  if (existente) {
    if (existente.cantidad + cantidad > CANTIDAD_MAXIMA) {
      return res.status(400).json({
        error: "Datos no válidos.",
        errores: { cantidad: "máximo " + CANTIDAD_MAXIMA + " por producto; ya tiene " + existente.cantidad + " en el carrito." },
      });
    }
    existente.cantidad += cantidad;
    guardar("pedidos.json", pedidos);
    return res.status(200).json(conSubtotal(existente));
  }

  const pedido = {
    id: pedidos.length ? Math.max(...pedidos.map((p) => p.id)) + 1 : 1,
    productoId: producto.id,
    producto: producto.nombre,
    tamano: tam.nombre,
    precio: tam.precio,
    cantidad,
  };
  pedidos.push(pedido);
  guardar("pedidos.json", pedidos);
  res.status(201).json(conSubtotal(pedido));
});


app.put("/api/pedidos/:id", (req, res) => {
  const pedidos = leer("pedidos.json");
  const pedido = pedidos.find((p) => p.id === Number(req.params.id));
  if (!pedido) return res.status(404).json({ error: "Pedido no encontrado." });

  const cantidad = validarCantidad((req.body || {}).cantidad);
  if (cantidad === null) {
    return res.status(400).json({
      error: "Datos no válidos.",
      errores: { cantidad: "la cantidad debe ser un número entero entre 1 y " + CANTIDAD_MAXIMA + "." },
    });
  }
  pedido.cantidad = cantidad;
  guardar("pedidos.json", pedidos);
  res.json(conSubtotal(pedido));
});


app.delete("/api/pedidos/:id", (req, res) => {
  const pedidos = leer("pedidos.json");
  const posicion = pedidos.findIndex((p) => p.id === Number(req.params.id));
  if (posicion === -1) return res.status(404).json({ error: "Pedido no encontrado." });
  const [eliminado] = pedidos.splice(posicion, 1);
  guardar("pedidos.json", pedidos);
  res.json({ mensaje: "Pedido eliminado.", id: eliminado.id });
});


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
    id: usuarios.length ? Math.max(...usuarios.map((u) => u.id)) + 1 : 1,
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


app.get("/api/usuarios", (req, res) => {
  res.json(leer("usuarios.json").map(({ sal, hash, ...publico }) => publico));
});


app.use("/api", (req, res) => res.status(404).json({ error: "Ruta de la API no encontrada." }));

app.listen(PORT, () => console.log("PortoCinex en http://localhost:" + PORT));
