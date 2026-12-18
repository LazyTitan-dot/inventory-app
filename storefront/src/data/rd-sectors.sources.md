# Directorio de sectores para entrega
- Fuente cartográfica: [GeoDOM: capas Barrios y Parajes, Municipios y Provincias](https://geodom.adatar.do/sf/). La capa de barrios/parajes corresponde a la división territorial con corte legal de diciembre de 2022.
- Referencia de toponimia y códigos: [ONE: División Territorial 2021](https://www.one.gob.do/publicaciones/2021/division-territorial-2021/).
- Extracción: se usaron los nombres de barrios y parajes (sin geometría), enlazando por código de provincia y municipio. Se normalizó capitalización, se corrigieron algunas grafías de uso del Distrito Nacional y se eliminaron duplicados dentro del mismo municipio. Una fila con un código municipal no enlazable no se asignó a otro municipio.
- Directorio orientativo: no sustituye los límites oficiales ni es una lista exhaustiva de urbanizaciones o subbarrios. El checkout acepta texto libre y no deduce la cobertura de la lista de sectores.
