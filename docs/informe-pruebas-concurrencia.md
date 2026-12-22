\# Informe técnico: Pruebas de concurrencia con K6



\## 1. Objetivo



Evaluar el comportamiento del backend de la aplicación Zapatería frente a diferentes niveles de concurrencia, verificando los tiempos de respuesta, las solicitudes fallidas y la disponibilidad de los endpoints.



El criterio principal es que los tiempos de respuesta no superen los 3 segundos.



\## 2. Herramientas utilizadas



\- Grafana K6 v2.4.0.

\- Git v2.56.1.

\- Backend Spring Boot.

\- Windows 11.

\- URL local: `http://localhost:8080`.



\## 3. Endpoints evaluados



| Endpoint | Módulo |

|---|---|

| `/api/product` | Productos |

| `/api/category` | Categorías |

| `/api/brand` | Marcas |

| `/api/product-variant` | Variantes de productos |



\## 4. Tipos de pruebas realizadas



\### 4.1. Prueba Smoke



Se realizó una prueba básica con un usuario virtual para comprobar que los endpoints principales estuvieran disponibles.



Resultado: 3 de 3 comprobaciones exitosas (100 %).



\### 4.2. Prueba de módulos



Se verificó individualmente la disponibilidad de los cuatro endpoints del backend.



Resultado: 4 de 4 comprobaciones exitosas (100 %).



\### 4.3. Prueba de concurrencia



Se utilizaron etapas progresivas de carga:



| Etapa | Usuarios virtuales objetivo | Duración |

|---|---:|---:|

| 1 | 100 | 30 segundos |

| 2 | 200 | 30 segundos |

| 3 | 300 | 30 segundos |

| 4 | 400 | 30 segundos |

| 5 | 500 | 30 segundos |

| 6 | 600 | 30 segundos |

| 7 | 0 | 30 segundos |



La prueba tuvo una duración aproximada de 3 minutos y 30 segundos.



\## 5. Criterios de evaluación



| Métrica | Umbral |

|---|---|

| Percentil 95 (P95) | Menor a 3000 ms |

| Tiempo máximo | Menor a 3000 ms |

| Solicitudes fallidas | Menor al 1 % |

| Checks exitosos | Mayor al 99 % |



\## 6. Resultados históricos de concurrencia



Se registraron las siguientes ejecuciones durante las pruebas:



| VU objetivo | Solicitudes | Promedio | P95 | Máximo | Resultado |

|---:|---:|---:|---:|---:|---|

| 100 | 19,316 | 18.89 ms | 57.78 ms | 1.45 s | Cumple |

| 200 | 57,960 | 9.58 ms | 35.77 ms | 395.47 ms | Cumple |

| 300 | 106,132 | 29.6 ms | 120.59 ms | 1.43 s | Cumple |

| 400 | 118,496 | 68.84 ms | 255.59 ms | 2.32 s | Cumple |

| 500 | 153,012 | 45.19 ms | 219.86 ms | 1.80 s | Cumple |

| 600 | 168,232 | 126.16 ms | 542.49 ms | 2.97 s | Cumple |



Nota: estos resultados corresponden a ejecuciones históricas. También hubo repeticiones de 500 y 600 VU que incumplieron el umbral máximo.



\## 7. Resultado de la última ejecución



En la última prueba se alcanzó un objetivo de 600 usuarios virtuales.



| Métrica | Resultado |

|---|---:|

| Usuarios virtuales objetivo | 600 |

| Máximo de VU observado | 599 |

| Solicitudes HTTP | 174,164 |

| Iteraciones completadas | 43,541 |

| Tiempo promedio | 92.32 ms |

| Mediana | 28.05 ms |

| P90 | 251.70 ms |

| P95 | 391.37 ms |

| Tiempo máximo | 3.32 segundos |

| Solicitudes fallidas | 0 % |

| Checks exitosos | 100 % |



\### Evaluación de los umbrales



\- P95 menor a 3000 ms: cumple.

\- Tiempo máximo menor a 3000 ms: no cumple.

\- Solicitudes fallidas menores al 1 %: cumple.

\- Checks exitosos mayores al 99 %: cumple.



\*\*Resultado general: no aprobado\*\*, debido a que el tiempo máximo registrado fue de 3.32 segundos.



\## 8. Análisis de resultados



Las pruebas muestran que el backend respondió correctamente a las solicitudes realizadas durante las ejecuciones registradas.



En la última ejecución de 600 VU, todas las comprobaciones HTTP fueron exitosas y no se registraron solicitudes fallidas. Además, el percentil 95 fue de 391.37 ms, inferior al límite establecido.



Sin embargo, el tiempo máximo alcanzó los 3.32 segundos. Esto demuestra que algunas solicitudes superaron el límite de respuesta de 3 segundos.



También se observó variabilidad en las repeticiones de 500 y 600 VU. Por ello, no se puede establecer todavía una capacidad máxima estable y garantizada del sistema.



\## 9. Conclusiones



1\. Los endpoints evaluados respondieron correctamente en las pruebas Smoke y de módulos.

2\. El backend presentó tiempos de respuesta favorables en la mayoría de las solicitudes.

3\. Las pruebas de concurrencia mostraron resultados satisfactorios en algunas ejecuciones de hasta 500 y 600 VU, pero no fueron consistentes en todas las repeticiones.

4\. En la última ejecución de 600 VU, el P95 cumplió el límite de 3 segundos, pero el tiempo máximo lo superó.

5\. Es necesario continuar con pruebas repetidas y monitorización de los recursos del equipo para determinar una capacidad de concurrencia más confiable.



\## 10. Evidencias



Los resúmenes de las pruebas se conservan en la carpeta `reports/`:



\- `resumen-smoke.json`

\- `resumen-modulos.json`

\- `resumen-concurrencia.json`



Los archivos contienen las métricas exportadas por K6 de las ejecuciones correspondientes.



\*\*Nota metodológica:\*\* los estados booleanos de algunos umbrales exportados en el JSON de concurrencia no coinciden con el resultado de la consola. Para este informe se utilizaron los valores numéricos y la evaluación de umbrales mostrados en la salida de ejecución de K6. Esta discrepancia debe revisarse antes de automatizar la interpretación de los reportes.

