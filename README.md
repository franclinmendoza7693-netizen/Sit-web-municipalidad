# Sistema de Trámites y Selección de Currículos con Machine Learning
### Municipalidad Provincial de Yau

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-XAMPP-4479A1?logo=mysql&logoColor=white)
![ML](https://img.shields.io/badge/ML-Naive_Bayes_%2B_TF--IDF-0E1B36)

Trabajo final del curso **Fullstack Developer Software** · Especialidad **Ingeniería de Software con IA** · **SENATI 2026**

Sistema web que automatiza la gestión documental de la municipalidad: ordena los trámites por urgencia con Machine Learning, avisa al ciudadano de cada cambio en su expediente y ayuda a seleccionar personal comparando currículos.

---

## ¿Qué problema resuelve?

| Antes (manual) | Ahora (con el sistema) |
|---|---|
| Expedientes atendidos por orden de llegada; muchos vencían su plazo | Un modelo **Naive Bayes** asigna prioridad **ALTA, MEDIA o BAJA** y la bandeja se ordena por urgencia |
| Errores: expedientes incompletos o enviados al área equivocada | Validación de datos en el cliente y en el servidor, requisitos por trámite e historial completo |
| El ciudadano no sabía en qué estado estaba su trámite | **Alerta automática** en cada cambio y consulta en línea con código de expediente + DNI |
| Currículos revisados a mano | Ranking con **TF-IDF + similitud coseno** frente al perfil del puesto |
| Sin datos para decidir | **Panel de control** con cuellos de botella por área y trámites que más demoran |

---

## Funcionalidades

- **Inicio de sesión** con correo o usuario; contraseñas cifradas con **scrypt**; sesión de 8 horas; bloqueo de 5 minutos tras 5 intentos fallidos.
- **Roles:** Administrador (13 opciones) y Trabajador (6 opciones). El servidor también controla los permisos, no solo el menú.
- **Catálogos:** áreas, tipos de trámite (TUPA: plazo y costo), ciudadanos, empleados y usuarios.
- **Trámites:** registro con código `EXP-AAAA-000000`, estados, seguimiento con responsable y corrección manual de prioridad.
- **Modelo de prioridad:** entrenamiento, métricas, simulador y recálculo de pendientes.
- **Alertas al ciudadano:** notificación automática y portal público que se actualiza cada 10 segundos.
- **Convocatorias y currículos:** registro de postulantes y evaluación automática de CV (APTO / NO APTO).
- **Panel de control y opiniones:** indicadores y satisfacción del ciudadano (1 a 5).

---

## Machine Learning

| Modelo | Para qué | Cómo funciona | Resultado |
|---|---|---|---|
| **Naive Bayes categórico** | Prioridad del trámite | 5 variables (tipo, canal, atención preferente, documentos completos, situación del plazo), suavizado de Laplace, 240 casos históricos, validación 80 / 20 | **Exactitud 75 %** · Precisión 78,49 % · Recall 76,20 % · F1 76,27 % |
| **TF-IDF + similitud coseno** | Ranking de currículos | Puntaje = 60 % similitud + 25 % experiencia + 15 % grado académico | **APTO** desde 55 puntos con la experiencia mínima |

> Puntaje de la bandeja = P(ALTA) × 100 + P(MEDIA) × 50.
> Las correcciones de prioridad del personal se guardan en el histórico y sirven para reentrenar el modelo.
> Ambos modelos están programados en JavaScript, sin librerías externas (`server/ml/`).

---

## Tecnologías

| Capa | Tecnología |
|---|---|
| Cliente | React 18, Axios, Bootstrap 5, React-Bootstrap, Bootstrap Icons, SweetAlert2 |
| Servidor | Node.js, Express 5, CORS, mysql |
| Base de datos | MySQL / MariaDB con **XAMPP** (phpMyAdmin), 14 tablas |
| Herramientas | Visual Studio Code, Git, GitHub, GitKraken |

![Arquitectura](docs/diagramas/arquitectura.png)

---

## Estructura del proyecto

```
Sit-web-municipalidad/
├── database/
│   └── municipalidad_yau.sql        ← 14 tablas en orden de dependencia + datos de prueba
├── server/                          ← API Node + Express (puerto 3001)
│   ├── index.js                     ← arranque, middlewares y rutas por integrante
│   ├── config/db.js                 ← conexión a MySQL
│   ├── middleware/
│   │   ├── auth.js                  ← token, contraseñas cifradas y roles
│   │   └── validar.js               ← validación de datos y existencia de registros
│   ├── routes/                      ← 13 archivos de rutas (61 rutas)
│   └── ml/
│       ├── priorizadorNaiveBayes.js ← modelo de prioridad
│       └── evaluadorCurriculos.js   ← TF-IDF y similitud coseno
├── client/                          ← React (puerto 3000)
│   └── src/
│       ├── App.js                   ← sesión, menú por rol y pantallas
│       ├── App.css                  ← sistema de diseño
│       ├── config.js                ← URL de la API, sesión y formatos
│       └── components/              ← auth, seguridad, dashboard, catalogos, feedback,
│                                       tramites, alertas, curriculos
└── docs/                            ← propuesta, base de datos, API, Git, diagramas y guías
```

**Flujo de una petición:**
`MySQL → db.js → index.js → auth.js → validar.js → ruta → SQL → respuesta JSON → config.js → componente React → pantalla`

---

## Cómo ejecutar el proyecto

### 1. Base de datos
1. Abre **XAMPP** y enciende **Apache** y **MySQL**.
2. Entra a `http://localhost/phpmyadmin` → **Importar** → `database/municipalidad_yau.sql` → **Continuar**.

> ⚠️ El script empieza con `DROP DATABASE`: si lo vuelves a importar, se borra todo lo que registraste.

### 2. Servidor
```bash
cd server
npm install
npm start
```
Debe aparecer `corriendo en el puerto 3001` y `Conectado a la base de datos municipalidad_yau`.

### 3. Cliente (en otra terminal)
```bash
cd client
npm install
npm start
```
Se abre `http://localhost:3000`.

> Si MySQL se detiene, el servidor también se cierra: enciende MySQL y vuelve a ejecutar `npm start`.

---

## Usuarios de prueba

| Rol | Usuario | Correo | Contraseña |
|---|---|---|---|
| Administrador | `admin` | admin@muniyau.gob.pe | `Admin2026!` |
| Administrador (RR. HH.) | `pgomez` | pgomez@muniyau.gob.pe | `Yau2026!` |
| Trabajador (mesa de partes) | `aparedes` | aparedes@muniyau.gob.pe | `Yau2026!` |
| Trabajador (tributación) | `jsalazar` | jsalazar@muniyau.gob.pe | `Yau2026!` |

El **ciudadano no necesita cuenta**: en el login pulsa *¿Eres ciudadano? Consulta tu expediente*.

### Datos para probar
- **Consulta ciudadana:** expediente `EXP-2026-000004` con DNI `08765432`.
- **Alerta en vivo:** atiende un expediente en la bandeja y, en otra pestaña, deja abierta su consulta. La alerta llega sola en 10 segundos.
- **Evaluación de CV:** elige la convocatoria `CAS-002-2026` → **Evaluar CV**.

---

## Equipo y ramas

| Integrante | Rama | Módulo |
|---|---|---|
| Jorge Franclin Mendoza Pomatanta (Master) | `developF` | Base de datos, servidor, seguridad y login, usuarios, catálogos, panel de control y opiniones |
| Jose Miguel Castillo Sanchez | `developM` | Trámites y Machine Learning de priorización (Naive Bayes) |
| Rober Jesus Reyes Marquina | `developR` | Alertas al ciudadano, convocatorias y selección de currículos (TF-IDF) |

**Instructor:** Deyvis Joel Jara Llajaruna

Flujo de ramas: `developF` / `developM` / `developR` → Pull Request a `developer` → Pull Request a `main`.

![Ramas de Git](docs/diagramas/ramas_git.png)

---

## Documentación

- [Propuesta de solución y preguntas guía](docs/INFORME_PROPUESTA.md)
- [Base de datos (diccionario de datos)](docs/BASE_DE_DATOS.md)
- [Rutas de la API](docs/API.md)
- [Guía de Git (GitKraken + GitHub)](docs/GUIA_GIT.md)
- [Guías de cada integrante](docs/integrantes/)

![Diagrama entidad-relación](docs/diagramas/diagrama_er.png)
