# S-Mart Living · Astra Ultra 2.6 · Primer recorrido de compra

La referencia publicada es `85fb5ed` del 19 de diciembre de 2026. El despliegue de la marca LG quedó verificado en el dominio de Vercel antes de comenzar esta revisión. Inventory Manager permanece en `e23ea10`. Los cambios siguientes se probaron en una compilación local independiente.

## Incidencias reproducidas y resueltas

| Recorrido | Resultado en la referencia | Corrección |
| --- | --- | --- |
| Dirección manual y GPS | Al escribir Santiago y consultar una ubicación de Santo Domingo, la revisión podía mezclar la calle con un sector y código postal de otro destino. | `2f5c073` conserva la dirección manual, avisa si hay conflicto y descarta las respuestas tardías. La consulta inversa tiene un límite de diez segundos. |
| Recargar un comprobante | Al actualizar la página antes de cerrar la confirmación, el carrito vacío ocultaba la referencia. | `730bf87` conserva únicamente el identificador de la solicitud recibida para consultarlo en la misma pestaña. Cerrar la confirmación o iniciar un carrito nuevo descarta esa referencia. El comprobante original sigue mostrando su resumen completo. |
| Respuesta perdida y producto retirado | Al retirar del catálogo el único artículo, el carrito vacío ocultaba la vía de consulta del pedido pendiente. | `730bf87` muestra la referencia pendiente y permite preguntar por WhatsApp si se recibió la solicitud. No da por confirmado el pedido. En ambos casos la recuperación evita reenviar y compartir datos del carrito actual. |
| Búsqueda con teclado | En pantallas de poca altura, la quinta sugerencia podía quedar seleccionada fuera de la lista visible. | `699b45d` desplaza únicamente la lista para mantener visible el resultado activo. |
| Regresar desde otra variante | Al filtrar por TV de 55″, abrir la ficha y seleccionar 65″, el foco se perdía al volver al catálogo. | `699b45d` recupera la tarjeta original, preservando los filtros y la vista. |

## Verificación

- Con Node 26.15.1 se ejecutaron `npm ci`, `npm test` (64 pruebas), `npm run typecheck` y `npm run build`, incluidas las cuatro comprobaciones de marca.
- Pasaron las 120 verificaciones de producto a 320 y 1440 px, con las 60 variantes publicadas. Se compararon modelos, precios, existencias, medidas, garantía, entrega, enlaces y navegación. Los controles de iconos se midieron considerando su área táctil ampliada.
- El catálogo pasó 30 casos. Se verificaron por separado ocho recorridos de teclado y regreso de variante. El GPS y los cambios de entrega pasaron 24 comprobaciones a 390 y 1440 px. Pasaron la recuperación del carrito, los pedidos con varios artículos, las animaciones, el movimiento reducido y diez interrupciones o cambios del catálogo.
- Se probó la recuperación de referencia en Chromium y WebKit a 320, 390, 430 y 1440 px, con 16 casos. Se comprobó el rechazo de identificadores inválidos y que la recuperación no guarda datos personales ni crea otra solicitud.
- La ruta de pedidos, la función y la base aislada pasaron 44 pruebas y 22 recorridos de navegador. Se cotejaron 18 comprobantes con SQL, el gestor y los borradores de WhatsApp. Dos casos sin existencias generaron cero pedidos. Otros dos recorridos verificaron la recarga. Los 21 borradores de respuesta incierta solo pidieron verificar la referencia.
- Una versión anterior del ensayo de reintento esperaba productos e importes después de perder la respuesta. Se reprodujo con la versión vigente que protege la referencia y se verificaron ambos métodos de pago. No se modificó la regla de privacidad.
- **Teléfono**. WebKit a 320, 390 y 430 px con ambos temas del sistema. **Escritorio**. Chromium a 1440 px con ambos temas del sistema. Las cuatro capturas de referencia coinciden byte por byte con la versión publicada. Se acepta la revisión automatizada local de ambos formatos. Las nuevas vistas de recuperación usan los componentes aprobados.
- Esta fase no cambió Inventory Manager, el servicio de pedidos, el esquema, los dominios ni los datos de producción. Las solicitudes fueron interceptadas o se dirigieron a una base local aislada. No se enviaron mensajes.

## Repetir los casos críticos

Con la compilación local iniciada, indicar el origen de bucle local en `TEST_STORE_ORIGIN`. Ejecutar desde `storefront` con Playwright instalado en la raíz del repositorio.

```sh
node scripts/test-catalog-continuity.mjs
node scripts/test-cart-recovery.mjs
node scripts/test-order-continuity.mjs
TEST_WIDTHS=320,390,430,1440 node scripts/test-reference-recovery.mjs
TEST_BROWSER=webkit TEST_WIDTHS=320,390,430,1440 node scripts/test-reference-recovery.mjs
```

Queda por revisar en Safari de iPhone y en Windows reales el regreso desde WhatsApp, la autorización de ubicación y la navegación con teclado. La recuperación depende del almacenamiento de sesión de la pestaña. En una revisión posterior conviene verificar también la persistencia de favoritos y el historial del navegador al cambiar de tamaño de televisor.

## Cierre de la fase 2.6

Se publicó `6caef02` en el dominio de la tienda. Se validaron las 60 variantes, 84 controles generales, 36 comprobaciones de navegación, 24 de ubicación y 16 casos de recuperación sobre el código publicado. En las pruebas de errores se simularon las respuestas del navegador y del servicio de pedidos.

El propietario confirmó la revisión física en iPhone y Windows y compartió las respuestas de Alfred a los dos mensajes de recuperación. El asistente reconoció que ambas solicitudes estaban canceladas. En el segundo caso aclaró que la solicitud original había llegado. En ninguno pidió pago o reenvío. Una comprobación posterior en producción confirmó que ambos registros conservaron sus importes, preferencias y fechas de cancelación. No hubo reservas, ventas ni eventos adicionales en esas solicitudes.

**Fase 2.6 cerrada.** Esta es la referencia de aceptación para la fase 3.
