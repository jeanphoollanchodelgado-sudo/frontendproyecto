\# Pruebas de rendimiento y concurrencia - Zapatería



\## Descripción



Este proyecto contiene las pruebas de rendimiento y concurrencia realizadas al backend del sistema web de Zapatería, utilizando Grafana K6.



El objetivo es evaluar el comportamiento de los servicios API ante diferentes niveles de carga, verificando los tiempos de respuesta, disponibilidad de endpoints y solicitudes fallidas.



\## Tecnologías utilizadas



\- Grafana K6 v2.4.0

\- JavaScript

\- Spring Boot

\- Git

\- Windows 11



\## Estructura del proyecto



```text

zapateria-k6/

├── config/

│   └── config.js

├── tests/

│   ├── 01-smoke.js

│   ├── 02-modulos.js

│   └── 03-concurrencia.js

├── reports/

│   ├── resumen-smoke.json

│   ├── resumen-modulos.json

│   └── resumen-concurrencia.json

├── docs/

│   └── informe-pruebas-concurrencia.md

├── .gitignore

└── README.md

```



\## Endpoints evaluados



| Endpoint | Módulo |

|---|---|

| `/api/product` | Productos |

| `/api/category` | Categorías |

| `/api/brand` | Marcas |

| `/api/product-variant` | Variantes de productos |



\## Tipos de pruebas



\### 1. Smoke Test

Comprueba que los endpoints principales estén disponibles mediante solicitudes HTTP.



\### 2. Prueba de módulos

Verifica individualmente los cuatro endpoints del backend.



\### 3. Prueba de concurrencia

Evalúa el comportamiento del backend mediante etapas progresivas de 100, 200, 300, 400, 500 y 600 usuarios virtuales.



\## Criterios de rendimiento



| Métrica | Umbral |

|---|---|

| Percentil 95 (P95) | Menor a 3000 ms |

| Tiempo máximo | Menor a 3000 ms |

| Solicitudes fallidas | Menor al 1 % |

| Checks exitosos | Mayor al 99 % |



\## Resultados principales



En la última ejecución de concurrencia se obtuvieron los siguientes resultados:



| Métrica | Resultado |

|---|---:|

| Usuarios virtuales objetivo | 600 |

| Solicitudes HTTP | 174164 |

| Tiempo promedio | 92.32 ms |

| P95 | 391.37 ms |

| Tiempo máximo | 3.32 s |

| Solicitudes fallidas | 0 % |

| Checks exitosos | 100 % |



\*\*Conclusión:\*\* el P95 cumplió el límite establecido y no hubo solicitudes fallidas. Sin embargo, el tiempo máximo superó los 3 segundos. Por tanto, la última ejecución no cumplió todos los umbrales.



Para conocer el análisis completo, consultar `docs/informe-pruebas-concurrencia.md`.



\## Ejecución de las pruebas



Requisitos:

\- Tener K6 instalado.

\- Tener el backend Spring Boot en ejecución.



Ejecutar Smoke Test:



```powershell

k6 run --summary-export=.\\reports\\resumen-smoke.json .\\tests\\01-smoke.js

```



Ejecutar prueba de módulos:



```powershell

k6 run --summary-export=.\\reports\\resumen-modulos.json .\\tests\\02-modulos.js

```



Ejecutar concurrencia:



```powershell

k6 run --summary-export=.\\reports\\resumen-concurrencia.json .\\tests\\03-concurrencia.js

```



\## Configuración del backend



Por defecto, las pruebas utilizan:



```text

http://localhost:8080

```



También es posible configurar otra dirección mediante la variable de entorno `BASE\_URL`.



Ejemplo en PowerShell:



```powershell

$env:BASE\_URL = "http://localhost:8080"

```



\## Autor



Proyecto académico de pruebas de rendimiento del sistema web de Zapatería.

