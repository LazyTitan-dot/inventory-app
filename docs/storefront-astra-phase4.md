# Astra Ultra · Fase 4 · Carga y recuperación en móviles

La referencia aprobada es la tienda de la fase 3 en `668746b`, con validación del propietario en iPhone y Windows. El alcance elegido para la fase 4 es reducir la espera y mejorar la recuperación con el diseño aprobado. Se mantienen el diseño, las reglas de venta, la base de datos y el código de Inventory Manager. El período inicial de los contadores incluye pruebas de control y todavía es insuficiente para atribuir tendencias de compra.

## Cambios

- `35d9461` reutiliza en el navegador el catálogo público validado que generó la ficha o el listado. Se excluyen lecturas con más de 256 KiB de productos y páginas que llevan 30 segundos o más abiertas. Se conserva la comprobación de existencias al enviar la solicitud. La tienda vuelve a consultar al recuperar la conexión o el foco, al reintentar, tras un conflicto y al cumplirse el intervalo de actualización. Ninguna lectura se comparte entre clientes.
- La espera inicial de la publicación se limita a cinco segundos. Una ficha que no pueda verificar su información permite reintentar sin perder la variante ni mostrar una oferta sin verificar. Un identificador incorrecto o un producto ausente del catálogo válido sigue devolviendo 404.
- `13eaeb0` usa imágenes de 640, 960 o 1280 píxeles en las fichas, según el ancho, la densidad y el encuadre. La foto principal admite un intento adicional a 384 píxeles si falla la primera versión. Al ampliar, el visor mantiene la foto ya cargada mientras decodifica el original.

## Evidencia previa a la publicación

Se probaron dos compilaciones de producción locales con las dependencias de `npm ci`. Entre ambas se ajustaron la recuperación de la ficha y la galería. La compilación final corresponde a `13eaeb0`. Se repitieron las pruebas de los componentes afectados, la apertura, el HTML sin JavaScript, la navegación por teclado y la comparación con las capturas aprobadas.

- Storefront superó 68 pruebas unitarias, 4 de marca, la comprobación de tipos y la compilación. Se verificaron las 60 variantes sin JavaScript, 120 casos de ficha en móvil y escritorio, 30 de continuidad del catálogo, 16 de búsqueda y 10 de actualización de precios, disponibilidad y campañas.
- En Chromium y WebKit se probaron interrupción y reconexión, nuevo precio, actualización programada, carga tardía y catálogo grande. Se probaron además enlaces inválidos, inventario agotado, datos incoherentes y recuperación de la variante en un enlace directo. Los datos sintéticos se inyectaron en pruebas aisladas. Las pruebas de arranque verificaron el HTML real.
- La batería de integración cubrió 44 pruebas de pedidos y persistencia y 20 casos de navegador con PostgreSQL local. Las 18 confirmaciones coincidieron con la base de datos, Pedidos web y el borrador de WhatsApp. Dos productos no disponibles quedaron sin pedido. Se verificaron transferencia y efectivo, retiro y envío, conflictos, recuperación de referencias y los contadores con eventos interceptados.
- Se completaron 76 comprobaciones adicionales de navegación, GPS simulado y recuperación, incluidas 14 de borradores de WhatsApp. No se enviaron mensajes ni pedidos reales.
- Inventory Manager conserva las huellas de código y pruebas de la versión con 277 casos de navegador aprobados. Se repitieron `npm ci`, `npm run check` con 350 pruebas unitarias, validaciones locales de datos y compilación, y las 8 pruebas de navegador de Pedidos web. Se omitió el ensayo opcional con perfil real anonimizado.

## Diseño y aceptación por plataforma

Se revisaron 270 estados entre 320, 390, 430 y 1440 px en claro y oscuro, con 630 verificaciones de foco, 81 de puntero y 45 análisis de accesibilidad. No se detectó desbordamiento. Se comprobó el aviso de área de contacto de favoritos con 576 impactos correctos de 576. También pasaron 22 casos de zoom equivalente al 200 % y 44 de movimiento y foco.

Las cuatro capturas de producto de WebKit móvil y Chromium de escritorio conservaron la geometría de la fase 3. La diferencia media por canal fue inferior a 0,8 de 255 en las fotos redimensionadas. Las ocho capturas del visor con los mismos originales coincidieron byte por byte. No se reemplazaron las referencias. La aceptación técnica cubre los navegadores probados. La comprobación física anterior corresponde a la fase 3.

## Mediciones

En doce visitas con caché vacía, las imágenes de catálogo descargadas antes de ampliar pasaron de 28.651.708 a 501.280 bytes en conjunto (98,25 % menos). La muestra incluye tres modelos y varias combinaciones de navegador, ancho y densidad. Se eliminaron las doce lecturas redundantes del catálogo al abrir esas fichas. Los doce originales ampliados conservaron su contenido byte por byte. Se verificó la vista previa con la descarga detenida y el reintento de imagen en ambos motores.

Se alternaron las compilaciones locales en Chromium a 390 px y densidad 3×, con caché vacía, 4 Mbit/s de descarga y 100 ms de latencia simulada. Las medianas de tres visitas por modelo miden hasta que la ficha interactiva mostró la foto decodificada. En el catálogo se midió la primera tarjeta interactiva visible en ocho visitas por versión.

| Caso | Fase 3 | Fase 4 |
| --- | ---: | ---: |
| Bosch SHP65DC5N | 12,79 s | 2,37 s |
| iPhone 15 Pro Max | 7,59 s | 2,30 s |
| Samsung U8000H | 3,14 s | 2,34 s |
| Catálogo | 2,31 s | 1,97 s |

El documento inicial comprimido creció entre 10,7 y 11,3 kB porque contiene los productos públicos. Se evitó una segunda petición desde el navegador. Los tiempos del catálogo se solapan entre versiones y varían con la red. Las mediciones son de laboratorio y la reducción de bytes corresponde solo a las imágenes de catálogo de la muestra antes de ampliar.

## Cierre de la fase 4

La versión de producción `5ba1037` superó 84 comprobaciones generales y 76 de navegación, GPS simulado y recuperación de referencias. Se verificaron las 60 variantes y los doce originales ampliados coincidieron con la fase 3. Las pruebas de producción fueron de solo lectura, sin pedidos reales ni mensajes enviados.

El propietario confirmó que las pruebas físicas en iPhone y Windows pasaron. **Fase 4 cerrada.** Esta versión queda como referencia para verificar la conexión del dominio propio sin cambiar la presentación ni el proceso de compra.
