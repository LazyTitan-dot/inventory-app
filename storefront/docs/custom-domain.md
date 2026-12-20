# Dominio público de la tienda

El proyecto de Vercel es `s-mart-living-storefront`. El valor por defecto de la dirección pública es `https://s-mart-living-storefront.vercel.app`. Su dirección de producción sigue sirviendo las visitas anteriores.

## Activación

1. Confirmar la titularidad del dominio y el nombre principal. Revisar los servicios web, correo y registros de verificación existentes antes de editar DNS. Asociar el nombre elegido al proyecto de la tienda en producción. Si también se controla el nombre alternativo, configurarlo para redirigir al principal conservando ruta y consulta.
2. Usar los registros que Vercel indique para ese proyecto y ese nombre en el proveedor de DNS autorizado. Verificar la resolución pública, la propiedad en Vercel y el certificado HTTPS válido. Probar una ficha con `?variante=` y el catálogo antes de anunciar el cambio.
3. Establecer `NEXT_PUBLIC_STOREFRONT_ORIGIN` en producción con el origen HTTPS principal, en minúscula, sin ruta, puerto, consulta ni credenciales. El valor es público y se incorpora durante la compilación. Volver a compilar y publicar. Los vínculos compartidos, la URL canónica, Open Graph y los datos estructurados de las fichas utilizan el mismo origen. Las API de catálogo, pedidos y métricas usan rutas relativas.
4. Ejecutar las pruebas con el mismo origen público usado para compilar. Validar el contenido de la página, las variantes y los enlaces al compartir desde los dos nombres. Comprobar que el nombre alternativo conserve la consulta y no se produzca un bucle de redirecciones.

El carrito y la recuperación de solicitudes dependen del almacenamiento del navegador en cada origen. Mantener accesible la dirección anterior para completar solicitudes pendientes. Evitar transferir información personal o identificadores de pedido en enlaces entre dominios.

## Comprobación de la versión

En `storefront/`, con las dependencias de la raíz y del proyecto instaladas, ejecutar los siguientes comandos sobre el dominio ya verificado.

```sh
export TEST_STORE_ORIGIN="${NEXT_PUBLIC_STOREFRONT_ORIGIN:?Falta el origen publico de la compilacion}"
npm test
npm run typecheck
node scripts/test-public-html.mjs
node scripts/test-mobile-startup.mjs
TEST_BROWSER=webkit node scripts/test-mobile-startup.mjs
```

Para revertir el origen publicado, quitar la variable y volver a compilar o restaurar la última publicación sana. Mantener los nombres accesibles mientras haya visitas pendientes.

## Evidencia de preparación

Se aprobaron las compilaciones locales con la dirección anterior y con el dominio reservado `https://shop.example.test`. Cada una pasó 71 pruebas unitarias, 4 de marca, tipos y las 60 fichas públicas sin JavaScript. En los dos casos se probaron también los enlaces copiados y compartidos para televisores de 55 y 65 pulgadas, la navegación al pago y la recuperación de conexión en Chromium y WebKit. Las cuatro capturas de referencia a 320, 390, 430 y 1440 px de la versión con la dirección anterior coincidieron byte por byte con la fase 4. El dominio reservado solo se usa en pruebas locales.
