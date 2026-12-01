// Carga las rutas desde los GeoJSON, calcula sus datos, crea las tarjetas,
// aplica los filtros y dibuja las líneas en el mapa.

const ARCHIVOS = ['data/ruta-1.geojson', 'data/ruta-2.geojson', 'data/ruta-3.geojson'];

// Estilo de línea según la dificultad: así no depende solo del color
const TRAZOS = {
  'Fácil': { dashArray: null, texto: 'línea continua' },
  'Moderada': { dashArray: '12 8', texto: 'línea discontinua' },
  'Difícil': { dashArray: '2 9', texto: 'línea de puntos' },
};

//  Cálculos 

const RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];

// Dirección general para ir de un punto [lon, lat] a otro
export function rumbo(a, b) {
  // A esta escala basta con tratar la zona como plana. Un grado de longitud
  // mide menos que uno de latitud, y se corrige con el coseno
  const x = (b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180);
  const y = b[1] - a[1];
  const grados = (Math.atan2(x, y) * 180) / Math.PI; // 0 = norte, 90 = este
  return RUMBOS[Math.round((grados + 360) / 45) % 8];
}

// Subida y bajada acumuladas de una lista de puntos [lon, lat, altitud]
function calcularDesnivel(puntos) {
  let subida = 0;
  let bajada = 0;
  for (let i = 1; i < puntos.length; i++) {
    const cambio = puntos[i][2] - puntos[i - 1][2];
    if (cambio > 0) subida += cambio;
    else bajada -= cambio;
  }
  return { subida: Math.round(subida), bajada: Math.round(bajada) };
}

// Distancia en metros entre dos puntos [lon, lat] (fórmula de Haversine)
export function distanciaMetros(a, b) {
  const R = 6371000; // radio de la Tierra
  const rad = (grados) => (grados * Math.PI) / 180;
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// "Esfuerzo": cada 100 m de subida cuentan como 1 km más en llano
function calcularDificultad(km, subida) {
  const esfuerzo = km + subida / 100;
  if (esfuerzo < 7) return 'Fácil';
  if (esfuerzo < 11) return 'Moderada';
  return 'Difícil';
}

// Convierte un GeoJSON en un objeto con todos los datos que usa la web
function prepararRuta(geojson) {
  const linea = geojson.features.find((f) => f.geometry.type === 'LineString');
  if (!linea) throw new Error('El archivo no tiene ninguna línea de ruta');

  const puntos = linea.geometry.coordinates; // [lon, lat, altitud]
  const acumulado = [0]; // metros desde la salida hasta cada punto

  for (let i = 1; i < puntos.length; i++) {
    acumulado.push(acumulado[i - 1] + distanciaMetros(puntos[i - 1], puntos[i]));
  }

  // A cada parada se le asigna el kilómetro del punto de la línea más cercano
  const hitos = geojson.features
    .filter((f) => f.geometry.type === 'Point')
    .map((f) => {
      const distancias = puntos.map((p) => distanciaMetros(p, f.geometry.coordinates));
      const cercano = distancias.indexOf(Math.min(...distancias));
      return { ...f.properties, coordenadas: f.geometry.coordinates, indice: cercano, km: acumulado[cercano] / 1000 };
    })
    .sort((a, b) => a.km - b.km);

  const km = acumulado[acumulado.length - 1] / 1000;
  const { subida, bajada } = calcularDesnivel(puntos);

  // Un tramo va de cada parada a la siguiente (la primera y la última
  // deben estar en los extremos de la línea)
  const tramos = hitos.slice(1).map((fin, i) => {
    const inicio = hitos[i];
    return {
      desde: inicio.nombre,
      hasta: fin.nombre,
      km: fin.km - inicio.km,
      rumbo: rumbo(puntos[inicio.indice], puntos[fin.indice]),
      ...calcularDesnivel(puntos.slice(inicio.indice, fin.indice + 1)),
    };
  });

  return {
    ...linea.properties,
    // Leaflet usa [lat, lon], al revés que GeoJSON
    latlngs: puntos.map(([lon, lat]) => [lat, lon]),
    km,
    subida,
    bajada,
    dificultad: calcularDificultad(km, subida),
    perfil: puntos.map((p, i) => ({ km: acumulado[i] / 1000, altitud: p[2] })),
    hitos,
    tramos,
  };
}

async function cargarArchivo(url) {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`${url}: error ${respuesta.status}`);
  return prepararRuta(await respuesta.json());
}

//  Utilidades 

const SVG = 'http://www.w3.org/2000/svg';

const formatoNumero = (n) => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatoKm = (km) => `${formatoNumero(km)} km`;

// Crea un elemento con texto (con textContent, sin HTML en cadenas)
function crear(etiqueta, texto, clase) {
  const el = document.createElement(etiqueta);
  if (texto) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
}

// Perfil de altitud en SVG, con la misma escala vertical en todas las rutas
function crearPerfil(ruta, altitudMaxima) {
  const ancho = 360;
  const alto = 40;
  const total = ruta.perfil[ruta.perfil.length - 1].km;
  const linea = ruta.perfil
    .map((p) => `${((p.km / total) * ancho).toFixed(1)},${(alto - 2 - (p.altitud / altitudMaxima) * (alto - 4)).toFixed(1)}`)
    .join(' ');
  const altitudes = ruta.perfil.map((p) => p.altitud);

  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'perfil');
  svg.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  // Descripción en texto para quien no puede ver el dibujo
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Perfil de altitud aproximado: empieza a ${altitudes[0]} m, mínima ${Math.min(...altitudes)} m, máxima ${Math.max(...altitudes)} m y termina a ${altitudes[altitudes.length - 1]} m.`);

  const area = document.createElementNS(SVG, 'polygon');
  area.setAttribute('points', `0,${alto} ${linea} ${ancho},${alto}`);
  const borde = document.createElementNS(SVG, 'polyline');
  borde.setAttribute('points', linea);
  svg.append(area, borde);
  return svg;
}

//  Interfaz 

export async function iniciarRutas(mapa) {
  const lista = document.getElementById('lista-rutas');
  const estado = document.getElementById('rutas-estado');
  const filtros = document.getElementById('filtros');
  const filtroDistancia = document.getElementById('f-distancia');

  // allSettled: si un archivo falla, los demás se siguen mostrando
  const resultados = await Promise.allSettled(ARCHIVOS.map(cargarArchivo));
  const rutas = resultados.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const fallos = resultados.filter((r) => r.status === 'rejected');
  fallos.forEach((f) => console.warn('No se pudo cargar una ruta:', f.reason));

  if (rutas.length === 0) {
    estado.textContent = 'No se han podido cargar las rutas. Comprueba tu conexión y recarga la página.';
    return;
  }

  let seleccionada = null;
  const altitudMaxima = Math.max(...rutas.flatMap((r) => r.perfil.map((p) => p.altitud)));

  // Crea la tarjeta y las capas del mapa de cada ruta
  rutas.forEach((ruta) => {
    const tarjeta = crear('li', '', 'ruta');
    const meta = crear('p', '', 'ruta-meta');
    meta.append(
      crear('span', formatoKm(ruta.km)),
      crear('span', `${ruta.subida} m de subida`),
      crear('span', ruta.dificultad, 'chip'),
    );

    // El nombre es el botón; con CSS, toda la parte superior de la tarjeta responde al clic
    const boton = crear('button', ruta.nombre, 'ruta-boton');
    boton.type = 'button';
    boton.setAttribute('aria-pressed', 'false');
    boton.append(crear('span', ': ver en el mapa', 'oculto'));
    boton.addEventListener('click', () => seleccionar(ruta));
    const titulo = crear('h2');
    titulo.append(boton);

    const cabecera = crear('div', '', 'ruta-cabecera');
    cabecera.append(titulo, meta, crearPerfil(ruta, altitudMaxima));

    // Detalles que solo se muestran en la ruta seleccionada
    const extra = crear('div', '', 'ruta-extra');
    extra.append(
      crear('p', ruta.descripcion),
      crear('p', `Bajada: ${ruta.bajada} m. En el mapa: ${TRAZOS[ruta.dificultad].texto}.`),
    );

    const { recorrido, elementosParada } = crearRecorrido(ruta);

    tarjeta.append(cabecera, extra, recorrido);
    lista.append(tarjeta);
    Object.assign(ruta, { tarjeta, boton, recorrido, elementosParada });

    if (mapa) crearCapas(ruta);
  });

  // Alternativa en texto al mapa: paradas y tramos de una ruta
  function crearRecorrido(ruta) {
    const recorrido = crear('details', '', 'recorrido');
    const resumen = crear('summary', 'Recorrido en texto');
    resumen.append(crear('span', `: ${ruta.nombre}`, 'oculto'));

    const listaParadas = crear('ol', '', 'lista-paradas');
    const elementosParada = ruta.hitos.map((hito) => {
      const elemento = crear('li');
      elemento.append(
        crear('strong', hito.nombre),
        crear('p', `Kilómetro ${formatoNumero(hito.km)}. ${hito.descripcion}`),
      );
      if (mapa) {
        const ver = crear('button', 'Mostrar parada en el mapa', 'boton');
        ver.type = 'button';
        ver.append(crear('span', `: ${hito.nombre}`, 'oculto'));
        ver.addEventListener('click', () => mostrarParada(ruta, hito));
        elemento.append(ver);
      }
      listaParadas.append(elemento);
      return elemento;
    });

    const listaTramos = crear('ol', '', 'lista-tramos');
    ruta.tramos.forEach((t) => {
      const elemento = crear('li');
      elemento.append(
        crear('strong', `De ${t.desde} a ${t.hasta}.`),
        crear('p', `${formatoKm(t.km)}, dirección general ${t.rumbo}. Subida: ${t.subida} m. Bajada: ${t.bajada} m.`),
      );
      listaTramos.append(elemento);
    });

    recorrido.append(
      resumen,
      crear('h3', `Paradas (${ruta.hitos.length})`),
      listaParadas,
      crear('h3', `Tramos (${ruta.tramos.length})`),
      listaTramos,
    );

    // Al desplegar el texto, el mapa muestra la misma ruta (sin mover la página)
    recorrido.addEventListener('toggle', () => {
      if (recorrido.open && seleccionada !== ruta) {
        seleccionar(ruta, { bajarAlMapa: false });
        // Al cerrarse otro recorrido, este no debe quedar fuera de la vista
        resumen.scrollIntoView({ block: 'nearest' });
      }
    });

    return { recorrido, elementosParada };
  }

  // Señala en la lista la parada que se está viendo en el mapa
  function marcarParada(ruta, hito) {
    rutas.forEach((r) => r.elementosParada?.forEach((el) => el.removeAttribute('aria-current')));
    ruta.elementosParada[ruta.hitos.indexOf(hito)].setAttribute('aria-current', 'location');
  }

  function contenidoPopup(hito) {
    const popup = crear('div');
    popup.append(
      crear('strong', hito.nombre),
      crear('p', hito.descripcion),
      crear('p', `A ${formatoKm(hito.km)} de la salida.`),
    );
    return popup;
  }

  // De la lista al mapa
  function mostrarParada(ruta, hito) {
    if (seleccionada !== ruta) seleccionar(ruta, { encuadrar: false, bajarAlMapa: false });
    const [lon, lat] = hito.coordenadas;
    mapa.setView([lat, lon], 15);
    L.popup({ offset: [0, hito.km > 0 ? -4 : -24] })
      .setLatLng([lat, lon])
      .setContent(contenidoPopup(hito))
      .openOn(mapa);
    marcarParada(ruta, hito);
    estado.textContent = `Parada mostrada en el mapa: ${hito.nombre}, kilómetro ${formatoNumero(hito.km)}.`;
    bajarHastaElMapa();
  }

  // En móvil el mapa está arriba: se desplaza la página para que se vea
  function bajarHastaElMapa() {
    if (window.matchMedia('(max-width: 900px)').matches) {
      document.getElementById('mapa').scrollIntoView({ block: 'start' });
    }
  }

  function crearCapas(ruta) {
    // Borde blanco por debajo para que la línea se vea sobre cualquier mapa base
    const borde = L.polyline(ruta.latlngs, { className: 'linea-borde', weight: 9, interactive: false });
    const linea = L.polyline(ruta.latlngs, {
      className: 'linea-ruta',
      weight: 5,
      dashArray: TRAZOS[ruta.dificultad].dashArray,
    });
    linea.bindTooltip(`${ruta.nombre} (${ruta.dificultad})`, { sticky: true });
    // Del mapa a la lista: al pulsar una línea se abre su recorrido en texto
    linea.on('click', () => seleccionar(ruta, { encuadrar: false, bajarAlMapa: false }));

    // Paradas (la salida ya tiene su propio marcador)
    const puntos = L.layerGroup(ruta.hitos.filter((h) => h.km > 0).map((h) => {
      const [lon, lat] = h.coordenadas;
      return L.circleMarker([lat, lon], { className: 'punto-hito', radius: 8 })
        .bindPopup(contenidoPopup(h))
        .on('click', () => marcarParada(ruta, h));
    }));

    Object.assign(ruta, { borde, linea, puntos, grupo: L.layerGroup([borde, linea]).addTo(mapa) });
  }

  function marcarSeleccion() {
    document.dispatchEvent(new CustomEvent('ruta-seleccionada', { detail: seleccionada }));
    rutas.forEach((r) => {
      const activa = r === seleccionada;
      r.tarjeta.classList.toggle('activa', activa);
      r.boton.setAttribute('aria-pressed', String(activa));
      r.recorrido.open = activa;
      if (!activa) r.elementosParada.forEach((el) => el.removeAttribute('aria-current'));
      if (!mapa) return;
      if (activa) {
        r.puntos.addTo(mapa);
        r.borde.bringToFront();
        r.linea.bringToFront();
        r.puntos.eachLayer((p) => p.bringToFront());
      } else {
        r.puntos.remove();
      }
      r.linea.getElement()?.classList.toggle('activa', activa);
    });
  }

  function seleccionar(ruta, { encuadrar = true, bajarAlMapa = true } = {}) {
    seleccionada = ruta;
    mapa?.closePopup();
    marcarSeleccion();
    // Región "status": el lector de pantalla lee el cambio sin mover el foco
    const tramos = ruta.tramos.length === 1 ? '1 tramo' : `${ruta.tramos.length} tramos`;
    estado.textContent = `Ruta seleccionada: ${ruta.nombre}. ${formatoKm(ruta.km)}, ${tramos}. Recorrido en texto desplegado en su tarjeta.`;

    if (!mapa) return;
    if (encuadrar) mapa.fitBounds(ruta.linea.getBounds(), { padding: [40, 40] });
    if (bajarAlMapa) bajarHastaElMapa();
  }

  //  Filtros 

  function filtrar() {
    const dificultad = filtros.elements.dificultad.value; // '' = todas
    const maximo = Number(filtroDistancia.value) || Infinity; // '' = sin límite
    let visibles = 0;

    rutas.forEach((r) => {
      const cumple = (!dificultad || r.dificultad === dificultad) && r.km <= maximo;
      r.tarjeta.hidden = !cumple;
      if (cumple) visibles++;
      if (!cumple && seleccionada === r) seleccionada = null;
      if (mapa) {
        if (cumple) r.grupo.addTo(mapa);
        else r.grupo.remove();
      }
    });

    marcarSeleccion();

    if (visibles === 0) estado.textContent = 'Ninguna ruta cumple los filtros. Prueba a cambiarlos.';
    else estado.textContent = `Mostrando ${visibles} de ${rutas.length} rutas.`;
    if (fallos.length) estado.textContent += ` No se han podido cargar ${fallos.length}.`;
  }

  filtros.addEventListener('change', filtrar);
  // El botón "reset" cambia los valores después del evento, por eso se espera un instante
  filtros.addEventListener('reset', () => setTimeout(filtrar));
  filtros.addEventListener('submit', (e) => e.preventDefault());
  filtros.hidden = false;
  filtrar();

  // Vista inicial con todas las rutas
  if (mapa) {
    mapa.fitBounds(L.latLngBounds(rutas.flatMap((r) => r.latlngs)), { paddingTopLeft: [30, 30], paddingBottomRight: [30, 90] });
  }
}
