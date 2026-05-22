// Main Layout wrapper component
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import VoiceAssistant from "../UI/VoiceAssistant";
import { useLogger } from "../../hooks/useLogger";
import { useApi } from "../../hooks/useApi";
import { useTheme } from "../../hooks/useTheme";
import { Icon } from "../Icons/Icons";
import { createWebSocket } from "../../utils/api";
import { getStoredUiLanguage, storeUiLanguage, translate } from "../../i18n/uiLanguage";

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(() => {
        if (typeof window === "undefined") return false;
        return window.innerWidth > 768;
    });
    const [logOpen, setLogOpen] = useState(false);
    const mainContentRef = useRef(null);
    const jarvisBgRef = useRef(null);
    const logger = useLogger();
    const { logs, append, clear, getLogText } = logger;
    const { apiStatus, checkStatus, runAction, loading } = useApi(logger);
    const { theme, toggleTheme } = useTheme();
    const [uiLanguage, setUiLanguage] = useState(() => getStoredUiLanguage());
    const t = useCallback((key, fallback = "") => translate(uiLanguage, key, fallback), [uiLanguage]);
    const toggleSidebar = useCallback(() => {
        setSidebarOpen(prev => !prev);
    }, []);

    // Assistant timeline events (for the new dashboard)
    const [assistantEvents, setAssistantEvents] = useState([]);
    const appendAssistantEvent = useCallback((evt) => {
        const ts = new Date();
        const item = {
            id: `${ts.getTime()}-${Math.random().toString(16).slice(2)}`,
            at: ts.toLocaleTimeString(),
            ...evt,
        };
        setAssistantEvents(prev => [...prev.slice(-99), item]);
    }, []);

    // Global WebSocket State
    const [wsConnected, setWsConnected] = useState(false);
    const [wsLastMessage, setWsLastMessage] = useState(null);
    const wsRef = useRef(null);
    const wsRetryRef = useRef(null);

    const connectWS = useCallback(() => {
        const ws = createWebSocket({
            onOpen: () => {
                setWsConnected(true);
                clearTimeout(wsRetryRef.current);
                append("WebSocket connected securely", "success");
                appendAssistantEvent({ type: "system", text: "WebSocket connected" });
            },
            onClose: () => {
                setWsConnected(false);
                wsRetryRef.current = setTimeout(connectWS, 5000);
                appendAssistantEvent({ type: "system", text: "WebSocket disconnected" });
            },
            onError: () => setWsConnected(false),
            onMessage: (data) => {
                setWsLastMessage(data);
                // Also append to global logger if helpful
                if (data.type === "response" || data.type === "result") {
                    const msg = data.message || data.result?.response || "Task complete.";
                    append(`JARVIS: ${msg}`, "success");
                    appendAssistantEvent({ type: "assistant", text: typeof msg === "string" ? msg : String(msg) });
                } else if (data.type === "error") {
                    append(`JARVIS Error: ${data.message}`, "error");
                    appendAssistantEvent({ type: "error", text: data.message || "Error" });
                } else if (data.type === "pipeline_event") {
                    appendAssistantEvent({ type: "pipeline_event", text: `[${data.stage || data.event}] ${data.message || ""}` });
                }
            }
        });
        wsRef.current = ws;
    }, [append, appendAssistantEvent]);

    useEffect(() => {
        connectWS();
        return () => {
            clearTimeout(wsRetryRef.current);
            wsRef.current?.close();
        };
    }, [connectWS]);

    const sendWsMessage = useCallback((msg) => {
        if (wsRef.current && wsConnected) {
            // wsRef.current.send() auto-serializes objects via JSON.stringify
            wsRef.current.send(msg);
        }
    }, [wsConnected]);

    // Check API status on mount
    useEffect(() => {
        checkStatus();
    }, []);

    useEffect(() => {
        storeUiLanguage(uiLanguage);
        const sttByUi = { en: "en-US", hi: "hi-IN", gu: "gu-IN" };
        try {
            localStorage.setItem("jarvis_web_stt_lang", sttByUi[uiLanguage] || "en-US");
        } catch (_) {}
    }, [uiLanguage]);

    // Keep sidebar state aligned with viewport changes.
    useEffect(() => {
        const onResize = () => {
            if (window.innerWidth > 768) {
                setSidebarOpen(true);
            }
        };
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    // Make HUD background react to page scrolling for a cinematic parallax effect.
    useEffect(() => {
        const scroller = mainContentRef.current;
        const bg = jarvisBgRef.current;
        if (!scroller || !bg) return;

        let raf = null;
        const updateParallax = () => {
            raf = null;
            const y = scroller.scrollTop || 0;
            bg.style.setProperty("--jarvis-scroll", `${Math.round(y * 0.35)}px`);
        };

        const onScroll = () => {
            if (raf != null) return;
            raf = requestAnimationFrame(updateParallax);
        };

        updateParallax();
        scroller.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            scroller.removeEventListener("scroll", onScroll);
            if (raf != null) cancelAnimationFrame(raf);
        };
    }, []);

    // Context to pass to pages
    const pageContext = {
        logs,
        append,
        clear,
        runAction,
        loading,
        apiStatus,
        checkStatus,
        wsConnected,
        wsLastMessage,
        sendWsMessage,
        assistantEvents,
        appendAssistantEvent,
        uiLanguage,
        setUiLanguage,
        t,
    };

    return (
        <div className="app-layout" data-theme={theme}>
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                t={t}
            />

            <div className="main-wrapper">
                <div className="jarvis-bg" aria-hidden="true" ref={jarvisBgRef}>
                    <div className="jarvis-grid" />
                    <div className="jarvis-core" />
                    <div className="jarvis-orbit jarvis-orbit-a" />
                    <div className="jarvis-orbit jarvis-orbit-b" />
                    <div className="jarvis-orbit jarvis-orbit-c" />
                    <div className="jarvis-scan" />
                    <span className="jarvis-node jarvis-node-1" />
                    <span className="jarvis-node jarvis-node-2" />
                    <span className="jarvis-node jarvis-node-3" />
                    <span className="jarvis-node jarvis-node-4" />
                </div>

                <Header
                    apiStatus={apiStatus}
                    onRefreshStatus={checkStatus}
                    theme={theme}
                    onToggleTheme={toggleTheme}
                    onToggleSidebar={toggleSidebar}
                    sidebarOpen={sidebarOpen}
                    uiLanguage={uiLanguage}
                    onChangeUiLanguage={setUiLanguage}
                    t={t}
                />

                <main className="main-content" ref={mainContentRef}>
                    <Outlet context={pageContext} />
                </main>

                <VoiceAssistant 
                    wsConnected={wsConnected} 
                    wsLastMessage={wsLastMessage} 
                    sendWsMessage={sendWsMessage} 
                    onAssistantEvent={appendAssistantEvent}
                />

                {/* Activity Log Panel */}
                <div className={`log-panel ${logOpen ? "open" : ""}`}>
                    <button
                        className="log-toggle"
                        onClick={() => setLogOpen(!logOpen)}
                    >
                        <Icon name="Activity" size={16} />
                        <span>Activity Log ({logs.length})</span>
                        <Icon name={logOpen ? "ChevronDown" : "ChevronRight"} size={16} />
                    </button>

                    {logOpen && (
                        <div className="log-content">
                            <div className="log-actions">
                                <button className="btn btn-sm btn-secondary" onClick={clear}>
                                    <Icon name="Trash" size={14} />
                                    {t("common.clear", "Clear")}
                                </button>
                                <a
                                    className="btn btn-sm btn-secondary"
                                    href={`data:text/plain;charset=utf-8,${encodeURIComponent(getLogText())}`}
                                    download={`jarvis-log-${new Date().toISOString().slice(0, 10)}.txt`}
                                >
                                    <Icon name="Download" size={14} />
                                    {t("common.download", "Download")}
                                </a>
                            </div>
                            <div className="log-entries">
                                {logs.length === 0 ? (
                                    <div className="log-empty">{t("common.noActivity", "No activity yet...")}</div>
                                ) : (
                                    logs.map((log) => (
                                        <div key={log.id} className={`log-entry log-${log.type}`}>
                                            <span className="log-time">{log.timestamp}</span>
                                            <span className="log-message">{log.message}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
