# S-Mart Living · Astra Ultra 2.5C

## Referencias

La fase 2.5C integra el diseño de la [tienda](https://s-mart-living-storefront.vercel.app/) a partir de la maqueta funcional 2.5B. La referencia de producción era [1fa7a81](https://github.com/LazyTitan-dot/inventory-app/commit/1fa7a817941b055457430f9bd7be3cbd4dfc18eb), despliegue `dpl_DuTaGEo1d2jroHivFCKbNSkmYgGo`. Se conserva como opción para restaurar únicamente la tienda.

El código de la integración está en [7179842](https://github.com/LazyTitan-dot/inventory-app/commit/71798422eb7ed67e497c448410fb98059aaca50c) y la corrección del aviso posterior a la compra está en [d4c8ff5](https://github.com/LazyTitan-dot/inventory-app/commit/d4c8ff545d2e8ccdcaa0557ffdeb80ae81c16f9a). Se compararon los 169 archivos de `storefront/` con la compilación verificada. Su árbol de Git es `c61b2bf5d05ac2f3829a7f0c2d14663ffe5286e9`. El commit de publicación añade este informe.

## Cambios visibles

- La cabecera unifica búsqueda, categorías, favoritos y carrito. En teléfono hay navegación inferior y una barra de compra en cada ficha. El diseño mantiene la paleta clara de la maqueta con ambas preferencias de color del sistema.
- La portada, el catálogo y las fichas usan los datos de publicación. En la prueba se verificaron 60 variantes de 58 productos y tres campañas. Por el orden definido en Inventory Manager se presenta primero el iPhone 18 Pro Max, seguido del Samsung U8000H y el Hisense AC122CE. Los cambios de precio, orden y disponibilidad se leen del catálogo.
- El catálogo abre en lista. También ofrece cuadrícula, búsqueda con sugerencias, filtros por categoría, marca, disponibilidad, oferta, precio y atributos de la categoría. Los dos límites de precio admiten centavos y valores por encima de RD$ 80,000.00. Los enlaces conservan el estado aplicado.
- Las fichas incluyen galería, ampliación, selección de variante, medidas, garantía y contenido editorial cuando hay información disponible. El historial y los enlaces conservan la variante exacta. El carrito aplica el límite de existencias.
- La compra separa entrega, información de pago y revisión. El comprador coordina el pago con la tienda. Enviar la solicitud no cobra dinero. Se conserva el contrato de pedidos, los controles ante cambios de precio o existencias y la protección contra pedidos duplicados.
- La aplicación deja de solicitar las dos plantillas históricas en JSON. Los archivos originales y las imágenes oficiales de marca permanecen intactos. Las fuentes de la maqueta se sirven localmente con sus licencias.

## Validación previa a publicación

La compilación aislada se creó con Node 26, `npm ci`, `npm test`, `npm run typecheck` y `npm run build`. Pasaron 52 pruebas de unidad y las cuatro comprobaciones de identidad del proceso de compilación. El entorno de QA usó datos públicos del catálogo y contactos ficticios. Las solicitudes de pedido se interceptaron o se dirigieron a persistencia local aislada.

| Área | Resultado |
| --- | --- |
| Portada | 320, 390, 430 y 1440 px. Se revisaron el HTML inicial, la carga en paralelo, el orden de las tres campañas, los destinos y la recuperación de errores. |
| Catálogo | 26 recorridos de navegación, teclado, búsqueda, filtros, precios, cambio de vista, favoritos y revalidación en Chromium. |
| Carrito | Ocho comprobaciones con dos modelos de iPhone en 320, 390, 1440 y 1875 px. Se verificaron los borradores, la dirección manual, el GPS preciso o aproximado, el permiso denegado y la recuperación. |
| Envío de solicitudes | Chromium y WebKit a 390 y 1440 px, con demora, reintento y conflicto de precio. En los 12 recorridos se validaron la referencia y el importe. El aviso de cambio de precio se muestra durante la revisión y se retira al aceptar el pedido. |
| Compra de varios artículos | A 320 y 1440 px se probaron cinco variantes, dos tamaños de un mismo televisor y siete unidades en total. Cada compra produjo una solicitud interceptada y un comprobante por RD$ 399,465.00. |
| Imágenes | Se comprobó la retirada del original y de las cinco resoluciones y el rechazo de siete consultas inválidas. Chromium transfirió 884,838 bytes en portada y 576,529 en el catálogo a 390 px. Con WebKit a densidad 3× se midieron 731,993 y 633,169 bytes. El límite por ruta es 2 MB. |
| Comprobaciones adicionales en WebKit | En dos anchuras se verificaron filtros, navegación con teclado, favoritos, búsqueda activa, elección de tamaño y precio. |
| Dirección y foco | En las cuatro anchuras se comprobó la validación del teléfono, el foco al cambiar de paso, la edición de los datos de contacto, el envío único y el comprobante. |
| Contenido en las fichas | Ocho recorridos en Chromium y WebKit con las dos preferencias del sistema. Galería, zoom, contenido enriquecido y alternativo, precio, carrito y retorno. |
| Búsqueda | Se probaron 16 combinaciones de unidades, tamaños, marcas y categorías. Se compararon tanto las sugerencias como los resultados y sus destinos. |
| Catálogo sin conexión | Pasaron los diez casos de actualización, retirada de variantes, recuperación de la API y campañas opcionales no disponibles. |

## Revisión visual

Se compararon las pantallas de referencia 2.5B con la aplicación compilada. En teléfono, la búsqueda ya no empuja el botón para borrar ni los precios fuera de la pantalla de 320 px. La ficha conserva los tamaños seleccionables por encima de la barra de compra. En escritorio, la portada combina una campaña principal con dos secundarias y el catálogo muestra filtros laterales.

Se capturaron 238 pantallas en Chromium con las preferencias clara y oscura a 320 × 640, 390 × 844, 430 × 932 y 1440 × 900 px. Las pruebas incluyeron contenido publicado, carga, listas vacías, indisponibilidad, menús, galería, entrega, pago, revisión y comprobante de prueba. Se revisaron 494 controles de foco y 57 controles con interacción directa.

Se ejecutaron 25 análisis de accesibilidad con axe. La alerta de tamaño en «Ver catálogo» con Favoritos vacío a 390 px se revisó de forma independiente. El control real mide 139 × 44 px. Los 576 puntos del área central de 24 × 24 px alcanzaron el botón del diálogo, por encima de la barra inferior. También se cerró el diálogo con seis toques emulados en distintos puntos del botón.

## Integridad de los pedidos

Pasaron 33 pruebas sobre persistencia local y diez escenarios adicionales de navegador con base de datos aislada. Los conflictos de precio y disponibilidad rechazaron el pedido sin guardar filas. Ante una respuesta perdida, el reintento de la misma solicitud produjo un pedido, una línea y un evento. Se probaron retiro, entrega local, envío a otra provincia, edición de datos, reintentos, regreso al carrito y una compra posterior.

La fase conserva los endpoints, los permisos y la publicación manual de Inventory Manager. No se ejecutaron migraciones ni se enviaron pedidos a producción. Las pruebas de persistencia no comprueban el bloqueo entre varias conexiones de la base alojada ni confirman una entrega real de WhatsApp.

## Inventory Manager

El código del gestor y la configuración de despliegue se mantienen en la referencia inicial. En una copia limpia de ese commit se ejecutaron `npm ci`, `npm run check` y `npm run test:shell`. Pasaron 345 pruebas unitarias, 11 de base de datos, 18 de compilación y cuatro de navegación visual. La configuración dejó fuera el ensayo opcional de perfiles en vivo.

Pasaron 268 de los 269 casos de navegador en la primera ejecución. La cancelación de la descarga local de recursos OCR agotó su espera con varios navegadores en paralelo. Ese mismo caso pasó al repetirlo con un solo trabajador, sin modificar las aserciones ni las capturas de referencia. El indicador `[storefront-only]` mantiene el alcance en la tienda.

## Decisión de entrega

Se acepta la integración para teléfono y escritorio. Las 60 variantes pasaron en 320 y 1440 px, con 120 verificaciones de ficha, precio, disponibilidad, entrega, garantía, enlace de producto y navegación por teclado. Se revisaron las medidas de los 43 productos que ofrecen esa información. Ninguna de las 238 capturas mostró imágenes rotas ni desbordamiento horizontal del documento o de la tienda. Como mejora posterior de accesibilidad se recomienda anunciar explícitamente el título al abrir una ficha con el teclado.

La referencia de validación es la tienda pública en Vercel. La fase no modifica dominios ni DNS. Después de la publicación corresponde comprobar la versión servida, la identidad de las campañas y el catálogo, los metadatos, las imágenes y el recorrido hasta el formulario de entrega mediante solicitudes de lectura.
