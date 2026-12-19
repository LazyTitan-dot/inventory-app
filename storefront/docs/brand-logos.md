# Compra por marca

La portada carga los archivos de `public/brand/catalog/` sin consultar a terceros. Cada marca conserva su nombre accesible y el filtro del catálogo. Si falta el archivo o la marca todavía no tiene logotipo, el botón muestra el nombre en texto.

| Marca | Fuente oficial | Adaptación |
| --- | --- | --- |
| Samsung | [Encabezado de Samsung EE. UU.](https://www.samsung.com/us/) | SVG de navegación con el espacio de nombres y la capitalización de `viewBox` para uso independiente. |
| LG | [SVG de LG EE. UU.](https://media.us.lg.com/asset/6c7ea0f8-5f94-4fc3-a8fe-18ad05ac2205/lg_logo.svg) | SVG original. |
| Hisense | [Encabezado de Hisense Reino Unido](https://hisense.co.uk/) | PNG original `Hisense-logo-green.png`, 189 × 30 px. |
| Frigidaire | [SVG de Frigidaire Canadá](https://www.frigidaire.ca/Content/Images/nav-new/frigidaire-full-color-logo.svg) | SVG original con saltos de línea LF. |
| Apple | [Navegación global de Apple](https://www.apple.com/) | SVG para móvil con el espacio vertical de la barra de navegación recortado en el `viewBox`. |
| CASIO | [Encabezado de CASIO EE. UU.](https://www.casio.com/us/) | SVG con dimensiones proporcionales al `viewBox` y color original en los trazados. |
| Midea | [PNG de Midea Global](https://www.midea.com/etc.clientlibs/midea-aem/clientlibs/clientlib-site/resources/img/common/midea-logo-share.png) | PNG original. El CSS oculta los márgenes blancos. |
| Bosch | [SVG de Bosch Home EE. UU.](https://www.bosch-home.com/marketing-app/_next/static/media/bosch.777c3df3.svg) | SVG original. |
| Cuisinart | [SVG de Cuisinart Australia](https://www.cuisinart.com.au/on/demandware.static/Sites-au-cuisinart-sfra-Site/-/default/dw0114208a/images/logo.svg) | SVG original. |

Para añadir una marca, guarda el archivo oficial localmente y registra el nombre en minúsculas, el archivo y el ancho de presentación en `brandLogos` de `src/components/NativeHome.tsx`. Los SVG deben ser autónomos y no cargar recursos externos.
