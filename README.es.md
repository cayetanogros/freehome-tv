<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/logo-dark.png"><img src="docs/img/logo-light.png" width="420" alt="FreeHome TV"></picture></p>

<p align="center"><b>Un inicio tranquilo para teles LG y Samsung. Tus apps, tu fondo y sin anuncios.</b><br><a href="README.md">English</a> · Español</p>

<p align="center"><a href="https://cdn.jsdelivr.net/gh/cayetanogros/freehome-tv@main/docs/freehome-tv-es.mp4"><img src="docs/img/video-es.jpg" width="820" alt="Ver el vídeo de 50 segundos"></a><br><a href="https://cdn.jsdelivr.net/gh/cayetanogros/freehome-tv@main/docs/freehome-tv-es.mp4">▶ Ver el vídeo (50 s)</a></p>

## El problema

Pulsas Inicio porque quieres abrir Netflix. La tele responde con un banner promocional, filas de temas que nunca abres, un muro de apps, sugerencias de servicios que no tienes y, en algunos modelos, publicidad directa.

| Antes: LG | Después: FreeHome TV |
| --- | --- |
| ![Menú de fábrica de LG](docs/img/before-lg-es.jpg) | ![Inicio de FreeHome TV](docs/img/home-es.jpg) |

| Antes: Samsung | Después: FreeHome TV |
| --- | --- |
| ![Menú de fábrica de Samsung](docs/img/before-samsung-es.jpg) | ![FreeHome TV con otro fondo](docs/img/home-cinema-es.jpg) |

Las imágenes del "antes" son recreaciones a partir de fotos de teles reales. Los títulos y carteles son inventados. Las del "después" son la propia app.

## Qué consigues

- **Sin anuncios en el inicio.** Ni banners, ni recomendaciones, ni accesos patrocinados.
- **Tus favoritos, a un toque.** Elige las apps y entradas HDMI que usas, en tu orden. Lo demás desaparece.
- **Personalización completa.** Estilo, tamaño, forma, redondeo y separación de las tarjetas, colores, reloj, posición y animaciones. Guarda hasta cinco diseños.
- **Fondos con vida.** 20 vídeos y 2 imágenes incluidos, guardados en la tele. Añade los tuyos con un enlace directo a cualquier archivo público, sin anuncios antes ni durante el vídeo.
- **Fondos inteligentes.** Un ambiente distinto para cada momento del día.
- **Salvapantallas** con reloj, fecha y tiempo, y fundidos suaves entre vídeos.
- **Español e inglés**, según el idioma de la tele.
- **Sin cuenta ni seguimiento.** Las únicas consultas externas son el tiempo de la ciudad que elijas, los enlaces que añadas, el servicio de sesión de la propia LG si dejas activa la renovación y tu panel, si vinculas uno.

| Personalizar | Galería |
| --- | --- |
| ![Personalizar](docs/img/customize-es.jpg) | ![Galería](docs/img/gallery-es.jpg) |
| **Fondos inteligentes** | **Studio, el panel web opcional** |
| ![Fondos inteligentes](docs/img/schedule-es.jpg) | ![Studio](docs/img/studio-es.jpg) |

## Instalación

| | Estado | Guía |
| --- | --- | --- |
| **LG webOS** | En uso diario en un modelo de 2026. Necesita webOS 22 o posterior. | [Instalar en LG](docs/install-lg.es.md) |
| **Samsung Tizen** | **Beta.** Tienes que firmar el paquete, y el botón Inicio sigue abriendo el menú de Samsung. | [Instalar en Samsung](docs/install-samsung.es.md) |
| **Studio** (opcional) | Alojamiento con PHP 8.1 y MySQL o MariaDB. | [Instalar el panel](docs/studio.es.md) |

Los paquetes están en [Releases](https://github.com/cayetanogros/freehome-tv/releases).

## Haz tu propia versión

El nombre, los identificadores, el color de acento, la dirección del panel y la ciudad inicial están en un solo archivo, [brand.json](brand.json). Cambia las dos imágenes de `brand/`, ejecuta un comando y tendrás tus propios paquetes: [guía de marca blanca](docs/white-label.es.md).

## Conviene saber

- FreeHome TV sustituye el inicio que ves. No bloquea los anuncios dentro de otras apps, como YouTube.
- En LG usa Developer Mode, sin rootear la tele. La app puede renovar la sesión de Developer Mode, pero LG puede cambiar o retirar ese programa cuando quiera.
- No borra nada de la tele. Si desinstalas la app, vuelve el menú de fábrica.

## Desarrollo

```sh
npm install
npm test                 # lógica y traducciones
npm run test:browser     # necesita Google Chrome
npm run build            # necesita Python 3.9 o posterior, escribe en build/
```

Abre `app/index.html` en Chrome para probar la interfaz con las flechas, Intro y Escape. Más detalles en [docs/development.md](docs/development.md) (en inglés).

## Créditos y licencia

Código: [MIT](LICENSE). El Helper del botón Inicio de LG es una adaptación de [Clean Your TV](https://github.com/Razdva122/clean-your-tv-lg-webos) (MIT, Gathin y OmkarK97). Vídeos de Cine 03, 04, 05, 07 y 09 de [@doganuraldesign](https://www.instagram.com/doganuraldesign/), publicados con permiso. El resto está en [THIRD_PARTY.md](THIRD_PARTY.md).

Proyecto sin relación con LG, Samsung ni ningún servicio de streaming. Sus nombres y logotipos pertenecen a sus propietarios y solo identifican las apps que abren.
