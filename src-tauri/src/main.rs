use tauri::{
    Manager,
    menu::{Menu, MenuItem, MenuItemKind},
};

fn main() {
    // Scanning reaches a model on this computer directly, also when macOS has a proxy set, which
    // could answer in its place.
    // SAFETY: nothing else runs yet that could read the environment.
    unsafe { std::env::set_var("NO_PROXY", "localhost,127.0.0.1") };

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        // Keeps the right to write into the chosen backup folder after a restart. It needs the
        // file plugin before it.
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .menu(|app| {
            let menu = Menu::default(app)?;
            // The Quit of macOS ends the app before the page can write the automatic backup.
            // This one closes the window, which waits for it.
            if let Some(MenuItemKind::Submenu(app_menu)) = menu.items()?.first() {
                app_menu.remove_at(app_menu.items()?.len() - 1)?;
                app_menu.append(&MenuItem::with_id(
                    app,
                    "quit",
                    "Quit Money Tale",
                    true,
                    Some("Cmd+Q"),
                )?)?;
            }
            Ok(menu)
        })
        .on_menu_event(|app, event| {
            if event.id() == "quit"
                && let Some(window) = app.get_webview_window("main")
                && let Err(error) = window.close()
            {
                eprintln!("The window could not be closed: {error}");
            }
        })
        .run(tauri::generate_context!())
        .expect("Money Tale could not start");
}
