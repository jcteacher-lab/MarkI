<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Descargar README.md — Mark I</title>
<style>
  body{font-family:'Segoe UI',Arial,sans-serif;max-width:640px;margin:60px auto;padding:20px;background:#faf6ef;color:#2b2b2b;text-align:center}
  h1{color:#611232;font-size:22px}
  p{font-size:14px;color:#555;line-height:1.5}
  button{padding:14px 30px;font-size:16px;background:#611232;color:#fff;border:none;border-radius:8px;cursor:pointer;margin-top:12px}
  button:hover{background:#7a1740}
  .ok{color:#2e9e5b;font-weight:700;margin-top:16px;min-height:20px}
</style>
</head>
<body>
<h1>Descargar README.md actualizado</h1>
<p>Pulsa el botón para descargar el archivo <b>README.md</b> completo (Simulador del Perceptrón Mark I, con la extensión CSV y las 4 herramientas de comparación).</p>
<button onclick="descargar()">⬇ Descargar README.md</button>
<div class="ok" id="ok"></div>
<textarea id="readme" style="display:none"># Simulador Interactivo del Perceptrón Mark I

Réplica didáctica e interactiva del diagrama **«Organization of the Mark I Perceptron»** (Rosenblatt, 1958–1960), implementada con HTML5, CSS3 y JavaScript puro, sin dependencias externas. La señal viaja de verdad: cada figura activa unas unidades de asociación concretas y la respuesta se calcula con los pesos actuales de las 96 perillas.

$$
A_i = 1 \ \text{si} \sum_{j} s_{ij}\,x_j \ge \theta,
\qquad
R_k = \sum_{i} A_i \, w_{ik}
$$

---

## Índice

1. [Descripción general](#1-descripción-general)
2. [Objetivos](#2-objetivos)
3. [Fundamento histórico y matemático](#3-fundamento-histórico-y-matemático)
   - 3.1 [La máquina Mark I (1958–1960)](#31-la-máquina-mark-i-19581960)
   - 3.2 [El modelo del simulador](#32-el-modelo-del-simulador)
   - 3.3 [La regla de aprendizaje](#33-la-regla-de-aprendizaje)
   - 3.4 [La memoria: las posiciones de las perillas](#34-la-memoria-las-posiciones-de-las-perillas)
4. [Características de la aplicación](#4-características-de-la-aplicación)
5. [Guía de uso](#5-guía-de-uso)
   - 5.1 [Cargar una figura](#51-cargar-una-figura)
   - 5.2 [Ver viajar la señal y leer el veredicto](#52-ver-viajar-la-señal-y-leer-el-veredicto)
   - 5.3 [Entrenar la máquina](#53-entrenar-la-máquina)
   - 5.4 [Ajuste manual y pesos óptimos](#54-ajuste-manual-y-pesos-óptimos)
   - 5.5 [Cargar pesos desde CSV](#55-cargar-pesos-desde-csv)
   - 5.6 [Navegar, comparar y graficar los óptimos](#56-navegar-comparar-y-graficar-los-óptimos)
   - 5.7 [Guardar resultados: los cuatro CSV](#57-guardar-resultados-los-cuatro-csv)
6. [Arquitectura del proyecto](#6-arquitectura-del-proyecto)
7. [Interfaz y salidas visuales](#7-interfaz-y-salidas-visuales)
8. [Instalación y ejecución](#8-instalación-y-ejecución)
9. [Compatibilidad](#9-compatibilidad)
10. [Limitaciones conocidas](#10-limitaciones-conocidas)
11. [Posibles extensiones](#11-posibles-extensiones)
12. [Referencias](#12-referencias)
13. [Licencia](#13-licencia)

---

## 1. Descripción general

**Simulador Interactivo del Perceptrón Mark I** es una aplicación web autocontenida que reproduce, de forma simplificada pero funcional, la organización de la primera máquina que aprendía de sus errores: la **Mark I Perceptron**, construida por Frank Rosenblatt y su equipo en el Cornell Aeronautical Laboratory a finales de los años cincuenta.

La pantalla reproduce el diagrama histórico en tres paneles — **Retina → Asociación → Respuesta** — y todo lo que se ve ocurre de verdad en el modelo interno: la retina de **400 fotoceldas (20 × 20)** convierte la figura en unos y ceros; **24 unidades de asociación** (las visibles de las 512 de la máquina real) reciben la señal por conexiones fijas y aleatorias; y **4 unidades de respuesta** (de las 8 originales) votan con los pesos guardados en **96 potenciómetros** ajustables, visibles y manipulables.

El proyecto está pensado como recurso pedagógico para enseñar, con las manos en la máquina, qué es un perceptrón, cómo aprende con la regla de corrección de error y cuáles fueron sus límites históricos — incluida su debilidad más famosa: no tolera figuras desplazadas o de otro tamaño.

---

## 2. Objetivos

- **Comprender** la arquitectura S → A → R del perceptrón original y el papel de cada capa.
- **Visualizar** el viaje completo de la señal, conexión por conexión, hasta la respuesta.
- **Experimentar** la regla de aprendizaje: cómo un error mueve las perillas y cómo la máquina converge.
- **Distinguir** lo que en la máquina era fijo (el cableado aleatorio retina → A) de lo que aprendía (los pesos A → R).
- **Entender** que la memoria de la Mark I era física: las posiciones de los potenciómetros.
- **Comprobar** los límites del modelo: una sola memoria compartida para todas las figuras, y nula invarianza ante traslaciones o cambios de escala.
- **Experimentar** con varios juegos de pesos válidos: cargar CSV, navegarlos, compararlos y graficarlos como una estación de laboratorio.
- **Servir** como material de clase, demostración y autoestudio en cursos introductorios de inteligencia artificial.

---

## 3. Fundamento histórico y matemático

### 3.1 La máquina Mark I (1958–1960)

El perceptrón fue propuesto por **Frank Rosenblatt** en 1958 (*The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain*, Psychological Review) y construido como máquina real — la Mark I — en el Cornell Aeronautical Laboratory, con financiamiento de la Office of Naval Research. Su manual de operación (Hay & Murray, 1960) describe una retina de **400 fotoceldas** en rejilla de 20 × 20, **512 unidades de asociación** y **8 unidades de respuesta**, con los pesos implementados como potenciómetros motorizados: al cometer un error, unos motores de 12 V giraban un paso las perillas de las unidades encendidas. Los resultados de cada ensayo se anotaban **a mano** en una bitácora.

### 3.2 El modelo del simulador

El simulador conserva la organización y las proporciones didácticas del diagrama, con simplificaciones declaradas:

| Elemento | Máquina real | Simulador |
|----------|--------------|-----------|
| Retina | 400 fotoceldas (20 × 20) | 400 fotoceldas (20 × 20) |
| Unidades A | 512 | **24 visibles**, cada una con **40 conexiones** fijas |
| Conexiones S → A | Aleatorias, fijas, ±1 | Aleatorias, fijas, ±1, generadas con semilla **1958** (siempre las mismas) |
| Umbral de A | Unidades de umbral tipo McCulloch–Pitts | Suma ≥ **2** para encenderse |
| Unidades R | 8 | **4 clases**: Triángulo, Círculo, Cuadrado, Letra T |
| Pesos A → R | Potenciómetros (posición continua) | **96 perillas** con valores enteros y **tope físico ±10** (un paso = 13.5°) |

Las figuras base ocupan: Triángulo **130** fotoceldas, Círculo **124**, Cuadrado **144** y Letra T **58**.

La respuesta de la máquina es la clase con mayor suma $R_k$; hay **empate** solo si las cuatro sumas son iguales. Un solo juego de 96 pesos clasifica las cuatro figuras: tras el entrenamiento desde cero, los márgenes de victoria son **1 (Triángulo), 5 (Círculo), 5 (Cuadrado) y 2 (Letra T)**, y solo **28 de las 96 perillas** quedan fuera de cero.

### 3.3 La regla de aprendizaje

Es la regla de corrección de error del perceptrón, aplicada solo cuando la máquina se equivoca y solo sobre las unidades A encendidas:

$$
w_{ik} \leftarrow w_{ik} + 1 \ \text{(clase correcta)}, \qquad
w_{ik} \leftarrow w_{ik} - 1 \ \text{(clase predicha)}
$$

Repetir una presentación sin entrenar no cambia nada: la máquina es determinista y los pesos solo se mueven con la corrección. El entrenamiento completo desde cero converge en **4 rondas** (una ronda = presentar las 4 figuras); con arranque aleatorio converge siempre en las pruebas realizadas (300 semillas, máximo 6 rondas), llegando cada vez a **un juego de pesos distinto pero válido** — no existe un único «óptimo»: el perceptrón se detiene en el primer juego que clasifica todo bien.

### 3.4 La memoria: las posiciones de las perillas

En la Mark I no había memoria electrónica: lo aprendido **era** la posición de los ejes de los potenciómetros, y el manual dedicaba una sección a resguardarla anotando las posiciones para reaplicarlas después. El simulador reproduce esa idea en cuatro niveles: las perillas visibles del panel, la tabla de «pesos en valores», los archivos CSV que guardan las 96 posiciones de cada entrenamiento u óptimo encontrado, y la carga de esos CSV de vuelta al panel de potenciómetros.

---

## 4. Características de la aplicación

- ✅ **Retina dibujable** de 400 fotoceldas (clic o arrastre), con botones para las 4 figuras base y contador de fotoceldas encendidas.
- ✅ **Carga de patrones desde imagen** (JPG/PNG): la imagen se muestrea, se recorta, se centra y se ajusta sola a la escala de las figuras base; se informa el **parecido** con cada figura (coeficiente Dice) y hay opción de invertir (figura clara sobre fondo oscuro).
- ✅ **Viaje de la señal animado**: el pulso sale de la retina, las unidades A que llegan a su umbral se encienden y los votos llegan a las respuestas; al terminar, **el recorrido completo queda fijo** en pantalla para estudiarlo.
- ✅ **Veredictos con color y ventanita emergente**: 🏆 verde si acierta, 💀 rojo si falla (su respuesta incorrecta se pinta de rojo), ⚖️ naranja si empata. Solo se califica acierto/falla cuando la figura es exactamente una de las 4 base; en caso contrario el anuncio es neutro.
- ✅ **Validación antes del viaje**: sin figura cargada, o con las 96 perillas en cero, la aplicación no inicia el viaje y lo explica en una ventanita (con pesos en cero la máquina solo empataría).
- ✅ **Regla de oro de la interfaz**: el panel de respuestas solo se pinta como resultado de un viaje real; cualquier cambio de pesos o de figura borra el resultado anterior.
- ✅ **Entrenamiento automático** de las 4 figuras, con el viaje visible en cada presentación, **arranque desde pesos aleatorios** y botón para detenerlo conservando lo aprendido.
- ✅ **Precarga de pesos entrenados**: carga al instante, sin recorrido, el juego de pesos que resulta de entrenar desde cero — como el operador que reaplica las posiciones anotadas — y deja que el usuario pruebe cada figura a mano.
- ✅ **Ajuste aleatorio** de las 96 perillas (entre −2 y +2), con leyenda emergente que advierte que el resultado es cosa de suerte: favorable o adverso. **Si el azar produce un juego que supera la mejor marca con las 4 figuras correctas**, la app lo celebra como «¡Nuevo peso óptimo encontrado! (¡pura suerte!)», lo guarda y descarga su CSV.
- ✅ **Panel de potenciómetros**: las 96 perillas en una ventana, con ajuste manual por unidad (arrastre, flechas del teclado, puesta a cero de una unidad o de todas) y tope físico en ±10.
- ✅ **Pesos en valores**: tabla numérica con los 96 pesos actuales (24 × 4) y la calidad de la máquina (aciertos y márgenes), sin ir perilla por perilla.
- ✅ **Detección de pesos óptimos por ajuste fino manual**: si ajustando a mano se supera la mejor marca de la máquina con las 4 figuras correctas, la aplicación lo celebra («¡Nuevo peso óptimo encontrado!»), lo guarda en una lista persistente y descarga su CSV automáticamente.
- ✅ **📂 Cargar pesos desde CSV**: carga cualquier CSV de óptimos (propio o externo) en el panel de potenciómetros. Localiza las columnas por su nombre, pregunta qué fila aplicar si hay varias y respeta el tope físico ±10.
- ✅ **◀ ▶ Navegación entre óptimos**: si el CSV tiene varias filas, un navegador permite recorrerlas como un carrusel, aplicando cada juego de pesos al panel y mostrando su calidad (aciertos y margen total).
- ✅ **📊 Comparador contra referencia**: muestra en una tabla las **diferencias perilla-por-perilla** entre los pesos actuales y una referencia (el CSV cargado o una instantánea tomada a mano), con el conteo de perillas cambiadas y la suma de |Δ|.
- ✅ **📈 Gráfica de márgenes**: un gráfico SVG con los 4 márgenes de cada óptimo del CSV cargado, para comparar de un vistazo cuál es el más robusto. Cada barra tiene tooltip con su valor exacto.
- ✅ **💾 Guardar estado actual**: descarga instantánea de los pesos actuales como un CSV de un solo renglón, con las mismas columnas que el archivo de óptimos.
- ✅ **Bitácora de la sesión** con exportación a CSV (todos los eventos, más el estado final de los 96 potenciómetros).
- ✅ **Tabla de entrenamientos** persistente: una fila por entrenamiento con rondas, aciertos, márgenes y las 96 posiciones; exportable a CSV (109 columnas, números listos para analizar).
- ✅ **Leyendas emergentes** (tooltips) en los botones especiales y ventanas de explicación «¿Qué es…?» para cada elemento del diagrama.
- ✅ **Sin dependencias**: HTML + CSS + JavaScript puro, sin servidor; funciona sin conexión abriendo el archivo.

---

## 5. Guía de uso

### 5.1 Cargar una figura

| Vía | Cómo |
|-----|------|
| **Botones** | Triángulo, Círculo, Cuadrado o Letra T cargan la figura base exacta. |
| **Dibujo** | Clic o arrastre sobre la retina para encender/apagar fotoceldas. |
| **Imagen** | «Cargar patrón desde imagen» (JPG/PNG); marca «Invertir» si la figura es clara sobre fondo oscuro. La aplicación recorta, centra y escala la figura sola, y reporta su parecido con las 4 base. |

### 5.2 Ver viajar la señal y leer el veredicto

1. Con una figura cargada y la máquina con pesos (entrenada, precargada o ajustada), pulsa **«▶ Ver viajar la señal»**.
2. Observa el recorrido: retina → unidades A encendidas → votos a las respuestas. La respuesta ganadora se pinta **en cuanto llegan los votos**.
3. Al terminar, el recorrido queda fijo y aparece la ventanita de veredicto (🏆 acierta · 💀 falla · ⚖️ empata). Toca una unidad A para ver su cuenta completa en la tarjeta «Detalle».

### 5.3 Entrenar la máquina

| Botón | Qué hace |
|-------|----------|
| **Entrenamiento automático (las 4 figuras)** | Parte de perillas al azar y presenta las 4 figuras una y otra vez, con el viaje visible, corrigiendo en cada error. Se puede detener; lo aprendido hasta ese momento se conserva. |
| **Precargar pesos entrenados** | Carga al instante el juego de pesos de un entrenamiento completo desde cero (márgenes 1 · 5 · 5 · 2). Sin recorrido: tú eliges la figura y la pruebas. |
| **🎲 Ajuste aleatorio** | Revuelve las 96 perillas entre −2 y +2. No es aprendizaje: puede salir favorable o adverso. |
| **Reiniciar pesos** | Devuelve las 96 perillas a cero: la máquina olvida todo. |

### 5.4 Ajuste manual y pesos óptimos

1. Abre **«Ajustar potenciómetros»** (bajo la rejilla de unidades A): verás las 96 perillas.
2. Toca una fila o elige la unidad en el selector y gira sus 4 perillas grandes con el ratón, el dedo o las flechas del teclado. Justo debajo está «Poner en cero esta unidad»; en el pie, «Poner en cero todas» y «Ver pesos en valores».
3. La aplicación lleva la **mejor marca** de la sesión (aciertos y margen total). Si tu ajuste la supera con las 4 figuras correctas, aparecerá **«¡Nuevo peso óptimo encontrado!»**, el juego se anotará en la lista de óptimos y su CSV se descargará solo.

### 5.5 Cargar pesos desde CSV

El botón **«📂 Cargar pesos desde CSV»** aplica al panel de potenciómetros cualquier archivo de pesos en formato CSV (por ejemplo, `25_optimos_markI.csv` o cualquiera de tus `optimos_markI_*.csv`).

- **Localización por nombre**: el parser busca las columnas `A1 → Triángulo`, `A1 → Círculo`, …, `A24 → Letra T` por su encabezado, así que el orden de las columnas no importa.
- **Varias filas**: si el CSV tiene N filas, aparece un `prompt()` con la lista numerada para que elijas cuál cargar.
- **Tolerancia a BOM y comillas**: el parser maneja el BOM de Excel y comas dentro de comillas dobles.
- **Recorte al tope físico**: cualquier peso fuera de ±10 se recorta (coherente con el motorcito real de la Mark I).
- **Actualización de la marca**: si el CSV cargado supera la mejor marca actual, esta se actualiza; si no, queda intacta.
- **Bitácora**: cada carga se registra como evento `Carga de pesos desde CSV`, listo para aparecer en el próximo `bitacora_markI_*.csv`.

### 5.6 Navegar, comparar y graficar los óptimos

Tras cargar un CSV con varias filas, aparecen **3 botones y un navegador** adicionales:

| Control | Función |
|---------|---------|
| **◀ Anterior / Siguiente ▶** | Recorre las filas del CSV cargado. El indicador `N/M` y el origen se muestran al centro; cada cambio aplica los pesos al panel y actualiza la calidad. |
| **📊 Comparar con cargados** | Abre un modal con una tabla 24×4 que muestra la diferencia `actual − referencia` perilla por perilla (verde = subió, coral = bajó, gris = sin cambio). Debajo, un resumen con perillas cambiadas, sin cambios y suma de \|Δ\|. |
| **📈 Ver márgenes del CSV** | Genera un SVG con los 4 márgenes de cada óptimo (una barra por clase), coloreadas por figura. Cada barra tiene tooltip con su valor exacto. Sirve para identificar de un vistazo los óptimos más robustos. |
| **Tomar actuales como referencia** | Botón dentro del comparador: reemplaza la referencia por los pesos actuales. Útil para comparar dos ajustes manuales entre sí, sin recargar el CSV. |

### 5.7 Guardar resultados: los cuatro CSV

| Archivo | Contenido | Columnas | Persistencia |
|---------|-----------|----------|--------------|
| `bitacora_markI_*.csv` | Todos los eventos de la sesión + el estado final de las 96 perillas | 10 + estado | Por sesión |
| `entrenamientos_markI_*.csv` | Una fila por entrenamiento (automático o precarga) | 109 | `localStorage` |
| `optimos_markI_*.csv` | Una fila por peso óptimo encontrado (a mano, por azar o por carga manual) | 105 | `localStorage` |
| `estado_markI_*.csv` | Instantánea de los pesos actuales (una fila) | 105 | Solo el archivo |

El **💾 Guardar estado actual** descarga una única fila con la calidad actual y los 96 pesos, con el mismo esquema que `optimos_markI_*.csv`. Es la forma rápida de conservar un experimento sin ensuciar la lista de óptimos.

Los cuatro usan UTF-8 con BOM y números «crudos» en las columnas de pesos y márgenes, para poder compararlos y analizarlos directamente en una hoja de cálculo. La tabla de entrenamientos y la lista de óptimos se conservan en el navegador (`localStorage`) aunque se cierre la página.

---

## 6. Arquitectura del proyecto

El código está dividido en tres archivos independientes, que deben estar en la misma carpeta:

```text
perceptron-mark1/
├── index.html    # Estructura y contenido semántico
├── styles.css    # Estilos, variables CSS y diseño responsivo
├── app.js        # Lógica: modelo del perceptrón e interfaz
└── README.md
```
### 6.1 index.html
Contiene la estructura: la escena de tres paneles (Retina, Asociación, Respuesta) con el lienzo superpuesto para las conexiones, las tarjetas de control (señal y entrenamiento, detalle, bitácora), las botoneras (incluyendo los botones de carga CSV, comparador, gráfica, guardado de estado y navegación ◀ ▶) y las ventanas (panel de potenciómetros, pesos en valores, comparador, gráfica de márgenes, explicaciones). Enlaza styles.css y carga 
app.js
 con 
defer
. No contiene estilos ni scripts en línea.

### 6.2 styles.css
Define la paleta como variables CSS (
:root
, guinda y dorado), los componentes (paneles, tarjetas, perillas, modales, leyendas emergentes, ventanita de veredicto y sus colores) y dos puntos de corte (1020 px y 840 px) que reducen la escena y finalmente la apilan en vertical. Los modales del comparador y la gráfica reutilizan las clases existentes (.modal-fondo, .modal-caja, .tabla-scroll, table.valores), por lo que no añaden CSS nuevo al proyecto.

### 6.3 
app.js
Se organiza en dos grandes partes:

Parte	Contenido
El modelo (puro, sin DOM)	Generación de conexiones con mulberry32 (semilla 1958), forward (la propagación S → A → R), 
entrenarPaso
 y 
entrenamientoAutomatico
 (la regla del perceptrón), pesosAleatorios, evaluarClases, calidadActual y esMejorCalidad (la marca), similitud/similitudes (Dice), normalizarPatron (recorte y escala de imágenes), claseDelPatron (la referencia para calificar) y los constructores de CSV. Al no tocar el DOM, el modelo se verifica automáticamente en Node con una batería de pruebas.
La interfaz	Retina y dibujo, lienzo de conexiones, animarViaje (el viaje animado), entrenamientos con viaje visible, panel de potenciómetros y sus perillas arrastrables, tabla de valores, veredictos y ventanitas, bitácora, tabla de entrenamientos, lista de óptimos, carga de imágenes, leyendas emergentes y extensión CSV (parser, navegación, comparador, gráfica y guardado de estado).

### 6.4 Flujo de datos
text
Figura (botón · dibujo · imagen) ──► patrón de 400 bits ──► forward() ──► sumas R y veredicto
                                        ▲                        │
   Entrenamiento / ajuste manual ───────┴── mueven W (96 pesos) ──┘
   Carga de CSV ──────────────────────┘
                                                              └──► bitácora · tabla de entrenamientos · lista de óptimos · estado actual (CSV)
Los pesos W son el único estado que «aprende»: todo lo demás (conexiones, umbral, figuras base) es fijo por diseño, como en la máquina real. Existen cuatro fuentes de W: entrenamiento automático, precarga determinista, ajuste manual/aleatorio y carga desde CSV. Las cuatro desembocan en el mismo panel de potenciómetros y la misma lógica de evaluación.
---

## 7. Interfaz y salidas visuales
La página se compone de: encabezado, la escena de tres paneles con las conexiones dibujadas sobre un lienzo, y las tarjetas de control y registro (La señal y el entrenamiento · Detalle de la unidad · Bitácora, tabla de entrenamientos y lista de óptimos).

Código de colores:

Elemento	Representación
Conexión S → A con señal +1 / −1	Línea verde / línea coral durante el viaje
Unidad A encendida	Verde
Respuesta ganadora (acierto)	Tarjeta verde con resplandor
Respuesta incorrecta	Tarjeta roja
Empate	Tarjetas en naranja
Peso positivo / negativo / cero	Perilla girada a la derecha / a la izquierda / al centro; en la tabla de valores: verde / coral / gris
Diferencia en el comparador	Verde (subió), coral (bajó), gris · (sin cambio)
Las ventanas emergentes siguen el mismo código: 🏆 verde (acierta), 💀 rojo (falla), ⚖️ naranja (empata), 🔍 teal (sin referencia) y amarillo para los avisos de validación.

En la gráfica de márgenes, cada figura tiene su color: Triángulo (dorado), Círculo (teal), Cuadrado (guinda) y Letra T (coral).
---

## 8. Instalación y ejecución
No requiere instalación ni servidor.

Descarga o clona el repositorio y deja index.html, styles.css y app.js en la misma carpeta.

Abre index.html en el navegador (doble clic).

Si prefieres un servidor local:

bash
python3 -m http.server 8000
# Abre http://localhost:8000
Para publicarlo, basta con activar GitHub Pages sobre la rama que contiene los tres archivos: el simulador quedará en línea y ejecutable desde su enlace.

Existe además una versión de archivo único (Simulador_Perceptron_MarkI.html), generada a partir de estos tres archivos, pensada para repartirla en clase sin preocuparse de que viajen juntos.

---
## 9. Compatibilidad
La aplicación usa Canvas 2D, SVG, Pointer Events, localStorage y sintaxis moderna de JavaScript. Funciona en versiones actuales de Chrome, Edge, Firefox y Safari, de escritorio y móvil. La tabla de entrenamientos y la lista de óptimos se guardan por navegador y por copia del archivo: entrenar en una pestaña o carpeta no entrena las demás. La descarga automática de archivos CSV puede pedir confirmación según la configuración del navegador. Durante la carga de un CSV, Chrome puede mostrar [Violation] 'load' handler took Nms en la consola: es el tiempo que el prompt() mantiene el hilo ocupado esperando al usuario — no es un error.

---
## 10. Limitaciones conocidas
Se muestran 24 unidades A de las 512 reales y 4 respuestas de las 8; es una reducción didáctica declarada.

Los pesos son enteros por pasos (un paso = 13.5° de perilla, tope ±10); en la máquina real las posiciones eran continuas.

Sin invarianza a traslación ni escala: una figura desplazada una sola celda puede clasificarse mal. Es fiel a la debilidad histórica del perceptrón; la carga de imágenes mitiga el problema normalizando la figura, pero la clasificación en sí no gana invarianza.

Las figuras son siluetas llenas y se parecen entre sí (cuadrado y círculo difieren en pocas celdas), por lo que el margen de victoria no es enorme: el entrenamiento converge rápido, pero los pesos resultantes son sensibles a pequeñas perturbaciones del patrón.

La detección de «peso óptimo» solo se dispara cuando el ajuste supera la marca con las 4 figuras correctas; un ajuste que iguale la marca sin superarla no se celebra (evita duplicados).

El comparador y la gráfica requieren haber cargado un CSV previamente. El comparador solo compara contra una referencia (CSV cargado o instantánea actual); no mantiene un histórico de referencias.

La gráfica dibuja todos los óptimos del CSV en una sola fila horizontal; con CSVs de más de ~80 filas, el ancho del SVG crece y puede requerir desplazamiento horizontal.

El prompt() de selección de fila bloquea el hilo principal mientras espera. Si el usuario tarda, Chrome lo reporta como [Violation], aunque no es un fallo.

---
## 11. Posibles extensiones
Ideas para futuras iteraciones, ninguna necesaria para el uso actual:

Exportar la gráfica como PNG: convertir el SVG generado a <canvas> y descargarlo, para incluir capturas en apuntes o presentaciones.

Duplicar óptimo al portapapeles: botón que copie los pesos actuales como JSON, para pegarlos en otro equipo o sesión.

Histórico de referencias: guardar en localStorage cada referencia del comparador para volver a comparar contra ellas sin recargar un CSV.

Modo presentación: ocultar la bitácora y agrandar la escena para usar el simulador en proyección de clase.

Simulación de transformaciones: trasladar, rotar o escalar las figuras base para demostrar experimentalmente el límite histórico del perceptrón (su falta de invarianza).

Editor de figuras: permitir guardar figuras dibujadas a mano como nuevas clases, entrenarlas y compararlas con las 4 base.

Entrenamiento por lotes: correr N entrenamientos desde semillas distintas y comparar sus márgenes con la gráfica, sin pasar por CSVs manuales.

---
## 12. Referencias
Rosenblatt, F. (1958). The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain. Psychological Review, 65(6), 386–408.

Rosenblatt, F. (1962). Principles of Neurodynamics: Perceptrons and the Theory of Brain Mechanisms. Spartan Books.

Hay, J. C., & Murray, A. E. (1960). Mark I Perceptron Operator's Manual. Cornell Aeronautical Laboratory, Report No. VG-1196-G-1.

Block, H. D. (1962). The Perceptron: A Model for Brain Functioning. Reviews of Modern Physics, 34(1), 123–135.

Minsky, M., & Papert, S. (1969). Perceptrons: An Introduction to Computational Geometry. MIT Press. — El análisis formal de los límites del perceptrón de una capa.

Olazaran, M. (1996). A Sociological Study of the Official History of the Perceptrons Controversy. Social Studies of Science, 26(3), 611–659.

---
## 13. Licencia
Este proyecto es material didáctico de uso libre. Puedes copiarlo, modificarlo y redistribuirlo citando la fuente. El diagrama original de la Mark I pertenece al dominio público (Cornell Aeronautical Laboratory, 1958–1960); esta réplica es una interpretación pedagógica contemporánea.

Simulador del Perceptrón Mark I — versión con extensión CSV y herramientas de comparación.

