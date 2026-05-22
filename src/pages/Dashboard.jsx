// Dashboard Page - Info Page with Voice Control
import React, { useState, useEffect } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { getFunctions, getGreeting, checkApiStatus } from "../utils/api";

// Category cards with navigation
const categories = [
    {
        icon: "Music",
        title: "Music Controls",
        description: "Play songs, control playback, browse by letter",
        features: ["Play by Name", "A-Z Browser", "Stop Music"],
        path: "/music",
        color: "#1b9df0",
        gradient: "linear-gradient(135deg, #0f7be7 0%, #20b4f2 100%)" },
    {
        icon: "System",
        title: "System Monitor",
        description: "View system info, battery, launch apps",
        features: ["System Info", "Battery Status", "App Launcher"],
        path: "/system",
        color: "#0fa67f",
        gradient: "linear-gradient(135deg, #0f8a76 0%, #1ec9a2 100%)" },
    {
        icon: "Files",
        title: "File Manager",
        description: "Create folders, search files, read documents",
        features: ["Create Folders", "Search Files", "Read PDF/Text"],
        path: "/files",
        color: "#8f71ff",
        gradient: "linear-gradient(135deg, #6a5bff 0%, #9c85ff 100%)" },
    {
        icon: "Mail",
        title: "Communication",
        description: "Send emails, web search, open WhatsApp",
        features: ["WhatsApp", "Email Sender", "Web Search"],
        path: "/communication",
        color: "#f0893e",
        gradient: "linear-gradient(135deg, #e06a2e 0%, #f0a23e 100%)" },
    {
        icon: "Timer",
        title: "Timers & Tools",
        description: "Set timers, alarms, and use calculator",
        features: ["Timers", "Alarms", "Calculator"],
        path: "/timers",
        color: "#df4b7b",
        gradient: "linear-gradient(135deg, #c7396b 0%, #ef6a8c 100%)" },
    {
        icon: "AI",
        title: "AI Assistant",
        description: "Chat with JARVIS AI for help",
        features: ["AI Chat", "Quick Commands", "Voice Responses"],
        path: "/ai-chat",
        color: "#1884ff",
        gradient: "linear-gradient(135deg, #0f74ea 0%, #33b5ff 100%)" },
    {
        icon: "Wand",
        title: "AI Automation",
        description: "App launcher, prompt generator, tool integration",
        features: ["Smart Launcher", "Prompt Gen", "Shell Automation"],
        path: "/ai-automation",
        color: "#00a8a8",
        gradient: "linear-gradient(135deg, #098c8c 0%, #1ec7c7 100%)" },
];



export default function Dashboard() {
    const { runAction, apiStatus, logs, assistantEvents = [], t } = useOutletContext();
    const navigate = useNavigate();
    const [functionCount, setFunctionCount] = useState(0);
    const [greeting, setGreeting]           = useState("");
    const [liveStatus, setLiveStatus]       = useState(null);
    const recentChat = assistantEvents
        .filter((e) => e.type === "user" || e.type === "assistant")
        .slice(-6)
        .reverse();

    useEffect(() => {
        // Fetch function count
        getFunctions()
            .then(data => setFunctionCount(data.count || 29))
            .catch(() => setFunctionCount(29));

        // Fetch greeting
        getGreeting()
            .then(g => setGreeting(g || ""))
            .catch(() => {});

        // Fetch live API status
        checkApiStatus()
            .then(s => setLiveStatus(s))
            .catch(() => {});

        // Refresh status every 30 seconds
        const id = setInterval(() => {
            checkApiStatus().then(s => setLiveStatus(s)).catch(() => {});
        }, 30000);
        return () => clearInterval(id);
    }, []);

    const handleMicClick = () => {
        const orb = document.querySelector('.voice-orb');
        if (orb) orb.click();
    };

    return (
        <div className="page dashboard-page">

            {/* Hero Section */}
            <div className="hero-section animate-entry" style={{ animationDelay: "0s" }}>
                <div className="hero-content">
                    <div className="hero-badge">
                        <Icon name="AI" size={16} />
                        AI-Powered Assistant
                    </div>
                    <h1 className="hero-title">
                        Welcome to <span className="solid-text">J.A.R.V.I.S.</span>
                    </h1>
                    <p className="hero-subtitle">
                        {greeting || "Your Personal AI Assistant for System Control, Automation & More"}
                    </p>
                    <div className="hero-stats">
                        <div className="hero-stat">
                            <span className="hero-stat-value">{functionCount}</span>
                            <span className="hero-stat-label">{t?.("dashboard.functions", "Functions") || "Functions"}</span>
                        </div>
                        <div className="hero-stat">
                            <span className={`hero-stat-value status-${liveStatus?.online ? "online" : apiStatus}`}
                                style={{ color: liveStatus?.online ? "#4ade80" : liveStatus === null ? "#f59e0b" : "#f87171" }}>
                                {liveStatus?.online ? "online" : liveStatus === null ? "checking" : "offline"}
                            </span>
                            <span className="hero-stat-label">{t?.("dashboard.apiStatus", "API Status") || "API Status"}</span>
                        </div>
                        <div className="hero-stat">
                            <span className="hero-stat-value">{categories.length}</span>
                            <span className="hero-stat-label">{t?.("dashboard.categories", "Categories") || "Categories"}</span>
                        </div>
                    </div>
                </div>
                <div className="hero-visual">
                    <button
                        className="voice-button"
                        onClick={handleMicClick}
                        title="Click to activate voice commands"
                    >
                        <Icon name="AI" size={56} />
                    </button>
                    <p className="voice-hint">
                        {t?.("dashboard.activateVoice", "Click to activate voice") || "Click to activate voice"}
                    </p>
                </div>
            </div>



            {/* Category Navigation Cards */}
            <section className="categories-section">
                <h2 className="section-title">{t?.("dashboard.exploreCategories", "Explore Categories") || "Explore Categories"}</h2>
                <p className="section-subtitle">{t?.("dashboard.exploreHint", "Click on any category or use voice commands to navigate") || "Click on any category or use voice commands to navigate"}</p>
                <div className="categories-grid">
                    {categories.map((cat, idx) => (
                        <div
                            key={cat.path}
                            className="category-card animate-entry"
                            onClick={() => navigate(cat.path)}
                            style={{ 
                                "--cat-color": cat.color, 
                                "--cat-gradient": cat.gradient,
                                animationDelay: `${0.1 * idx}s`
                            }}
                        >
                            <div className="category-header">
                                <div className="category-icon">
                                    <Icon name={cat.icon} size={32} />
                                </div>
                                <div className="category-arrow">
                                    <Icon name="ArrowRight" size={20} />
                                </div>
                            </div>
                            <h3 className="category-title">{cat.title}</h3>
                            <p className="category-desc">{cat.description}</p>
                            <div className="category-features">
                                {cat.features.map((f, i) => (
                                    <span key={i} className="category-feature-tag">{f}</span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Quick Access to Settings */}
            <section className="quick-settings-section animate-entry" style={{ animationDelay: "0.8s" }}>
                <div className="settings-banner" onClick={() => navigate("/settings")}>
                    <div className="settings-info">
                        <Icon name="Settings" size={24} />
                        <div>
                            <h3>{t?.("dashboard.settingsConfig", "Settings & Configuration") || "Settings & Configuration"}</h3>
                            <p>{t?.("dashboard.settingsConfigHint", "View API status, available functions, and system configuration") || "View API status, available functions, and system configuration"}</p>
                        </div>
                    </div>
                    <Icon name="ArrowRight" size={20} />
                </div>
            </section>

            {/* Recent Activity Preview */}
            {logs.length > 0 && (
                <section className="activity-preview animate-entry" style={{ animationDelay: "1s" }}>
                    <h2 className="section-title">{t?.("dashboard.recentActivity", "Recent Activity") || "Recent Activity"}</h2>
                    <div className="activity-list">
                        {logs.slice(0, 3).map((log) => (
                            <div key={log.id} className={`activity-item activity-${log.type}`}>
                                <span className="activity-time">{log.timestamp}</span>
                                <span className="activity-message">{log.message}</span>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Chat Preview */}
            <section className="activity-preview animate-entry" style={{ animationDelay: "1.1s" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                    <h2 className="section-title" style={{ marginBottom: 0 }}>{t?.("dashboard.recentChat", "Recent Chat") || "Recent Chat"}</h2>
                    <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate("/ai-chat")}
                        style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                        {(t?.("dashboard.openAiChat", "Open AI Chat") || "Open AI Chat")} <Icon name="ArrowRight" size={14} />
                    </button>
                </div>
                {recentChat.length === 0 ? (
                    <p className="section-subtitle" style={{ marginTop: "8px" }}>{t?.("dashboard.noChatYet", "No chat yet. Start a conversation with JARVIS.") || "No chat yet. Start a conversation with JARVIS."}</p>
                ) : (
                    <div className="activity-list" style={{ marginTop: "10px" }}>
                        {recentChat.map((item) => (
                            <div
                                key={item.id}
                                className={`activity-item activity-${item.type === "assistant" ? "success" : "info"}`}
                                style={{ alignItems: "flex-start" }}
                            >
                                <span className="activity-time">{item.at || "now"}</span>
                                <span className="activity-message">
                                    <strong style={{ textTransform: "capitalize" }}>{item.type}:</strong> {item.text || ""}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
