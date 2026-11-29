# Simulador del Perceptrón · Mark I (1958)

Réplica didáctica e interactiva de la máquina de Frank Rosenblatt: dibuja en la retina, mira cómo viaja la señal y entrena los pesos. Implementada con HTML5, CSS3 y JavaScript puro, sin dependencias externas.

🔗 **Pruébalo en línea:** <https://jcteacher-lab.github.io/MarkI/>

$$
r_k = \sum_{j=1}^{24} w_{jk}\, a_j
$$

---

## Índice

1. [Descripción general](#1-descripción-general)
2. [Objetivos](#2-objetivos)
3. [Fundamento matemático](#3-fundamento-matemático)
   - 3.1 [Arquitectura de la Mark I](#31-arquitectura-de-la-mark-i)
   - 3.2 [De la retina a las unidades A](#32-de-la-retina-a-las-unidades-a)
   - 3.3 [Unidades de respuesta](#33-unidades-de-respuesta)
   - 3.4 [Regla de aprendizaje y fórmulas](#34-regla-de-aprendizaje-y-fórmulas)
4. [Características de la aplicación](#4-características-de-la-aplicación)
5. [Guía de uso](#5-guía-de-uso)
   - 5.1 [Flujo básico](#51-flujo-básico)
   - 5.2 [Controles interactivos](#52-controles-interactivos)
   - 5.3 [Ejemplo guiado](#53-ejemplo-guiado)
   - 5.4 [Cómo leer el resultado](#54-cómo-leer-el-resultado)
   - 5.5 [Registros y archivos CSV](#55-registros-y-archivos-csv)
6. [Arquitectura del proyecto](#6-arquitectura-del-proyecto)
7. [Interfaz y salidas visuales](#7-interfaz-y-salidas-visuales)
8. [Instalación y ejecución](#8-instalación-y-ejecución)
9. [Compatibilidad](#9-compatibilidad)
10. [Limitaciones conocidas](#10-limitaciones-conocidas)
11. [Posibles extensiones](#11-posibles-extensiones)
12. [Referencias](#12-referencias)
13. [Licencia](#13-licencia)
14. [Proyectos relacionados](#14-proyectos-relacionados)

---

## 1. Descripción general

**Simulador del Perceptrón · Mark I (1958)** es una aplicación web autocontenida que reproduce, de forma didáctica, la organización del *Mark I Perceptron* de Frank Rosenblatt: una retina de **400 fotoceldas** (20 × 20) que solo distinguen luz (1) y sombra (0), una capa de **unidades de asociación (A)** y una capa de **unidades de respuesta (R)**.

Cada unidad A recibe **40 conexiones fijas y aleatorias** desde la retina, cada una con signo +1 o −1. Suma las señales de las fotoceldas encendidas y se enciende si la suma alcanza su **umbral** (2). Cada unidad R suma los **pesos entrenables** de las unidades A encendidas: esos pesos son lo único que aprende, igual que en la máquina real. En el simulador viven en los **potenciómetros**, que se pueden ver y girar a mano, como en el gabinete original.

Las conexiones retina → A se generan una sola vez con una semilla fija (1958): siempre son las mismas, como el cableado de la máquina. Los pesos A → R empiezan en cero y se ajustan con la **regla del perceptrón**: si la respuesta es incorrecta, se refuerzan las conexiones de las unidades A encendidas hacia la respuesta correcta y se debilitan hacia la incorrecta.

> **Versión didáctica:** se muestran **24 de las 512** unidades A y **4 respuestas** (figuras) en vez de 8.

Al abrir el simulador, la retina trae cargado el **Triángulo** y los 96 pesos están en cero: la máquina todavía no sabe nada y hay que entrenarla, precargarla o ajustarla a mano.

El proyecto está pensado como recurso pedagógico para **inteligencia artificial**, **redes neuronales** e **historia de la computación** en educación media superior y universitaria introductoria.

---

## 2. Objetivos

- **Comprender** la organización en tres capas (S → A → R) y qué parte del sistema es fija y cuál aprende.
- **Visualizar** cómo una figura dibujada en la retina se convierte en una señal que viaja hasta una respuesta ganadora.
- **Experimentar** con los pesos A → R: entrenarlos automáticamente, precargarlos, girar los potenciómetros a mano, asignarlos al azar o cargarlos desde un archivo CSV.
- **Relacionar** la regla del perceptrón con lo que ocurre en cada perilla: un paso por cada error.
- **Analizar** los resultados con la bitácora, la tabla de entrenamientos, el comparador y la gráfica de márgenes.
- **Reflexionar** sobre los límites del perceptrón: la máquina solo aprende las figuras exactas con las que se entrena.
- **Servir** como material complementario en clases presenciales o virtuales, tareas dirigidas y autoestudio.

---

## 3. Fundamento matemático

### 3.1 Arquitectura de la Mark I

La Mark I se organiza en tres capas: la **retina** (unidades S), las **unidades de asociación** (A) y las **unidades de respuesta** (R). Solo las conexiones A → R son ajustables.

| Capa | Mark I (Rosenblatt) | Este simulador | ¿Se entrena? |
|------|---------------------|----------------|--------------|
| **S** (retina) | 400 fotoceldas (20 × 20) | 400 fotoceldas (20 × 20) | No |
| **A** (asociación) | 512 unidades | 24 unidades, con 40 entradas cada una y umbral 2 | No (conexiones y umbral fijos) |
| **R** (respuesta) | 8 unidades | 4 unidades: Triángulo, Círculo, Cuadrado y Letra T | Sí, mediante los pesos A → R |

Con 24 unidades A y 4 respuestas, la máquina tiene $24 \times 4 = 96$ pesos, cada uno representado por un potenciómetro.

En la máquina real, cada peso **era** un potenciómetro: su valor estaba en la posición de la perilla, no en una memoria. Al entrenar, un motorcito giraba las perillas de las unidades encendidas: **un paso por cada error**. Otra diferencia con la máquina real: allí las unidades R se inhibían entre sí (la más activa apagaba a las demás); aquí simplemente gana la suma mayor.

### 3.2 De la retina a las unidades A

Sea $s_i \in \{0, 1\}$ el estado de la fotocelda $i$ ($i = 1, \dots, 400$). Cada unidad A $j$ está conectada a un conjunto $S_j$ de **40 fotoceldas distintas**, elegidas al azar, mediante conexiones $c_{ji} \in \{+1, -1\}$ (50 % de probabilidad para cada signo). Este cableado se genera una sola vez con una semilla fija (1958) y nunca cambia.

**Suma de entrada de la unidad A** (solo aportan las fotoceldas encendidas):

$$
x_j = \sum_{i \in S_j} c_{ji}\, s_i
$$

**Encendido** (la unidad se enciende si la suma alcanza el umbral fijo $\theta = 2$):

$$
a_j =
\begin{cases}
1 & \text{si } x_j \ge \theta \\
0 & \text{en otro caso}
\end{cases}
$$

### 3.3 Unidades de respuesta

Cada unidad R $k$ suma los pesos de las unidades A encendidas hacia su figura:

$$
r_k = \sum_{j=1}^{24} w_{jk}\, a_j, \qquad w_{jk} \in \{-10, \dots, 10\}
$$

Los pesos son **enteros**. Centro del potenciómetro = 0, giro a la derecha = peso positivo, giro a la izquierda = peso negativo, con **tope físico en ±10**.

**Respuesta ganadora:** la suma mayor gana; sale 1 en esa unidad y 0 en las demás.

$$
\hat{k} = \arg\max_k \, r_k
$$

- Si las **cuatro** sumas son iguales, hay **empate** y no hay respuesta ganadora: todas las unidades R quedan en 0.
- Si el empate es solo entre las sumas mayores, gana la primera en el orden Triángulo, Círculo, Cuadrado, Letra T.

**Acierto.** Al presentar la figura $k^*$, la máquina acierta si $\hat{k} = k^*$ y no hubo empate total.

**Margen de una figura.** Es su suma correcta menos la mayor suma rival:

$$
m_k = r_k - \max_{l \neq k} r_l
$$

Un margen positivo y grande significa que la figura gana con holgura. **Más alto = más robusto.** El margen total de un juego de pesos es $M = \sum_k m_k$ sobre las cuatro figuras base.

### 3.4 Regla de aprendizaje y fórmulas

**Regla del perceptrón.** Si al presentar la figura correcta $k^*$ la máquina falla (la ganadora $\hat{k}$ es otra, o hay empate total), entonces, para **cada unidad A encendida** ($a_j = 1$):

$$
w_{jk^*} \leftarrow w_{jk^*} + 1, \qquad w_{j\hat{k}} \leftarrow w_{j\hat{k}} - 1 \quad (\hat{k} \neq k^*)
$$

Cada actualización es **un paso** de la perilla (una unidad de la escala). Las unidades A apagadas no se modifican, y un peso que ya está en el tope $\pm 10$ se queda ahí. Si la respuesta es correcta, no cambia nada. En un empate total, $\hat{k}$ es la primera respuesta (Triángulo).

**Ejemplo ilustrativo** (valores inventados para explicar la regla; no son salida del simulador). Se presenta el Círculo ($k^* = 2$) y hay 3 unidades A encendidas. Las sumas son $r_1 = 4$, $r_2 = 1$, $r_3 = -2$, $r_4 = 0$, así que gana el Triángulo y la respuesta es incorrecta. Cada una de las 3 unidades encendidas refuerza su peso hacia el Círculo y debilita su peso hacia el Triángulo:

$$
r_2 = 1 + 3 = 4, \qquad r_1 = 4 - 3 = 1
$$

Ahora el Círculo gana con margen $4 - 1 = 3$. Un solo error corrigió la respuesta para esa figura.

**Entrenamiento automático.** Se organiza en **rondas**. En cada ronda se presentan las 4 figuras base en orden (Triángulo, Círculo, Cuadrado, Letra T) y, tras cada presentación, se aplica la regla. El entrenamiento termina cuando una ronda completa no tiene errores o al llegar a **60 rondas**. Arranca desde pesos enteros al azar entre −2 y +2.

**Precarga de pesos entrenados.** Parte de pesos en cero y ejecuta el mismo entrenamiento completo al instante, sin animación. Como no hay azar, siempre llega al mismo resultado reproducible. No es un óptimo único: existen muchos juegos de pesos válidos.

**Criterio de «peso óptimo».** La aplicación lleva una *mejor marca* de calidad: primero el número de aciertos y, a igual número, el margen total $M$. Si un ajuste **a mano** (o el ajuste aleatorio, por pura suerte) supera esa marca y además la máquina acierta las **4 figuras**, se registra un nuevo peso óptimo.

**Complemento teórico (no implementado en la aplicación).** El teorema de convergencia del perceptrón garantiza que esta regla termina en un número finito de correcciones cuando las clases son linealmente separables en el espacio de las unidades A. En este simulador esa garantía no aplica de forma directa: hay solo 24 unidades A, cableado aleatorio fijo y pesos con tope.

---

## 4. Características de la aplicación

- ✅ **Retina de 20 × 20** en la que se dibuja con el ratón o el dedo (Pointer Events), con contador de fotoceldas encendidas.
- ✅ **Cuatro figuras base** (Triángulo, Círculo, Cuadrado y Letra T) y botón para limpiar la retina.
- ✅ **Carga de patrón desde imagen**: se recorta, se centra y se ajusta a la escala de las figuras base, con opción de **invertir**. Informa el **parecido** (porcentaje) con cada figura base.
- ✅ **Conexiones S → A fijas y aleatorias**, generadas con una semilla fija (1958).
- ✅ **Viaje de la señal** animado en cuatro fases: pulso en la retina, viaje S → A, encendido de las unidades A y viaje A → R.
- ✅ **Detalle por unidad A**: sus conexiones, cuántas suman y cuántas restan con el patrón actual, su suma, el umbral y si se encendió.
- ✅ **Panel de potenciómetros**: las 96 perillas con tope en ±10, y ajuste manual por unidad con ratón, dedo o flechas del teclado.
- ✅ **Cuatro fuentes de pesos**: entrenamiento automático, precarga determinista, ajuste manual/aleatorio y carga desde CSV.
- ✅ **Entrenamiento automático visible**: se ve el viaje en cada presentación y se puede **detener** con el mismo botón.
- ✅ **Tabla de valores** con las 96 perillas como números y la calidad actual (aciertos y márgenes).
- ✅ **Comparador** entre los pesos actuales y una referencia, **navegación** entre las filas de un CSV cargado y **gráfica de márgenes**.
- ✅ **Bitácora** de eventos, **tabla de entrenamientos** y lista de **pesos óptimos**, todas exportables a CSV.
- ✅ **Historiales persistentes**: la tabla de entrenamientos y la lista de óptimos se conservan en el navegador aunque se cierre la página.
- ✅ **Ventanas emergentes** de veredicto con código de colores y ayudas «¿Qué es…?» en cada elemento.
- ✅ **Accesibilidad básica**: perillas con `role="slider"` y `aria-label`, diálogos con `aria-modal`, leyendas visibles también con el foco del teclado y cierre de paneles con Esc.
- ✅ **Diseño adaptable**: la escena se encoge y, en pantallas angostas, se apila en vertical.
- ✅ **Sin dependencias**: HTML + CSS + JavaScript puro, sin servidor.

---

## 5. Guía de uso

### 5.1 Flujo básico

1. **Dibuja** en la retina, carga una figura base o sube una imagen.
2. **Entrena** los pesos (entrenamiento automático o precarga), **gíralos a mano** en el panel de potenciómetros o cárgalos desde un CSV.
3. Pulsa **«▶ Ver viajar la señal»** para ver cómo la figura activa unidades A y qué respuesta gana.
4. **Evalúa** de nuevo cada figura y revisa aciertos y márgenes (por ejemplo, en «Ver pesos en valores»).
5. **Guarda** bitácora, entrenamientos u óptimos en CSV para analizarlos después.

### 5.2 Controles interactivos

| Control | Efecto |
|---------|--------|
| **Clic o arrastre sobre la retina** | Alterna fotoceldas. La primera celda tocada decide si lo que se arrastra enciende o apaga. |
| **Triángulo · Círculo · Cuadrado · Letra T** | Cargan la figura base correspondiente en la retina. |
| **Limpiar** | Vacía la retina. |
| **Cargar patrón desde imagen** | Convierte una imagen (JPG, PNG…) a la rejilla de 20 × 20. |
| **Invertir (figura clara, fondo oscuro)** | Por defecto la figura es lo oscuro sobre fondo claro; esta casilla lo lee al revés. |
| **Tocar una unidad A** | Muestra su detalle y dibuja sus 40 conexiones sobre la retina. |
| **Tocar una respuesta R** | Abre la explicación de qué es una unidad de respuesta. |
| **¿Qué es…?** | Abre una explicación del elemento junto al que aparece. |
| **▶ Ver viajar la señal** | Evalúa la retina actual y anima el recorrido. Pide entrenar antes si las 96 perillas están en cero. |
| **Entrenamiento automático (las 4 figuras)** | Parte de pesos al azar entre −2 y +2 y entrena hasta acertar las 4 figuras o llegar a 60 rondas. Mientras corre, el botón cambia a **«■ Detener entrenamiento»**. |
| **Precargar pesos entrenados** | Carga al instante el resultado de un entrenamiento completo desde cero, sin recorrido. |
| **Ver pesos en valores** | Abre la tabla con las 96 perillas como números. |
| **Reiniciar pesos** | Devuelve las 96 perillas a cero. |
| **🎲 Ajuste aleatorio** | Asigna a las 96 perillas enteros al azar entre −2 y +2. No es aprendizaje. |
| **📂 Cargar pesos desde CSV** | Carga un juego de 96 pesos desde un CSV de óptimos y pregunta qué fila aplicar si hay varias. |
| **◀ Anterior · Siguiente ▶** | Aparecen tras cargar un CSV. Recorren sus filas (de forma circular) y aplican los pesos de cada una. |
| **📊 Comparar con cargados** | Compara los pesos actuales con la referencia (la fila cargada del CSV). |
| **📈 Ver márgenes del CSV** | Muestra los 4 márgenes de cada fila del CSV cargado. |
| **💾 Guardar estado actual** | Descarga los pesos actuales como un CSV de una sola fila. |
| **Ajustar potenciómetros** | Abre el panel de los pesos A → R. |
| **Unidad + perillas grandes** (panel de potenciómetros) | Eligen una unidad A y giran sus 4 perillas con ratón, dedo o flechas del teclado. Los cambios son instantáneos y quedan en la bitácora. |
| **Poner en cero esta unidad / todas** | Devuelven a cero las perillas de la unidad elegida o las 96. |
| **Tocar una celda del panel** | Lleva esa unidad al ajuste manual y la muestra en el Detalle. |
| **Esc** | Cierra el panel o la ventana abierta. |

Mientras corre una animación o el entrenamiento automático, el resto de los botones se desactivan.

### 5.3 Ejemplo guiado

1. Al abrir el simulador verás el **Triángulo** cargado y las perillas en cero. Si pulsas **Ver viajar la señal** ahora, un aviso amarillo te dice que primero hay que entrenar.
2. Pulsa **Entrenamiento automático**. Observa cómo viaja la señal en cada presentación y cómo giran las perillas cuando hay error. Al terminar se agrega una fila a la tabla de entrenamientos.
3. Carga cada figura y pulsa **Ver viajar la señal**: debe aparecer 🏆 con la tarjeta verde con resplandor.
4. Toca una unidad A para ver cuántas de sus 40 conexiones suman, cuántas restan y si superó el umbral.
5. Dibuja una figura parecida a un círculo o sube una imagen. La máquina responde, pero aparece 🔍: no hay una «respuesta correcta» contra la cual calificarla. Prueba con distintos tamaños y trazos y comprueba si la máquina se confunde.
6. Abre **Ajustar potenciómetros**, elige una unidad y gira una perilla. Si con tus ajustes superas la mejor marca y las 4 figuras quedan bien, la aplicación celebra un **nuevo peso óptimo** y descarga su CSV.

### 5.4 Cómo leer el resultado

| Resultado | Significado | Señal visual |
|-----------|-------------|--------------|
| **Acierto** | La respuesta ganadora coincide con la figura de la retina. | Tarjeta verde con resplandor · ventana 🏆 |
| **Fallo** | Ganó una respuesta distinta de la figura. | Tarjeta roja · ventana 💀 |
| **Empate** | Las 4 respuestas sumaron lo mismo (o no se encendió ninguna unidad A). | Tarjetas en naranja · ventana ⚖️ |
| **Sin referencia** | El patrón no es exactamente una de las 4 figuras base (dibujo libre o imagen cargada), así que no hay respuesta correcta. La máquina responde, pero no se califica. | Ventana 🔍 (teal) |
| **Aviso de validación** | No se puede iniciar el viaje: la retina está vacía o las 96 perillas están en cero. | Ventana amarilla |

Las ventanas se cierran solas a los pocos segundos o con un clic. Los colores completos están en la [sección 7](#7-interfaz-y-salidas-visuales).

### 5.5 Registros y archivos CSV

| Registro | Contenido | Cómo se guarda |
|----------|-----------|----------------|
| **Bitácora** | Todos los eventos de la sesión (carga de figuras, evaluaciones, ajustes, entrenamientos…), más una fila por cada unidad A con el estado final de los potenciómetros. La lista en pantalla muestra solo los últimos 30 eventos. **No se conserva al cerrar la página.** | **Guardar bitácora (CSV)** → `bitacora_markI_AAAA-MM-DD_HHMM.csv` |
| **Tabla de entrenamientos** | **Una sola fila** por cada entrenamiento terminado (automático o precarga): tipo, rondas, pasos, si convergió, aciertos, 4 márgenes, perillas en el tope y los 96 pesos finales. Un entrenamiento detenido no agrega fila. Se acumula aunque cierres la página. | **Guardar entrenamientos (CSV)** → `entrenamientos_markI_*.csv` · **Borrar historial** |
| **Pesos óptimos** | Los juegos de pesos que superan la mejor marca con las 4 figuras correctas: origen, aciertos, margen total, 4 márgenes y los 96 pesos. Se acumulan aunque cierres la página; el CSV de cada nuevo óptimo se descarga automáticamente. | **Guardar óptimos (CSV)** → `optimos_markI_*.csv` · **Borrar óptimos** |
| **Estado actual** | Una instantánea de los 96 pesos, con el mismo formato que el CSV de óptimos. | **💾 Guardar estado actual** → `estado_markI_*.csv` |

Los CSV de entrenamientos, óptimos y estado traen los 96 pesos en columnas con el nombre `A1 → Triángulo`, `A1 → Círculo`, …, `A24 → Letra T`.

**Carga desde CSV.** El botón **📂 Cargar pesos desde CSV** busca esas 96 columnas por su nombre, así que acepta los CSV de óptimos y de estado que exporta la aplicación, o cualquier archivo externo con las mismas columnas. Si el archivo tiene varias filas, pregunta qué número cargar. Los valores se limitan al tope de ±10. Para la gráfica de márgenes usa las columnas `Margen → Triángulo`, … del archivo; si faltan, los márgenes se muestran como 0.

**Seguridad y compatibilidad.** Los textos que empiezan con `=`, `+`, `-` o `@` se escriben con un apóstrofo inicial para evitar la ejecución de fórmulas al abrir el CSV en Excel, y los archivos llevan marca BOM UTF-8 para que los acentos se lean bien.

---

## 6. Arquitectura del proyecto

El código está dividido en tres archivos independientes, que deben estar en la misma carpeta:

```text
MarkI/
├── index.html    # Estructura de la página, paneles y ventanas emergentes
├── styles.css    # Estilos, paleta (guinda y dorado) y diseño adaptable
├── app.js        # Modelo del perceptrón, interfaz, animación, registros y CSV
├── LICENSE       # Texto de la licencia GNU
└── README.md
```

### 6.1 `index.html`

Contiene la estructura de la página: encabezado, nota explicativa del modelo, la **escena de tres paneles** (retina, asociación y respuesta) con un `<canvas id="lienzo">` encima para dibujar las conexiones, y tres tarjetas de control y registro. También define las ventanas emergentes: panel de potenciómetros, explicaciones, tabla de valores, comparador y gráfica de márgenes, además de la leyenda flotante y la ventana de veredicto. Enlaza `styles.css` y carga `app.js` con `defer`, de modo que el DOM ya existe cuando el script se ejecuta.

### 6.2 `styles.css`

Define la paleta como variables CSS en `:root` (`--guinda`, `--dorado`, `--crema`, `--teal`, `--coral`, `--verde`, `--gris` y `--linea`) y los componentes: escena, retina, unidades A y R, perillas, modales, tablas, leyendas y ventanas de veredicto. Incluye puntos de corte en `1020px` (la escena se encoge), `900px` y `840px` (la escena se apila en vertical).

### 6.3 `app.js`

Está dividido en dos grandes bloques: un **modelo** sin dependencia del DOM y la **interfaz**, que solo se ejecuta en el navegador.

| Bloque | Contenido |
|--------|-----------|
| Modelo | Constantes (`N_A = 24`, `ENTRADAS_POR_A = 40`, `UMBRAL_A = 2`, `W_MAX = 10`, `CLASES`), generador `mulberry32` con semilla 1958, `generarConexiones`, `forward` (evaluación completa), `detalleA`, `entrenarPaso`, `ajustarPeso`, `entrenamientoAutomatico`. |
| Calidad y análisis | `evaluarClases` (acierto y margen por figura), `calidadActual`, `esMejorCalidad`, `contarTopes`, `similitud` y `similitudes` (coeficiente de Dice), `pesosAleatorios`, `normalizarPatron`, `claseDelPatron`. |
| Archivos CSV | `escaparCSV`, `construirCSV` (bitácora), `construirCSVEntrenamientos` y `construirCSVOptimos`. |
| Retina | `PRESETS`: las funciones que generan el Triángulo, el Círculo, el Cuadrado y la Letra T. |
| Interfaz: retina y paneles | Construcción de la rejilla, de las unidades A y R y del panel de 24 × 4 perillas; ajuste manual (`pointerdown`, teclado); explicaciones `EXPLICACIONES`. |
| Interfaz: lienzo y señal | `dibujarEstatico`, `animarSegmentos`, `animarViaje`, `verSenal`. |
| Interfaz: entrenamiento | Botones de entrenamiento automático, precarga, reinicio y ajuste aleatorio; `registrarEntrenamiento`; `revisarOptimoManual`. |
| Interfaz: registros | Bitácora (`registrar`, `log`), historiales en `localStorage` (`marki_entrenamientos_v1`, `marki_optimos_v1`) y descargas. |
| Interfaz: extras | Tabla de valores, ventanas de veredicto y aviso, carga de imagen, carga de CSV y la extensión del comparador, la navegación, la gráfica de márgenes y «Guardar estado actual». |

Al final del archivo, el bloque del modelo se exporta con `module.exports` cuando existe `module`, de modo que la lógica pura se puede importar desde Node para pruebas. Solo para depuración, el navegador expone `window.__markI_W()`, que devuelve la matriz de pesos.

### 6.4 Flujo de datos

```text
Retina S ──► conexiones fijas ±1 ──► Unidades A ──► pesos W ──► Unidades R ──► respuesta ganadora
(20 × 20)      (40 por A, sem. 1958)  (umbral 2)     (A → R)      (4 sumas)
                                                       ▲
              Entrenamiento · Precarga · Ajuste manual/aleatorio · CSV
```

La función `forward` calcula todo el recorrido a partir del patrón de la retina y de la matriz de pesos `W`. La interfaz solo anima y muestra ese resultado.

### 6.5 Estado y fuentes de W

Los pesos **W** son el único estado que «aprende»: todo lo demás (conexiones, umbral, figuras base) es fijo por diseño, como en la máquina real.

**Existen cuatro fuentes de W:**
1. Entrenamiento automático
2. Precarga determinista
3. Ajuste manual/aleatorio
4. Carga desde CSV

Las cuatro desembocan en el mismo panel de potenciómetros y la misma lógica de evaluación.

---

## 7. Interfaz y salidas visuales

La página se compone de:

- Encabezado
- La escena de tres paneles con las conexiones dibujadas sobre un lienzo
- Las tarjetas de control y registro (La señal y el entrenamiento · Detalle de la unidad · Bitácora, tabla de entrenamientos y lista de óptimos)

**Código de colores:**

| Elemento | Representación |
|----------|----------------|
| Fotocelda encendida | Ámbar, con pulso al iniciar el viaje |
| Conexión S → A con señal +1 / −1 | Línea dorada / línea coral durante el viaje |
| Conexión A → R con peso positivo / negativo / cero | Línea teal / coral / gris; el grosor crece con el valor absoluto del peso |
| Unidad A encendida | Verde |
| Unidad A seleccionada | Contorno dorado; sus 40 conexiones se dibujan sobre la retina |
| Respuesta ganadora (acierto) | Tarjeta verde con resplandor |
| Respuesta incorrecta | Tarjeta roja |
| Empate | Tarjetas en naranja |
| Peso positivo / negativo / cero | Perilla girada a la derecha / a la izquierda / al centro; en la tabla de valores: verde / coral / gris |
| Diferencia en el comparador | Verde (subió), coral (bajó), gris (sin cambio) |

Las ventanas emergentes siguen el mismo código:

- 🏆 verde (acierta)
- 💀 rojo (falla)
- ⚖️ naranja (empata)
- 🔍 teal (sin referencia)
- Amarillo para los avisos de validación

En la gráfica de márgenes, cada figura tiene su color:

- **Triángulo:** dorado
- **Círculo:** teal
- **Cuadrado:** guinda
- **Letra T:** coral

Además, cuatro paneles se abren bajo demanda: el **panel de potenciómetros**, la tabla **«Los pesos en valores»**, el **comparador** (actual vs referencia) y los **márgenes de los óptimos cargados**.

---

## 8. Instalación y ejecución

**No requiere instalación ni servidor.**

1. Descarga o clona el repositorio
2. Deja `index.html`, `styles.css` y `app.js` en la misma carpeta
3. Abre `index.html` en el navegador (doble clic)

**Si prefieres un servidor local:**

```bash
python3 -m http.server 8000
# Abre http://localhost:8000
```

Para publicarlo, basta con activar **GitHub Pages** sobre la rama que contiene los tres archivos. La versión en línea de este proyecto está en <https://jcteacher-lab.github.io/MarkI/>.

---

## 9. Compatibilidad

La aplicación usa Canvas 2D, Pointer Events, `localStorage`, `Blob` para las descargas, `FileReader` para leer CSV y sintaxis moderna de JavaScript (`async/await`, operador `??`, propagación de objetos). Está pensada para las versiones actuales de Chrome, Edge, Firefox y Safari, de escritorio y móvil. Los navegadores anteriores a 2020 aproximadamente pueden no ejecutarla.

Si el navegador bloquea el almacenamiento local (por ejemplo, en algunos modos de navegación privada), la tabla de entrenamientos y la lista de óptimos funcionan, pero solo viven durante la sesión.

---

## 10. Limitaciones conocidas

- Es una **versión didáctica**: 24 de las 512 unidades A y 4 respuestas en lugar de 8, y las unidades R no se inhiben entre sí. No reproduce la capacidad de la máquina completa.
- El **cableado S → A es fijo**: 40 entradas por unidad A, semilla 1958 y umbral 2, definidos como constantes en `app.js`. No se pueden cambiar desde la interfaz.
- La retina es **binaria** (luz o sombra, sin tonos de gris), de 20 × 20. Al cargar una imagen se recorta al cuadrado central, se reduce, se umbraliza por luminosidad y se normaliza; con poco contraste puede quedar vacía o llena (la aplicación lo avisa) y conviene probar la casilla «Invertir».
- La máquina **solo aprende las 4 figuras exactas** de los botones. Con otro tamaño, trazo o posición puede confundirse: es, precisamente, uno de los puntos débiles históricos del perceptrón.
- Los pesos son **enteros con tope físico en ±10**, como las perillas de la máquina.
- El entrenamiento automático parte del azar y tiene un **límite de 60 rondas**: no se garantiza que converja. Si se detiene, no agrega fila a la tabla.
- Si dos o más respuestas empatan en la suma mayor, gana la primera en el orden Triángulo, Círculo, Cuadrado, Letra T; solo se declara «empate» cuando las cuatro sumas son iguales.
- La **tabla de entrenamientos** y la **lista de óptimos** se conservan en el navegador que se usó: no se sincronizan entre dispositivos y se pierden si se borran los datos del sitio.
- La **mejor marca** que decide qué es un nuevo óptimo se reinicia al abrir la página; la **bitácora** tampoco se conserva, así que conviene descargarla antes de cerrar.
- La lista de la bitácora muestra solo los últimos 30 eventos; el CSV trae todos los de la sesión.
- La carga desde CSV exige las 96 columnas con el nombre exacto (`A1 → Triángulo`, …) y los márgenes de la gráfica se leen del archivo, no se recalculan.
- La animación de la señal es una representación visual: no simula los tiempos ni la electrónica de la máquina original.

---

## 11. Posibles extensiones

- Número configurable de unidades A (hasta 512) y de respuestas (hasta 8), y umbral, entradas por unidad y semilla ajustables desde la interfaz.
- Figuras definidas por el usuario como nuevas clases.
- Entrenar con variaciones de tamaño, posición y trazo para mejorar la generalización.
- Animación del motor girando las perillas durante el entrenamiento.
- Curva de aprendizaje (aciertos y márgenes por ronda) a partir de la tabla de entrenamientos.
- Demostración de las limitaciones del perceptrón con problemas no linealmente separables.
- Zoom, exportación de la gráfica de márgenes a PNG o SVG y de los resultados a PDF.
- Modo de ejercicios con retroalimentación automática.

---

## 12. Referencias

- Rosenblatt, F. (1958). *The perceptron: a probabilistic model for information storage and organization in the brain*. Psychological Review, 65(6), 386–408.
- Rosenblatt, F. (1960). *Perceptron simulation experiments*. Proceedings of the IRE, 48(3), 301–309.
- Rosenblatt, F. (1962). *Principles of Neurodynamics: Perceptrons and the Theory of Brain Mechanisms*. Spartan Books.
- Minsky, M. y Papert, S. (1969). *Perceptrons: An Introduction to Computational Geometry*. MIT Press.
- Wikipedia. [Mark I Perceptron](https://en.wikipedia.org/wiki/Mark_I_Perceptron).
- MDN Web Docs. [Canvas API](https://developer.mozilla.org/es/docs/Web/API/Canvas_API).
- MDN Web Docs. [Pointer events](https://developer.mozilla.org/es/docs/Web/API/Pointer_events).

---

## 13. Licencia

Este proyecto se distribuye bajo la licencia **GNU General Public License v3.0** (GPL-3.0). Puedes usar, estudiar, modificar y redistribuir el código, siempre que las obras derivadas se distribuyan bajo la misma licencia.

El texto completo está en el archivo [`LICENSE`](LICENSE) de este repositorio y en <https://www.gnu.org/licenses/gpl-3.0.html>.

---

## 14. Proyectos relacionados

- [**Simulador del Sistema Solar**](https://jcteacher-lab.github.io/sistemasolar/) — Simulador interactivo del Sistema Solar con órbitas keplerianas reales (elementos J2000), panel de datos físicos y guía de ejercicios en LaTeX.
- [**Simulador de Tiro Parabólico**](https://jcteacher-lab.github.io/tiroparabolico) — Simulador educativo de movimiento de proyectiles con Canvas 2D.
- [**Analizador de parábolas**](https://github.com/jcteacher-lab/analizadordeparabolas) — Herramienta didáctica para explorar la parábola: cambia a, h y k con deslizadores y observa cómo se traslada el vértice.
- [**Graficador dinámico de parábolas**](https://github.com/jcteacher-lab/Graficador_dinamico_parabolas) — Simulador educativo que construye la gráfica y la ecuación de una parábola a partir de sus elementos geométricos: Vértice, Foco y Directriz.

---

> *"Imagina la inteligencia artificial como la nueva electricidad." – Andrew Ng*

Hecho con ❤️ y con libertad — GPL v3 garantiza que seguirá siendo libre.