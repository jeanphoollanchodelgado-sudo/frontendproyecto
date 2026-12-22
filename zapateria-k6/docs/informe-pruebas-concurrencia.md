# INFORME TÉCNICO
# Pruebas de rendimiento y concurrencia con Grafana k6

**Proyecto:** Sistema web de Zapatería  
**Área:** Pruebas de rendimiento y calidad de software  
**Herramienta principal:** Grafana k6 v2.4.0  
**Backend:** Spring Boot  
**Entorno de pruebas:** Windows 11  
**URL base:** `http://localhost:8080`

---

## CONTENIDO

1. Introducción
2. Objetivos
3. Herramientas utilizadas
4. Configuración de las pruebas
5. Endpoints evaluados
6. Resultados de las pruebas
7. Análisis de concurrencia
8. Evaluación de umbrales
9. Conclusiones
10. Estructura del proyecto

---

## 1. INTRODUCCIÓN

El presente informe documenta las pruebas de rendimiento realizadas al backend del sistema web de Zapatería mediante la herramienta Grafana k6.

Las pruebas permiten evaluar el comportamiento de los principales módulos de la aplicación frente a diferentes niveles de solicitudes, considerando indicadores como el tiempo de respuesta, la cantidad de solicitudes procesadas y el porcentaje de errores.

Se realizaron pruebas funcionales de tipo Smoke, validación de módulos y pruebas de concurrencia progresiva para observar el comportamiento del sistema bajo una carga creciente.

## 2. OBJETIVOS

### 2.1. Objetivo general

Evaluar el rendimiento y la capacidad de respuesta del backend del sistema de Zapatería mediante pruebas automatizadas de carga y concurrencia con Grafana k6.

### 2.2. Objetivos específicos

- Verificar la disponibilidad de los endpoints principales.
- Comprobar las respuestas HTTP de los módulos del sistema.
- Medir los tiempos de respuesta de las solicitudes.
- Evaluar el comportamiento del backend ante diferentes niveles de concurrencia.
- Identificar posibles incumplimientos de los umbrales establecidos.

## 3. HERRAMIENTAS UTILIZADAS

| Herramienta | Descripción |
|---|---|
| Grafana k6 v2.4.0 | Ejecución de pruebas de rendimiento y concurrencia. |
| Git v2.56.1 | Control de versiones del proyecto. |
| Spring Boot | Backend de la aplicación. |
| Windows 11 | Sistema operativo del entorno de pruebas. |
| Java | Entorno de ejecución del backend. |

## 4. CONFIGURACIÓN DE LAS PRUEBAS

Se estableció como dirección base del backend:

`http://localhost:8080`

La configuración permite modificar la dirección mediante la variable de entorno `BASE_URL`.

### 4.1. Tipos de pruebas realizadas

| Prueba | Archivo | Finalidad |
|---|---|---|
| Smoke Test | `01-smoke.js` | Verificar que los endpoints respondan correctamente. |
| Pruebas por módulos | `02-modulos.js` | Validar los principales módulos del backend. |
| Concurrencia | `03-concurrencia.js` | Evaluar el comportamiento ante una carga progresiva. |

### 4.2. Escenario de concurrencia

La prueba de concurrencia utiliza etapas progresivas de usuarios virtuales (VU).

| Etapa | Usuarios virtuales |
|---|---:|
| 1 | 100 |
| 2 | 200 |
| 3 | 300 |
| 4 | 400 |
| 5 | 500 |
| 6 | 600 |
| Finalización | 0 |

Cada etapa de incremento tiene una duración configurada de 30 segundos, seguida de una reducción progresiva de la carga.

**Importante:** los VU representan usuarios virtuales simulados por k6; no equivalen necesariamente a usuarios humanos reales conectados simultáneamente.

## 5. ENDPOINTS EVALUADOS

Se evaluaron los siguientes recursos del backend:

| Endpoint | Módulo | Método |
|---|---|---|
| `/api/product` | Productos | GET |
| `/api/category` | Categorías | GET |
| `/api/brand` | Marcas | GET |
| `/api/product-variant` | Variantes de productos | GET |

Las pruebas verifican principalmente que las solicitudes obtengan una respuesta HTTP 200.

## 6. RESULTADOS DE LAS PRUEBAS

### 6.1. Smoke Test

Esta prueba permitió comprobar la disponibilidad de los endpoints principales.

| Indicador | Resultado |
|---|---:|
| Checks aprobados | 3/3 |
| Solicitudes fallidas | 0 |
| Tiempo promedio | 96.11 ms |
| Percentil 95 (P95) | 211.73 ms |
| Tiempo máximo | 231.30 ms |

**Resultado:** los tres checks fueron satisfactorios y no se registraron solicitudes fallidas.

### 6.2. Pruebas por módulos

Se verificaron cuatro endpoints correspondientes a los principales módulos del sistema.

| Indicador | Resultado |
|---|---:|
| Checks aprobados | 4/4 |
| Solicitudes fallidas | 0 |
| Tiempo promedio | 81.12 ms |
| Percentil 95 (P95) | 150.42 ms |
| Tiempo máximo | 154.45 ms |

**Resultado:** todos los checks fueron satisfactorios. Los endpoints evaluados respondieron correctamente durante esta ejecución.

### 6.3. Prueba de concurrencia

En la ejecución de mayor carga se alcanzaron 600 usuarios virtuales.

| Indicador | Resultado |
|---|---:|
| Usuarios virtuales máximos | 600 |
| Solicitudes procesadas | 174,164 |
| Iteraciones completadas | 43,541 |
| Checks aprobados | 100 % |
| Solicitudes HTTP fallidas | 0 % |
| Tiempo promedio | 92.32 ms |
| Mediana | 28.05 ms |
| Percentil 90 (P90) | 251.70 ms |
| Percentil 95 (P95) | 391.37 ms |
| Tiempo máximo | 3.32 s |

**Resultado:** el backend procesó un volumen elevado de solicitudes sin registrar fallos HTTP en esta ejecución. Sin embargo, el tiempo máximo superó el umbral de 3 segundos.

## 7. ANÁLISIS DE CONCURRENCIA

Los resultados muestran que el backend mantuvo una respuesta favorable durante la ejecución de la prueba de mayor carga.

El tiempo promedio fue de 92.32 ms y el percentil 95 alcanzó 391.37 ms, valores inferiores al límite de 3 segundos establecido para ambos indicadores.

No obstante, el tiempo máximo registrado fue de 3.32 segundos. Esto evidencia que algunas solicitudes presentaron una demora superior al límite establecido.

Por lo tanto, aunque se obtuvo un porcentaje de solicitudes HTTP fallidas de 0 %, no se puede afirmar que todos los criterios de rendimiento fueron cumplidos.

## 8. EVALUACIÓN DE UMBRALES

Se establecieron los siguientes criterios de evaluación:

| Indicador | Umbral | Resultado obtenido | Evaluación |
|---|---:|---:|---|
| P95 | Menor a 3 s | 391.37 ms | Cumple |
| Tiempo máximo | Menor a 3 s | 3.32 s | No cumple |
| Solicitudes fallidas | Menor a 1 % | 0 % | Cumple |
| Checks | Mayor a 99 % | 100 % | Cumple |

**Interpretación:** la ejecución cumplió tres de los cuatro criterios evaluados. El incumplimiento del tiempo máximo indica que todavía existe margen para optimizar las solicitudes que presentan mayor latencia.

## 9. CONCLUSIONES

1. Las pruebas Smoke y por módulos verificaron satisfactoriamente la disponibilidad de los endpoints evaluados.

2. El backend presentó tiempos de respuesta promedio inferiores a 100 ms en las pruebas funcionales realizadas.

3. Durante la prueba de concurrencia se procesaron 174,164 solicitudes, alcanzando un máximo configurado de 600 usuarios virtuales.

4. No se registraron solicitudes HTTP fallidas en la ejecución de mayor carga.

5. El tiempo máximo fue de 3.32 segundos, superando el límite establecido de 3 segundos. Por ello, se recomienda analizar las solicitudes de mayor latencia y optimizar los recursos involucrados.

6. Las pruebas permiten identificar el comportamiento del backend en el entorno evaluado, pero no representan por sí solas una garantía de capacidad para producción.

## 10. ESTRUCTURA DEL PROYECTO

```text
zapateria-k6/
│
├── config/
│   └── config.js
│
├── docs/
│   └── informe-pruebas-concurrencia.md
│
├── reports/
│   ├── resumen-concurrencia.json
│   ├── resumen-modulos.json
│   └── resumen-smoke.json
│
├── tests/
│   ├── 01-smoke.js
│   ├── 02-modulos.js
│   └── 03-concurrencia.js
│
├── .gitignore
└── README.md
```

---

**Documento elaborado como evidencia técnica de las pruebas automatizadas de rendimiento del backend del sistema web de Zapatería.**
