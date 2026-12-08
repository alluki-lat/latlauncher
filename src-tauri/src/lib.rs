use std::sync::atomic::{AtomicU32, Ordering};
use tauri::{
    image::Image,
    webview::{NewWindowFeatures, NewWindowResponse},
    AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder,
};

static COUNTER: AtomicU32 = AtomicU32::new(0);

// Общие команды из страницы: ?closewin=1 — закрыть окно, ?togglefs=1 — полный экран.
fn nav_guard(h: &AppHandle, label: &str, u: &Url) -> bool {
    let q = u.query().unwrap_or("");
    if q.contains("closewin=1") || q.contains("togglefs=1") {
        let close = q.contains("closewin=1");
        let h2 = h.clone();
        let l2 = label.to_string();
        std::thread::spawn(move || {
            if let Some(w) = h2.get_webview_window(&l2) {
                if close {
                    let _ = w.close();
                } else {
                    let fs = w.is_fullscreen().unwrap_or(false);
                    let _ = w.set_fullscreen(!fs);
                }
            }
        });
        return false;
    }
    true
}

fn game_meta(url: &Url) -> (String, String, Option<&'static [u8]>) {
    let p = url.path();
    if p.contains("/games/medieval/") {
        ("medieval".into(), "Medieval".into(), Some(&include_bytes!("../icons/game-medieval.png")[..]))
    } else if p.contains("/games/infinite-pyramid/") {
        ("pyramid".into(), "Infinite Pyramid".into(), Some(&include_bytes!("../icons/game-pyramid.png")[..]))
    } else {
        (format!("game{}", COUNTER.fetch_add(1, Ordering::SeqCst)), "LAT Launcher".into(), None)
    }
}

// Игра открывается в своём окне со своим названием и иконкой.
fn open_game(app: AppHandle, url: Url) {
    let (label, title, icon) = game_meta(&url);
    if let Some(w) = app.get_webview_window(&label) {
        let _ = w.unminimize();
        let _ = w.set_focus();
        return;
    }
    let h = app.clone();
    let lab = label.clone();
    let built = WebviewWindowBuilder::new(&app, &label, WebviewUrl::External(url))
        .title(title)
        .inner_size(1280.0, 820.0)
        .min_inner_size(640.0, 480.0)
        .center()
        .on_navigation(move |u: &Url| nav_guard(&h, &lab, u))
        .build();
    if let Ok(w) = built {
        if let Some(bytes) = icon {
            if let Ok(img) = Image::from_bytes(bytes) {
                let _ = w.set_icon(img);
            }
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();
            let h_nav = app.handle().clone();
            let cfg = app.config().app.windows[0].clone();
            WebviewWindowBuilder::from_config(app.handle(), &cfg)?
                .on_navigation(move |u: &Url| nav_guard(&h_nav, "main", u))
                .on_new_window(move |url: Url, _f: NewWindowFeatures| {
                    let a = handle.clone();
                    std::thread::spawn(move || open_game(a, url));
                    NewWindowResponse::Deny
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("ошибка запуска LAT Launcher");
}
