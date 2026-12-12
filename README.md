<div align="center">
  <img src="docs/assets/ecomap-4.0-banner.svg" alt="EcoMap 4.0.0 — Plataforma ciudadana de mapeo ambiental e infraestructura con Web, Android y Windows Desktop en Rust y Tauri 2." width="100%" />

  <h1>EcoMap 4.0.0</h1>
  <p><strong>Mapeo ciudadano para cuidar el entorno de El Salvador — ahora en Web, Android y Windows Desktop nativo.</strong></p>

  <p>
    <a href="https://ecomapwebproyect.netlify.app">
      <img src="https://img.shields.io/badge/ABRIR-ECOMAP_WEB-168B47?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Abrir EcoMap Web" />
    </a>
    <a href="https://github.com/Akiyama93-INF/EcoMap-Web/releases/tag/v4.0.0">
      <img src="https://img.shields.io/badge/RELEASE-v4.0.0-238636?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Release v4.0.0" />
    </a>
    <a href="#descarga-de-ecomap-desktop">
      <img src="https://img.shields.io/badge/DESCARGAR-WINDOWS_x64-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Descargar Windows Desktop" />
    </a>
    <a href="https://github.com/Akiyama93-INF/EcoMap-Web/releases">
      <img src="https://img.shields.io/badge/ANDROID-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android APK" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/LICENCIA-MIT-007EC6?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="Licencia MIT" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Version-4.0.0-168B47?style=flat-square" alt="Versión 4.0.0" />
    <img src="https://img.shields.io/badge/Rust-000000?style=flat-square&logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/Tauri_2-24C8D8?style=flat-square&logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 18" />
    <img src="https://img.shields.io/badge/Android-Capacitor_8-3DDC84?style=flat-square&logo=android&logoColor=white" alt="Android Capacitor 8" />
    <img src="https://img.shields.io/badge/Material_3-Expressive-6750A4?style=flat-square&logo=materialdesign&logoColor=white" alt="Material 3 Expressive" />
    <a href="https://github.com/Akiyama93-INF/EcoMap-Web/actions/workflows/ci.yml">
      <img src="https://github.com/Akiyama93-INF/EcoMap-Web/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" />
    </a>
  </p>
</div>

EcoMap permite **ubicar, documentar y dar seguimiento a problemas ambientales y de infraestructura** en tiempo real. Combina un mapa nacional de El Salvador con un plano independiente del **Instituto Nacional de Santa Ana (INSA)**, reportes con fotografías, confirmaciones comunitarias y estadísticas exportables.

Se puede explorar sin cuenta. Para crear reportes, confirmar problemas o comentar, se necesita iniciar sesión.

[Novedades 4.0.0](#-ecomap-400--now-available) · [Descarga Desktop](#descarga-de-ecomap-desktop) · [Plataformas](#plataformas-disponibles) · [Tecnologías](#tecnologías-utilizadas) · [Características](#características-principales) · [Instalación](#instalación-y-ejecución) · [Desarrollo](#desarrollo-y-contribución) · [Créditos y licencia](#créditos-y-licencia)

---

## 🚀 EcoMap 4.0.0 — NOW AVAILABLE

> **Una nueva generación de EcoMap:** la plataforma evoluciona con la llegada de **EcoMap Desktop 4.0.0**, una aplicación nativa para **Windows** desarrollada con **Rust** y **Tauri 2**, junto con la renovación visual **Material 3 Expressive** y la página pública de [Política de privacidad](src/pages/Privacy.jsx).

Con este lanzamiento, el ecosistema de EcoMap contempla **tres destinos independientes** compartiendo el mismo backend en tiempo real:

- 🌐 **Web** (`https://ecomapwebproyect.netlify.app`): aplicación progresiva desplegada en Netlify, con [Netlify Functions](netlify/functions/google-oauth-exchange.js) para soporte de autenticación segura.
- 📱 **Android** (`android/`): aplicación nativa con **Capacitor 8**, cámara integrada, notificaciones push y Google Auth nativo.
- 🖥️ **Windows Desktop** (`src-tauri/`): aplicación nativa ligera con **Rust + Tauri 2 + WebView2**, inicio de sesión con Google mediante navegador externo + **OAuth PKCE (S256)** e intercambio de código sin secretos en cliente, selector de archivos nativo para fotografías, enlaces externos del sistema y notificaciones locales de escritorio.

Consulta la [GitHub Release v4.0.0](https://github.com/Akiyama93-INF/EcoMap-Web/releases/tag/V4.0.0) y el [historial de cambios](CHANGELOG.md).

---

## Descarga de EcoMap Desktop

Los instaladores oficiales para **Windows (64 bits / x64)** están disponibles en la [Release v4.0.0](https://github.com/Akiyama93-INF/EcoMap-Web/releases/tag/v4.0.0):

| Instalador | Formato | Uso recomendado | Enlace directo |
| --- | --- | --- | --- |
| `EcoMap_4.0.0_x64-setup.exe` | **NSIS Setup** | Instalación rápida por usuario actual (sin permisos de administrador requeridos). | [Descargar `.exe`](https://github.com/Akiyama93-INF/EcoMap-Web/releases/download/v4.0.0/EcoMap_4.0.0_x64-setup.exe) |
| `EcoMap_4.0.0_x64_es-ES.msi` | **Windows Installer (MSI)** | Instalación estándar de Windows en español o despliegue en equipos administrados. | [Descargar `.msi`](https://github.com/Akiyama93-INF/EcoMap-Web/releases/download/v4.0.0/EcoMap_4.0.0_x64_es-ES.msi) |

- **Requisitos de ejecución en Windows:** Windows 10 u 11 (x64) y **Microsoft Edge WebView2 Runtime** (preinstalado en Windows 11; el instalador incluye el bootstrapper automático si hiciera falta).
- **Instaladores sin firma digital comercial en esta versión:** si Windows SmartScreen muestra una advertencia al abrir un instalador descargado por primera vez, verifica siempre que provenga de la [Release oficial en GitHub](https://github.com/Akiyama93-INF/EcoMap-Web/releases/tag/V4.0.0).

---

## Plataformas disponibles

| Plataforma | Versión | Tecnología base | Particularidades |
| --- | --- | --- | --- |
| **Web** | `4.0.0` | React 18 · Vite 4 · Netlify | Despliegue continuo en Netlify, popup de Google Auth y ruta pública `/privacy`. |
| **Windows Desktop** | `4.0.0` | Rust · Tauri 2 · WebView2 | Ventana nativa, instancia única, estado de ventana persistente, Google OAuth loopback + PKCE vía Netlify Function, notificaciones de escritorio y selector de archivos para fotos. |
| **Android** | `3.5.5` | Capacitor 8 | Conserva el proyecto nativo en [`android/`](android/) con cámara nativa, Google Auth nativo y notificaciones push FCM. |

---

## Tecnologías utilizadas

| Capa | Herramientas |
| --- | --- |
| **Interfaz y diseño** | React 18, React Router DOM 6, sistema de diseño **Material 3 Expressive** (tokens, superficies, temas claro/oscuro) |
| **Backend nativo (Desktop)** | **Rust**, **Tauri 2**, `reqwest` (TLS nativo con `rustls`), `sha2` / `base64` / `rand` para PKCE y `state`, plugins `opener`, `notification`, `single-instance` y `window-state` |
| **Proxy OAuth serverless** | **Netlify Functions** (`netlify/functions/google-oauth-exchange.js`, Node `fetch` nativo sin dependencias externas) |
| **Mapas y geocodificación** | Leaflet, React Leaflet, OpenStreetMap (`CRS.EPSG3857` nacional y `CRS.Simple` para el plano INSA), Nominatim |
| **Autenticación, datos e imágenes** | Firebase Authentication, Cloud Firestore (persistencia offline en IndexedDB) y Cloudinary |
| **Móvil nativo** | Capacitor 8 (`@capacitor/camera`, `@capacitor/push-notifications`, `@codetrix-studio/capacitor-google-auth`) |
| **Calidad y compilación** | Vite 4, ESLint, pruebas unitarias con `node:test` y pruebas Rust con `cargo test` |

El mapa nacional utiliza tiles de OpenStreetMap; el tema oscuro se adapta mediante estilos sobre esa capa.

---

## Características principales

| Área | Qué permite hacer |
| --- | --- |
| **Mapa nacional** | Explorar reportes en El Salvador, buscar lugares con Nominatim y centrar el mapa en la ubicación del dispositivo. |
| **Campus INSA** | Consultar y reportar sobre el plano institucional con Leaflet `CRS.Simple`, sin mezclar coordenadas con el mapa nacional. |
| **Reportes** | Elegir categoría y subtipos, describir el problema, ubicarlo y adjuntar una fotografía JPG, PNG o WebP de hasta 5 MB. |
| **Comunidad** | Confirmar reportes de otras personas, comentar y compartir enlaces por WhatsApp. |
| **Desktop y móvil** | En escritorio: panel lateral ajustable y ventana nativa con estado persistente; en móvil: bottom sheet adaptativo y navegación inferior. |
| **Estadísticas** | Filtrar por ámbito y periodo (30, 90, 365 días o histórico), consultar evolución y descargar la selección en CSV. |
| **Perfil** | Editar nombre y foto, consultar contribuciones y buscar o filtrar el historial propio. |
| **Autenticación** | Correo/contraseña o Google Auth adaptado a cada destino (popup en Web, nativo en Android, navegador externo + PKCE + proxy en Desktop). |
| **Privacidad** | Página pública `/privacy` sin requerir sesión y enlaces visibles desde el pie de página, registro e inicio de sesión. |

### Capturas de la aplicación Web

![Mapa nacional de EcoMap con reportes reales en Santa Ana y lista lateral en escritorio](docs/screenshots/national-desktop.jpg)

*Mapa nacional en la web publicada, centrado en Santa Ana. Captura real del 24 de octubre de 2026. Datos cartográficos: © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright).*

<details>
<summary><strong>Ver más capturas reales (detalle lateral, estadísticas, plano INSA y móvil)</strong></summary>

#### Detalle de un reporte junto al mapa
![Detalle lateral de un reporte real de poste de luz dañado, con el mapa visible](docs/screenshots/report-detail-desktop.jpg)

#### Estadísticas y seguimiento
![Estadísticas reales de EcoMap con filtros, evolución temporal y seguimiento de estados](docs/screenshots/statistics-desktop.jpg)

#### Plano del campus INSA
![Plano del campus INSA con sus marcadores y lista independiente de reportes](docs/screenshots/insa-desktop.jpg)

#### Vista en teléfono (navegador 390 × 844 px)
<table>
  <tr>
    <th align="center">Acceso a EcoMap</th>
    <th align="center">Estadísticas</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/login-mobile.jpg" alt="Inicio de sesión de EcoMap en pantalla móvil con acceso por correo o Google" width="280" /></td>
    <td align="center"><img src="docs/screenshots/statistics-mobile.jpg" alt="Estadísticas de EcoMap en pantalla móvil con filtros y métricas adaptadas" width="280" /></td>
  </tr>
</table>

</details>

### Categorías y seguimiento comunitario

- **Nacional:** basurero clandestino, punto ecológico, incidente ambiental, río contaminado, poste de luz dañado, chorro público dañado, tubería dañada y obstrucción vial.
- **INSA:** basura botada.

| Estado mostrado | Significado |
| --- | --- |
| **Pendiente** | Reporte sin confirmaciones comunitarias y que no se ha marcado como resuelto. |
| **Confirmado** | Reporte con confirmaciones o un estado confirmado previamente registrado. |
| **Resuelto** | Su autor lo ha marcado como atendido. |

### Cómo se leen las estadísticas

- Ámbitos **Nacional**, **Campus INSA** y **Todos**, según fecha de creación y hora de El Salvador.
- Gráfico diario para 30 días y mensual para 90, 365 días o historial (últimos 12 meses).
- Departamentos basados únicamente en el dato registrado; los registros sin fecha solo cuentan en el total histórico. Consulta los [criterios de cálculo y el diseño del perfil](docs/analytics-profile-update.md).

---

## Instalación y ejecución

### Requisitos generales (Web)

- **Node.js 22 o superior** (requerido por la CLI de Capacitor y por CI).
- **npm** y **Git**.
- Proyecto de **Firebase** y cuenta de **Cloudinary** (*upload preset unsigned*).

### Requisitos adicionales para EcoMap Desktop (Windows / Tauri 2)

- **Rust (`stable-x86_64-pc-windows-msvc`)** instalado vía [rustup](https://rustup.rs/).
- **Visual Studio 2022 Build Tools** con la carga *Desarrollo para el escritorio con C++* y **Windows SDK**.
- **Microsoft Edge WebView2 Runtime**.

### Requisitos adicionales para Android

- **Android Studio** únicamente si vas a compilar o modificar la app Android.

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/Akiyama93-INF/EcoMap-Web.git
cd EcoMap-Web
npm ci --legacy-peer-deps
```

> Se utiliza `--legacy-peer-deps` para mantener compatible el árbol de dependencias entre Capacitor 8 y `@codetrix-studio/capacitor-google-auth`. Netlify usa esa misma configuración en [`netlify.toml`](netlify.toml).

### 2. Configurar variables de entorno

Copia [`.env.example`](.env.example) a `.env` y completa las credenciales públicas de tu proyecto Firebase y Cloudinary:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
```

- **Para probar Google OAuth en EcoMap Desktop local:** define únicamente la variable pública `ECOMAP_GOOGLE_DESKTOP_CLIENT_ID` en tu sesión de desarrollo (sin prefijo `VITE_`). El intercambio del código OAuth se realiza contra la función serverless de Netlify (`GOOGLE_DESKTOP_CLIENT_ID` y `GOOGLE_DESKTOP_CLIENT_SECRET` configurados exclusivamente en el servidor de Netlify).
- El archivo `.env` está ignorado por Git y nunca debe contener secretos de servidor. Consulta [Configuración de servicios](docs/services-setup.md).

### 3. Comandos de ejecución y compilación

| Objetivo | Comando | Descripción |
| --- | --- | --- |
| **Web (desarrollo)** | `npm run dev` | Inicia Vite en [localhost:5173](http://localhost:5173). |
| **Web (producción)** | `npm run build` | Compila la aplicación Web en `dist/`. |
| **Web (vista previa)** | `npm run preview` | Sirve localmente la compilación `dist/`. |
| **Desktop (desarrollo)** | `npm run desktop:dev` | Abre la ventana nativa Tauri conectada a Vite. |
| **Desktop (instaladores)** | `npm run desktop:build` | Compila el binario Rust en modo release y genera los instaladores MSI y NSIS en `src-tauri/target/release/bundle/`. |
| **Android** | `npm run build && npx cap sync android && npx cap open android` | Sincroniza la compilación Web y abre Android Studio. |

---

## Desarrollo y contribución

### Comprobaciones automatizadas

| Comando | Qué verifica |
| --- | --- |
| `npm run lint` | Reglas de ESLint en `src/` (`js` y `jsx`). |
| `npm test` | Pruebas unitarias en `tests/` con `node:test` (estadísticas, filtros, compatibilidad WebView, proxy OAuth, Material 3). |
| `npm run build` | Empaquetado de producción en `dist/`. |
| `cargo test --manifest-path src-tauri/Cargo.toml` | Pruebas unitarias del backend Rust (PKCE `S256`, callback OAuth, `state` y validación del endpoint proxy). |

El flujo [CI](.github/workflows/ci.yml) ejecuta `npm ci --legacy-peer-deps`, `npm run lint`, `npm test` y `npm run build` con **Node.js 22** en cada push y Pull Request hacia `main`.

### Despliegue Web y Netlify Function

Netlify compila `dist/`, sirve las rutas SPA mediante [`netlify.toml`](netlify.toml) y expone las funciones desde `netlify/functions/`:

1. Trabajar en una rama y abrir un Pull Request hacia `main`.
2. Verificar los checks de CI y el Deploy Preview en Netlify.
3. Configurar en Netlify (*Environment variables*, scope **Functions**) las variables `GOOGLE_DESKTOP_CLIENT_ID` y `GOOGLE_DESKTOP_CLIENT_SECRET` (marcada como secreta).
4. Fusionar los cambios aprobados en `main`.

> **Publicar la Web no genera una nueva APK ni nuevos instaladores de Windows.** Cada plataforma mantiene su flujo de empaquetado independiente.

### Estructura del proyecto

```text
EcoMap-Web/
├── .github/                  # CI y plantillas de Issues y Pull Requests
├── android/                  # Proyecto nativo Android con Capacitor 8
├── docs/                     # Guías, capturas reales y recursos visuales (assets/)
├── netlify/
│   └── functions/            # Proxy serverless seguro para Google OAuth Desktop
├── public/                   # Logotipo, favicon y plano del campus INSA
├── src/
│   ├── components/           # Mapas, reportes, bottom sheet, navegación y pie de página
│   ├── context/              # Tema claro/oscuro
│   ├── firebase/             # Autenticación, Firestore, Cloudinary y notificaciones
│   ├── hooks/                # Estado, suscripciones, GPS, viewport y cámara móvil
│   ├── pages/                # Pantallas y rutas públicas/privadas (/privacy incluida)
│   ├── platform/             # Detección de destino (Web, Capacitor, Tauri) y puente Desktop OAuth
│   ├── styles/               # Tokens Material 3 Expressive, estilos compartidos y páginas
│   └── utils/                # Categorías, privacidad de pines, filtros y estadísticas
├── src-tauri/                # Aplicación nativa Windows con Rust y Tauri 2
│   ├── capabilities/         # Permisos de mínimo privilegio (Tauri ACL)
│   ├── icons/                # Iconos nativos multiplataforma
│   └── src/                  # Comandos Rust (google_oauth.rs, lib.rs, main.rs)
├── tests/                    # Pruebas unitarias (JS + Netlify Function)
├── .env.example              # Plantilla de variables sin secretos
├── capacitor.config.json
├── netlify.toml
├── CHANGELOG.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── LICENSE
└── README.md
```

### Documentación adicional

- [Comodidad en escritorio y compatibilidad móvil](docs/desktop-update.md)
- [Estadísticas, perfil y criterios de cálculo](docs/analytics-profile-update.md)
- [Configuración de servicios y modelo de datos](docs/services-setup.md)
- [Procedencia y actualización de las capturas](docs/screenshots/README.md)
- [Historial de cambios](CHANGELOG.md)
- [Guía de contribución](CONTRIBUTING.md)
- [Código de conducta](CODE_OF_CONDUCT.md)

### Cómo contribuir

Abre un Issue en [GitHub Issues](https://github.com/Akiyama93-INF/EcoMap-Web/issues) o sigue los pasos de la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md).

---

## Créditos y licencia

Proyecto del **Instituto Nacional de Santa Ana (INSA)**, Especialidad **ITSI 2.º H**.

Mapas y datos geográficos de **OpenStreetMap** y sus colaboradores, renderizados con **Leaflet**. Las fotografías y descripciones de los reportes pertenecen a sus respectivos autores.

EcoMap es software de código abierto bajo la **Licencia MIT**. Consulta [LICENSE](LICENSE) para conocer los términos completos.

Copyright © 2026 Akiyama93-INF.
