# Rendimiento móvil del ensayo

Medianas de tres contextos de Chrome independientes por versión. Viewport de 390 × 844 CSS px, CPU limitada 4×, descarga 1,5 Mbps, subida 0,75 Mbps y latencia de 60 ms por CDP. Compilaciones Vite optimizadas, servidor local con gzip, ruta base de Pages y el mismo emulador de Firestore. Se empieza con perfil vacío y se repite el recorrido dentro de la misma pestaña. Los intervalos se expresan en ms.

| Entrada | Season 2 respuesta visual | Season 2 contenido útil | Season 3 respuesta visual | Season 3 contenido útil |
| --- | ---: | ---: | ---: | ---: |
| Primera apertura de Home, navegación → datos | — | 5.070 | — | 3.856 |
| Primera visita al calendario desde Home | 242 | 344 | — | — |
| Primera visita a Match | 185 | 518 | 74 | 364 |
| Primera visita a Standings | 15 | 245 | 33 | 50 |
| Regreso a Home | 13 | 119 | 40 | 57 |
| Repetición al calendario | 46 | 82 | — | — |
| Repetición a Match | 40 | 255 | 38 | 56 |
| Repetición a Standings | 13 | 82 | 30 | 48 |
| Repetición a Home | 13 | 117 | 42 | 59 |

El objetivo de 100 ms se alcanzó en la **mediana** de cada transición medida de Season 3. Las tres primeras aperturas de Match dieron 70, 350 y 74 ms de respuesta visual. Una ejecución superó el objetivo. La primera carga completa de la portada todavía tarda unos 3,9 s en este perfil.

**Procedimiento.** El punto de partida histórico fue `c6fdaeba`, con el adaptador de Firebase apuntando al emulador y un encuentro ficticio. Season 2 obliga a pasar por Schedule para abrir Match. Se cerraron los anuncios y se abrió el menú para acceder a los enlaces móviles. Season 3 parte de la portada con tres encuentros y abre directamente el partido en 23–22. Son recorridos equivalentes de espectador con distinto contenido e interacciones. El tiempo de abrir menús y cerrar anuncios se excluye de los intervalos por enlace.

El reloj arranca en el evento click del enlace. El primer frame que observa un cambio de texto visible en el contenido aproxima la respuesta visual. Para contenido útil, el script busca la tarjeta de la jornada, el marcador o una fila de clasificación y espera el frame siguiente. En la primera apertura, mide desde la navegación hasta observar datos de la jornada. Son medidas sintéticas de la interfaz y dependen de planificación de frames y CPU. El ensayo de Season 3 se puede repetir con `node scripts/season3/benchmark.mjs s3` mientras funciona la vista previa.

**Qué cambió.** En la referencia ya había rutas diferidas. La navegación fría a la ficha incluía descarga del módulo, lectura puntual del partido y registros de equipos/plantillas. Algunos destinos cambiaban sus controles antes de tener filas útiles. En Season 3 las vistas públicas comparten módulo y datos activos, la mesa carga bajo demanda, la previa de fútbol se excluye de esta ruta y los tres escudos del ensayo ocupan unos 77 KiB WebP en conjunto frente a unos 310 KiB PNG. El ensayo mide el recorrido completo; no atribuye un porcentaje independiente a cada cambio.

Se inspeccionaron los mensajes `addTarget` y `removeTarget` de Firestore durante seis ciclos Home → Match → Standings → Home. Permanecieron dos objetivos de Season 3, uno para el documento de temporada y otro para los encuentros. Al abrir el hub, se retiraron ambos y el hub abrió sus tres objetivos habituales. Una mesa autenticada añade la escucha del rol de usuario.
