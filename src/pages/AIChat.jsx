// AI Chat Page — connected to FastAPI /api/ai + WebSocket /ws
import React, { useState, useRef, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { api, getGreeting, sendChatMessage } from "../utils/api";

const quickCommands = [
    { label: "What time is it?",  action: "get_date_day_info" },
    { label: "System info",       action: "get_system_info" },
    { label: "Battery status",    action: "get_battery_status" },
    { label: "Motivate me",       action: "get_motivational_quote" },
    { label: "Take screenshot",   action: "take_screenshot" },
    { label: "Check internet",    action: "check_internet_connection" },
    { label: "Today's weather",   action: "weather" },
];

// Safety: auto-clear typing indicator if no response in 20 seconds
const TYPING_TIMEOUT_MS = 20000;

export default function AIChat() {
    const { runAction, wsConnected, wsLastMessage, sendWsMessage, appendAssistantEvent, t } = useOutletContext();
    const [input, setInput]             = useState("");
    const [messages, setMessages]       = useState([]);
    const [isTyping, setIsTyping]       = useState(false);
    const messagesEndRef                = useRef(null);
    const typingTimeoutRef              = useRef(null);
    const pendingRef                    = useRef(false); // track if we're waiting on WS

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    useEffect(() => { scrollToBottom(); }, [messages, isTyping, scrollToBottom]);

    const addMessage = useCallback((role, content) => {
        setMessages(prev => [...prev, {
            role,
            content: typeof content === "string" ? content : JSON.stringify(content, null, 2),
            id: Date.now() + Math.random()
        }]);
    }, []);

    // Clear the typing timeout
    const clearTypingTimeout = useCallback(() => {
        clearTimeout(typingTimeoutRef.current);
    }, []);

    // Set typing with an auto-cancel timeout (prevents stuck indicator)
    const setTypingWithTimeout = useCallback((val) => {
        setIsTyping(val);
        if (val) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(() => {
                setIsTyping(false);
                pendingRef.current = false;
            }, TYPING_TIMEOUT_MS);
        } else {
            clearTimeout(typingTimeoutRef.current);
            pendingRef.current = false;
        }
    }, []);

    const assistantFromWs = (data) => {
        const m = data.message ?? data.response ?? data.result?.response ?? data.result?.message;
        if (m == null || m === "") return null;
        return typeof m === "string" ? m : String(m);
    };

    // Listen to global WebSocket messages — only handle chat channels
    useEffect(() => {
        if (!wsLastMessage) return;
        const data = wsLastMessage;
        const ch = data.channel;

        // Only process if we're pending a reply for the chat page
        if (!pendingRef.current && data.type !== "typing") return;

        if (data.type === "typing") {
            if (ch === "chat" || ch === "aichat") {
                setTypingWithTimeout(!!data.status);
            }
            return;
        }
        if (data.type === "error" && (ch === "chat" || ch === "aichat" || !ch)) {
            setTypingWithTimeout(false);
            addMessage("assistant", `⚠ ${data.message || "Error from server"}`);
            pendingRef.current = false;
            return;
        }
        if ((data.type === "response" || data.type === "result") &&
            (ch === "chat" || ch === "aichat" || !ch)) {
            setTypingWithTimeout(false);
            const text = assistantFromWs(data);
            if (text) addMessage("assistant", text);
            pendingRef.current = false;
        }
    }, [wsLastMessage, addMessage, setTypingWithTimeout]);

    // Greeting on mount
    useEffect(() => {
        getGreeting().then((greeting) => {
            setMessages([{
                role: "assistant",
                content: greeting || "Hello! I'm J.A.R.V.I.S., your AI assistant. How can I help you today?",
                id: 0
            }]);
        }).catch(() => {
            setMessages([{
                role: "assistant",
                content: "Hello! I'm J.A.R.V.I.S., your AI assistant. How can I help you today?",
                id: 0
            }]);
        });
        return () => clearTimeout(typingTimeoutRef.current);
    }, []);

    const handleSend = useCallback(async (overrideInput) => {
        const text = (overrideInput ?? input).trim();
        if (!text || isTyping) return;
        setInput("");
        addMessage("user", text);
        appendAssistantEvent?.({ type: "user", text });
        setTypingWithTimeout(true);

        // Try WebSocket first
        if (wsConnected) {
            pendingRef.current = true;
            sendWsMessage({ type: "chat", message: text, channel: "chat" });
            return;
        }

        // HTTP fallback: try /api/ai/chat first, then /api/chat
        try {
            const result = await api.aiChat(text);
            const responseText = result.response || result.message || result.result || "I couldn't process that.";
            setTypingWithTimeout(false);
            addMessage("assistant", responseText);
            appendAssistantEvent?.({ type: "assistant", text: typeof responseText === "string" ? responseText : String(responseText) });
        } catch {
            try {
                const result = await sendChatMessage(text);
                const responseText = result.response || result.message || result.result || "Sorry, I'm having trouble connecting.";
                setTypingWithTimeout(false);
                addMessage("assistant", responseText);
                appendAssistantEvent?.({ type: "assistant", text: typeof responseText === "string" ? responseText : String(responseText) });
            } catch {
                setTypingWithTimeout(false);
                addMessage("assistant", "⚠ Could not reach the backend. Make sure JARVIS is running.");
                appendAssistantEvent?.({ type: "assistant", text: "Could not reach the backend. Make sure JARVIS is running." });
            }
        }
    }, [input, isTyping, wsConnected, addMessage, setTypingWithTimeout, sendWsMessage, appendAssistantEvent]);

    const handleQuickCommand = useCallback(async (cmd) => {
        if (isTyping) return;
        addMessage("user", cmd.label);
        appendAssistantEvent?.({ type: "user", text: cmd.label });
        setTypingWithTimeout(true);

        if (wsConnected) {
            pendingRef.current = true;
            sendWsMessage({ type: "command", action: cmd.action, args: {}, replyChannel: "aichat", channel: "aichat" });
            return;
        }

        try {
            const result = await runAction(cmd.action, {});
            setTypingWithTimeout(false);
            const response = result.result || result.message || result.response || "Command executed.";
            addMessage("assistant", typeof response === "object" ? JSON.stringify(response, null, 2) : String(response));
            appendAssistantEvent?.({ type: "assistant", text: typeof response === "object" ? JSON.stringify(response, null, 2) : String(response) });
        } catch {
            setTypingWithTimeout(false);
            addMessage("assistant", "⚠ Command failed. Try again.");
            appendAssistantEvent?.({ type: "assistant", text: "Command failed. Try again." });
        }
    }, [isTyping, wsConnected, addMessage, setTypingWithTimeout, sendWsMessage, runAction, appendAssistantEvent]);

    const handleResetChat = useCallback(async () => {
        await api.resetChat().catch(() => {});
        clearTypingTimeout();
        setIsTyping(false);
        pendingRef.current = false;
        setMessages([{ role: "assistant", content: "Chat cleared. How can I help you?", id: Date.now() }]);
    }, [clearTypingTimeout]);

    // Expose handleSend for voice assistant injection
    useEffect(() => {
        window.__jarvisAIChatSend = handleSend;
        return () => { delete window.__jarvisAIChatSend; };
    }, [handleSend]);

    return (
        <div className="page chat-page">
            <div className="page-header">
                <h1><Icon name="AI" size={28} /> {t?.("page.aiChat", "AI Chat") || "AI Chat"}</h1>
                <p className="subtitle">
                    {t?.("aichat.subtitle", "Chat with J.A.R.V.I.S. AI Assistant") || "Chat with J.A.R.V.I.S. AI Assistant"}
                    <span
                        style={{
                            marginLeft: "10px",
                            fontSize: "12px",
                            color: wsConnected ? "#4ade80" : "#f87171"
                        }}
                    >
                        {wsConnected ? "● Live" : "○ HTTP mode"}
                    </span>
                </p>
            </div>

            <div className="chat-container">
                {/* Quick Commands */}
                <div className="quick-commands" style={{
                    display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "14px"
                }}>
                    {quickCommands.map((cmd) => (
                        <button
                            key={cmd.label}
                            className="quick-cmd-btn"
                            onClick={() => handleQuickCommand(cmd)}
                            disabled={isTyping}
                            style={{
                                fontSize: "12px", padding: "6px 13px",
                                borderRadius: "20px",
                                background: isTyping ? "rgba(99,102,241,0.07)" : "rgba(99,102,241,0.15)",
                                border: "1px solid rgba(99,102,241,0.3)",
                                color: "#a5b4fc", cursor: isTyping ? "not-allowed" : "pointer",
                                transition: "all 0.2s", opacity: isTyping ? 0.5 : 1
                            }}
                        >
                            {cmd.label}
                        </button>
                    ))}
                    <button
                        className="quick-cmd-btn"
                        onClick={handleResetChat}
                        style={{
                            marginLeft: "auto", fontSize: "12px", padding: "6px 12px",
                            borderRadius: "20px",
                            background: "rgba(239,68,68,0.1)",
                            border: "1px solid rgba(239,68,68,0.3)",
                            color: "#f87171", cursor: "pointer",
                            display: "flex", alignItems: "center", gap: "4px"
                        }}
                    >
                        <Icon name="Trash" size={13} /> Clear Chat
                    </button>
                </div>

                {/* Messages */}
                <div
                    className="messages-container"
                    style={{
                        flex: 1, overflowY: "auto", display: "flex",
                        flexDirection: "column", gap: "14px",
                        padding: "8px 4px", minHeight: "420px", maxHeight: "52vh"
                    }}
                >
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`message ${msg.role}`}
                            style={{
                                display: "flex", gap: "10px",
                                flexDirection: msg.role === "user" ? "row-reverse" : "row",
                                alignItems: "flex-start"
                            }}
                        >
                            <div
                                className="message-avatar"
                                style={{
                                    width: "34px", height: "34px", borderRadius: "50%",
                                    background: msg.role === "assistant"
                                        ? "var(--bg-input)"
                                        : "var(--bg-input)",
                                    display: "flex", alignItems: "center",
                                    justifyContent: "center", flexShrink: 0,
                                    boxShadow: msg.role === "assistant"
                                        ? "0 2px 8px rgba(99,102,241,0.4)"
                                        : "0 2px 8px rgba(6,182,212,0.4)"
                                }}
                            >
                                <Icon name={msg.role === "assistant" ? "AI" : "User"} size={16} />
                            </div>
                            <div
                                className="message-content"
                                style={{
                                    maxWidth: "78%", padding: "10px 14px", borderRadius: "14px",
                                    background: msg.role === "assistant"
                                        ? "rgba(99,102,241,0.12)" : "rgba(6,182,212,0.12)",
                                    border: `1px solid ${msg.role === "assistant"
                                        ? "rgba(99,102,241,0.2)" : "rgba(6,182,212,0.2)"}`,
                                    fontSize: "14px", lineHeight: "1.55", color: "#e2e8f0"
                                }}
                            >
                                <pre style={{
                                    margin: 0, whiteSpace: "pre-wrap",
                                    wordBreak: "break-word", fontFamily: "inherit"
                                }}>
                                    {msg.content}
                                </pre>
                            </div>
                        </div>
                    ))}

                    {isTyping && (
                        <div className="message assistant" style={{
                            display: "flex", gap: "10px", alignItems: "flex-start"
                        }}>
                            <div style={{
                                width: "34px", height: "34px", borderRadius: "50%",
                                background: "var(--bg-input)" ,
                                display: "flex", alignItems: "center",
                                justifyContent: "center", flexShrink: 0,
                                boxShadow: "0 2px 8px rgba(99,102,241,0.4)"
                            }}>
                                <Icon name="AI" size={16} />
                            </div>
                            <div style={{
                                padding: "12px 18px", borderRadius: "14px",
                                background: "rgba(99,102,241,0.12)",
                                border: "1px solid rgba(99,102,241,0.2)",
                                display: "flex", gap: "5px", alignItems: "center"
                            }}>
                                {[0, 1, 2].map(i => (
                                    <span key={i} style={{
                                        width: "8px", height: "8px", borderRadius: "50%",
                                        background: "#6366f1",
                                        animation: `typing-bounce 1.2s ease-in-out ${i * 0.2}s infinite`
                                    }} />
                                ))}
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Row */}
                <div className="chat-input-container" style={{
                    display: "flex", gap: "10px", marginTop: "14px", alignItems: "center"
                }}>
                    <input
                        type="text"
                        className="chat-input"
                        id="jarvis-chat-input"
                        placeholder="Ask JARVIS anything… (Enter to send)"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                        disabled={isTyping}
                        style={{
                            flex: 1, padding: "13px 16px", borderRadius: "14px",
                            background: "rgba(15,23,42,0.85)",
                            border: "1px solid rgba(99,102,241,0.35)",
                            color: "#e2e8f0", fontSize: "14px", outline: "none",
                            transition: "border-color 0.2s"
                        }}
                        onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.6)"}
                        onBlur={e => e.target.style.borderColor = "rgba(99,102,241,0.35)"}
                    />
                    {/* Mic button triggers the global voice orb */}
                    <button
                        className="send-btn"
                        onClick={() => {
                            const orb = document.getElementById("voice-orb-btn");
                            if (orb) orb.click();
                        }}
                        style={{
                            padding: "13px 14px", borderRadius: "12px",
                            background: "rgba(99,102,241,0.15)",
                            border: "1px solid rgba(99,102,241,0.3)",
                            cursor: "pointer", color: "#a5b4fc", flexShrink: 0,
                            transition: "all 0.2s"
                        }}
                        title="Speak to JARVIS (Space)"
                    >
                        <Icon name="Mic" size={18} />
                    </button>
                    <button
                        className="send-btn"
                        data-primary="true"
                        onClick={() => handleSend()}
                        disabled={isTyping || !input.trim()}
                        style={{
                            padding: "13px 20px", borderRadius: "12px",
                            background: "var(--bg-input)" ,
                            border: "none", cursor: "pointer", color: "#fff", flexShrink: 0,
                            opacity: isTyping || !input.trim() ? 0.5 : 1,
                            transition: "all 0.2s", fontWeight: 600, fontSize: "14px",
                            display: "flex", alignItems: "center", gap: "6px"
                        }}
                    >
                        <Icon name="Send" size={18} />
                    </button>
                </div>
            </div>

            <style>{`
                @keyframes typing-bounce {
                    0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
                    30% { transform: translateY(-7px); opacity: 1; }
                }
                .chat-input:focus { outline: none; }
                .send-btn:hover:not(:disabled) {
                    transform: scale(1.04);
                }
            `}</style>
        </div>
    );
}
