# Sendas de Fuerteventura

Web de rutas a pie que salen del **Parque Tecnológico de Fuerteventura** (28.523652, -13.892905), en Puerto del Rosario. Trabajo individual de Acaimo Benítez (DAW).

- **Web publicada:** https://acaimebenitez.github.io/-Plataforma-Web-de-Rutas/
- **Figma:** https://www.figma.com/design/00Z42CQ43plK7hSDxacMwd/Sin-t%C3%ADtulo?node-id=0-1&t=FVQADqokrR8DYHPG-1
- **Repositorio:** https://github.com/AcaimeBenitez/-Plataforma-Web-de-Rutas

## Funciones

- Mapa Leaflet con capas callejero, topográfico y satélite.
- 3 rutas en GeoJSON con distancia, desnivel, dificultad y paradas.
- Filtros por dificultad y distancia.
- Perfil de altitud de cada ruta, con descripción en texto.
- Ubicación en tiempo real, distancia a la salida y parada más cercana (en línea recta).
- Recorrido en texto de cada ruta, sincronizado con el mapa.
- Tamaño de texto, modo daltonismo y lectura en voz alta.
- Página «Antes de salir»: lista de comprobación interactiva (React), maquetada con Bootstrap.
- Avisos de permiso denegado, fallo de GPS y pérdida de conexión.

## Cómo ejecutarlo

No necesita instalación ni compilación. Usa un servidor local (por ejemplo, Live Server en VS Code): abrir `index.html` con doble clic no funciona porque se usan módulos y `fetch`. La ubicación requiere HTTPS o `localhost`. Hace falta internet para Leaflet y los mapas.

## Estructura

| Ruta | Contenido |
|---|---|
| `index.html`, `consejos.html`, `legal.html` | Páginas |
| `css/style.css` | Estilos y diseño adaptable (corte en 900 px) |
| `js/main.js` | Arranque y menú móvil |
| `js/mapa.js` | Mapa, capas y marcador de salida |
| `js/rutas.js` | Carga, cálculos, tarjetas, filtros y recorrido en texto |
| `js/ubicacion.js` | Geolocalización y aviso de conexión |
| `js/accesibilidad.js` | Ajustes de accesibilidad |
| `js/consejos.js`, `css/consejos.css` | Lista «Antes de salir» (React) y ajustes para convivir con Bootstrap |
| `js/vendor/react.js`, `css/vendor/bootstrap.min.css` | React 19.2.8 y Bootstrap 5.3.3, incluidos en el proyecto (solo los usa `consejos.html`) |
| `data/` | Una ruta por archivo GeoJSON |

## Datos y cálculos

Cada GeoJSON tiene una línea (`LineString`) con puntos `[longitud, latitud, altitud]` y varias paradas (`Point`).

- **Distancia:** suma de las distancias entre puntos con la fórmula de Haversine.
- **Desnivel:** suma de las diferencias de altitud, separando subida y bajada.
- **Dificultad (criterio propio, no oficial):** esfuerzo = km + subida / 100. Menos de 7: Fácil; de 7 a menos de 11: Moderada; 11 o más: Difícil.
- **Paradas y tramos:** cada parada se asigna al punto más cercano de la línea. La primera y la última deben estar en sus extremos.

Para editar un trazado se puede usar [geojson.io](https://geojson.io), conservando la altitud. Las rutas nuevas se añaden a `ARCHIVOS` en `js/rutas.js`. El cálculo no está preparado para rutas circulares.

## Bibliotecas incluidas (React y Bootstrap)

Solo las usa `consejos.html`. Se sirven desde la propia web, sin CDN. `js/consejos.js` está escrito sin JSX para no necesitar compilación. Para regenerar `js/vendor/react.js`:

```
npm i react react-dom esbuild
# entrada.js:  export { createElement, useState } from 'react';
#              export { createRoot } from 'react-dom/client';
npx esbuild entrada.js --bundle --minify --format=esm --define:process.env.NODE_ENV='"production"' --legal-comments=none --outfile=js/vendor/react.js
```

## Limitaciones

- Los trazados y las altitudes son **orientativos** y no se han verificado sobre el terreno.
- No funciona sin conexión; solo avisa de que se ha perdido.
- Las distancias desde tu posición son en línea recta.
- No se usa cartografía de GRAFCAN.

## Accesibilidad

Se ha diseñado con el objetivo WCAG AA: HTML semántico, uso con teclado, foco visible, alternativa textual al mapa y anuncios con `role="status"`. La dificultad se indica con texto y estilo de línea. El informe de auditoría (Lighthouse, WAVE o axe) está **PENDIENTE**.

## Publicar en GitHub Pages

1. Sube el proyecto a un repositorio de GitHub, con `index.html` en la raíz.
2. En el repositorio: **Settings > Pages**.
3. En **Source**, elige **Deploy from a branch**; rama `main`, carpeta `/ (root)`, y guarda.
4. Espera a que aparezca la dirección (empieza por `https://`) y prueba la web.


## Licencias y atribuciones

- Código: [MIT](LICENSE).
- Contenidos y rutas: [CC BY-NC-SA 4.0](LICENSE-CONTENIDO.md).
- Bootstrap y React: MIT, ver [LICENSE-TERCEROS.md](LICENSE-TERCEROS.md).
- Mapas y bibliotecas: ver [legal.html](legal.html).

## Registro de propiedad intelectual

Obra registrada en Safe Creative con el título «Sendas de Fuerteventura (Web GPS)» y licencia CC BY-NC-SA 4.0.

- Código de registro: 2612017820236
- Ficha pública: https://www.safecreative.org/work/2612017820236-sendas-de-fuerteventura-web-gps
