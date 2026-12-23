// Una sola página (pelicula.html) sirve para todas las películas.
// El número de película viene en la URL: pelicula.html?id=3
//   GET /api/peliculas/:id            -> datos de la película
//   GET /api/peliculas/:id/funciones  -> horarios (filtro opcional ?dia=...)
const peliculaId = new URLSearchParams(window.location.search).get("id");

const mensajePelicula = document.getElementById("mensaje-pelicula");
const detalle = document.getElementById("detalle");
const filtroDia = document.getElementById("filtro-dia");
const cuerpo = document.querySelector("#tabla-horarios tbody");
const mensaje = document.getElementById("mensaje-filtro");

function dibujarFilas(funciones) {
  cuerpo.textContent = "";
  funciones.forEach(function (f) {
    const fila = document.createElement("tr");
    [f.dia, f.hora, f.sala, f.formato, f.idioma].forEach(function (valor) {
      const celda = document.createElement("td");
      celda.textContent = valor;
      fila.appendChild(celda);
    });
    cuerpo.appendChild(fila);
  });
}

async function filtrarHorarios() {
  const dia = filtroDia.value;
  const url = "/api/peliculas/" + peliculaId + "/funciones?dia=" + encodeURIComponent(dia);

  try {
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error("Error " + respuesta.status);
    const funciones = await respuesta.json();
    dibujarFilas(funciones);

    if (funciones.length === 0) {
      mensaje.textContent = "No hay funciones para " + dia + ".";
    } else if (dia === "todos") {
      mensaje.textContent = "Mostrando todas las funciones (" + funciones.length + ").";
    } else {
      mensaje.textContent = "Mostrando " + funciones.length + " función(es) del día " + dia + ".";
    }
  } catch (error) {
    cuerpo.textContent = "";
    mensaje.textContent = "No se pudieron cargar los horarios. Verifique que el servidor esté encendido.";
  }
}

function mostrarPelicula(p) {
  document.title = p.titulo + " - Horarios - Cine";
  const img = document.getElementById("pelicula-imagen");
  img.src = p.imagen;
  img.alt = "Póster de " + p.titulo;
  document.getElementById("pelicula-titulo").textContent = p.titulo;
  document.getElementById("pelicula-genero").textContent = p.genero;
  document.getElementById("pelicula-duracion").textContent = p.duracion;
  document.getElementById("pelicula-clasificacion").textContent = p.clasificacion;
  document.getElementById("pelicula-sinopsis").textContent = p.sinopsis;
  detalle.hidden = false;
  mensajePelicula.textContent = "";
}

async function cargarPelicula() {
  if (!peliculaId) {
    mensajePelicula.textContent = "No se indicó ninguna película. Vuelva a la cartelera y elija una.";
    return;
  }
  try {
    const respuesta = await fetch("/api/peliculas/" + encodeURIComponent(peliculaId));
    if (respuesta.status === 404) {
      mensajePelicula.textContent = "La película solicitada no existe. Vuelva a la cartelera.";
      return;
    }
    if (!respuesta.ok) throw new Error("Error " + respuesta.status);
    mostrarPelicula(await respuesta.json());
    filtrarHorarios();
  } catch (error) {
    mensajePelicula.textContent = "No se pudo cargar la película. Verifique que el servidor esté encendido.";
  }
}

filtroDia.addEventListener("change", filtrarHorarios);
cargarPelicula();
