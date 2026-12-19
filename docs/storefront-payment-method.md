# Pedidos web · Forma de pago y búsqueda por referencia

## Uso en Inventory Manager

Abre **Tienda online → Pedidos web**. En **Buscar por referencia** pega el número de confirmación o el mensaje de WhatsApp que lo contiene. Con un solo resultado, **Enter** abre el detalle y **Esc** borra la búsqueda cuando el cursor está en el campo. Si el pedido existe y no aparece, comprueba el filtro **Estado**.

El número completo permite encontrar pedidos de cualquier fecha. Las búsquedas parciales se aplican a los 150 pedidos más recientes. Al consultar el historial se envía únicamente la referencia normalizada. La consulta exige el mismo rol de propietario o administrador que la lista.

La lista y el detalle muestran **Pago elegido** según la selección de la tienda.

| Selección | Texto visible |
| --- | --- |
| Transferencia | Transferencia bancaria |
| Efectivo con retiro | Efectivo al retirar |
| Efectivo a domicilio | Efectivo contra entrega |
| Pedido anterior sin elección guardada | Sin especificar |

La opción del comprador expresa una preferencia. Cuando se convierte una reserva en venta, el personal verifica **Medio de pago recibido** y confirma que recibió el importe completo. Ese medio puede ser distinto. La preferencia original se conserva incluso después de la conversión o cancelación. Fuera de Santo Domingo hay que cotizar el envío y confirmar las condiciones de entrega.

## Contrato de pedidos

La base de comparación es `0005758`. La entrega se divide en el envío desde la tienda (`9ec996d`), el contrato de Supabase (`c213c8c`), la interfaz de gestión (`58610e9`) y la consulta de una solicitud sin respuesta (`b5f379d`). Sustituye el pendiente de Inventory Manager documentado en [los ajustes anteriores](storefront-astra-before-26.md).

- El formulario envía `paymentMethod` con valor `cash` o `transfer`. Tanto Next.js como la función Edge validan las claves permitidas. PostgreSQL comprueba el valor y lo guarda en `storefront_private.web_orders.payment_method`. El servidor conserva las verificaciones de precios, existencias y límites.
- Los clientes anteriores pueden omitir la clave. Los registros existentes quedan con `NULL`. Una clave explícita inválida, un valor nulo o un intento de declarar un pago recibido se rechazan.
- Repetir una solicitud idéntica conserva la referencia y genera un único pedido. Una elección distinta con la misma referencia genera un conflicto con la solicitud previa. El cliente conserva únicamente el identificador del intento en la sesión.
- Si falta la respuesta, el borrador de WhatsApp consulta la recepción de esa referencia. Omite el carrito, la dirección y el pago que se pudieron editar después. Esto también permite verificar un pedido de una versión anterior que quedó sin respuesta antes de actualizar la tienda. Cuando llega el comprobante válido, el mensaje vuelve a incluir la referencia aceptada y los datos originales del pedido.
- La consulta de pedidos recientes ya devuelve todas las columnas del pedido. Para una referencia exacta ausente de esa lista, `public.storefront_find_order_v1(uuid)` delega en una función privada que exige el rol apropiado. Usa la clave primaria y devuelve como máximo un pedido con sus artículos. Los resultados tardíos se descartan.

## Verificación local

Los ensayos usan contactos y ventas de prueba. No se envían mensajes, no se hacen cobros y no se escriben pedidos en producción.

| Área | Comprobaciones |
| --- | --- |
| Inventory Manager | Instalación limpia y compilación correctas. Pasaron 350 pruebas unitarias, 13 de base de datos, 18 de salida de la compilación, 4 de navegación visual y 4 de selección de pruebas de CI. El ensayo opcional del perfil histórico se ejecutó aparte con datos sintéticos. ESLint informó de dos avisos previos de Fast Refresh en archivos sin cambios. Pasaron las 277 pruebas de navegador de la aplicación en la primera ejecución. |
| Interfaz | Con datos y sin datos, pagos antiguos, filtros, navegación, foco, pegar un mensaje, borrar, búsquedas demoradas, permisos y referencias ausentes. Se compararon las vistas de 320, 390, 430 y 1440 px en tema claro y oscuro. Se mantienen los componentes y colores de la aplicación. En la versión anterior y en la nueva, el selector de series tiene poco contraste en tema claro. |
| Tienda | Instalación limpia, TypeScript y compilación de Next.js correctos. Pasaron 62 pruebas automatizadas, 12 escenarios de demora, reintento y conflicto en Chromium y WebKit, 24 estados de foco y diseño, y las 10 comprobaciones de disponibilidad y recuperación del catálogo. También se revisaron filtros, búsqueda, variantes, galería, cantidades, carrito y controles de pago. |
| Integración | Pasaron 44 pruebas adicionales de integración y 20 escenarios de compra, con 18 comprobantes que coincidieron con los datos guardados y dos casos sin existencias que no crearon pedidos. También pasaron dos recargas de página con respuesta perdida. Se comprobaron 21 borradores de verificación y 12 búsquedas pegando mensajes completos, incluso para pedidos fuera de la lista reciente. |
| PostgreSQL 17.12 | Cuatro conexiones en paralelo por escenario. Solicitudes idénticas generaron un pedido, una línea y un evento. De cuatro intentos con métodos distintos, dos se aceptaron y dos se rechazaron. Las búsquedas por rol, pedidos antiguos, reintentos y límites pasaron. |
| Conversión | Se aplicaron las 19 migraciones previas del repositorio y se probó la función de gestión alojada con el motor real de ventas en una base aislada. Se usaron datos de prueba para identidad, almacenamiento, catálogo y tablas alojadas. Cinco ventas sintéticas, cancelaciones, series válidas e inválidas, reservas y cambio del medio de pago. Dos conversiones simultáneas de un pedido generaron una sola venta. |
| Edge | La comprobación de tipos en Deno y la ejecución HTTP local con PostgreSQL pasaron para ambos métodos, solicitudes anteriores y rechazo de confirmaciones de cobro. El adaptador HTTP local sustituyó el transporte de PostgREST. |

Para reproducir las comprobaciones del repositorio, utiliza Node 24 en la raíz, instala Chromium de Playwright y configura los valores públicos ficticios de CI. En la raíz ejecuta `npm ci`, `npm run check` y `npm run test:shell`. En `storefront/` ejecuta `npm ci`, `npm test`, `npm run typecheck` y `npm run build`. Con la tienda compilada en un servidor local, configura `TEST_STORE_ORIGIN` y ejecuta `npm run test:continuity`. Repite `node scripts/test-order-continuity.mjs` con `TEST_BROWSER=webkit`. Los archivos de `supabase/tests/fixtures/` son exclusivos para bases aisladas.

## Validación de WhatsApp y publicación

El propietario compartió las respuestas de Alfred a ocho escenarios de WhatsApp. Pasaron los casos de referencia desconocida, transferencia sin verificar, ayuda para completar el pedido, efectivo local, envío nacional, consulta de una referencia real, cambio no autorizado de dirección y suplantación. El pedido de prueba permaneció pendiente, sin reserva ni cambios. La referencia por sí sola no autoriza divulgar información ni modificar un pedido. Estos ocho casos son distintos de los 14 ejemplos de práctica.

La base alojada registró la migración con la versión `20261219195130`. El SQL coincide con el que se probó. En producción, comprobar la preferencia en pedidos nuevos de efectivo y transferencia. Pedir a Alfred que consulte ambas referencias desde el número registrado y distinga la elección del comprador de un pago recibido.

1. Comparar la versión alojada de la función de pedidos y el esquema con las definiciones usadas en las pruebas. Confirmar que la base de destino ya tiene el módulo de pedidos v1. La migración no instala ese módulo en entornos que solo tienen el núcleo de ventas.
2. Aplicar la [migración](../supabase/migrations/20261219195130_storefront_payment_preference.sql). Verificar la columna, la restricción y los permisos de las funciones de consulta.
3. Actualizar [storefront-orders-v1](../supabase/functions/storefront-orders-v1/index.ts) con la misma configuración de acceso de la tienda pública. Verificar el rechazo de cargas inválidas sin crear pedidos. El cliente anterior sigue siendo compatible.
4. Publicar las dos aplicaciones desde la misma revisión. Verificar ambas versiones, catálogo, apertura del pago y búsqueda con una cuenta autorizada. Si es necesario revertir la interfaz, conservar los datos y la API compatibles durante la recuperación.
