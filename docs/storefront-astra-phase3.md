# Astra Ultra · Storefront · Fase 3

## Alcance y referencia

La versión publicada `6caef02` recibió la aceptación del propietario en iPhone y Windows. Alfred identificó las dos solicitudes canceladas sin pedir un pago ni un reenvío. El cierre de la fase 2.6 quedó en `5be9fd0`.

La fase 3 cubre el grupo P2 del plan de revisión. Conserva las campañas, los estilos de la tienda interactiva y el flujo comercial aprobado. No cambia las migraciones, las funciones de Supabase, Inventory Manager ni las instrucciones de Alfred.

## Catálogo y fichas

- `da20eb3` añade enlaces de producto, nombre, precio en RD$ y disponibilidad al HTML inicial. Se aplican los filtros del catálogo antes de dibujar las fichas. Las variantes que comparten una ruta mantienen el identificador incluso si el filtro deja visible una sola.
- La ficha, los metadatos y los datos estructurados Product y Offer se generan con una sola lectura validada por solicitud. La tienda interactiva conserva la actualización de existencias y precios. Al cambiar de variante se actualizan la oferta, el título y el enlace canónico. Al volver al catálogo se retira la oferta.
- Una variante inválida o retirada devuelve 404. Si la publicación falla o contiene precios incompatibles, el listado permite reintentar sin inventar precios. La compra y el envío del pedido requieren JavaScript.

## Teclado y legibilidad

- `72ea3bb` permite llegar al primer enlace con Tab y Entrar desde el título de resultados mediante «Saltar a productos». Al volver de la ficha se recupera la tarjeta de origen. Se conserva un destino útil al quitar filtros, favoritos y filas del carrito, al cambiar de pantalla y al cerrar una confirmación recuperada.
- `fbff924` ajusta el degradado de la imagen de respaldo `/editorial/hero.png`. Se detectó que el texto blanco sobre el borde claro de la foto tenía un contraste mínimo de 2,72 a 390 px y de 2,69 a 430 px. No cambia las campañas de productos publicados.

## Medición y límites

`487c2b1` añade tres señales de actividad a los registros de ejecución de Vercel. Se pueden consultar en producción por versión y periodo buscando `storefront_event` y cada nombre de evento.

| Evento | Cuándo se registra |
| --- | --- |
| `zero_results` | Al enviar una búsqueda con texto sin coincidencias en la selección actual. Escribir sin enviarla no cuenta. |
| `add_to_cart` | Cuando se añade una variante que no estaba en el carrito. Aumentar las unidades no vuelve a contarla. |
| `order_received` | Al recibir el acuse de la solicitud correspondiente. No cuenta una recarga de la confirmación, una respuesta ambigua ni un rechazo. |

El navegador usa una petición sin cuerpo a la misma tienda. Omite credenciales, referencia de navegación y parámetros. Envía en una cabecera el nombre del evento de una lista cerrada. La aplicación excluye el texto buscado, los productos, los identificadores de pedido y los datos personales. Respeta DNT y GPC. El proveedor de alojamiento gestiona sus registros de acceso y su plazo de retención por separado.

Estos recuentos son aproximados. Pueden faltar eventos por bloqueo o problemas de red. Una señal del navegador no acredita un pago, una venta ni un comprador único. Para fijar una referencia, separar las pruebas de publicación, anotar el inicio y fin de cada periodo observado en UTC y comparar periodos equivalentes dentro de la retención disponible. Un registro vencido no equivale a cero actividad.

## Cómo repetir las pruebas específicas

Después de instalar y compilar en `storefront/`, iniciar `npm run start -- -p 4188`. El entorno de pruebas requiere Playwright, Chromium y WebKit. La consulta del catálogo usa la publicación de lectura. Las pruebas de pedidos interceptan las escrituras en el navegador y solo admiten el servidor local.

```sh
export TEST_STORE_ORIGIN=http://127.0.0.1:4188
node scripts/test-public-html.mjs
for engine in chromium webkit; do
  TEST_BROWSER=$engine node scripts/test-keyboard-journey.mjs
  TEST_BROWSER=$engine node scripts/test-metrics.mjs
  TEST_BROWSER=$engine TEST_WIDTHS=320,390,430,1440 node scripts/test-reference-recovery.mjs
done
```

## Evidencia previa a la publicación

La revisión principal se ejecutó sobre `487c2b1`. Una comparación de las huellas de los archivos confirmó que el único cambio posterior en la tienda fue la regla de degradado de `fbff924`. La compilación final volvió a validar la apertura, las referencias, las pantallas de catálogo vacío, el contraste, la navegación, los contadores y la comparación de producto.

- Storefront con dependencias de `npm ci`, 67 pruebas unitarias, comprobación de tipos, 4 pruebas de marca y compilación de producción. Las 60 variantes publicadas pasaron las pruebas de HTML sin JavaScript. Se probaron cinco enlaces inválidos, un catálogo corrupto, una caída del servicio, una retirada, un producto agotado y la recuperación de existencias con datos de prueba.
- Se verificaron 120 fichas entre móvil y escritorio, 30 casos de continuidad, 16 búsquedas y 10 casos de cambios del catálogo. Se comprobaron galería, zoom, imágenes, carrito, GPS simulado, entrega, retiro y los dos medios de pago.
- 44 pruebas de pedidos y persistencia local. En 20 escenarios de navegador hubo 18 confirmaciones coherentes con SQL, Pedidos web y el borrador de WhatsApp. Dos solicitudes de productos retirados no generaron pedidos. Se revisaron también 21 borradores de estado incierto. No se contactó a clientes ni a Alfred.
- Una ejecución de Chromium perdió la conexión local al descargar un archivo de JavaScript. La repetición completa de recuperación de referencias en la compilación final pasó en Chromium y WebKit en los cuatro anchos, con acuse y sin respuesta. Se probaron errores de red, rechazos, reintentos y restauración tras recarga.
- Los cuatro recorridos de eventos de Chromium y WebKit a 390 y 1440 px registraron, por recorrido, dos búsquedas vacías, una incorporación al carrito y una solicitud con acuse simulado. No se contaron las pulsaciones aisladas, los cambios de cantidad, la respuesta 429 ni la recarga del recibo.
- Inventory Manager conserva el código y las pruebas de la compilación aprobada. Se verificaron sus huellas y las 277 pruebas de navegador previas. Se ejecutaron de nuevo `npm ci`, `npm run check` con 350 pruebas unitarias y las validaciones de base de datos local, y los 8 casos de referencia y pago de `test:shell`. El ensayo opcional con un perfil real anonimizado quedó excluido por la configuración de la suite.

### Comparación y aceptación por plataforma

Se revisaron 270 estados a 320, 390, 430 y 1440 px, mitad en modo claro y mitad en modo oscuro. Pasaron 630 comprobaciones de foco y 81 de puntero, sin desbordamiento horizontal. Se ejecutaron 45 análisis con axe. La alerta de tamaño en favoritos se verificó con una superficie real de 139 × 44 px y 576 aciertos de 576 en el centro. La nueva regla de contraste pasó una segunda revisión de 16 estados vacíos y 4 análisis de accesibilidad. Los valores mínimos medidos fueron 6,65, 3,80, 3,75 y 5,87 respectivamente.

Las cuatro capturas de referencia de producto coincidieron byte por byte con la fase 2.6 en WebKit móvil a 320, 390 y 430 px y en Chromium de escritorio a 1440 px. No se sustituyeron las referencias originales. En la comparación general cambiaron el contenido inicial del catálogo, algunos estados de foco y controles dinámicos, incluidas las referencias sintéticas de los recibos.

También pasaron 22 estados de diseño equivalentes al 200 % de zoom y 44 controles de movimiento y foco. Se acepta técnicamente la versión para publicación. La comprobación física de la fase 2.6 no sustituye la aceptación visual de la fase 3. Se recomienda comprobar «TV 55», el cambio de tamaño y el regreso a la tarjeta en Windows, y la continuidad de precio y variante en Safari del iPhone. No hace falta enviar un pedido ni un mensaje.

## Cierre de la fase 3

El despliegue de `668746b` en la tienda de producción superó 84 controles generales y 76 de navegación, ubicación simulada y recuperación de referencia. Se verificaron los enlaces, precios, existencias y datos estructurados de las 60 variantes. Se inspeccionaron 14 borradores de WhatsApp sin enviar mensajes ni crear pedidos reales. Los dos eventos de prueba del 20 de diciembre de 2026 a las 00:13 UTC correspondieron a una búsqueda sin resultados y una incorporación al carrito.

El propietario confirmó que la revisión física en iPhone y Windows pasó. **Fase 3 cerrada.** Se conserva esta versión como referencia visual y funcional para la fase 4. La breve ventana observada desde el despliegue todavía no permite establecer tendencias de compra.
