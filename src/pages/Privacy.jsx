import React from 'react'
import { Link } from 'react-router-dom'
import { handleExternalLink } from '../platform'
import '../styles/pages/Privacy.css'

const CONTACT_EMAIL = 'ecomap.proyecto@gmail.com'

function Privacy() {
  return (
    <div className="privacy-page">
      <article className="privacy-card">
        <header className="privacy-header">
          <p className="privacy-eyebrow">EcoMap · Documentación pública</p>
          <h1>Política de privacidad</h1>
          <p className="privacy-lead">
            Esta política describe qué datos recopila y procesa la aplicación EcoMap
            en sus versiones Web, Android (Capacitor) y escritorio Windows (Tauri),
            de acuerdo con el funcionamiento actual de la plataforma.
          </p>
        </header>

        <section className="privacy-section">
          <h2>1. Responsable y contacto</h2>
          <p>
            EcoMap es una plataforma colaborativa desarrollada por estudiantes del
            Instituto Nacional de Santa Ana (INSA) para reportar y visualizar incidencias
            ambientales y daños de infraestructura en El Salvador.
          </p>
          <p>
            Para consultas sobre privacidad o solicitudes relacionadas con tus datos,
            puedes escribir al correo oficial:{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="privacy-link"
              onClick={(e) => handleExternalLink(e, `mailto:${CONTACT_EMAIL}`)}
            >
              {CONTACT_EMAIL}
            </a>.
          </p>
        </section>

        <section className="privacy-section">
          <h2>2. Registro, inicio de sesión y cuenta</h2>
          <p>
            La exploración del mapa y los reportes publicados es pública y no requiere
            cuenta. Para crear reportes, confirmarlos, comentar o gestionar un perfil,
            EcoMap utiliza <strong>Firebase Authentication</strong>:
          </p>
          <ul>
            <li>
              <strong>Correo y contraseña:</strong> se solicita tu correo electrónico,
              una contraseña (gestionada directamente por Firebase Authentication; la
              aplicación no almacena tu contraseña en su base de datos) y un nombre
              visible opcional.
            </li>
            <li>
              <strong>Inicio de sesión con Google (Google OAuth):</strong> la aplicación
              solicita acceso a los permisos básicos de identidad (<code>profile</code>,{' '}
              <code>email</code> y <code>openid</code> en escritorio) para autenticar tu
              sesión. En Windows se abre el navegador predeterminado del sistema mediante
              un flujo loopback con PKCE.
            </li>
            <li>
              <strong>Identificador de cuenta:</strong> Firebase asigna un identificador
              único (<code>uid</code>) que vincula tu cuenta con tu perfil, tus reportes,
              confirmaciones y comentarios.
            </li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2>3. Perfil de usuario y notificaciones</h2>
          <p>
            En la colección de usuarios de Cloud Firestore (<code>users</code>) se
            guardan los siguientes datos vinculados a tu cuenta:
          </p>
          <ul>
            <li>Nombre visible (editable desde tu perfil).</li>
            <li>Correo electrónico asociado a la cuenta.</li>
            <li>URL de foto de perfil (si inicias sesión con Google o subes una imagen).</li>
            <li>Fechas de creación y última actualización del perfil.</li>
            <li>
              <strong>Notificaciones en Android:</strong> si utilizas la aplicación nativa
              de Android y otorgas permiso, se guarda un token de Firebase Cloud Messaging
              (<code>fcmToken</code>) para recibir notificaciones push; dicho token se
              limpia al cerrar sesión en el dispositivo.
            </li>
            <li>
              <strong>Notificaciones en Windows:</strong> la aplicación de escritorio
              puede mostrar notificaciones locales mientras permanece abierta cuando tus
              reportes reciben confirmaciones o cambian de estado, sin registrar token FCM.
            </li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2>4. Reportes, confirmaciones y comentarios en Firestore</h2>
          <p>
            Los reportes y comentarios creados por los usuarios se almacenan en{' '}
            <strong>Cloud Firestore</strong> y se muestran públicamente en los mapas y
            listas de EcoMap:
          </p>
          <ul>
            <li>
              <strong>Reportes:</strong> identificador del autor (<code>userId</code>),
              nombre mostrado (o correo electrónico como respaldo si no hay nombre
              configurado), alcance (<code>nacional</code> o <code>insa</code>), categoría,
              subtipos seleccionados, descripción, coordenadas, enlace público de la
              fotografía (si se adjunta), estado del reporte, conteo e identificadores de
              usuarios que confirmaron el reporte, usuario que lo marcó como resuelto (si
              aplica) y marcas de tiempo.
            </li>
            <li>
              <strong>Comentarios:</strong> identificador del autor, nombre mostrado, URL
              de foto de perfil (si existe), texto del comentario y fecha de publicación.
            </li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2>5. Ubicación y coordenadas</h2>
          <p>
            La aplicación solo accede a la geolocalización del dispositivo cuando el
            usuario pulsa de forma explícita los botones de ubicación del mapa o del
            formulario de reporte. EcoMap no realiza seguimiento continuo de tu ubicación
            en segundo plano.
          </p>
          <div className="privacy-callout">
            <p>
              <strong>Almacenamiento y visualización aproximada:</strong> en el alcance
              nacional, las coordenadas originales (<code>lat</code> y <code>lng</code>)
              seleccionadas manualmente o mediante GPS se almacenan en Firestore. Aunque
              algunas categorías (como basureros clandestinos e incidentes ambientales)
              desplazan visualmente el marcador en el mapa alrededor de 300 a 400 metros
              para evitar señalar una dirección exacta a simple vista, la coordenada
              original permanece guardada en la base de datos y se utiliza para consultar
              la dirección aproximada al abrir el detalle del reporte.
            </p>
            <p>
              En el alcance INSA, los reportes se ubican mediante coordenadas internas
              sobre el plano gráfico del campus, sin coordenadas GPS reales.
            </p>
          </div>
        </section>

        <section className="privacy-section">
          <h2>6. Fotografías mediante Cloudinary</h2>
          <p>
            Al adjuntar una fotografía opcional en un reporte o cambiar tu foto de perfil,
            la imagen (JPG, PNG o WebP, hasta 5 MB) se envía directamente a{' '}
            <strong>Cloudinary</strong> mediante carga <em>unsigned</em>. Cloudinary
            devuelve una URL pública que se guarda en Firestore y permite visualizar la
            imagen dentro de la plataforma.
          </p>
          <p>
            La aplicación no elimina metadatos EXIF de las imágenes en el dispositivo
            antes de subirlas; evita incluir datos sensibles o información personal visible
            en las fotografías que adjuntes.
          </p>
        </section>

        <section className="privacy-section">
          <h2>7. Servicios externos</h2>
          <p>
            Para funcionar, EcoMap se comunica con los siguientes proveedores externos,
            sujetos a sus propias políticas de privacidad:
          </p>
          <ul>
            <li>
              <strong>Google / Firebase:</strong> autenticación de usuarios, Google OAuth,
              almacenamiento de datos en Cloud Firestore y mensajería push en Android.
            </li>
            <li>
              <strong>Cloudinary:</strong> alojamiento y entrega de fotografías subidas.
            </li>
            <li>
              <strong>OpenStreetMap y Nominatim:</strong> descarga de mapas base y
              búsqueda directa o inversa de lugares a partir de texto o coordenadas del
              reporte.
            </li>
            <li>
              <strong>WhatsApp:</strong> únicamente cuando pulsas de forma voluntaria el
              botón para compartir un reporte, abriendo un enlace externo con la categoría,
              resumen, confirmaciones y enlace de EcoMap.
            </li>
          </ul>
          <p>
            EcoMap no integra herramientas de analítica de comportamiento ni redes
            publicitarias en su código fuente.
          </p>
        </section>

        <section className="privacy-section">
          <h2>8. Almacenamiento local en el dispositivo</h2>
          <ul>
            <li>
              <strong>IndexedDB:</strong> Firebase utiliza almacenamiento local del
              navegador o WebView para mantener la sesión iniciada y guardar una caché
              local de Firestore que permite consultar reportes y encolar cambios sin
              conexión.
            </li>
            <li>
              <strong>localStorage:</strong> la aplicación guarda la preferencia de tema
              claro u oscuro y el estado de visualización del aviso inicial de bienvenida.
            </li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2>9. Control, eliminación de datos y soporte</h2>
          <ul>
            <li>
              <strong>Desde la aplicación:</strong> puedes editar tu nombre visible o
              cambiar tu foto de perfil en la sección de perfil, cerrar sesión cuando lo
              desees y eliminar tus propios comentarios desde el detalle de cada reporte.
            </li>
            <li>
              <strong>Limitaciones actuales de borrado automático:</strong> la
              aplicación no cuenta actualmente con una función automática dentro de la
              interfaz para eliminar cuentas de usuario, eliminar reportes ya publicados ni
              borrar archivos alojados en Cloudinary.
            </li>
            <li>
              <strong>Solicitudes manuales:</strong> para solicitar la eliminación de tu
              cuenta, de un reporte o de fotografías asociadas, escribe a{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="privacy-link"
                onClick={(e) => handleExternalLink(e, `mailto:${CONTACT_EMAIL}`)}
              >
                {CONTACT_EMAIL}
              </a>{' '}
              indicando el correo electrónico de tu cuenta y los datos que deseas retirar.
            </li>
          </ul>
        </section>

        <footer className="privacy-footer-actions">
          <Link to="/" className="privacy-back-btn">
            Volver al mapa
          </Link>
        </footer>
      </article>
    </div>
  )
}

export default Privacy
