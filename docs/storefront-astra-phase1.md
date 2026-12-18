# Storefront · Astra Ultra, fase 1

## Fuente y alcance

El sitio publicado en `s-mart-living-storefront.vercel.app` procedía de [dpl_6Tqk4eZDHhS94gbj5zEhW6Uuvqpk](https://vercel.com/lazytitan-dots-projects/s-mart-living-storefront/6Tqk4eZDHhS94gbj5zEhW6Uuvqpk). Se comparó el contenido de cada archivo con `storefront/` en `259488fca62cd40407623d3e0269f265c76f2778`.

| Resultado | Archivos |
| --- | ---: |
| Idénticos | 53 |
| Exclusivos de producción | 54 |
| Distintos | 24 |
| Exclusivos de GitHub | 0 |

El commit `a1eb6fcb6a8333f9015380a7e8559bab3c4a007d` recupera exactamente los 131 archivos. El [registro de comparación](storefront-phase1-source.json) incluye el SHA-1 de los bytes originales de cada versión. La raíz de las rutas es `storefront/`. Se comprobó la recuperación antes de modificar el comportamiento. La compilación original conservó el logotipo, las tres campañas, las sugerencias, los enlaces por tamaño, el carrito recuperado y las tres modalidades de entrega.

La versión funcional de esta fase corresponde a `4dc6639ae851ee2654bab0e5fa5d522ed055b06f`. El commit de publicación incluye este informe y registra la versión completa en los metadatos `release` de Vercel.

## Comportamiento verificado

- Una sola **solicitud de pedido** se mantiene entre los dos formularios y durante las actualizaciones del catálogo. Mientras se envía, se bloquean los botones para volver, modificar cantidades o eliminar productos. La recuperación de una respuesta incierta conserva la referencia. Solo se guarda en la pestaña el identificador aleatorio del intento junto al carrito de variantes y cantidades. Los datos personales y la ubicación permanecen en memoria.
- Tras la **confirmación** se descuentan las unidades confirmadas y se mantienen las incorporaciones posteriores. La confirmación conserva variante, cantidad, precio, total, modalidad, referencia y el aviso de que no hubo cobro. Un carrito nuevo muestra sus productos.
- Un cambio de **precio o existencias** que provoca una respuesta 409 exige actualizar el carrito y revisarlo antes de volver a solicitar el pedido. Si falla la lectura obligatoria de productos, se bloquea la compra hasta obtener datos válidos. No se sustituye una variante retirada por otra medida.
- Una campaña lenta o fallida deja disponible el **catálogo** y la portada ofrece un enlace directo. Los cambios ajenos a la selección conservan la búsqueda, el foco y la selección de texto sin advertencias de precio. Los avisos corresponden al artículo seleccionado o al carrito.
- El **diseño** conserva la referencia de producción. Se corrigió la recepción de toques sobre el icono del carrito móvil. Los cambios de contenido quedan limitados a los estados de compra y de recuperación descritos.

## Validación previa a la promoción

| Comprobación | Resultado |
| --- | --- |
| Instalación desde el archivo de bloqueo, pruebas, tipos y compilación de Next.js | 27 pruebas correctas en Node 24 y 26, sin errores de tipos ni compilación |
| Catálogo aislado a 390 y 1440 px | 20 escenarios con datos sintéticos y 10 con el catálogo de referencia, incluidos los nueve iPhone |
| Solicitud y recuperación a 390 y 1440 px | 6 escenarios en Chromium y 6 en WebKit con demora, reintento y conflicto de precio |
| Carrito, dirección y GPS | 8 recorridos para dos productos a 320, 390, 1440 y 1875 px con datos de ubicación simulados |
| Apertura, campañas y navegación | 4 anchuras verificadas en Chromium |
| Pedido, función y base local | 33 pruebas en Node, 8 recorridos de compra y 2 conflictos de precio o existencias |
| Comparación de pantallas | 40 capturas a 320, 390, 430 y 1440 px en claro y oscuro |
| Historia del producto | 8 recorridos en ambos temas, WebKit móvil y Chromium de escritorio. Las cuatro capturas de detalle coinciden con la recuperación |

Se compararon portada, catálogo, búsqueda, televisor y carrito con una captura congelada del sitio y una selección de nueve portadas. Se verificaron controles de teclado, foco y desbordamiento. La prueba aislada de historia utilizó fotos locales como datos de prueba. Se acepta la continuidad visual en los tamaños y motores ensayados, sin renovar las referencias ni ampliar la aprobación de diseño. Las pruebas emuladas no sustituyen la comprobación física en iPhone o Windows.

Las pruebas de pedido emplearon la ruta de Next, una copia de la función desplegada y el procedimiento SQL con tablas sintéticas en PGlite. Se interceptaron los envíos del navegador. La pérdida de una respuesta y su reintento dejaron una única solicitud y un único evento. El cambio de precio dejó cero filas hasta la revisión y el agotamiento dejó cero filas. PGlite usa una conexión y no reproduce contención entre conexiones reales. No hubo pedidos, mensajes, cobros ni cambios de esquema en producción.

En la raíz se ejecutaron `npm ci`, `npm run check`, la selección de pruebas de CI, `npm run test:shell:types` y `npm run test:shell`. Pasaron 345 pruebas unitarias, 11 de base local, 18 de previsualización, 4 de navegación visual y 4 del selector de CI. La comprobación opcional de perfiles reales anonimizados se omitió. De las 269 pruebas del navegador, 260 pasaron en la primera ejecución y las 9 que excedieron el tiempo pasaron con un solo trabajador y más tiempo, con las mismas aserciones. El commit `498243d` corrige el orden de preparación de la prueba local de alias de códigos de barras. Se mantienen sus 162 aserciones y las migraciones originales.

## Repetir los controles del repositorio

Con las dependencias de la raíz y los navegadores de Playwright instalados, ejecutar desde `storefront/` con Node 24 o 26.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm start -- -H 127.0.0.1 -p 4188
```

Desde otra terminal en el mismo directorio, los ensayos de continuidad aíslan las solicitudes. Los de apertura y recuperación consultan también datos públicos del catálogo. Los pedidos quedan interceptados.

```sh
export TEST_STORE_ORIGIN=http://127.0.0.1:4188
npm run test:continuity
TEST_BROWSER=webkit node scripts/test-order-continuity.mjs
node scripts/test-storefront-opening.mjs
node scripts/test-cart-recovery.mjs
TEST_CHECKOUT_PRODUCT=18 node scripts/test-cart-recovery.mjs
```

Las comparaciones con capturas históricas y el ensayo de la función desplegada se realizaron en un entorno aislado con los archivos de referencia de la auditoría. No forman parte de `npm test`.

## Publicación y reversión

El proyecto de Storefront en Vercel usa `storefront/` como raíz. La carga manual incluye únicamente los 140 archivos de esa aplicación que admite Vercel, con `.gitignore` excluido. El marcador `[storefront-only]` en el asunto del último commit indica al proyecto de Inventory Manager que omita esa compilación. Las publicaciones ordinarias de Inventory Manager conservan su comportamiento.

Crear la publicación de producción con `--skip-domain`. Antes de promoverla, comparar su lista de archivos con Git y comprobar en su URL la portada, la búsqueda, la variante de 55 pulgadas, las campañas, los productos y el logotipo. Verificar después el dominio público. En caso de regresión, promover únicamente el despliegue anterior `dpl_6Tqk4eZDHhS94gbj5zEhW6Uuvqpk` en el proyecto de Storefront. No se requiere revertir el repositorio compartido ni la base de datos.
