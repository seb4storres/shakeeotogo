# Shake’eo To Go · Landing

Sitio estático (HTML, CSS y JS) de Shake’eo To Go, máquinas de batidos de proteína al instante en gimnasios de Medellín.

## Publicar en Netlify
- Conectar este repositorio en Netlify → *Add new site → Import from Git*.
- Build command: vacío. Publish directory: `/` (raíz).
- `netlify.toml` ya trae la caché de `assets/` y las redirecciones 301 de las páginas del sitio anterior.

## Agregar una máquina nueva
En `index.html`, sección `#donde`, copiar una línea `<li>` de la lista `where__list` y cambiar nombre, zona e Instagram.

## Menú de batidos
Cada opción tiene un botón en `flavors__tabs` y una ficha `article.ficha` con el mismo nombre (`tab-…` y `panel-…`). `data-base` define color, bebida y salpicadura (`assets/img/vaso/`); `data-goal` define en qué filtros aparece.

## Giro de la máquina y del vaso
`assets/js/gl3d.js` dibuja los dos giros en WebGL con el ángulo exacto del scroll, sin cuadros intermedios.
- Máquina: 7 renders en `assets/img/giro/` proyectados sobre una caja simple.
- Vaso: `luz-clara`, `luz-oscura` y `etiqueta` en `assets/img/vaso/`. Para cambiar el diseño del vaso basta con `etiqueta.webp` (y `vaso.webp`, la foto fija).
- Sin WebGL 2 o con movimiento reducido se ve la imagen fija.

## Cómo funciona
Sección fija a pantalla completa: el scroll cambia de paso (`STARTS` en `main.js`) y el tercero reproduce `assets/video/mezcla.mp4` (render 3D propio). Si el video no puede reproducirse queda `pasos/mezcla.webp`, que es su último cuadro. Con movimiento reducido o sin JS se ve la lista con sus imágenes. Las imágenes se recortan a los lados según la pantalla: dejar aire alrededor del objeto.

## Formulario de contacto
Envía a la misma Google Apps Script del sitio anterior (`ENDPOINT` en `assets/js/main.js`), con los campos `nombre`, `email`, `telefono` y `razon`. El espacio y el modelo de negocio elegido se agregan dentro de `razon`.

## Librerías
GSAP + ScrollTrigger y Lenis (copias locales en `assets/js/`). Fuentes Big Shoulders Display y Barlow alojadas en `assets/fonts/` (licencia SIL OFL).
