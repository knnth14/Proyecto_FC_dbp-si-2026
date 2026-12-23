// Carga la cartelera desde la API REST (GET /api/peliculas)
const lista = document.getElementById("lista-cartelera");
const mensaje = document.getElementById("mensaje-cartelera");

function crearPelicula(p) {
  const li = document.createElement("li");
  li.className = "pelicula";

  const img = document.createElement("img");
  img.src = p.imagen;
  img.width = 300;
  img.height = 450;
  img.alt = p.titulo;

  const h3 = document.createElement("h3");
  h3.textContent = p.titulo;

  const datos = [
    "Género: " + p.genero,
    "Duración: " + p.duracion,
    "Clasificación: " + p.clasificacion,
  ].map(function (texto) {
    const parrafo = document.createElement("p");
    parrafo.textContent = texto;
    return parrafo;
  });

  const enlace = document.createElement("a");
  enlace.href = "pelicula.html?id=" + p.id;
  enlace.textContent = "Ver horarios";
  const pEnlace = document.createElement("p");
  pEnlace.appendChild(enlace);

  li.append(img, h3, ...datos, pEnlace);
  return li;
}

async function cargarCartelera() {
  try {
    const respuesta = await fetch("/api/peliculas");
    if (!respuesta.ok) throw new Error("Error " + respuesta.status);
    const peliculas = await respuesta.json();
    mensaje.textContent = "Películas en cartelera esta semana.";
    peliculas.forEach(function (p) {
      lista.appendChild(crearPelicula(p));
    });
  } catch (error) {
    mensaje.textContent = "No se pudo cargar la cartelera. Verifique que el servidor esté encendido.";
  }
}

cargarCartelera();
