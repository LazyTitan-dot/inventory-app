# S-Mart Living · Marca LG en WhatsApp

La versión de referencia es `e23ea10`. El cambio [4d2b31c](https://github.com/LazyTitan-dot/inventory-app/commit/4d2b31c26338a3fcf6cd84e1f3065e0430c332e8) reconoce la marca completa al preparar las líneas del mensaje. La secuencia «lg» en «pulgadas» o «DLG7001W» ya no oculta la marca. Se conservan el modelo, la variante, las cantidades, los precios y la referencia. La modificación se limita al texto del enlace de WhatsApp en la tienda.

## Verificación previa a la publicación

- Se compiló una copia limpia con Node 26.15.1, `npm ci`, `npm test` (63 pruebas), `npm run typecheck` y `npm run build` (cuatro pruebas de identidad).
- Se seleccionaron los modelos LG KSTK4, DLG7001W, WDP6W y DLGX4081W junto con el Samsung U8000H de 65″ como control, a 390 y 1440 px. En el carrito, la entrega, el pago, la revisión y el comprobante simulado se verificaron una marca por línea, las variantes y el total de RD$156,948.78. Se probaron efectivo y transferencia. No se enviaron mensajes.
- Pasaron las pruebas de apertura, navegación, búsqueda, galería, imágenes, disponibilidad, recuperación del carrito y continuidad del pedido, incluidas las respuestas demoradas y los reintentos.
- **Móvil**. WebKit a 320, 390 y 430 px, con ambos temas del sistema. Se acepta el cambio de texto. Las tres capturas de referencia coinciden byte por byte con la versión anterior.
- **Escritorio**. Chromium a 1440 px con ambos temas del sistema. La captura coincide byte por byte. Se acepta el cambio de texto. Estas pruebas se ejecutaron en navegadores automatizados.
- Se verificó que los archivos de Inventory Manager y sus pruebas no cambiaron desde la validación de `e23ea10` con `npm ci`, `npm run check` y `npm run test:shell` (277 casos de interfaz). La publicación lleva `[storefront-only]` para mantener el gestor en su versión actual. El esquema y el servicio de pedidos siguen intactos.

## Comprobación operativa

Las dos solicitudes internas de la verificación de pago se cancelaron en una transacción administrativa. Cada una conserva su preferencia y los eventos de solicitud y cancelación. Las existencias no variaron. La consulta por referencia y la lista de pedidos coinciden en ambas. No se almacenan aquí datos de los clientes ni referencias de prueba.

Después de publicar, contrastar la revisión del dominio con GitHub y repetir los recorridos de catálogo y los borradores de WhatsApp en el dominio público sin generar pedidos nuevos.
