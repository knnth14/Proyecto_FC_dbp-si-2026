
const lista = document.getElementById("lista-productos");
const mensaje = document.getElementById("mensaje-comida");

function avisar(texto, clase) {
  mensaje.className = clase;
  mensaje.textContent = texto;
}

function dinero(n) {
  return "$" + n.toFixed(2);
}

function crearProducto(p) {
  const li = document.createElement("li");
  li.className = "producto";

  const h3 = document.createElement("h3");
  h3.textContent = p.nombre;

  const img = document.createElement("img");
  img.src = p.imagen;
  img.width = 300;
  img.height = 300;
  img.alt = "Imagen de " + p.nombre.toLowerCase();

  const desc = document.createElement("p");
  desc.textContent = p.descripcion;

  li.append(h3, img, desc);

  let selector = null;
  if (p.tamanos.length > 1) {
    const label = document.createElement("label");
    label.htmlFor = "tamano-" + p.id;
    label.textContent = "Tamaño:";
    selector = document.createElement("select");
    selector.id = "tamano-" + p.id;
    p.tamanos.forEach(function (t) {
      const op = document.createElement("option");
      op.value = t.nombre;
      op.textContent = t.nombre + " - " + dinero(t.precio);
      selector.appendChild(op);
    });
    li.append(label, selector);
  } else {
    const precio = document.createElement("p");
    precio.textContent = "Precio: " + dinero(p.tamanos[0].precio);
    li.appendChild(precio);
  }

  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "btn-agregar";
  boton.textContent = "Agregar al carrito";
  boton.setAttribute("aria-label", "Agregar " + p.nombre.toLowerCase() + " al carrito");
  boton.addEventListener("click", function () {
    const tamano = selector ? selector.value : p.tamanos[0].nombre;
    agregarAlCarrito(p, tamano);
  });
  const pBoton = document.createElement("p");
  pBoton.appendChild(boton);
  li.appendChild(pBoton);

  return li;
}

async function agregarAlCarrito(producto, tamano) {
  try {
    const respuesta = await fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productoId: producto.id, tamano: tamano, cantidad: 1 }),
    });
    const datos = await respuesta.json();
    if (!respuesta.ok) {
      const detalle = datos.errores ? Object.values(datos.errores).join(" ") : "";
      avisar("No se pudo agregar " + producto.nombre + ": " + (detalle || datos.error || "Error " + respuesta.status), "error");
      return;
    }
    avisar(
      producto.nombre + " (" + tamano + ") agregado al carrito. Cantidad en el carrito: " + datos.cantidad + ".",
      "exito"
    );
  } catch (error) {
    avisar("No se pudo conectar con el servidor. Verifique que esté encendido.", "error");
  }
}

async function cargarProductos() {
  try {
    const respuesta = await fetch("/api/productos");
    if (!respuesta.ok) throw new Error("Error " + respuesta.status);
    const productos = await respuesta.json();
    productos.forEach(function (p) {
      lista.appendChild(crearProducto(p));
    });
  } catch (error) {
    avisar("No se pudieron cargar los productos. Verifique que el servidor esté encendido.", "error");
  }
}

cargarProductos();
