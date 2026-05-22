// filepath: jarvis-web-ui/src/pages/AIAutomation.jsx
// AI Automation Page — Smart App Launcher + Prompt Generator + Tool Integration
import React, { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { api } from "../utils/api";

// ── Helpers ────────────────────────────────────────────────────────────────
const fmt = (v) => (v !== undefined && v !== null ? String(v) : "—");

function StatusBadge({ ok }) {
    return (
        <span className={`status-badge ${ok ? "status-online" : "status-offline"}`}>
            {ok ? "✓ Success" : "✗ Failed"}
        </span>
    );
}

function CopyButton({ text }) {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };
    return (
        <button className="btn btn-xs btn-secondary" onClick={handleCopy} title="Copy">
            <Icon name="Clipboard" size={13} />
            {copied ? " Copied!" : " Copy"}
        </button>
    );
}

// ═══════════════════════════════════════════════════════════════════════════
// FEATURE 1 — Smart Dynamic App Launcher
// ═══════════════════════════════════════════════════════════════════════════
function AppLauncherPanel() {
    const [query, setQuery]           = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [history, setHistory]       = useState([]);
    const [result, setResult]         = useState(null);
    const [loading, setLoading]       = useState(false);
    const [sugLoading, setSugLoading] = useState(false);

    // Load history on mount
    useEffect(() => {
        api.launchHistory(8)
            .then((d) => setHistory(d.history || []))
            .catch(() => {});
    }, [result]); // refresh after each launch

    // Debounced suggestions
    useEffect(() => {
        if (!query.trim()) { setSuggestions([]); return; }
        setSugLoading(true);
        const t = setTimeout(() => {
            api.appSuggestions(query, 8)
                .then((d) => setSuggestions(d.suggestions || []))
                .catch(() => {})
                .finally(() => setSugLoading(false));
        }, 280);
        return () => clearTimeout(t);
    }, [query]);

    const handleLaunch = async (name) => {
        const appToLaunch = name || query;
        if (!appToLaunch.trim()) return;
        setLoading(true);
        setResult(null);
        try {
            const data = await api.launchApp(appToLaunch);
            setResult(data);
        } catch (e) {
            setResult({ success: false, message: e.message });
        } finally {
            setLoading(false);
            setSuggestions([]);
        }
    };

    return (
        <div className="auto-panel">
            <div className="panel-header">
                <Icon name="Rocket" size={22} />
                <div>
                    <h3>Smart App Launcher</h3>
                    <p className="panel-subtitle">Type any app name — JARVIS finds and launches it</p>
                </div>
            </div>

            {/* Search bar */}
            <div className="auto-input-group">
                <input
                    className="auto-input"
                    placeholder="e.g. vscode, spotify, terminal, chrome…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleLaunch()}
                />
                <button
                    className="btn btn-primary"
                    onClick={() => handleLaunch()}
                    disabled={loading || !query.trim()}
                >
                    {loading
                        ? <><Icon name="Refresh" size={15} className="spin" /> Launching…</>
                        : <><Icon name="Rocket" size={15} /> Launch</>
                    }
                </button>
            </div>

            {/* Suggestions dropdown */}
            {suggestions.length > 0 && (
                <div className="auto-suggestions">
                    {sugLoading && <div className="auto-sug-loading">Searching…</div>}
                    {suggestions.map((s) => (
                        <button
                            key={s.value}
                            className="auto-sug-item"
                            onClick={() => { setQuery(s.label); handleLaunch(s.value); }}
                        >
                            <Icon name="Rocket" size={14} />
                            <span className="sug-label">{s.label}</span>
                            <span className="sug-value">{s.value}</span>
                        </button>
                    ))}
                </div>
            )}

            {/* Result */}
            {result && (
                <div className={`auto-result ${result.success ? "result-success" : "result-error"}`}>
                    <StatusBadge ok={result.success} />
                    <span className="result-msg">{result.message}</span>
                    {result.app && <code className="result-app">{result.app}</code>}
                </div>
            )}

            {/* Launch history */}
            {history.length > 0 && (
                <div className="auto-history">
                    <h4 className="auto-history-title">
                        <Icon name="Calendar" size={14} /> Recent Launches
                    </h4>
                    <div className="auto-history-grid">
                        {history.map((h) => (
                            <button
                                key={h.app}
                                className="auto-history-chip"
                                onClick={() => handleLaunch(h.app)}
                                title={`Launched ${h.count}×`}
                            >
                                <Icon name="Rocket" size={12} />
                                {h.app}
                                <span className="chip-count">{h.count}×</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════════════════
// FEATURE 2 — AI Prompt Generator
// ═══════════════════════════════════════════════════════════════════════════
function PromptGeneratorPanel() {
    const [mode, setMode]             = useState("quick"); // "quick" | "template"
    const [description, setDesc]     = useState("");
    const [categories, setCategories] = useState([]);
    const [selCategory, setSelCat]   = useState("");
    const [templates, setTemplates]  = useState([]);
    const [selTemplate, setSelTmpl]  = useState("");
    const [templateDef, setTmplDef]  = useState(null);
    const [variables, setVariables]  = useState({});
    const [enhanceAi, setEnhanceAi]  = useState(false);
    const [result, setResult]        = useState(null);
    const [loading, setLoading]      = useState(false);

    // Load categories once
    useEffect(() => {
        api.promptCategories()
            .then((d) => {
                setCategories(d.categories || []);
                if (d.categories?.length) setSelCat(d.categories[0]);
            })
            .catch(() => {});
    }, []);

    // Load templates when category changes
    useEffect(() => {
        if (!selCategory) return;
        api.promptTemplates(selCategory)
            .then((d) => {
                setTemplates(d.templates || []);
                setSelTmpl(d.templates?.[0] || "");
            })
            .catch(() => {});
    }, [selCategory]);

    // Load template definition
    useEffect(() => {
        if (!selCategory || !selTemplate) return;
        api.getPromptTemplate(selCategory, selTemplate)
            .then((d) => {
                setTmplDef(d);
                const initVars = {};
                (d.variables || []).forEach((v) => { initVars[v] = ""; });
                setVariables(initVars);
            })
            .catch(() => {});
    }, [selCategory, selTemplate]);

    const handleQuickGenerate = async () => {
        if (!description.trim()) return;
        setLoading(true);
        setResult(null);
        try {
            const data = await api.quickPrompt(description);
            setResult(data);
        } catch (e) {
            setResult({ success: false, message: e.message });
        } finally {
            setLoading(false);
        }
    };

    const handleTemplateGenerate = async () => {
        if (!selCategory || !selTemplate) return;
        setLoading(true);
        setResult(null);
        try {
            const data = await api.generatePrompt(selCategory, selTemplate, variables, enhanceAi);
            setResult(data);
        } catch (e) {
            setResult({ success: false, message: e.message });
        } finally {
            setLoading(false);
        }
    };

    const handleCopyToClipboard = async () => {
        if (!result?.prompt) return;
        try {
            await api.clipboardWrite(result.prompt);
        } catch (e) {
            // Fallback to browser API
            navigator.clipboard.writeText(result.prompt).catch(() => {});
        }
    };

    return (
        <div className="auto-panel">
            <div className="panel-header">
                <Icon name="Sparkles" size={22} />
                <div>
                    <h3>AI Prompt Generator</h3>
                    <p className="panel-subtitle">Generate perfect prompts for ChatGPT, Midjourney, and more</p>
                </div>
            </div>

            {/* Mode toggle */}
            <div className="auto-mode-toggle">
                <button
                    className={`mode-btn ${mode === "quick" ? "active" : ""}`}
                    onClick={() => setMode("quick")}
                >
                    <Icon name="Wand" size={14} /> Quick Generate
                </button>
                <button
                    className={`mode-btn ${mode === "template" ? "active" : ""}`}
                    onClick={() => setMode("template")}
                >
                    <Icon name="File" size={14} /> Template Builder
                </button>
            </div>

            {/* Quick mode */}
            {mode === "quick" && (
                <div className="auto-quick">
                    <textarea
                        className="auto-textarea"
                        placeholder="Describe what you need, e.g. 'Write a Python function to parse JSON', 'Create a blog post about AI', 'Design a logo for a coffee shop'…"
                        rows={3}
                        value={description}
                        onChange={(e) => setDesc(e.target.value)}
                    />
                    <button
                        className="btn btn-primary btn-wide"
                        onClick={handleQuickGenerate}
                        disabled={loading || !description.trim()}
                    >
                        {loading
                            ? <><Icon name="Refresh" size={15} className="spin" /> Generating…</>
                            : <><Icon name="Sparkles" size={15} /> Generate Prompt</>
                        }
                    </button>
                </div>
            )}

            {/* Template mode */}
            {mode === "template" && (
                <div className="auto-template-builder">
                    <div className="tmpl-selectors">
                        <div className="tmpl-field">
                            <label className="tmpl-label">Category</label>
                            <select
                                className="auto-select"
                                value={selCategory}
                                onChange={(e) => setSelCat(e.target.value)}
                            >
                                {categories.map((c) => (
                                    <option key={c} value={c}>{c.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</option>
                                ))}
                            </select>
                        </div>
                        <div className="tmpl-field">
                            <label className="tmpl-label">Template</label>
                            <select
                                className="auto-select"
                                value={selTemplate}
                                onChange={(e) => setSelTmpl(e.target.value)}
                            >
                                {templates.map((t) => (
                                    <option key={t} value={t}>{t.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Variable fields */}
                    {templateDef?.variables?.length > 0 && (
                        <div className="tmpl-vars">
                            <h4 className="tmpl-vars-title">Fill in Variables</h4>
                            <div className="tmpl-vars-grid">
                                {templateDef.variables.map((v) => (
                                    <div key={v} className="tmpl-var-field">
                                        <label className="tmpl-label">{v.replace(/_/g, " ")}</label>
                                        <input
                                            className="auto-input auto-input-sm"
                                            placeholder={`Enter ${v.toLowerCase().replace(/_/g, " ")}…`}
                                            value={variables[v] || ""}
                                            onChange={(e) => setVariables((prev) => ({ ...prev, [v]: e.target.value }))}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Template preview */}
                    {templateDef?.template && (
                        <details className="tmpl-preview-details">
                            <summary className="tmpl-preview-summary">View raw template</summary>
                            <pre className="tmpl-preview">{templateDef.template}</pre>
                        </details>
                    )}

                    <div className="tmpl-actions">
                        <label className="auto-checkbox">
                            <input
                                type="checkbox"
                                checked={enhanceAi}
                                onChange={(e) => setEnhanceAi(e.target.checked)}
                            />
                            Enhance with GPT
                        </label>
                        <button
                            className="btn btn-primary"
                            onClick={handleTemplateGenerate}
                            disabled={loading || !selTemplate}
                        >
                            {loading
                                ? <><Icon name="Refresh" size={15} className="spin" /> Generating…</>
                                : <><Icon name="Sparkles" size={15} /> Generate</>
                            }
                        </button>
                    </div>
                </div>
            )}

            {/* Generated prompt result */}
            {result && (
                <div className={`auto-prompt-result ${result.success ? "result-success" : "result-error"}`}>
                    <div className="prompt-result-header">
                        <StatusBadge ok={result.success} />
                        {result.success && (
                            <div className="prompt-meta">
                                <span>{result.word_count} words</span>
                                {result.category && <span>Category: <strong>{result.category}</strong></span>}
                                {result.enhanced && <span className="enhanced-badge">✨ AI Enhanced</span>}
                            </div>
                        )}
                    </div>
                    {result.success ? (
                        <>
                            <pre className="prompt-output">{result.prompt}</pre>
                            <div className="prompt-actions">
                                <CopyButton text={result.prompt} />
                                <button
                                    className="btn btn-xs btn-secondary"
                                    onClick={handleCopyToClipboard}
                                >
                                    <Icon name="Clipboard" size={13} /> Copy via JARVIS
                                </button>
                            </div>
                            {result.unfilled_vars?.length > 0 && (
                                <div className="unfilled-warning">
                                    ⚠ Unfilled variables: {result.unfilled_vars.join(", ")}
                                </div>
                            )}
                        </>
                    ) : (
                        <p className="result-msg">{result.message}</p>
                    )}
                </div>
            )}
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════════════════
// FEATURE 3 — AI Tool Integration / Automation
// ═══════════════════════════════════════════════════════════════════════════
function AutomationToolsPanel() {
    // Clipboard
    const [clipContent, setClipContent]   = useState("");
    const [clipWrite, setClipWrite]       = useState("");
    const [clipResult, setClipResult]     = useState(null);
    // Type text
    const [typeContent, setTypeContent]   = useState("");
    const [typeResult, setTypeResult]     = useState(null);
    // Shell command
    const [command, setCommand]           = useState("");
    const [cmdResult, setCmdResult]       = useState(null);
    // Generate & Inject
    const [gjCategory, setGjCategory]     = useState("writing");
    const [gjTemplate, setGjTemplate]     = useState("email_professional");
    const [gjVars, setGjVars]             = useState("");
    const [gjApp, setGjApp]               = useState("");
    const [gjAction, setGjAction]         = useState("clipboard");
    const [gjResult, setGjResult]         = useState(null);

    const [loading, setLoading]           = useState({});
    const setL = (key, val) => setLoading((p) => ({ ...p, [key]: val }));

    const handleClipRead = async () => {
        setL("clipRead", true);
        try {
            const d = await api.clipboardRead();
            setClipContent(d.content || "");
            setClipResult(d);
        } finally { setL("clipRead", false); }
    };

    const handleClipWrite = async () => {
        if (!clipWrite.trim()) return;
        setL("clipWrite", true);
        try {
            const d = await api.clipboardWrite(clipWrite);
            setClipResult(d);
        } finally { setL("clipWrite", false); }
    };

    const handleTypeText = async () => {
        if (!typeContent.trim()) return;
        setL("type", true);
        setTypeResult(null);
        try {
            const d = await api.typeText(typeContent);
            setTypeResult(d);
        } finally { setL("type", false); }
    };

    const handleRunCommand = async () => {
        if (!command.trim()) return;
        setL("cmd", true);
        setCmdResult(null);
        try {
            const d = await api.runCommand(command);
            setCmdResult(d);
        } finally { setL("cmd", false); }
    };

    const handleGenerateInject = async () => {
        setL("gj", true);
        setGjResult(null);
        let parsedVars = {};
        try { parsedVars = JSON.parse(gjVars || "{}"); } catch { parsedVars = {}; }
        try {
            const d = await api.generateInject(gjCategory, gjTemplate, parsedVars, gjApp || null, gjAction);
            setGjResult(d);
        } finally { setL("gj", false); }
    };

    return (
        <div className="auto-panel">
            <div className="panel-header">
                <Icon name="Automation" size={22} />
                <div>
                    <h3>AI Tool Integration</h3>
                    <p className="panel-subtitle">Clipboard, text injection, shell commands, and full automation chains</p>
                </div>
            </div>

            <div className="tools-grid">
                {/* Clipboard Tools */}
                <div className="tool-card">
                    <h4 className="tool-card-title"><Icon name="Clipboard" size={16} /> Clipboard</h4>
                    <div className="tool-row">
                        <button
                            className="btn btn-secondary btn-sm"
                            onClick={handleClipRead}
                            disabled={loading.clipRead}
                        >
                            {loading.clipRead ? "Reading…" : "Read Clipboard"}
                        </button>
                        {clipContent && (
                            <div className="clip-preview">
                                <code>{clipContent.slice(0, 200)}{clipContent.length > 200 ? "…" : ""}</code>
                                <CopyButton text={clipContent} />
                            </div>
                        )}
                    </div>
                    <div className="tool-row">
                        <textarea
                            className="auto-textarea auto-textarea-sm"
                            placeholder="Text to write to clipboard…"
                            rows={2}
                            value={clipWrite}
                            onChange={(e) => setClipWrite(e.target.value)}
                        />
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={handleClipWrite}
                            disabled={loading.clipWrite || !clipWrite.trim()}
                        >
                            {loading.clipWrite ? "Writing…" : "Write to Clipboard"}
                        </button>
                    </div>
                    {clipResult && (
                        <div className={`tool-result ${clipResult.success ? "result-success" : "result-error"}`}>
                            <StatusBadge ok={clipResult.success} />
                            <span>{clipResult.message || clipResult.error}</span>
                        </div>
                    )}
                </div>

                {/* Type Text */}
                <div className="tool-card">
                    <h4 className="tool-card-title"><Icon name="Terminal" size={16} /> Type Text</h4>
                    <p className="tool-hint">Types text into the currently focused window (uses pyautogui)</p>
                    <textarea
                        className="auto-textarea auto-textarea-sm"
                        placeholder="Text to type into the active window…"
                        rows={3}
                        value={typeContent}
                        onChange={(e) => setTypeContent(e.target.value)}
                    />
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleTypeText}
                        disabled={loading.type || !typeContent.trim()}
                    >
                        {loading.type ? "Typing…" : <><Icon name="Terminal" size={14} /> Type Text</>}
                    </button>
                    {typeResult && (
                        <div className={`tool-result ${typeResult.success ? "result-success" : "result-error"}`}>
                            <StatusBadge ok={typeResult.success} />
                            <span>{typeResult.message || typeResult.error}</span>
                            {typeResult.method && <code>method: {typeResult.method}</code>}
                        </div>
                    )}
                </div>

                {/* Shell Command */}
                <div className="tool-card">
                    <h4 className="tool-card-title"><Icon name="Terminal" size={16} /> Shell Command</h4>
                    <p className="tool-hint">Run safe shell commands — destructive operations are blocked</p>
                    <div className="tool-cmd-row">
                        <span className="cmd-prompt">$</span>
                        <input
                            className="auto-input auto-input-mono"
                            placeholder="ls -la | head -20"
                            value={command}
                            onChange={(e) => setCommand(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleRunCommand()}
                        />
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={handleRunCommand}
                            disabled={loading.cmd || !command.trim()}
                        >
                            {loading.cmd ? "Running…" : "Run"}
                        </button>
                    </div>
                    {cmdResult && (
                        <div className={`tool-result ${cmdResult.success ? "result-success" : "result-error"}`}>
                            <div className="cmd-result-header">
                                <StatusBadge ok={cmdResult.success} />
                                <code className="cmd-exitcode">exit: {cmdResult.returncode ?? "—"}</code>
                                {cmdResult.stdout && <CopyButton text={cmdResult.stdout} />}
                            </div>
                            {cmdResult.stdout && <pre className="cmd-output">{cmdResult.stdout}</pre>}
                            {cmdResult.stderr && <pre className="cmd-stderr">{cmdResult.stderr}</pre>}
                            {cmdResult.error && <pre className="cmd-stderr">{cmdResult.error}</pre>}
                        </div>
                    )}
                </div>

                {/* Generate & Inject */}
                <div className="tool-card tool-card-wide">
                    <h4 className="tool-card-title"><Icon name="Wand" size={16} /> Generate &amp; Inject</h4>
                    <p className="tool-hint">Generate a prompt from a template and automatically copy it or type it into an app</p>
                    <div className="gj-fields">
                        <div className="gj-row">
                            <div className="gj-field">
                                <label className="tmpl-label">Category</label>
                                <input className="auto-input auto-input-sm" value={gjCategory}
                                    onChange={(e) => setGjCategory(e.target.value)} placeholder="writing" />
                            </div>
                            <div className="gj-field">
                                <label className="tmpl-label">Template</label>
                                <input className="auto-input auto-input-sm" value={gjTemplate}
                                    onChange={(e) => setGjTemplate(e.target.value)} placeholder="email_professional" />
                            </div>
                        </div>
                        <div className="gj-field">
                            <label className="tmpl-label">Variables (JSON)</label>
                            <input
                                className="auto-input auto-input-mono"
                                value={gjVars}
                                onChange={(e) => setGjVars(e.target.value)}
                                placeholder='{"TOPIC": "AI trends", "TONE": "professional"}'
                            />
                        </div>
                        <div className="gj-row">
                            <div className="gj-field">
                                <label className="tmpl-label">Target App (optional)</label>
                                <input className="auto-input auto-input-sm" value={gjApp}
                                    onChange={(e) => setGjApp(e.target.value)} placeholder="vscode, chrome…" />
                            </div>
                            <div className="gj-field">
                                <label className="tmpl-label">Action</label>
                                <select className="auto-select" value={gjAction} onChange={(e) => setGjAction(e.target.value)}>
                                    <option value="clipboard">Copy to Clipboard</option>
                                    <option value="type">Type into Window</option>
                                    <option value="launch_and_type">Launch App + Type</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <button
                        className="btn btn-primary btn-wide"
                        onClick={handleGenerateInject}
                        disabled={loading.gj}
                    >
                        {loading.gj
                            ? <><Icon name="Refresh" size={15} className="spin" /> Processing…</>
                            : <><Icon name="Wand" size={15} /> Generate &amp; Inject</>
                        }
                    </button>
                    {gjResult && (
                        <div className={`tool-result ${gjResult.success ? "result-success" : "result-error"}`}>
                            <StatusBadge ok={gjResult.success} />
                            <p className="result-msg">{gjResult.message}</p>
                            {gjResult.prompt && (
                                <>
                                    <pre className="prompt-output prompt-output-sm">{gjResult.prompt}</pre>
                                    <CopyButton text={gjResult.prompt} />
                                </>
                            )}
                            {gjResult.steps && (
                                <div className="gj-steps">
                                    {gjResult.steps.map((s, i) => (
                                        <div key={i} className={`gj-step ${s.result?.success ? "step-ok" : "step-fail"}`}>
                                            <span className="step-num">{i + 1}</span>
                                            <span className="step-name">{s.step.replace(/_/g, " ")}</span>
                                            <span className="step-status">{s.result?.success ? "✓" : "✗"}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════════════════
// Main Page Component
// ═══════════════════════════════════════════════════════════════════════════
export default function AIAutomation() {
    const { t } = useOutletContext();
    const [activeTab, setActiveTab] = useState("launcher");

    const tabs = [
        { id: "launcher",   icon: "Rocket",     label: "App Launcher" },
        { id: "prompts",    icon: "Sparkles",   label: "Prompt Generator" },
        { id: "tools",      icon: "Automation", label: "Tool Integration" },
    ];

    return (
        <div className="page automation-page">
            {/* Page header */}
            <div className="page-header">
                <div className="page-header-content">
                    <div className="page-icon">
                        <Icon name="Wand" size={32} />
                    </div>
                    <div>
                        <h1>{t?.("page.aiAutomation", "AI Automation") || "AI Automation"}</h1>
                        <p className="page-description">
                            {t?.("automation.subtitle", "Smart App Launcher · AI Prompt Generator · Tool Integration") || "Smart App Launcher · AI Prompt Generator · Tool Integration"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Tab bar */}
            <div className="auto-tab-bar">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        className={`auto-tab ${activeTab === t.id ? "active" : ""}`}
                        onClick={() => setActiveTab(t.id)}
                    >
                        <Icon name={t.icon} size={16} />
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Tab content */}
            <div className="auto-content">
                {activeTab === "launcher" && <AppLauncherPanel />}
                {activeTab === "prompts"  && <PromptGeneratorPanel />}
                {activeTab === "tools"    && <AutomationToolsPanel />}
            </div>
        </div>
    );
}
