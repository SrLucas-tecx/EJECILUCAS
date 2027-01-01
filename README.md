# EJERCILUCAS

Aplicación web en español para que un entrenador personal gestione clientes y dé seguimiento a sus entrenamientos. Incluye biblioteca de ejercicios, rutinas, alimentación, progreso, respaldo local y herramientas de ayuda.

## Contexto del proyecto

EJERCILUCAS está construida con HTML, CSS y JavaScript sin framework, para ejecutarse directamente en el navegador. La información de clientes y entrenamientos se guarda localmente en el navegador; exporta respaldos desde **Ajustes** para conservar o transferir tus datos.

Las áreas principales son:

- **Clientes:** información, objetivos y preferencias de cada cliente.
- **Ejercicios y rutinas:** biblioteca editable, selección de músculos, armado y registro de sesiones.
- **Alimentación:** registro de comidas y objetivos nutricionales.
- **Progreso:** mediciones, fotos, gráficas e historial; también muestra actividad muscular derivada de los entrenamientos registrados.
- **Glosario y ajustes:** explicaciones de términos, apariencia, unidades y respaldos.

La interfaz está organizada en `index.html`, `js/` y `css/`. Los datos de demostración no requieren un servidor de aplicación. Para usar la aplicación, abre `index.html` en un navegador; si el navegador restringe alguna característica local, sirve la carpeta con un servidor HTTP estático.

## Repositorios utilizados

### EJERCILUCAS

- Repositorio del proyecto: [SrLucas-tecx/EJECILUCAS](https://github.com/SrLucas-tecx/EJECILUCAS)
- Este repositorio contiene la aplicación principal y su lógica de gestión.

### Sasha's Body Map

- Repositorio de origen: [Olkre/Sasha-s-Body-Map](https://github.com/Olkre/Sasha-s-Body-Map)
- Licencia de origen: MIT.
- Se reutilizaron y adaptaron sus SVG anatómicos masculino y femenino para el mapa interactivo de EJERCILUCAS. Los assets integrados están en `assets/imagenes/male-body.svg`, `assets/imagenes/female-body.svg` y `js/bodyAssets.js`.
- EJERCILUCAS conserva su arquitectura vanilla JavaScript: no incorpora la aplicación React, sus servicios Convex ni sus dependencias. El repositorio de origen descargado dentro de `Sasha-s-Body-Map/` está excluido del control de versiones; los assets adaptados sí forman parte del proyecto.

Aviso de licencia MIT del repositorio de origen:

> Copyright (c) 2026 Olkre
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Ejecutar localmente

1. Descarga o clona este repositorio.
2. Abre `index.html` en un navegador moderno.
3. Crea un cliente y empieza a configurar ejercicios y rutinas.

No se requiere instalar paquetes para la aplicación principal. Algunas funciones opcionales cargan bibliotecas de terceros desde CDN y necesitan conexión a Internet.
