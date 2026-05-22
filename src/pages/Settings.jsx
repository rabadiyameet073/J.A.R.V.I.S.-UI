// Settings Page — connected to FastAPI /api/settings
import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { getFunctions, api, API_ORIGIN } from "../utils/api";

export default function Settings() {
    const { apiStatus, checkStatus, t } = useOutletContext();
    const [functions, setFunctions] = useState([]);
    const [loading, setLoading]     = useState({});
    const [settings, setSettings]   = useState(null);
    const [voices, setVoices]       = useState([]);
    const [ttsRate, setTtsRate]     = useState(175);
    const [ttsVol, setTtsVol]       = useState(1.0);
    const [wakeWord, setWakeWord]   = useState("jarvis");
    const [asrLanguage, setAsrLanguage] = useState("en-US");
    const [saveMsg, setSaveMsg]     = useState("");

    useEffect(() => {
        loadFunctions();
        loadSettings();
        loadVoices();
    }, []);

    const loadFunctions = async () => {
        setLoading(prev => ({ ...prev, functions: true }));
        const data = await getFunctions();
        setFunctions(data.functions || []);
        setLoading(prev => ({ ...prev, functions: false }));
    };

    const loadSettings = async () => {
        try {
            const data = await api.getSettings();
            if (data && data.success) {
                setSettings(data);
                setTtsRate(data.settings?.tts_rate || 175);
                setTtsVol(data.settings?.tts_volume || 1.0);
                setWakeWord(data.settings?.wake_word || "jarvis");
                const lang = data.settings?.asr_language || "en-US";
                setAsrLanguage(lang);
                try {
                    localStorage.setItem("jarvis_web_stt_lang", lang);
                } catch (_) { /* private mode */ }
            }
        } catch (e) { /* offline */ }
    };

    const loadVoices = async () => {
        try {
            const data = await api.listVoices();
            if (data && data.success) setVoices(data.voices || []);
        } catch (e) { /* no TTS */ }
    };

    const handleSaveVoice = async () => {
        setLoading(prev => ({ ...prev, save: true }));
        try {
            const result = await api.saveVoiceSettings(ttsRate, ttsVol, wakeWord, asrLanguage);
            if (result.success) {
                try {
                    localStorage.setItem("jarvis_web_stt_lang", asrLanguage);
                    localStorage.setItem("jarvis_web_wake_word", (wakeWord || "jarvis").trim().toLowerCase());
                } catch (_) { /* ignore */ }
            }
            setSaveMsg(result.success ? "Saved successfully!" : (result.message || "Could not save settings."));
            setTimeout(() => setSaveMsg(""), 3000);
        } catch (e) {
            setSaveMsg("Could not save — is backend running?");
        }
        setLoading(prev => ({ ...prev, save: false }));
    };

    const handleRefreshStatus = async () => {
        setLoading(prev => ({ ...prev, status: true }));
        if (checkStatus) await checkStatus();
        await loadSettings();
        setLoading(prev => ({ ...prev, status: false }));
    };

    const tips = [
        ["Wake word",  "Say Hey Jarvis (or Hindi/Gujarati aliases) for desktop mic; web orb uses browser STT"],
        ["Languages",  "Set speech recognition to English, Hindi, or Gujarati, save, then use the voice orb"],
        ["Music",      "Type a song name or click a letter on the Music page"],
        ["Screenshot", "Click Take Screenshot on the Files page or say take screenshot"],
        ["Timers",     "Use preset buttons or enter a custom time"],
        ["AI Chat",    "Ask anything or use quick command buttons"],
        ["Files",      "Enter a filename to search your whole system"],
        ["Email",      "Fill out the form on the Communication page"],
        ["Volume",     "Use the slider on System Monitor page"],
        ["Web",        "Say open YouTube or Google search for ... or enter a URL on the System page"],
    ];

    return (
        <div className="page settings-page">
            <div className="page-header">
                <h1><Icon name="Settings" size={28} /> {t?.("page.settings", "Settings") || "Settings"}</h1>
                <p className="subtitle">{t?.("settings.subtitle", "Configure JARVIS and view system information") || "Configure JARVIS and view system information"}</p>
            </div>

            {/* API Configuration */}
            <section className="card">
                <h2 className="card-title"><Icon name="Wifi" size={20} /> API Configuration</h2>

                <div className="setting-row">
                    <div className="setting-info">
                        <label>Backend URL</label>
                        <span className="setting-description">FastAPI server endpoint</span>
                    </div>
                    <div className="setting-value"><code>{API_ORIGIN}</code></div>
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <label>Connection Status</label>
                        <span className="setting-description">Current API connection state</span>
                    </div>
                    <div className="setting-value" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <span className={`status-badge ${apiStatus}`}>{apiStatus}</span>
                        <button className="btn btn-sm btn-secondary" onClick={handleRefreshStatus} disabled={loading.status}>
                            <Icon name="RefreshCw" size={14} />
                            {loading.status ? "Checking..." : "Refresh"}
                        </button>
                    </div>
                </div>

                {settings?.status && (
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
                        {[
                            { key: "tts_available",  label: "TTS" },
                            { key: "asr_available",  label: "Microphone" },
                            { key: "ai_available",   label: "AI / GPT" },
                        ].map(({ key, label }) => (
                            <span key={key} style={{
                                padding: "4px 10px", borderRadius: "12px", fontSize: "12px",
                                background: settings.status[key] ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                                color: settings.status[key] ? "#10b981" : "#ef4444",
                                border: `1px solid ${settings.status[key] ? "#10b981" : "#ef4444"}`,
                            }}>
                                {settings.status[key] ? "+" : "-"} {label}
                            </span>
                        ))}
                    </div>
                )}
            </section>

            {/* Voice Settings */}
            <section className="card">
                <h2 className="card-title"><Icon name="Mic" size={20} /> Voice &amp; TTS Settings</h2>

                <div className="setting-row">
                    <div className="setting-info">
                        <label>Wake Word</label>
                        <span className="setting-description">Trigger phrase to activate JARVIS</span>
                    </div>
                    <input type="text" value={wakeWord}
                        onChange={e => setWakeWord(e.target.value)}
                        style={{ padding: "6px 10px", borderRadius: "6px", background: "#1e2a3a",
                            color: "#e2e8f0", border: "1px solid #334155", width: "160px" }} />
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <label>Assistant language (voice in and voice out)</label>
                        <span className="setting-description">
                            Sets microphone recognition (desktop + browser orb), spoken replies (Windows TTS voice),
                            and AI reply language (English, Hindi, or Gujarati). Install Hindi/Gujarati voices in
                            Windows Settings if needed, then Save.
                        </span>
                    </div>
                    <select
                        value={asrLanguage}
                        onChange={(e) => setAsrLanguage(e.target.value)}
                        style={{
                            padding: "8px 12px", borderRadius: "8px", background: "#1e2a3a",
                            color: "#e2e8f0", border: "1px solid #334155", minWidth: "200px",
                        }}
                    >
                        {(settings?.settings?.asr_language_presets &&
                            Object.entries(settings.settings.asr_language_presets).map(([label, code]) => (
                                <option key={code} value={code}>{label} ({code})</option>
                            ))) || (
                            <>
                                <option value="en-US">English (US)</option>
                                <option value="hi-IN">Hindi (India)</option>
                                <option value="gu-IN">Gujarati (India)</option>
                            </>
                        )}
                    </select>
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <label>Speech Rate — {ttsRate} wpm</label>
                        <span className="setting-description">How fast JARVIS speaks (100–300)</span>
                    </div>
                    <input type="range" min={100} max={300} step={5} value={ttsRate}
                        onChange={e => setTtsRate(Number(e.target.value))}
                        style={{ width: "160px" }} />
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <label>Volume — {Math.round(ttsVol * 100)}%</label>
                        <span className="setting-description">TTS output volume</span>
                    </div>
                    <input type="range" min={0} max={1} step={0.05} value={ttsVol}
                        onChange={e => setTtsVol(Number(e.target.value))}
                        style={{ width: "160px" }} />
                </div>

                {voices.length > 0 && (
                    <div className="setting-row">
                        <div className="setting-info">
                            <label>Available Voices</label>
                            <span className="setting-description">{voices.length} voice(s) installed</span>
                        </div>
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                            {voices.slice(0, 5).map((v, i) => (
                                <div key={i}>{v.index !== undefined ? v.index : i}: {v.name}</div>
                            ))}
                        </div>
                    </div>
                )}

                <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "12px", flexWrap: "wrap" }}>
                    <button className="btn btn-primary" onClick={handleSaveVoice} disabled={loading.save}>
                        <Icon name="Settings" size={14} />
                        {loading.save ? "Saving..." : "Save Voice Settings"}
                    </button>
                    <button className="btn btn-success" onClick={async () => {
                        setLoading(prev => ({ ...prev, testVoice: true }));
                        try { await api.testVoice(); } catch (e) { /* offline */ }
                        setLoading(prev => ({ ...prev, testVoice: false }));
                    }} disabled={loading.testVoice}>
                        <Icon name="Volume" size={14} />
                        {loading.testVoice ? "Speaking..." : "Test Voice"}
                    </button>
                    {saveMsg && (
                        <span style={{
                            color: saveMsg.startsWith("Saved") ? "#10b981" : "#ef4444",
                            fontSize: "13px"
                        }}>
                            {saveMsg}
                        </span>
                    )}
                </div>
            </section>

            {/* Available Functions */}
            <section className="card">
                <div className="card-header-row">
                    <h2 className="card-title">
                        <Icon name="Zap" size={20} />
                        Available Functions ({functions.length})
                    </h2>
                    <button className="btn btn-sm btn-secondary" onClick={loadFunctions} disabled={loading.functions}>
                        <Icon name="RefreshCw" size={14} />
                        {loading.functions ? "Loading..." : "Reload"}
                    </button>
                </div>

                {loading.functions ? (
                    <p>Loading functions...</p>
                ) : functions.length > 0 ? (
                    <div className="functions-list">
                        {functions.map((fn) => (
                            <div key={fn.name || fn} className="function-item">
                                <code>{fn.name || fn}</code>
                                {fn.category && (
                                    <span style={{ marginLeft: "8px", fontSize: "11px", color: "#6366f1" }}>
                                        [{fn.category}]
                                    </span>
                                )}
                                {fn.description && (
                                    <span style={{ marginLeft: "8px", fontSize: "12px", color: "#94a3b8" }}>
                                        {fn.description}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="help-text">No functions loaded. Ensure the backend is running.</p>
                )}
            </section>

            {/* Tips */}
            <section className="card">
                <h2 className="card-title"><Icon name="Activity" size={20} /> Tips &amp; Shortcuts</h2>
                <div className="shortcuts-list">
                    {tips.map(([title, desc]) => (
                        <div key={title} className="shortcut-item">
                            <p className="shortcut-description">
                                <strong>{title}:</strong> {desc}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* About */}
            <section className="card">
                <h2 className="card-title"><Icon name="AI" size={20} /> About JARVIS</h2>
                <div className="about-info">
                    {[
                        ["Version",    "2.0.0"],
                        ["Frontend",   "React 18 + Vite 5"],
                        ["Backend",    "Python 3.12 + FastAPI"],
                        ["AI Engine",  "OpenAI GPT-3.5-turbo"],
                        ["Voice ASR",  "Google Speech Recognition"],
                        ["Voice TTS",  "pyttsx3"],
                        ["Wake Word",  wakeWord ? `Hey ${wakeWord}` : "Hey Jarvis"],
                    ].map(([label, value]) => (
                        <div key={label} className="about-row">
                            <span className="about-label">{label}</span>
                            <span className="about-value">{value}</span>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
