use serde::Serialize;
use std::env;
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopAppInfo {
    pub app_name: String,
    pub version: String,
    pub platform: String,
    pub arch: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DataPathsInfo {
    pub sorter_dir: String,
    pub analytics_path: String,
    pub analytics_exists: bool,
}

fn resolve_sorter_dir() -> PathBuf {
    if let Ok(val) = env::var("FUNDTRACK_SORTER_DIR") {
        let trimmed = val.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed);
        }
    }
    PathBuf::from("./data/sorter")
}

#[tauri::command]
fn get_app_info() -> DesktopAppInfo {
    DesktopAppInfo {
        app_name: "FundTrack".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        platform: env::consts::OS.to_string(),
        arch: env::consts::ARCH.to_string(),
    }
}

#[tauri::command]
fn get_data_paths() -> DataPathsInfo {
    let sorter = resolve_sorter_dir();
    let analytics = sorter.join("analytics_data.json");
    DataPathsInfo {
        sorter_dir: sorter.to_string_lossy().to_string(),
        analytics_path: analytics.to_string_lossy().to_string(),
        analytics_exists: analytics.exists(),
    }
}

#[tauri::command]
fn get_local_analytics() -> Result<serde_json::Value, String> {
    let analytics_path = resolve_sorter_dir().join("analytics_data.json");
    let raw = fs::read_to_string(&analytics_path)
        .map_err(|e| format!("Unable to read {}: {}", analytics_path.display(), e))?;
    serde_json::from_str(&raw).map_err(|e| format!("Invalid analytics JSON: {}", e))
}

#[tauri::command]
fn run_readonly_sql_cli(sql: String, limit: Option<u32>) -> Result<serde_json::Value, String> {
    let trimmed = sql.trim();
    if trimmed.is_empty() {
        return Err("SQL query must not be empty".to_string());
    }
    let lim = limit.unwrap_or(50).clamp(1, 200).to_string();
    let output = Command::new("fundtrack")
        .args(["query", trimmed, "--limit", &lim, "--privacy-mode", "privacy_first"])
        .output()
        .map_err(|e| format!("Failed to invoke fundtrack CLI: {}", e))?;

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr);
        return Err(err.trim().to_string());
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    serde_json::from_str(&stdout).map_err(|e| format!("Invalid CLI JSON output: {}", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            get_data_paths,
            get_local_analytics,
            run_readonly_sql_cli
        ])
        .run(tauri::generate_context!())
        .expect("error while running FundTrack desktop application");
}
