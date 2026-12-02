# Parlabox - Your Parliament WikiBox simulator

[English](README.md) · [Português](README.pt.md) · [Русский](README.ru.md) · [Français](README.fr.md) · **Español**

Este editor estático y autónomo crea **cajas de composición parlamentaria al estilo de Wikipedia**. Está pensado para parlamentos, asambleas y consejos **hipotéticos o ficticios**. Solo usa HTML, CSS y JavaScript puro, sin backend, sin compilación y sin dependencias. Funciona en GitHub Pages o directamente desde el disco, también sin conexión.

![Vista previa](docs/preview.png)

## Funcionalidades

- **Aspecto fiel a Wikipedia**:
  - ficha con fondo `#f8f9fa` y borde `1px solid #a2a9b1`, texto al 88 % y ancho de 22em;
  - encabezados con fondo `#a2a9b1`;
  - barras de estilo `{{Composition bar}}` con borde `#AAAAAA` y relleno `#CCCCCC` o del color de la entidad.
- **Entidades ilimitadas**: partidos, federaciones, coaliciones, bloques de gobierno y de oposición, bancadas e independientes. Cada entidad tiene nombre, sigla, color (selector y campo hexadecimal), escaños, tipo y lado.
- **Anidamiento a cualquier profundidad**: los escaños de los grupos se suman automáticamente.
- **Elementos generados**: un hemiciclo, una barra de composición con la línea de mayoría, la lista de grupos políticos y una tabla wikitable.
- **Cuatro modos de visualización**, orden a elegir y actualización en tiempo real.
- **Exportación PNG** de 1× a 4×. La imagen se dibuja en un canvas sin bibliotecas externas, así que funciona sin conexión.
- **Otras exportaciones**: HTML/CSS autónomo, código para Wikipedia/MediaWiki y hemiciclo en SVG para Commons.
- **Guardar y cargar la configuración en JSON**, con guardado automático.
- **Cinco idiomas**: PT, EN, RU, FR y ES.
- **Diseño adaptable** a escritorio y móvil.

## Uso

1. Abra `index.html` o la dirección de GitHub Pages y elija el idioma.
2. Complete los **datos generales**. Si el total de escaños es `0`, se suma automáticamente. Si es mayor que la suma, la diferencia se cuenta como escaños vacantes.
3. Organice las entidades:
   - `＋` añade un miembro;
   - `⇥` coloca la entidad dentro de la de arriba;
   - `⇤` la saca del grupo;
   - `↑` y `↓` cambian el orden;
   - `✕` elimina la entidad.
4. Pulse **Exportar PNG** o elija otra exportación.

## Publicar en GitHub Pages

1. Cree un repositorio (por ejemplo, `parlabox`) y suba todos los archivos manteniendo las carpetas. Los comandos git están en el [README en inglés](README.md#publishing-on-github-pages).
2. Vaya a **Settings → Pages → Build and deployment → Source** y elija **Deploy from a branch**.
3. Seleccione la rama `main` y la carpeta `/ (root)`, y pulse **Save**.
4. En uno o dos minutos el editor estará en `https://<usuario>.github.io/parlabox/`.

## Ejemplos hipotéticos

La carpeta `examples/` contiene tres estructuras ficticias, también disponibles en el menú «Ejemplos hipotéticos»:

- `nova-lusitania.json`: 400 escaños;
- `valdoria.json`: 101 escaños, con vacantes;
- `aurelia.json`: 650 escaños, con dos federaciones dentro de una coalición.

## Notas

Esta herramienta es solo para estructuras ficticias y no está afiliada a la Fundación Wikimedia. Licencia MIT.

---

**Powered by Patheon Team**
