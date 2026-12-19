# Storefront · Astra Ultra, fase 2

## Alcance

Referencia de tienda [865fd4e](https://github.com/LazyTitan-dot/inventory-app/commit/865fd4e8073825b4aed5e091c07bd0d3bb600a7a), despliegue `dpl_A22dQNKJ78L7Tn53hKs4puCpy48R`. El código de la entrega es [77169a3](https://github.com/LazyTitan-dot/inventory-app/commit/77169a3f3677e12dae86650eb593c182dc140611). Se compararon los 153 archivos de la tienda con los usados para la compilación final. El commit de publicación agrega este informe.

La referencia tiene 60 variantes de 58 productos y tres campañas. Esta fase modifica la presentación y la búsqueda de la tienda. Conserva los datos de inventario, la publicación manual, las fotos y campañas originales, los permisos y el contrato de pedidos. La API pública conserva el catálogo de origen. Los controles de publicación de imágenes se aplican también a las versiones reducidas.

## Navegación y búsqueda

Cada ruta ofrecida tiene mercancía publicada. El catálogo muestra nueve categorías y nueve marcas. De las 19 variantes antes agrupadas en «Otros», siete pasan a [Secadoras](https://s-mart-living-storefront.vercel.app/catalogo?categoria=Secadoras) y cinco a [Lavavajillas](https://s-mart-living-storefront.vercel.app/catalogo?categoria=Lavavajillas). Las dos variantes de [Hisense](https://s-mart-living-storefront.vercel.app/catalogo?marca=Hisense) se encuentran con cualquiera de las dos grafías anteriores. Estufa y Whirlpool volverán a aparecer cuando tengan productos publicados.

| Búsqueda | Antes | Después |
| --- | ---: | ---: |
| iPhone 128gb | 0 | 5 |
| iPhone 128 GB | 5 | 5 |
| 12000btu | 0 | 1 |
| 12,000 BTU | 1 | 1 |
| refrigerador | 0 | 15 |
| TV 55 | 2 | 2 |

Las sugerencias muestran hasta cinco coincidencias y usan las mismas reglas de búsqueda y los filtros activos. Se comprobaron también los casos «LG» (23), «TV LG» (0) e «iPhone 14 Pro 128 GB» (1). La generación de un teléfono no se deduce de los meses de garantía.

## Compra y medidas

- Se probaron primero la [nevera RS28A500ASR](https://s-mart-living-storefront.vercel.app/producto/p-15fccbfe-494c-4172-88d4-e5a2a70b0558) y el televisor U8000H. La ficha muestra modelo, variante, disponibilidad, garantía publicada, precio con ITBIS, entrega y un botón de compra. Se conserva el detalle seleccionado al compartir, abrir el enlace, agregar y confirmar.
- Las [medidas para 42 modelos](../storefront/src/data/appliance-measurements.ts) incluyen espacio de instalación, apertura de puertas o acceso según la guía del equipo. Se verificaron 40 enlaces de fabricante, incluidas las páginas citadas de 30 PDF. Los televisores [U8000H](../storefront/src/data/samsung-u8000h.ts) y [S90FD](../storefront/src/data/samsung-oled.ts) muestran datos para su tamaño. El Hisense AC122CE conserva el diagrama de sus dos unidades. No se encontraron medidas verificables para el conjunto de aire CASIO CA-18S18E / CA-18S18C ni separaciones exactas para ambos aires. Se pide confirmar espacio y ventilación con el instalador.
- En celulares se muestra capacidad y condición. Se conservan los avisos sobre imágenes ilustrativas. Las notas antiguas de precio y costo de compra se excluyen de la ficha, la búsqueda y los metadatos. Si no se publicó una condición o el plazo de garantía, no se inventa uno.
- **Revisión de inventario pendiente.** La variante Hisense HFU171N1AVE dice 17.1 pies³. La [ficha de Hisense](https://assets.hisense-canada.com/assets/ProductDownloads/602/4a640b3a84/HFU171N1AVE-Specs-EN-1.pdf#page=2) indica 17.0 pies³. Se conservó la variante publicada. Conviene cotejar la etiqueta de la unidad antes de editar el registro.

## Imágenes

Visita nueva en Chromium, 390 × 844, sin desplazamiento previo. Se incluyen documento y recursos. El límite de aceptación es 2,000,000 bytes por ruta. La referencia de la portada era de 5.53 MB.

| Página | Chromium | WebKit a 3× |
| --- | ---: | ---: |
| Portada | 653,234 bytes | 671,314 bytes |
| Catálogo | 564,815 bytes | 604,966 bytes |

Las tarjetas usan WebP de 192, 384, 640, 960 o 1280 px sin ampliar el original. Las fotos fuera de pantalla se aplazan. En la prueba aislada, el original y los cinco tamaños pasaron de HTTP 200 a 404 al retirar la publicación. Las doce lecturas usaron la autorización de origen y `no-store`. Siete consultas de tamaño inválidas se rechazaron antes de pedir la foto.

## Validación de la entrega

| Verificación | Evidencia |
| --- | --- |
| Dependencias, tipos, pruebas y compilación | `npm ci` con el archivo de bloqueo de la entrega, Node 26.15.1, 51 pruebas correctas, TypeScript y compilación de Next.js sin errores. Se verificaron las cuatro pruebas de identidad visual al compilar. |
| Datos de referencia | 60 variantes a 320 y 1440 px, 120 comprobaciones de identidad, precio, disponibilidad y enlace compartido. Se comprobaron 16 búsquedas y filtros en el navegador. |
| Continuidad del catálogo | 24 casos con productos sintéticos y 10 con el catálogo de referencia. Se comprobaron campañas lentas o fallidas, cambios de precio, retiros y recuperación. |
| Nevera y televisor | 16 recorridos de compartir, reabrir, agregar, solicitar y verificar el comprobante en cuatro anchuras y ambas preferencias de color. En el televisor se verificó el cambio de 55″ a 65″. |
| Carrito y pedidos | Ocho recorridos con los dos iPhone destacados en 320, 390, 1440 y 1875 px. Seis escenarios de demora, reintento y conflicto en Chromium y seis en WebKit. |
| Portada y material de producto | Cuatro anchuras para la apertura y ocho recorridos de contenido, galería, ampliación, precio y retorno en Chromium y WebKit. |
| Validación visual | 40 capturas comparadas con la fase 1 sin modificar las referencias. Se verificaron 80 controles con teclado, sin pérdida de foco ni desbordamiento horizontal de la página. |
| API y base aislada | 33 pruebas con PGlite y diez flujos de interfaz. Reintentar tras perder la respuesta dejó un único pedido, una línea y un evento. Los conflictos de stock o precio no escribieron pedidos. |

### Comparación con la referencia

Se repitieron portada, catálogo, búsqueda de iPhone, detalle del televisor y carrito a 320, 390, 430 y 1440 px. Se mantuvieron las imágenes de referencia. Doce capturas coinciden píxel por píxel. Las otras 28 cambian en las zonas previstas de navegación, nombres de marca, catálogo y ficha de producto. Una primera captura quedó esperando una imagen diferida fuera de pantalla. Se repitió la serie completa y se comprobó la carga de cada imagen visible.

- **Móvil.** Se validó el encabezado común, el estado del carrito, la opción seleccionada y su separación de la barra fija. A 320 × 640, el selector de TV termina en el píxel 461 y las opciones del iPhone en el 456. La barra empieza en el 487. Se mantuvo la imagen completa al ampliar.
- **Escritorio.** En 1440 × 900, la primera fila del catálogo sube del píxel 614 al 273. Se mantienen los filtros laterales, la navegación superior y los controles de orden y vista. Los cambios del carrito de escritorio se limitan a los enlaces de categorías de la cabecera.

Las pruebas usaron Chromium y WebKit con pantallas emuladas. Las solicitudes de compra y la ubicación fueron simuladas. No se realizaron pedidos ni pagos reales. No se modificaron datos de clientes ni inventario.

### Comprobaciones del repositorio

Se ejecutaron `npm ci`, `npm run check` y `npm run test:shell`. Pasaron las 345 pruebas unitarias, 11 de base de datos, 18 de salida de compilación y cuatro de navegación visual del proyecto principal. El ensayo opcional de perfiles en vivo quedó omitido por configuración. De los 269 casos del navegador de Inventory Manager, 263 pasaron en la primera ejecución. Los otros seis pasaron al repetirlos con un solo trabajador, sin cambios en los casos ni sus aserciones. El alcance de publicación se limita a la tienda.
