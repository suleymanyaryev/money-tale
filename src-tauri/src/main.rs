fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("Money Tale could not start");
}
