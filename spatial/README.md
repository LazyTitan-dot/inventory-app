# Resumen en SwiftUIWeb

Se abre en la ruta `/?panel=spatial` de Inventory Manager con una sesión que tenga
`manage_business`. La raíz sin el parámetro conserva el resumen clásico. El botón
Clásico regresa a esa ruta. La tienda y la base de datos no requieren cambios.

La vista, la navegación interna, los gráficos y los gestos se implementan en Swift.
El anfitrión React conserva la sesión y las operaciones. Reutiliza los informes
existentes y entrega texto y cantidades al módulo WebAssembly. El enlace de
acciones acepta identificadores de destinos ya definidos. Los formularios reales
solo se abren en los módulos de la aplicación. No se guardan registros ni
credenciales en los archivos del panel.

## Compilación

Los archivos compilados se versionan en `public/assets/spatial` para que el
despliegue de Vite no requiera instalar Swift. Cuando cambia el código Swift,
usar Swift 6.4.1 con el SDK WebAssembly Embedded, SwiftUIWeb 0.1.46, Bun, Node
y Binaryen. Ejecutar desde la raíz del repositorio con `SWIFTUIWEB_ROOT`
apuntando a la copia local de esa versión del framework.

```sh
bash spatial/build.sh
node spatial/package-runtime.mjs spatial/.build/browser/GlassDemo public/assets/spatial
npm run check
npm run test:shell
```

El empaquetador verifica los nombres con hash y las dos funciones importadas.
Mantiene intactos los archivos del framework e incluye sus avisos de licencia en
`/assets/spatial/notices.txt`. El módulo de arranque solo adapta la instanciación
en el documento del panel. Las imágenes del logotipo y los iconos animados se
mantienen en ese directorio al recompilar.

Los índices de lectura v1 se definen en `src/lib/spatialSnapshot.ts` y
`spatial/Sources/GlassDemo/Store.swift`. Al cambiar esa interfaz, actualizar
ambos, recompilar el módulo y ejecutar las pruebas de datos y navegador.
