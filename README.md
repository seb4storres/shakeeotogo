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

## Animaciones por cuadros
- `assets/img/giro/` y `giro-s/` (celular): 24 cuadros del giro de la máquina.
- `assets/img/vaso/giro/`: 40 cuadros de una vuelta del vaso.
Se renderizaron en Blender a partir de las fotos de la máquina y del vaso del brochure.

## Formulario de contacto
Envía a la misma Google Apps Script del sitio anterior (`ENDPOINT` en `assets/js/main.js`), con los campos `nombre`, `email`, `telefono` y `razon`. El espacio y el modelo de negocio elegido se agregan dentro de `razon`.

## Librerías
GSAP + ScrollTrigger y Lenis (copias locales en `assets/js/`). Fuentes Big Shoulders Display y Barlow alojadas en `assets/fonts/` (licencia SIL OFL).
