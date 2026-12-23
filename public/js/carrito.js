const cuerpo = document.querySelector("#tabla-carrito tbody");
const mensaje = document.getElementById("mensaje-carrito");
const vacio = document.getElementById("carrito-vacio");
const contenido = document.getElementById("contenido-carrito");
const totalCarrito = document.getElementById("total-carrito");
const form = document.getElementById("form-editar");
const campoCantidad = document.getElementById("cantidad");
const errorCantidad = document.getElementById("error-cantidad");
let editandoId = null;

function avisar(texto, clase) {
  mensaje.className = clase;
  mensaje.textContent = texto;
}

function dinero(n) {
  return "$" + n.toFixed(2);
}

function limpiarError() {
  errorCantidad.textContent = "";
  campoCantidad.removeAttribute("aria-invalid");
}

function cerrarFormulario() {
  editandoId = null;
  form.reset();
  limpiarError();
  form.hidden = true;
}

function crearBoton(texto, clase, etiqueta, accion) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = texto;
  boton.className = clase;
  boton.setAttribute("aria-label", etiqueta);
  boton.addEventListener("click", accion);
  return boton;
}

function dibujarPedidos(pedidos) {
  cuerpo.textContent = "";
  let total = 0;
  pedidos.forEach(function (p) {
    total += p.subtotal;
    const fila = document.createElement("tr");
    [p.producto, p.tamano, dinero(p.precio), String(p.cantidad), dinero(p.subtotal)].forEach(function (valor) {
      const celda = document.createElement("td");
      celda.textContent = valor;
      fila.appendChild(celda);
    });
    const acciones = document.createElement("td");
    const nombre = p.producto + " (" + p.tamano + ")";
    acciones.appendChild(crearBoton("Editar", "btn-tabla btn-secundario", "Editar la cantidad de " + nombre, function () {
      iniciarEdicion(p.id);
    }));
    acciones.appendChild(crearBoton("Eliminar", "btn-tabla btn-eliminar", "Eliminar " + nombre + " del carrito", function () {
      eliminarPedido(p.id, nombre);
    }));
    fila.appendChild(acciones);
    cuerpo.appendChild(fila);
  });
  totalCarrito.textContent = "Total: " + dinero(Math.round(total * 100) / 100);
  vacio.hidden = pedidos.length > 0;
  contenido.hidden = pedidos.length === 0;
}

async function cargarPedidos() {
  try {
    const respuesta = await fetch("/api/pedidos");
    if (!respuesta.ok) throw new Error("Error " + respuesta.status);
    dibujarPedidos(await respuesta.json());
  } catch (error) {
    cuerpo.textContent = "";
    vacio.hidden = true;
    contenido.hidden = true;
    avisar("No se pudo conectar con el servidor. Verifique que esté encendido.", "error");
  }
}

async function iniciarEdicion(id) {
  try {
    const respuesta = await fetch("/api/pedidos/" + id);
    if (respuesta.status === 404) {
      avisar("El pedido ya no existe.", "error");
      cerrarFormulario();
      cargarPedidos();
      return;
    }
    if (!respuesta.ok) throw new Error("Error " + respuesta.status);
    const p = await respuesta.json();
    limpiarError();
    editandoId = p.id;
    document.getElementById("titulo-editar").textContent = "Editar cantidad: " + p.producto + " (" + p.tamano + ")";
    campoCantidad.value = p.cantidad;
    avisar("", "");
    form.hidden = false;
    campoCantidad.focus();
  } catch (error) {
    avisar("No se pudo cargar el pedido. Verifique que el servidor esté encendido.", "error");
  }
}

form.addEventListener("submit", async function (e) {
  e.preventDefault();
  if (editandoId === null) return;
  limpiarError();

  try {
    const respuesta = await fetch("/api/pedidos/" + editandoId, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cantidad: campoCantidad.value }),
    });
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      if (datos.errores && datos.errores.cantidad) {
        errorCantidad.textContent = "Error: " + datos.errores.cantidad;
        campoCantidad.setAttribute("aria-invalid", "true");
        campoCantidad.focus();
      }
      avisar(datos.error || "No se pudo guardar el cambio.", "error");
      if (respuesta.status === 404) {
        cerrarFormulario();
        cargarPedidos();
      }
      return;
    }

    cerrarFormulario();
    avisar("Cantidad actualizada: " + datos.cantidad + " x " + datos.producto + " (" + datos.tamano + ").", "exito");
    cargarPedidos();
  } catch (error) {
    avisar("No se pudo conectar con el servidor. Verifique que esté encendido.", "error");
  }
});

document.getElementById("btn-cancelar").addEventListener("click", function () {
  cerrarFormulario();
  avisar("", "");
});

async function eliminarPedido(id, nombre) {
  if (!window.confirm("¿Eliminar " + nombre + " del carrito?")) return;
  try {
    const respuesta = await fetch("/api/pedidos/" + id, { method: "DELETE" });
    if (respuesta.status === 404) {
      avisar("El pedido ya no existe.", "error");
    } else if (!respuesta.ok) {
      throw new Error("Error " + respuesta.status);
    } else {
      if (editandoId === id) cerrarFormulario();
      avisar("Eliminado del carrito: " + nombre + ".", "exito");
    }
    cargarPedidos();
  } catch (error) {
    avisar("No se pudo eliminar el pedido. Verifique que el servidor esté encendido.", "error");
  }
}

cargarPedidos();
