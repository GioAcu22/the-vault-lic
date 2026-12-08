# wikipediaAPI.js

La clase `WikipediaAPI` consulta acontecimientos de Wikipedia en español. [Vault](vault.md) muestra el resultado debajo de **Editar** y **Eliminar**, con el encabezado «Un día como hoy en el año…».

## Cómo se elige el acontecimiento

`obtenerEfemeride(fecha)` recibe la fecha del suceso en formato `YYYY-MM-DD`. La petición a `/api/rest_v1/feed/onthisday/events/MM/DD` selecciona el mes y el día. Si hay varias opciones, se da preferencia a un acontecimiento de un año distinto al del suceso. [Documentación de Wikifeeds](https://www.mediawiki.org/wiki/Wikifeeds#.../feed/onthisday/{type}/{mm}/{dd})

Devuelve `{ anio, diaMes, texto, fuente }` cuando encuentra un acontecimiento, o `null` si el servicio no tiene datos para ese día y mes. La fuente enlaza a la sección **Acontecimientos** de ese día en Wikipedia.

## Cómo lo usa Vault

- El encabezado muestra el año en que ocurrió el acontecimiento y, al lado, el día y el mes que comparte con el suceso.
- Si falta una coincidencia, muestra un aviso para la fecha seleccionada. Las respuestas atrasadas se descartan al cambiar de suceso.
- Las consultas se guardan en memoria por día y mes mientras la página está abierta.
