use std::collections::HashMap;
use std::io::{ErrorKind, Read, Write};
use std::net::TcpListener;
use std::time::{Duration, Instant};

use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine as _};
use rand::{rngs::OsRng, RngCore};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::Manager;
use tauri_plugin_opener::OpenerExt;
use url::Url;

const GOOGLE_AUTH_URL: &str = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL: &str = "https://oauth2.googleapis.com/token";
const OAUTH_TIMEOUT_SECS: u64 = 180;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleAuthResult {
    pub id_token: String,
}

#[derive(Debug, Deserialize)]
struct GoogleTokenResponse {
    id_token: Option<String>,
    error: Option<String>,
    error_description: Option<String>,
}

fn read_config_var(runtime_key: &str, build_value: Option<&'static str>) -> Option<String> {
    if let Ok(val) = std::env::var(runtime_key) {
        let trimmed = val.trim();
        if !trimmed.is_empty() {
            return Some(trimmed.to_string());
        }
    }
    build_value
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
}

fn random_base64url_32() -> String {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    URL_SAFE_NO_PAD.encode(bytes)
}

fn generate_pkce_pair() -> (String, String) {
    let verifier = random_base64url_32();
    let digest = Sha256::digest(verifier.as_bytes());
    let challenge = URL_SAFE_NO_PAD.encode(digest);
    (verifier, challenge)
}

fn parse_request_target(raw_request: &str) -> Option<String> {
    let first_line = raw_request.lines().next()?;
    let mut parts = first_line.split_whitespace();
    let method = parts.next()?;
    let target = parts.next()?;
    if method != "GET" {
        return None;
    }
    Some(target.to_string())
}

fn parse_callback_request(target: &str, expected_state: &str) -> Result<String, String> {
    let parsed = Url::parse(&format!("http://127.0.0.1{target}"))
        .map_err(|e| format!("Respuesta OAuth inválida: {e}"))?;

    if parsed.path() != "/callback" {
        return Err("Ruta de retorno OAuth no reconocida.".to_string());
    }

    let params: HashMap<String, String> = parsed.query_pairs().into_owned().collect();

    let state = params
        .get("state")
        .map(String::as_str)
        .unwrap_or_default();
    if state != expected_state {
        return Err("La verificación de seguridad (state) de OAuth no coincide.".to_string());
    }

    if let Some(err) = params.get("error") {
        if err == "access_denied" {
            return Err("CANCELLED".to_string());
        }
        return Err(format!("Error de autenticación con Google: {err}"));
    }

    params
        .get("code")
        .filter(|c| !c.is_empty())
        .cloned()
        .ok_or_else(|| "Google no devolvió el código de autorización.".to_string())
}

fn send_http_response(stream: &mut std::net::TcpStream, status: &str, body_html: &str) {
    let response = format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n{body_html}",
        body_html.len()
    );
    let _ = stream.write_all(response.as_bytes());
    let _ = stream.flush();
}

fn html_page(title: &str, message: &str) -> String {
    format!(
        "<!DOCTYPE html><html lang=\"es\"><head><meta charset=\"utf-8\"><title>{title}</title>\
        <style>body{{font-family:system-ui,-apple-system,sans-serif;background:#111827;color:#f9fafb;\
        display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}}\
        .card{{background:#1f2937;border:1px solid #374151;border-radius:12px;padding:28px 32px;max-width:420px;text-align:center}}\
        h1{{font-size:1.25rem;margin:0 0 10px;color:#34d399}}p{{margin:0;color:#d1d5db;line-height:1.5}}</style>\
        </head><body><div class=\"card\"><h1>{title}</h1><p>{message}</p></div></body></html>"
    )
}

fn wait_for_oauth_code(listener: TcpListener, expected_state: String) -> Result<String, String> {
    listener
        .set_nonblocking(true)
        .map_err(|e| format!("Error configurando servidor local OAuth: {e}"))?;

    let deadline = Instant::now() + Duration::from_secs(OAUTH_TIMEOUT_SECS);

    loop {
        if Instant::now() >= deadline {
            return Err("Tiempo de espera agotado al iniciar sesión con Google.".to_string());
        }

        match listener.accept() {
            Ok((mut stream, _)) => {
                let _ = stream.set_nonblocking(false);
                let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));

                let mut buf = [0u8; 8192];
                let bytes_read = stream.read(&mut buf).unwrap_or(0);
                if bytes_read == 0 {
                    continue;
                }

                let raw = String::from_utf8_lossy(&buf[..bytes_read]);
                let Some(target) = parse_request_target(&raw) else {
                    send_http_response(
                        &mut stream,
                        "400 Bad Request",
                        &html_page("Solicitud inválida", "Puedes cerrar esta pestaña."),
                    );
                    continue;
                };

                if !target.starts_with("/callback") {
                    send_http_response(
                        &mut stream,
                        "404 Not Found",
                        &html_page("No encontrado", "Recurso no disponible."),
                    );
                    continue;
                }

                match parse_callback_request(&target, &expected_state) {
                    Ok(code) => {
                        send_http_response(
                            &mut stream,
                            "200 OK",
                            &html_page(
                                "Sesión iniciada en EcoMap",
                                "Ya puedes cerrar esta pestaña y volver a la aplicación.",
                            ),
                        );
                        return Ok(code);
                    }
                    Err(err) if err == "CANCELLED" => {
                        send_http_response(
                            &mut stream,
                            "200 OK",
                            &html_page(
                                "Inicio de sesión cancelado",
                                "Cancelaste la autorización. Puedes cerrar esta pestaña.",
                            ),
                        );
                        return Err(err);
                    }
                    Err(err) => {
                        send_http_response(
                            &mut stream,
                            "400 Bad Request",
                            &html_page(
                                "No se pudo completar el acceso",
                                "Ocurrió un error al validar la respuesta. Cierra esta pestaña e intenta de nuevo.",
                            ),
                        );
                        return Err(err);
                    }
                }
            }
            Err(err) if err.kind() == ErrorKind::WouldBlock => {
                std::thread::sleep(Duration::from_millis(50));
            }
            Err(err) => {
                return Err(format!("Error escuchando callback OAuth: {err}"));
            }
        }
    }
}

#[tauri::command]
pub async fn google_oauth_sign_in(app: tauri::AppHandle) -> Result<GoogleAuthResult, String> {
    let client_id = read_config_var(
        "ECOMAP_GOOGLE_DESKTOP_CLIENT_ID",
        option_env!("ECOMAP_GOOGLE_DESKTOP_CLIENT_ID"),
    )
    .ok_or_else(|| {
        "Falta configurar ECOMAP_GOOGLE_DESKTOP_CLIENT_ID para iniciar sesión con Google en escritorio."
            .to_string()
    })?;

    // En apps de escritorio (RFC 8252 / Google "Desktop app"), el client_secret no es
    // realmente confidencial; la seguridad del flujo depende de loopback + PKCE (S256) + state.
    let client_secret = read_config_var(
        "ECOMAP_GOOGLE_DESKTOP_CLIENT_SECRET",
        option_env!("ECOMAP_GOOGLE_DESKTOP_CLIENT_SECRET"),
    );

    let listener = TcpListener::bind("127.0.0.1:0")
        .map_err(|e| format!("No se pudo abrir el puerto local OAuth: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| format!("No se pudo leer el puerto local OAuth: {e}"))?
        .port();
    let redirect_uri = format!("http://127.0.0.1:{port}/callback");

    let state = random_base64url_32();
    let (code_verifier, code_challenge) = generate_pkce_pair();

    let auth_url = Url::parse_with_params(
        GOOGLE_AUTH_URL,
        [
            ("client_id", client_id.as_str()),
            ("redirect_uri", redirect_uri.as_str()),
            ("response_type", "code"),
            ("scope", "openid email profile"),
            ("code_challenge", code_challenge.as_str()),
            ("code_challenge_method", "S256"),
            ("state", state.as_str()),
            ("prompt", "select_account"),
        ],
    )
    .map_err(|e| format!("No se pudo construir la URL de Google OAuth: {e}"))?;

    app.opener()
        .open_url(auth_url.as_str(), None::<&str>)
        .map_err(|e| format!("No se pudo abrir el navegador del sistema: {e}"))?;

    let code = tauri::async_runtime::spawn_blocking(move || wait_for_oauth_code(listener, state))
        .await
        .map_err(|e| format!("Error interno esperando respuesta de Google: {e}"))??;

    let mut form_params: Vec<(&str, &str)> = vec![
        ("code", code.as_str()),
        ("client_id", client_id.as_str()),
        ("redirect_uri", redirect_uri.as_str()),
        ("grant_type", "authorization_code"),
        ("code_verifier", code_verifier.as_str()),
    ];
    if let Some(ref secret) = client_secret {
        form_params.push(("client_secret", secret.as_str()));
    }

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| format!("Error creando cliente HTTP OAuth: {e}"))?;

    let response = client
        .post(GOOGLE_TOKEN_URL)
        .form(&form_params)
        .send()
        .await
        .map_err(|e| format!("No se pudo conectar con Google OAuth: {e}"))?;

    let status = response.status();
    let payload: GoogleTokenResponse = response
        .json()
        .await
        .map_err(|e| format!("Respuesta inválida de Google OAuth: {e}"))?;

    if !status.is_success() {
        let detail = payload
            .error_description
            .or(payload.error)
            .unwrap_or_else(|| format!("HTTP {status}"));
        return Err(format!("Google rechazó el intercambio de token: {detail}"));
    }

    let id_token = payload
        .id_token
        .filter(|t| !t.is_empty())
        .ok_or_else(|| "Google no devolvió un id_token válido.".to_string())?;

    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }

    Ok(GoogleAuthResult { id_token })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pkce_pair_uses_s256_and_url_safe_base64() {
        let (verifier, challenge) = generate_pkce_pair();
        assert_eq!(verifier.len(), 43);
        assert_eq!(challenge.len(), 43);
        assert!(!verifier.contains('='));
        assert!(!challenge.contains('='));

        let expected = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
        assert_eq!(challenge, expected);
    }

    #[test]
    fn callback_parser_accepts_valid_code_and_state() {
        let result = parse_callback_request("/callback?code=auth_code_123&state=ok_state", "ok_state");
        assert_eq!(result.unwrap(), "auth_code_123");
    }

    #[test]
    fn callback_parser_detects_user_cancellation() {
        let result = parse_callback_request("/callback?error=access_denied&state=ok_state", "ok_state");
        assert_eq!(result.unwrap_err(), "CANCELLED");
    }

    #[test]
    fn callback_parser_rejects_state_mismatch() {
        let result = parse_callback_request("/callback?code=abc&state=wrong", "expected");
        assert!(result.is_err());
        assert_ne!(result.unwrap_err(), "CANCELLED");
    }

    #[test]
    fn callback_parser_rejects_missing_code() {
        let result = parse_callback_request("/callback?state=ok_state", "ok_state");
        assert!(result.is_err());
    }
}
