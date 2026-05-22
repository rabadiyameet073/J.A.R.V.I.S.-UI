import React, { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";

const PROFILE_KEY = "jarvis_user_profile_v1";
const WEB_WAKE_WORD_KEY = "jarvis_web_wake_word";

function loadProfile() {
    try {
        const raw = localStorage.getItem(PROFILE_KEY);
        if (!raw) return { name: "", title: "", email: "" };
        const parsed = JSON.parse(raw);
        return {
            name: parsed?.name || "",
            title: parsed?.title || "",
            email: parsed?.email || "",
        };
    } catch {
        return { name: "", title: "", email: "" };
    }
}

function saveProfile(profile) {
    try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
        // ignore
    }
}

function getWakeWord() {
    try {
        const v = localStorage.getItem(WEB_WAKE_WORD_KEY);
        return (v || "jarvis").trim().toLowerCase() || "jarvis";
    } catch {
        return "jarvis";
    }
}

export default function AssistantDashboard() {
    const { apiStatus, wsConnected, assistantEvents = [], t } = useOutletContext();
    const [profile, setProfile] = useState(() => (typeof window === "undefined" ? { name: "", title: "", email: "" } : loadProfile()));
    const wakeWord = useMemo(() => (typeof window === "undefined" ? "jarvis" : getWakeWord()), []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        saveProfile(profile);
    }, [profile]);

    const items = assistantEvents.slice().reverse();

    return (
        <div className="page dashboard-page">
            <div className="page-header">
                <h1><Icon name="Dashboard" size={28} /> {t?.("page.assistantDashboard", "Assistant Dashboard") || "Assistant Dashboard"}</h1>
                <p className="subtitle">{t?.("assistant.subtitle", "Your profile + JARVIS status + what you said / what JARVIS did") || "Your profile + JARVIS status + what you said / what JARVIS did"}</p>
            </div>

            <section className="card" style={{ marginBottom: "14px" }}>
                <h2 className="card-title"><Icon name="User" size={20} /> About you</h2>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Name</label>
                        <span className="setting-description">Shown on this dashboard only</span>
                    </div>
                    <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile(p => ({ ...p, name: e.target.value }))}
                        style={{ padding: "8px 12px", borderRadius: "8px", background: "#1e2a3a", color: "#e2e8f0", border: "1px solid #334155", width: "240px" }}
                    />
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Title</label>
                        <span className="setting-description">Example: Developer / Student</span>
                    </div>
                    <input
                        type="text"
                        value={profile.title}
                        onChange={(e) => setProfile(p => ({ ...p, title: e.target.value }))}
                        style={{ padding: "8px 12px", borderRadius: "8px", background: "#1e2a3a", color: "#e2e8f0", border: "1px solid #334155", width: "240px" }}
                    />
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Email</label>
                        <span className="setting-description">Optional</span>
                    </div>
                    <input
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile(p => ({ ...p, email: e.target.value }))}
                        style={{ padding: "8px 12px", borderRadius: "8px", background: "#1e2a3a", color: "#e2e8f0", border: "1px solid #334155", width: "240px" }}
                    />
                </div>
            </section>

            <section className="card" style={{ marginBottom: "14px" }}>
                <h2 className="card-title"><Icon name="AI" size={20} /> JARVIS status</h2>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <span className={`status-badge ${apiStatus}`}>API: {apiStatus}</span>
                    <span className="status-badge" style={{
                        background: wsConnected ? "rgba(16,185,129,0.1)" : "rgba(245,158,11,0.1)",
                        color: wsConnected ? "#10b981" : "#f59e0b",
                        border: `1px solid ${wsConnected ? "#10b981" : "#f59e0b"}`,
                    }}>
                        WS: {wsConnected ? "connected" : "offline"}
                    </span>
                    <span className="status-badge" style={{
                        background: "rgba(99,102,241,0.1)",
                        color: "#a5b4fc",
                        border: "1px solid rgba(99,102,241,0.4)",
                    }}>
                        Wake: hey {wakeWord}
                    </span>
                </div>
            </section>

            <section className="card">
                <h2 className="card-title"><Icon name="Activity" size={20} /> Timeline</h2>
                {items.length === 0 ? (
                    <p className="help-text">No events yet. Press Space and say “hey {wakeWord} …”.</p>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        {items.map((e) => (
                            <div key={e.id} style={{
                                display: "flex",
                                gap: "10px",
                                alignItems: "flex-start",
                                padding: "10px 12px",
                                borderRadius: "10px",
                                border: "1px solid rgba(148,163,184,0.18)",
                                background: "rgba(15,23,42,0.55)",
                            }}>
                                <div style={{ minWidth: "74px", color: "#94a3b8", fontSize: "12px" }}>{e.at}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "2px" }}>
                                        <span style={{ fontSize: "12px", color: "#a5b4fc", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                                            {e.type || "event"}
                                        </span>
                                    </div>
                                    <div style={{ color: "#e2e8f0", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                        {e.text || ""}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

