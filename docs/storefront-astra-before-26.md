# S-Mart Living · Ajustes previos a Astra Ultra 2.6

El punto de partida fue [e3a3b3a](https://github.com/LazyTitan-dot/inventory-app/commit/e3a3b3a173a0fe196246ca30d1ed74186b7b3347), publicado en [la tienda](https://s-mart-living-storefront.vercel.app/) como `dpl_4Hy3s3ZPdjjNnCwGFZce9MoMu62v`. Esa versión permite restaurar únicamente la tienda si fuera necesario. La revisión toma como referencia las cinco capturas del propietario tras la fase 2.5C.

## Cambios

- [8a8831a](https://github.com/LazyTitan-dot/inventory-app/commit/8a8831a1740078e1e63d4d7b2c3e1c76e4028e6a) integra [el detalle oficial de Apple para el iPhone 18 Pro Max Burgundy](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-max-finish-select-burgundy-202609_AV3?wid=1246&hei=518&fmt=png-alpha) a su resolución original de 1246 × 518 px. El WebP local pesa 99,318 bytes. Los botones de «Compra por marca» usan [nueve logotipos oficiales](../storefront/docs/brand-logos.md). Cada uno conserva el nombre accesible, el filtro y el chevron. Si el recurso falla o se añade una marca sin logotipo, aparece su nombre.
- [572427a](https://github.com/LazyTitan-dot/inventory-app/commit/572427a81e1913fc7678ab7965519ac835cb27ab) deja visibles edificio o apartamento, sector y código postal cuando se elige entrega a domicilio. Son opcionales. El botón azul «Autocompletar con GPS» mide al menos 44 px de alto y ocupa el ancho disponible en teléfonos pequeños. Los permisos y las reglas de precisión se conservan.
- El comprador elige transferencia bancaria o efectivo antes de revisar. Puede corregir la elección y verla en el comprobante. El efectivo al retirar se distingue de la entrega a domicilio. Fuera de Santo Domingo se debe confirmar la disponibilidad del pago contra entrega y cotizar el envío.
- [d64152a](https://github.com/LazyTitan-dot/inventory-app/commit/d64152aae4e5b808a2246b3b5e5d165ea358d11b) mantiene visible la foto ampliada hasta que se decodifica la siguiente. La transición dura 300 ms. El zoom, la apertura y el cierre respetan la preferencia de movimiento reducido. Los gestos directos responden al movimiento del dedo.

## WhatsApp y Dot

El botón abre un borrador en español que el comprador puede editar y enviar. Sigue visible cuando se contrae el resumen en móvil. La tienda no inicia conversaciones automáticamente.

| Pantalla | Contenido del borrador |
| --- | --- |
| Mi carrito y Completa tu pedido | Petición de ayuda con la compra, cantidades, marcas, variantes, importes y total de productos. |
| Formas de pago y Revisa tu pedido | Productos y total, entrega o retiro, forma de pago y consulta específica. Antes de elegir, pregunta por las opciones disponibles. La revisión conserva el mismo mensaje. |
| Pedido recibido | Número de confirmación devuelto y validado por la API, productos, total, modalidad de entrega, preferencia de pago y consulta sobre disponibilidad y próximos pasos. |

El enlace que incluye la dirección se genera al pulsar WhatsApp en pago o revisión. La tienda avisa antes de abrirlo. El retiro y el comprobante omiten la dirección. El teléfono y el nombre del comprador se excluyen del mensaje. Los datos de contacto no se guardan en el almacenamiento del navegador.

La referencia identifica una solicitud recibida. No acredita un cobro ni reserva existencias. Dot debe tratar el mensaje como texto editable por el cliente y verificar los datos del pedido antes de confirmar disponibilidad o pago.

**Pendiente para Inventory Manager.** Incorporar la forma de pago elegida al contrato de pedidos web, guardarla y mostrarla separada del estado de cobro. Durante este ajuste, la elección se conserva en la sesión de la tienda y el borrador de WhatsApp. Se mantienen sin cambios la API de pedidos, la base de datos, el gestor y la configuración de publicación.

## Verificación antes de publicar

La compilación limpia usó Node 26.15.1, `npm ci`, `npm test`, `npm run typecheck` y `npm run build` desde el commit d64152a. Se verificaron los 183 archivos de la tienda contra el árbol Git `7fdba70def3b46dd12363e2e69b2e1ac75ba28cc`. Pasaron las 57 pruebas de unidad y las cuatro comprobaciones de identidad que se repiten antes de compilar.

| Área | Evidencia |
| --- | --- |
| Navegación | Se comprobaron los nueve filtros de marca mediante teclado en escritorio y toque en móvil, además de las imágenes alternativas si falla una carga. El catálogo pasó 26 recorridos en Chromium, seis en WebKit y 16 comprobaciones de búsqueda. |
| Imágenes | El detalle de Apple se revisó en 28 combinaciones de navegador, ancho y tema. Se verificaron apertura, demora en la decodificación, cambios rápidos, recuperación de errores, ampliación, arrastre, gestos, teclado, cierre y retorno de foco. Pasaron los cuatro recorridos de la galería con movimiento normal y reducido en Chromium y WebKit. |
| Rendimiento | A 390 px en Chromium, portada y catálogo transfirieron 921,979 y 578,847 bytes. En WebKit a densidad 3× transfirieron 743,412 y 635,487 bytes. El presupuesto por ruta es de 2 MB. La retirada de una imagen invalida el original y sus cinco resoluciones. |
| Carrito y GPS | Se probaron dos modelos de iPhone en 320, 390, 1440 y 1875 px. Las pruebas cubrieron dirección manual, sugerencias del sector, permiso denegado, posición aproximada y precisa, recuperación del carrito sin datos personales y cambios de precio. |
| Pago y WhatsApp | Pasaron los 12 casos de demora, reintento y conflicto a 390 y 1440 px en Chromium y WebKit. A 320, 390 y 1440 px se verificaron los mensajes de una compra de dos productos, la codificación de caracteres especiales, el cambio de pago y el paso de entrega a retiro. El botón no envía el pedido. La solicitud HTTP conserva las mismas claves que en la fase 2.5C. |
| Integridad | Pasaron 33 pruebas locales de pedidos y 10 escenarios con navegador y base de datos aislada. Un conflicto de precio o existencias dejó cero filas. Reintentar tras una respuesta perdida produjo un solo pedido. En otras dos compras de prueba a 320 y 1440 px, siete unidades de cinco variantes coincidieron en solicitud y comprobante. |
| Accesibilidad y diseño | Las 286 capturas a 320, 390, 430 y 1440 px con ambas preferencias de color no mostraron recursos rotos ni desbordamiento horizontal. Pasaron 662 controles de foco y 83 comprobaciones de interacción directa. Hubo 33 análisis con axe. El aviso conocido de tamaño en «Ver catálogo» de Favoritos vacío a 390 px se revisó con los 576 puntos del área central de 24 × 24 px. Todos alcanzaron el botón. |

Las pruebas utilizaron datos públicos de catálogo y datos de contacto ficticios. Los pedidos se interceptaron o se procesaron en una base local aislada. No se enviaron mensajes a WhatsApp ni se crearon compras de producción. La verificación no cubre respuestas reales de Dot, confirmación bancaria ni bloqueos entre conexiones simultáneas de la base alojada.

En 320 y 1440 px se recorrieron las 60 variantes publicadas, con 120 verificaciones de ficha, navegación y datos comerciales. Las 43 variantes con medidas se comprobaron en ambas anchuras. Pasaron diez pruebas de actualización, retirada de variantes y recuperación del catálogo y seis toques independientes en el control de Favoritos. Se conserva la presentación clara del diseño 2.5C bajo ambas preferencias de color del sistema.

## Inventory Manager y decisión de entrega

Sobre una copia limpia de e3a3b3a se ejecutaron `npm ci`, `npm run check` y `npm run test:shell`. Pasaron 345 pruebas de unidad, 11 de base de datos, 18 de compilación y cuatro de navegación visual. El ensayo opcional de perfiles reales quedó fuera de la configuración. En navegador pasaron 268 de 269 casos en la primera ejecución. La espera de la descarga de recursos locales en la prueba de cancelación del reconocimiento de texto agotó el tiempo del sondeo. Esa misma prueba pasó en 3.7 s con un solo trabajador, sin modificar sus aserciones ni las referencias visuales.

Se validan los cambios solicitados para teléfono y escritorio. El commit de publicación añade este informe y mantiene la marca `[storefront-only]` que excluye el gestor del despliegue. La comprobación posterior verificará la versión, las imágenes servidas, la navegación y las opciones de compra sin enviar pedidos.
