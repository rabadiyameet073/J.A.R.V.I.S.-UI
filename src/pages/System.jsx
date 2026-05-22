// System Page — connected to FastAPI /api/system
import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { api } from "../utils/api";

const PROJECT_SCREENSHOT_DIR = "D:\\J.A.R.V.I.S.-Ai-Assistant-main\\Dominor.py";

const appShortcuts = [
    { name: "Chrome",     color: "#4285F4" },
    { name: "Notepad",    color: "#FFE66D" },
    { name: "Calculator", color: "#00BCB4" },
    { name: "Spotify",    color: "#1DB954" },
    { name: "VS Code",    color: "#007ACC" },
    { name: "Terminal",   color: "#F0C14B" },
    { name: "Word",       color: "#2B579A" },
    { name: "Excel",      color: "#217346" },
];

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "http://localhost:8000";

const powerActions = [
    { action: "shutdown", label: "Shutdown",  icon: "Power",   color: "#ef4444", danger: true },
    { action: "restart",  label: "Restart",   icon: "Restart", color: "#f59e0b", danger: true },
    { action: "sleep",    label: "Sleep",     icon: "Sleep",   color: "#8b5cf6", danger: false },
    { action: "lock",     label: "Lock PC",   icon: "Lock",    color: "#3b82f6", danger: false },
    { action: "logout",   label: "Log Out",   icon: "User",    color: "#94a3b8", danger: true },
];

export default function System() {
    const { t } = useOutletContext();
    const [loading, setLoading]       = useState({});
    const [appName, setAppName]       = useState("");
    const [websiteUrl, setWebsiteUrl] = useState("");
    const [sysInfo, setSysInfo]       = useState(null);
    const [networkInfo, setNetworkInfo] = useState(null);
    const [results, setResults]       = useState({});
    const [volumeLevel, setVolumeLevel] = useState(50);
    const [powerConfirm, setPowerConfirm] = useState(null);
    const [screenshotCountdown, setScreenshotCountdown] = useState(0);
    const [screenshotPath, setScreenshotPath] = useState("");
    const [screenshotInfoVisible, setScreenshotInfoVisible] = useState(false);

    // Auto-fetch system info on mount
    useEffect(() => {
        (async () => {
            const res = await api.systemInfo().catch(() => null);
            if (res) setSysInfo(res.data || res);
        })();
    }, []);

    const handleRefreshSysInfo = async () => {
        setLoading(prev => ({ ...prev, sysInfo: true }));
        const res = await api.systemInfo().catch(() => null);
        setLoading(prev => ({ ...prev, sysInfo: false }));
        if (res) setSysInfo(res.data || res);
    };

    const handleNetwork = async () => {
        setLoading(prev => ({ ...prev, network: true }));
        const info = await api.network().catch(() => null);
        setLoading(prev => ({ ...prev, network: false }));
        if (info) setNetworkInfo(info);
    };

    const handleOpenApp = async (name) => {
        const key = `app_${name}`;
        setLoading(prev => ({ ...prev, [key]: true }));
        const result = await api.openApp(name.toLowerCase());
        setLoading(prev => ({ ...prev, [key]: false }));
        setResults(prev => ({
            ...prev,
            app: result.success ? `✓ ${name} opened` : (result.message || `Failed to open ${name}`)
        }));
    };

    const handleOpenCustomApp = async () => {
        if (!appName.trim()) return;
        setLoading(prev => ({ ...prev, customApp: true }));
        const result = await api.openApp(appName.toLowerCase());
        setLoading(prev => ({ ...prev, customApp: false }));
        if (result.success) {
            setResults(prev => ({ ...prev, app: `✓ ${appName} opened` }));
            setAppName("");
        } else {
            setResults(prev => ({ ...prev, app: result.message || `Failed to open ${appName}` }));
        }
    };

    const handleOpenWebsite = async () => {
        if (!websiteUrl.trim()) return;
        setLoading(prev => ({ ...prev, website: true }));
        const result = await api.openWebsite(websiteUrl);
        setLoading(prev => ({ ...prev, website: false }));
        setResults(prev => ({
            ...prev,
            website: result.success ? `✓ Opened: ${websiteUrl}` : (result.message || "Failed to open website")
        }));
        if (result.success) setWebsiteUrl("");
    };

    const handleVolume = async (action) => {
        setLoading(prev => ({ ...prev, [`vol_${action}`]: true }));
        const result = await api.volumeControl(action, action === "set" ? volumeLevel : undefined);
        setLoading(prev => ({ ...prev, [`vol_${action}`]: false }));
        setResults(prev => ({
            ...prev,
            volume: result.success ? (result.message || `Volume ${action}`) : (result.message || "Volume control failed")
        }));
    };

    const handleScreenshot = async () => {
        setScreenshotCountdown(2);
        await new Promise((r) => setTimeout(r, 1000));
        setScreenshotCountdown(1);
        await new Promise((r) => setTimeout(r, 1000));
        setScreenshotCountdown(0);

        setLoading(prev => ({ ...prev, screenshot: true }));
        const result = await api.screenshot();
        setLoading(prev => ({ ...prev, screenshot: false }));
        setScreenshotInfoVisible(true);
        setScreenshotPath(result?.path || result?.file || "");
        setResults(prev => ({
            ...prev,
            screenshot: result.success ? (result.message || "Screenshot saved!") : (result.message || "Screenshot failed")
        }));
    };

    const handlePowerAction = async (action) => {
        if (!powerConfirm || powerConfirm !== action) {
            setPowerConfirm(action);
            setTimeout(() => setPowerConfirm(null), 5000);
            return;
        }
        setPowerConfirm(null);
        setLoading(prev => ({ ...prev, [`power_${action}`]: true }));
        try {
            const res = await fetch(`${API_ORIGIN}/api/system/power`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action, delay: 0 }),
            });
            const data = await res.json();
            setResults(prev => ({
                ...prev,
                power: data.message || `${action} initiated`
            }));
        } catch (e) {
            setResults(prev => ({ ...prev, power: `Error: ${e.message}` }));
        }
        setLoading(prev => ({ ...prev, [`power_${action}`]: false }));
    };

    const clearResults = () => setResults({});

    const InfoRow = ({ label, value }) => value !== undefined && value !== null ? (
        <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0",
            borderBottom: "1px solid rgba(148,163,184,0.1)", fontSize: "13px" }}>
            <span style={{ color: "var(--text-secondary)" }}>{label}</span>
            <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{String(value)}</span>
        </div>
    ) : null;

    return (
        <div className="page system-page">
            <div className="page-header">
                <h1><Icon name="System" size={28} /> {t?.("page.system", "System Monitor") || "System Monitor"}</h1>
                <p className="subtitle">{t?.("system.subtitle", "View system info, control volume, launch apps") || "View system info, control volume, launch apps"}</p>
            </div>

            {/* System Info Card */}
            <section className="card">
                <div className="card-header-row">
                    <h2 className="card-title"><Icon name="Cpu" size={20} /> System Information</h2>
                    <button className="btn btn-sm btn-secondary" onClick={handleRefreshSysInfo} disabled={loading.sysInfo}>
                        {loading.sysInfo ? "..." : "Refresh"}
                    </button>
                </div>
                {sysInfo ? (
                    <div style={{ marginTop: "8px" }}>
                        <InfoRow label="Platform"    value={sysInfo.platform} />
                        <InfoRow label="CPU"         value={sysInfo.cpu_name || sysInfo.cpu_model} />
                        <InfoRow label="CPU Usage"   value={sysInfo.cpu_percent !== undefined ? `${sysInfo.cpu_percent}%` : undefined} />
                        <InfoRow label="RAM"         value={sysInfo.ram_total} />
                        <InfoRow label="RAM Used"    value={sysInfo.ram_percent !== undefined ? `${sysInfo.ram_percent}%` : undefined} />
                        <InfoRow label="Battery"     value={sysInfo.battery_percent !== undefined ? `${sysInfo.battery_percent}%` : undefined} />
                        <InfoRow label="Disk"        value={sysInfo.disk_total} />
                        <InfoRow label="Disk Used"   value={sysInfo.disk_percent !== undefined ? `${sysInfo.disk_percent}%` : undefined} />
                        <InfoRow label="IP"          value={sysInfo.ip_address} />
                        <InfoRow label="Hostname"    value={sysInfo.hostname} />
                    </div>
                ) : (
                    <p style={{ color: "#64748b", padding: "8px 0" }}>Loading system info...</p>
                )}
            </section>

            {/* Volume Controls */}
            <section className="card">
                <h2 className="card-title"><Icon name="Zap" size={20} /> Volume Control</h2>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                    <label style={{ fontSize: "13px", color: "#94a3b8", minWidth: "80px" }}>Level: {volumeLevel}%</label>
                    <input type="range" min="0" max="100" value={volumeLevel}
                        onChange={(e) => setVolumeLevel(Number(e.target.value))}
                        style={{ flex: 1 }} />
                </div>
                <div className="button-group">
                    <button className="btn btn-primary" onClick={() => handleVolume("set")} disabled={loading.vol_set}>
                        Set Volume
                    </button>
                    <button className="btn btn-secondary" onClick={() => handleVolume("up")} disabled={loading.vol_up}>
                        Vol Up
                    </button>
                    <button className="btn btn-secondary" onClick={() => handleVolume("down")} disabled={loading.vol_down}>
                        Vol Down
                    </button>
                    <button className="btn btn-danger" onClick={() => handleVolume("mute")} disabled={loading.vol_mute}>
                        Mute
                    </button>
                </div>
            </section>

            {/* Quick Tools */}
            <section className="card">
                <h2 className="card-title"><Icon name="Zap" size={20} /> Quick Tools</h2>
                <div className="quick-actions-grid">
                    <button className={`quick-action-btn ${loading.screenshot ? "loading" : ""}`}
                        onClick={handleScreenshot} disabled={loading.screenshot}
                        style={{ "--action-color": "#10b981" }}>
                        <div className="action-icon"><Icon name="Screenshot" size={24} /></div>
                        <span className="action-label">
                            {loading.screenshot
                                ? "Capturing..."
                                : screenshotCountdown > 0
                                    ? `Capturing in ${screenshotCountdown}s...`
                                    : "Screenshot"}
                        </span>
                    </button>
                    <button className={`quick-action-btn ${loading.network ? "loading" : ""}`}
                        onClick={handleNetwork} disabled={loading.network}
                        style={{ "--action-color": "#06b6d4" }}>
                        <div className="action-icon"><Icon name="Wifi" size={24} /></div>
                        <span className="action-label">{loading.network ? "Checking..." : "Network Info"}</span>
                    </button>
                </div>
                {screenshotInfoVisible && (
                    <div style={{
                        marginTop: "12px",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        background: "var(--bg-input)",
                        border: "1px solid var(--border)",
                    }}>
                        <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: "6px" }}>
                            Screenshot location
                        </div>
                        <div style={{ fontSize: "12px", color: "var(--text-primary)", wordBreak: "break-all", marginBottom: "8px" }}>
                            {screenshotPath || PROJECT_SCREENSHOT_DIR}
                        </div>
                        <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                                const folder = screenshotPath
                                    ? screenshotPath.replace(/[\\/][^\\/]+$/, "")
                                    : PROJECT_SCREENSHOT_DIR;
                                void api.openFolder(folder);
                            }}
                        >
                            Open Folder
                        </button>
                    </div>
                )}
            </section>

            {/* Network Info */}
            {networkInfo && (
                <section className="card">
                    <h2 className="card-title"><Icon name="Globe" size={20} /> Network</h2>
                    <InfoRow label="Local IP"    value={networkInfo.local_ip} />
                    <InfoRow label="Public IP"   value={networkInfo.public_ip} />
                    <InfoRow label="Internet"    value={networkInfo.internet_connected ? "Connected ✓" : "Disconnected ✗"} />
                    <InfoRow label="Hostname"    value={networkInfo.hostname} />
                </section>
            )}

            {/* Open Application */}
            <section className="card">
                <h2 className="card-title"><Icon name="Folder" size={20} /> Open Application</h2>
                <div className="input-group">
                    <input type="text" className="form-input"
                        placeholder="Enter app name (e.g., chrome, spotify, calculator)"
                        value={appName}
                        onChange={(e) => setAppName(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && handleOpenCustomApp()} />
                    <button className="btn btn-primary" onClick={handleOpenCustomApp}
                        disabled={loading.customApp || !appName.trim()}>
                        <Icon name="Play" size={16} />
                        {loading.customApp ? "Opening..." : "Open"}
                    </button>
                </div>
                <div className="app-shortcuts" style={{ marginTop: "12px" }}>
                    {appShortcuts.map((app) => (
                        <button key={app.name}
                            className={`app-chip ${loading[`app_${app.name}`] ? "loading" : ""}`}
                            onClick={() => handleOpenApp(app.name)}
                            disabled={loading[`app_${app.name}`]}
                            style={{ "--chip-color": app.color }}>
                            {app.name}
                        </button>
                    ))}
                </div>
            </section>

            {/* Open Website */}
            <section className="card">
                <h2 className="card-title"><Icon name="Globe" size={20} /> Open Website</h2>
                <div className="input-group">
                    <input type="text" className="form-input"
                        placeholder="e.g., youtube.com, google.com"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && handleOpenWebsite()} />
                    <button className="btn btn-primary" onClick={handleOpenWebsite}
                        disabled={loading.website || !websiteUrl.trim()}>
                        <Icon name="Globe" size={16} />
                        {loading.website ? "Opening..." : "Open"}
                    </button>
                </div>
            </section>

            {/* Power Controls */}
            <section className="card">
                <h2 className="card-title"><Icon name="Power" size={20} /> Power Controls</h2>
                <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "12px" }}>
                    Click once to confirm, click again to execute.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    {powerActions.map((pa) => {
                        const isConfirming = powerConfirm === pa.action;
                        return (
                            <button
                                key={pa.action}
                                onClick={() => handlePowerAction(pa.action)}
                                disabled={loading[`power_${pa.action}`]}
                                style={{
                                    padding: "10px 18px", borderRadius: "10px", border: "none",
                                    cursor: "pointer", display: "flex", alignItems: "center", gap: "8px",
                                    fontSize: "13px", fontWeight: 600, transition: "all 0.2s",
                                    background: isConfirming ? `${pa.color}33` : "rgba(255,255,255,0.05)",
                                    color: pa.color,
                                    boxShadow: isConfirming ? `0 0 0 2px ${pa.color}` : "none",
                                }}
                            >
                                <Icon name={pa.icon} size={16} />
                                {loading[`power_${pa.action}`] ? "Executing..." : isConfirming ? `Confirm ${pa.label}?` : pa.label}
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Results */}
            {Object.keys(results).length > 0 && (
                <section className="card">
                    <div className="card-header-row">
                        <h2 className="card-title"><Icon name="Activity" size={20} /> Results</h2>
                        <button className="btn btn-sm btn-secondary" onClick={clearResults}>Clear</button>
                    </div>
                    <div className="results-display">
                        {Object.entries(results).map(([key, value]) => (
                            <div key={key} className="result-item">
                                <strong>{key}:</strong>
                                <pre>{typeof value === "object" ? JSON.stringify(value, null, 2) : String(value)}</pre>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
