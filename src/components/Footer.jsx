import React from 'react'
import { Link } from 'react-router-dom'
import '../styles/components/Footer.css'

export function CompactFooter() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer footer--compact">
      <div className="footer-compact-inner">
        <span>&copy; {currentYear} EcoMap</span>
        <span aria-hidden="true">·</span>
        <Link to="/privacy" className="footer-compact-link">
          Política de privacidad
        </Link>
      </div>
    </footer>
  )
}

function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <h3>EcoMap</h3>
          <p>EcoMap es una plataforma colaborativa que permite reportar, confirmar y visualizar incidencias ambientales en El Salvador. Desarrollada por estudiantes del Instituto Nacional de Santa Ana (INSA) para impulsar la participación ciudadana en la protección del medio ambiente.
          </p>
        </div>

        <div className="footer-section">
          <h4>Contactanos</h4>
          <ul>
            <li>
¿Tienes dudas, sugerencias o encontraste un problema en EcoMap?
Estamos disponibles para ayudarte.

<a href="mailto:ecomap.proyecto@gmail.com" className="contact-email">
    
<br></br>ecomap.proyecto@gmail.com
</a>
          </li>
          <li>
            <Link to="/privacy" className="contact-email">
              Política de privacidad
            </Link>
          </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {currentYear} EcoMap. Todos los derechos reservados.</p>
      </div>
    </footer>
  )
}

export default Footer
