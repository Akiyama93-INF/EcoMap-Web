use tauri::Manager;

mod google_oauth;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Debe registrarse primero: si ya hay una instancia, enfoca su ventana.
        // Evita además conflictos de la persistencia IndexedDB de Firestore.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        // Recuerda tamaño, posición y estado maximizado de la ventana.
        .plugin(tauri_plugin_window_state::Builder::default().build())
        // Apertura segura de URLs externas / mailto en el navegador o app predeterminada.
        .plugin(tauri_plugin_opener::init())
        // Notificaciones locales de escritorio.
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![google_oauth::google_oauth_sign_in])
        .run(tauri::generate_context!())
        .expect("error al iniciar EcoMap");
}
