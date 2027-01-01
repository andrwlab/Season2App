# Season 3 matchday rehearsal

La portada de Season 3 vive en `/Season2App/volleyball/season-3/`. Cada encuentro conserva su URL desde la previa hasta el resultado. El ensayo usa Auth, Firestore y Storage en loopback con el proyecto `demo-season3`. Los nombres de jugadores, fechas y formatos del ensayo son ficticios.

## Probar la jornada

Requisitos: Node 22, npm y Java 17 en el PATH. La prueba automatizada también utiliza Google Chrome instalado. Desde la rama `feature/season-3-volleyball`, ejecuta en una terminal:

```sh
npm ci
npm run season3:emulators
```

Cuando estén listos los tres emuladores, abre una segunda terminal en el repositorio:

```sh
npm run season3:review
```

El comando inicializa los datos, compila una versión optimizada y sirve la aplicación con el prefijo y el documento 404 de GitHub Pages. La primera descarga de los emuladores requiere internet. El proyecto local escucha en 8185 (Firestore), 9198 (Auth), 9298 (Storage) y 4176 (vista previa).

1. Abre la [ficha del espectador](http://127.0.0.1:4176/Season2App/volleyball/season-3/match/opener). Comprueba la hora de Panamá, la cancha y el afiche ampliable.
2. En otro perfil o ventana privada, abre la [mesa](http://127.0.0.1:4176/Season2App/volleyball/season-3/match/opener/score). Pulsa **Sign in to rehearsal** y **Start match**. El botón usa la cuenta administrativa ficticia creada en Auth local. La versión ordinaria usa Google y los roles del repositorio.
3. Pulsa **+1** en el equipo que ganó la jugada. **Pending** identifica la operación en tránsito. **Confirmed** indica que el servidor la aceptó. **Undo last point** corrige la última jugada, incluso después del cierre. Para atribuir una estadística, elige jugador y acción antes del punto. Al perder conexión, la mesa espera a recuperar un marcador confirmado.
4. En el primer encuentro, gana quien consiga dos sets. Los dos primeros llegan a 5 y el decisivo a 3, siempre con dos de diferencia. Prueba 5–0, 0–5, 3–0. Deshaz el último punto y vuelve a marcarlo.
5. Pulsa **Copy result** o **Share result** y abre el enlace compartido en un tercer perfil. El mensaje incluye equipos, sets y parciales. Comprueba también la clasificación, el perfil del jugador y **Next match**.
6. En [Court 2](http://127.0.0.1:4176/Season2App/volleyball/season-3/match/court-two/score), inicia el partido e introduce los dos marcadores con **Save set score**. La [ficha de práctica](http://127.0.0.1:4176/Season2App/volleyball/season-3/match/pressure) muestra otro caso: 23–22 en el segundo set, con cuatro puntos consecutivos y un set de ventaja para Blue Raptors.

El administrador puede abrir **Publish match media** desde la mesa, elegir **Preview poster** o **Match moment**, añadir foto y pie, y publicar. La foto del momento guarda la última jugada existente al pulsar publicar. Si esa jugada se corrige, la foto conserva su pie y pierde la referencia al marcador anulado. Una subida en curso deja disponibles los controles del partido.

Para repetir manualmente, ejecuta `node scripts/season3/seed.mjs`. Ese comando restablece los tres encuentros del ensayo. Con la vista previa abierta, `npm run season3:verify` reinicia los datos y recorre la jornada en Chrome. Para actualizar las capturas, ejecuta `node scripts/season3/seed.mjs` seguido de `node scripts/season3/rehearse.mjs docs/season3`. El motor de puntuación se prueba con `npm run season3:test`.

## Preparar el primer partido oficial

- Confirmar equipos, identificadores estables de jugadores, plantillas, colores y escudos. En `volleyballSeasons/season-3` el campo `teams` contiene los equipos y jugadores.
- Confirmar rivales, orden local/visitante, fase, cancha y fecha con huso horario. Crear un documento por partido en la subcolección `fixtures`, con `started: false`, `revision: 0` y `events: []`. Los nombres de campos y un ejemplo completo están en [seed.mjs](../../scripts/season3/seed.mjs).
- Definir por partido `setsToWin`, `target`, `margin`, `decidingTarget` y la cobertura `rallies` o `sets`. La mesa requiere los cuatro valores de formato. La implementación admite diferencia mínima sin tope de puntos. Si hay tope oficial, desempates de clasificación o ponderaciones MVP, confirmar y ajustar antes de la jornada.
- Asignar roles `scorekeeper` y `admin` existentes. Confirmar la autorización para las imágenes y, cuando corresponda, añadir el afiche y un momento. Tras la aprobación, la publicación requiere coordinar las reglas nuevas de Firestore y Storage con Pages. El workflow de Pages solo publica la aplicación.

## Fuentes de datos y decisiones

La portada y el calendario históricos usan consultas compartidas. La ficha de Season 2 obtiene el partido con `getDoc`, por lo que puede actualizar plantillas mientras su marcador sigue fijo. La mesa histórica acepta parciales y también conserva resultados de un solo set. Un 26–25 histórico ilustra por qué el margen de Season 3 requiere confirmación.

Season 3 mantiene dos suscripciones públicas mientras se navega dentro de la temporada: configuración/plantillas y encuentros. Cada marcador, parcial, clasificación y estadística se calcula del registro del encuentro. Una transacción compara la revisión que vio el anotador antes de modificar el registro. Los puntos atribuidos cuentan una acción individual opcional. La tabla ordena por victorias confirmadas y muestra diferencia de sets; el seguimiento de MVP identifica expresamente los totales sin ponderación.

En la visita móvil publicada se revisaron portada, ficha, clasificación y regreso de ambos deportes. Season 2 abre con dos anuncios y se llega a una ficha desde el calendario. La cobertura de fútbol mantiene marcadores y escudos visibles y su rail de Moments está ligado a minutos, tipos de jugada y colecciones del piloto. El flujo de vóley reutiliza su preparación de fotos, añade miniatura y usa set/puntos como referencia. La ruta de vóley conserva el menú mientras cambia de vista y prioriza el marcador por encima de la multimedia durante el juego.

## Evidencia

[Upcoming móvil](upcoming-mobile.png) · [Live móvil](live-mobile.png) · [Final móvil](final-mobile.png) · [Final escritorio](final-desktop.png) · [Mediciones](performance.md)

Se verificaron el enlace copiado y la recarga con el documento 404 real, puntuación sin refrescar, doble toque, corrección de set y final, desconexión/reconexión, anotación por parciales, atribución opcional y publicación de una imagen mientras continuaba el partido. El espectador, la mesa y el destinatario del enlace usaron contextos de navegador independientes. El script comprueba 360, 390, 768 y 1440 px, texto al 125 %, movimiento reducido y acceso por teclado. En una comprobación adicional se verificaron el calendario vacío, el formato pendiente, un nombre largo y escudo ausente con texto al 150 %, la posición al regresar al calendario y las rutas de Season 2, el hub y fútbol en la compilación de la rama.

La recepción móvil en el gimnasio, la comodidad de los controles con una mano y la hoja nativa de WhatsApp en iOS/Android quedan para la prueba en cancha. Los tiempos medidos describen Chrome de escritorio emulando un teléfono.
