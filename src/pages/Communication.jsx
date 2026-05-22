// Communication Page — connected to FastAPI /api/communication
import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { api } from "../utils/api";

export default function Communication() {
    const { t } = useOutletContext();
    const [loading, setLoading]           = useState({});

    // Email state
    const [emailTo, setEmailTo]           = useState("");
    const [emailSubject, setEmailSubject] = useState("");
    const [emailBody, setEmailBody]       = useState("");
    const [emailResult, setEmailResult]   = useState(null);

    // WhatsApp state
    const [waContact, setWaContact]       = useState("");
    const [waMessage, setWaMessage]       = useState("");
    const [waResult, setWaResult]         = useState(null);

    // Search state
    const [searchQuery, setSearchQuery]   = useState("");
    const [searchResults, setSearchResults] = useState(null);

    // Contacts state
    const [contacts, setContacts]         = useState([]);
    const [showContacts, setShowContacts] = useState(false);

    // Results
    const [results, setResults]           = useState({});

    useEffect(() => {
        // Load contacts silently on mount
        api.getContacts().then(r => {
            if (r.contacts) setContacts(r.contacts);
        }).catch(() => {});
    }, []);

    const handleOpenWhatsApp = async () => {
        setLoading(prev => ({ ...prev, openWA: true }));
        const result = await api.openApp("whatsapp");
        setLoading(prev => ({ ...prev, openWA: false }));
        setResults(prev => ({
            ...prev,
            whatsapp: result.success ? "✓ WhatsApp opened" : (result.message || "Failed to open WhatsApp")
        }));
    };

    const handleSendWhatsApp = async () => {
        if (!waContact.trim()) return;
        setLoading(prev => ({ ...prev, sendWA: true }));
        const result = await api.sendWhatsApp(waContact, waMessage || "Hi");
        setLoading(prev => ({ ...prev, sendWA: false }));
        setWaResult(result.success ? (result.message || "✓ WhatsApp opened") : (result.message || "Failed"));
    };

    const handleSendEmail = async () => {
        if (!emailTo || !emailSubject || !emailBody) {
            setEmailResult("Please fill in all fields (To, Subject, Body).");
            return;
        }
        setLoading(prev => ({ ...prev, email: true }));
        const result = await api.sendEmail(emailTo, emailSubject, emailBody);
        setLoading(prev => ({ ...prev, email: false }));
        setEmailResult(result.success ? "✓ Email sent successfully!" : (result.message || "Failed to send email"));
        if (result.success) { setEmailTo(""); setEmailSubject(""); setEmailBody(""); }
    };

    const handleGoogleSearch = async () => {
        if (!searchQuery.trim()) return;
        setLoading(prev => ({ ...prev, google: true }));
        const result = await api.webSearch(searchQuery);
        setLoading(prev => ({ ...prev, google: false }));
        setSearchResults(result.success
            ? (result.results || result.message || `✓ Searching: "${searchQuery}"`)
            : (result.message || "Search failed"));
    };

    const clearAll = () => {
        setResults({});
        setEmailResult(null);
        setWaResult(null);
        setSearchResults(null);
    };

    return (
        <div className="page communication-page">
            <div className="page-header">
                <h1><Icon name="Phone" size={28} /> {t?.("page.communication", "Communication") || "Communication"}</h1>
                <p className="subtitle">{t?.("communication.subtitle", "Send emails, search the web, and open WhatsApp") || "Send emails, search the web, and open WhatsApp"}</p>
            </div>

            {/* Quick Actions */}
            <section className="card">
                <h2 className="card-title"><Icon name="Zap" size={20} /> Quick Actions</h2>
                <div className="quick-actions-grid">
                    <button className={`quick-action-btn ${loading.openWA ? "loading" : ""}`}
                        onClick={handleOpenWhatsApp} disabled={loading.openWA}
                        style={{ "--action-color": "#25D366" }}>
                        <div className="action-icon"><Icon name="Phone" size={24} /></div>
                        <span className="action-label">{loading.openWA ? "Opening..." : "Open WhatsApp"}</span>
                    </button>
                    <button className={`quick-action-btn ${showContacts ? "active" : ""}`}
                        onClick={() => setShowContacts(!showContacts)}
                        style={{ "--action-color": "#6366f1" }}>
                        <div className="action-icon"><Icon name="User" size={24} /></div>
                        <span className="action-label">Contacts ({contacts.length})</span>
                    </button>
                </div>
                {results.whatsapp && (
                    <div style={{ marginTop: "10px", padding: "8px 12px", background: "rgba(37,211,102,0.1)",
                        borderRadius: "8px", fontSize: "13px", color: "#4ade80" }}>
                        {results.whatsapp}
                    </div>
                )}
            </section>

            {/* Contacts */}
            {showContacts && (
                <section className="card">
                    <h2 className="card-title"><Icon name="User" size={20} /> Saved Contacts</h2>
                    {contacts.length === 0 ? (
                        <p style={{ color: "#64748b" }}>No saved contacts.</p>
                    ) : (
                        <div className="results-display" style={{ maxHeight: "250px", overflowY: "auto" }}>
                            {contacts.map((c, i) => (
                                <div key={i} className="result-item" style={{ display: "flex", justifyContent: "space-between" }}>
                                    <span><Icon name="User" size={14} /> {c.name || c}</span>
                                    {c.phone && <span style={{ color: "#94a3b8", fontSize: "12px" }}>{c.phone}</span>}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* WhatsApp Message */}
            <section className="card">
                <h2 className="card-title"><Icon name="Phone" size={20} /> Send WhatsApp Message</h2>
                <div className="form-group">
                    <label>Contact Name</label>
                    <input type="text" className="form-input" placeholder="Contact name from contacts list"
                        value={waContact} onChange={(e) => setWaContact(e.target.value)} />
                </div>
                <div className="form-group">
                    <label>Message</label>
                    <textarea className="form-input form-textarea" placeholder="Type your message..."
                        rows={3} value={waMessage} onChange={(e) => setWaMessage(e.target.value)} />
                </div>
                <button className="btn btn-success" onClick={handleSendWhatsApp}
                    disabled={loading.sendWA || !waContact.trim()}>
                    <Icon name="Send" size={16} />
                    {loading.sendWA ? "Opening..." : "Send via WhatsApp"}
                </button>
                {waResult && (
                    <div style={{ marginTop: "10px", padding: "8px 12px", background: "rgba(37,211,102,0.1)",
                        borderRadius: "8px", fontSize: "13px", color: "#4ade80" }}>
                        {waResult}
                    </div>
                )}
            </section>

            {/* Email Composer */}
            <section className="card">
                <h2 className="card-title"><Icon name="Mail" size={20} /> Send Email</h2>
                <div className="form-group">
                    <label>To (Email Address)</label>
                    <input type="email" className="form-input" placeholder="recipient@example.com"
                        value={emailTo} onChange={(e) => setEmailTo(e.target.value)} />
                </div>
                <div className="form-group">
                    <label>Subject</label>
                    <input type="text" className="form-input" placeholder="Email subject..."
                        value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
                </div>
                <div className="form-group">
                    <label>Message</label>
                    <textarea className="form-input form-textarea" placeholder="Type your message here..."
                        rows={4} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} />
                </div>
                <button className="btn btn-primary" onClick={handleSendEmail} disabled={loading.email}>
                    <Icon name="Send" size={16} />
                    {loading.email ? "Sending..." : "Send Email"}
                </button>
                {emailResult && (
                    <div style={{ marginTop: "10px", padding: "8px 12px",
                        background: emailResult.startsWith("✓") ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                        borderRadius: "8px", fontSize: "13px",
                        color: emailResult.startsWith("✓") ? "#4ade80" : "#f87171" }}>
                        {emailResult}
                    </div>
                )}
            </section>

            {/* Web Search */}
            <section className="card">
                <h2 className="card-title"><Icon name="Search" size={20} /> Web Search</h2>
                <div className="form-group">
                    <label>Search Query</label>
                    <input type="text" className="form-input" placeholder="What do you want to search for?"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && handleGoogleSearch()} />
                </div>
                <div className="search-buttons">
                    <button className="btn btn-primary" onClick={handleGoogleSearch}
                        disabled={loading.google || !searchQuery.trim()}>
                        <Icon name="Search" size={16} />
                        {loading.google ? "Searching..." : "Search Web"}
                    </button>
                </div>
                {searchResults && (
                    <div style={{ marginTop: "12px" }}>
                        <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: "13px",
                            color: "#e2e8f0", background: "rgba(148,163,184,0.05)", padding: "12px",
                            borderRadius: "8px", maxHeight: "300px", overflowY: "auto" }}>
                            {typeof searchResults === "object" ? JSON.stringify(searchResults, null, 2) : String(searchResults)}
                        </pre>
                    </div>
                )}
            </section>

            {Object.keys(results).filter(k => k !== "whatsapp").length > 0 && (
                <section className="card">
                    <div className="card-header-row">
                        <h2 className="card-title"><Icon name="Activity" size={20} /> Results</h2>
                        <button className="btn btn-sm btn-secondary" onClick={clearAll}>Clear</button>
                    </div>
                    <div className="results-display">
                        {Object.entries(results).filter(([k]) => k !== "whatsapp").map(([key, value]) => (
                            <div key={key} className="result-item">
                                <strong>{key}:</strong>
                                <pre>{String(value)}</pre>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
