// Files Manager Page — connected to FastAPI /api/files
import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { api } from "../utils/api";

const PROJECT_SCREENSHOT_DIR = "D:\\J.A.R.V.I.S.-Ai-Assistant-main\\Dominor.py";

export default function Files() {
    const { t } = useOutletContext();
    const [folderName, setFolderName]     = useState("");
    const [searchQuery, setSearchQuery]   = useState("");
    const [filePath, setFilePath]         = useState("");
    const [loading, setLoading]           = useState({});
    const [results, setResults]           = useState({});
    const [desktopFiles, setDesktopFiles] = useState([]);
    const [showDesktop, setShowDesktop]   = useState(false);
    const [screenshotCountdown, setScreenshotCountdown] = useState(0);
    const [screenshotPath, setScreenshotPath] = useState("");
    const [screenshotInfoVisible, setScreenshotInfoVisible] = useState(false);

    const handleCreateFolder = async () => {
        if (!folderName.trim()) return;
        setLoading(prev => ({ ...prev, folder: true }));
        const result = await api.createFolder(folderName);
        setLoading(prev => ({ ...prev, folder: false }));
        setResults(prev => ({
            ...prev,
            createFolder: result.success
                ? (result.message || `Folder "${folderName}" created on Desktop`)
                : (result.message || "Failed to create folder"),
        }));
        if (result.success) setFolderName("");
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setLoading(prev => ({ ...prev, search: true }));
        const result = await api.searchFile(searchQuery);
        setLoading(prev => ({ ...prev, search: false }));
        setResults(prev => ({
            ...prev,
            search: result.success
                ? (result.found ? result.path || "File found" : "File not found")
                : (result.message || "Search failed"),
        }));
    };

    const handleReadFile = async () => {
        if (!filePath.trim()) return;
        setLoading(prev => ({ ...prev, readFile: true }));
        const result = await api.readFile(filePath, 5000);
        setLoading(prev => ({ ...prev, readFile: false }));
        setResults(prev => ({
            ...prev,
            fileContent: result.success
                ? (result.content || result.text || "File read successfully")
                : (result.message || "Read failed"),
        }));
    };

    const handleTakeScreenshot = async () => {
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
            screenshot: result.success
                ? (result.message || "Screenshot saved!")
                : (result.message || "Screenshot failed"),
        }));
    };

    const handleShowDesktop = async () => {
        setLoading(prev => ({ ...prev, desktop: true }));
        const result = await api.desktopFiles();
        setLoading(prev => ({ ...prev, desktop: false }));
        setDesktopFiles(result.files || []);
        setShowDesktop(true);
    };

    const clearResults = () => setResults({});

    return (
        <div className="page files-page">
            <div className="page-header">
                <h1><Icon name="Files" size={28} /> {t?.("page.files", "Files Manager") || "Files Manager"}</h1>
                <p className="subtitle">{t?.("files.subtitle", "Create folders, search files, read documents") || "Create folders, search files, read documents"}</p>
            </div>

            {/* Quick Actions */}
            <section className="card">
                <h2 className="card-title"><Icon name="Zap" size={20} /> Quick Actions</h2>
                <div className="quick-actions-grid">
                    <button
                        className={`quick-action-btn ${loading.screenshot ? "loading" : ""}`}
                        onClick={handleTakeScreenshot}
                        disabled={loading.screenshot}
                        style={{ "--action-color": "#10b981" }}
                    >
                        <div className="action-icon"><Icon name="Screenshot" size={24} /></div>
                        <span className="action-label">
                            {loading.screenshot
                                ? "Capturing..."
                                : screenshotCountdown > 0
                                    ? `Capturing in ${screenshotCountdown}s...`
                                    : "Take Screenshot"}
                        </span>
                    </button>
                    <button
                        className={`quick-action-btn ${loading.desktop ? "loading" : ""}`}
                        onClick={handleShowDesktop}
                        disabled={loading.desktop}
                        style={{ "--action-color": "#3b82f6" }}
                    >
                        <div className="action-icon"><Icon name="Folder" size={24} /></div>
                        <span className="action-label">
                            {loading.desktop ? "Loading..." : "Desktop Files"}
                        </span>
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

            {/* Desktop Files */}
            {showDesktop && (
                <section className="card">
                    <div className="card-header-row">
                        <h2 className="card-title">
                            <Icon name="Folder" size={20} /> Desktop ({desktopFiles.length} items)
                        </h2>
                        <button className="btn btn-sm btn-secondary" onClick={() => setShowDesktop(false)}>
                            Hide
                        </button>
                    </div>
                    {desktopFiles.length === 0 ? (
                        <p style={{ color: "#64748b" }}>Desktop is empty or inaccessible.</p>
                    ) : (
                        <div className="results-display" style={{ maxHeight: "300px", overflowY: "auto" }}>
                            {desktopFiles.map((f, i) => (
                                <div key={i} className="result-item" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                    <Icon name={f.includes(".") ? "File" : "Folder"} size={14} />
                                    <span>{f}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Create Folder */}
            <section className="card">
                <h2 className="card-title"><Icon name="FolderPlus" size={20} /> Create Folder</h2>
                <div className="input-group">
                    <input
                        type="text"
                        className="input"
                        placeholder="Enter folder name..."
                        value={folderName}
                        onChange={e => setFolderName(e.target.value)}
                        onKeyPress={e => e.key === "Enter" && handleCreateFolder()}
                    />
                    <button
                        className="btn btn-primary"
                        onClick={handleCreateFolder}
                        disabled={loading.folder || !folderName.trim()}
                    >
                        <Icon name="FolderPlus" size={16} />
                        {loading.folder ? "Creating..." : "Create"}
                    </button>
                </div>
                <p className="help-text" style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>
                    Creates a folder on your Desktop
                </p>
            </section>

            {/* Search Files */}
            <section className="card">
                <h2 className="card-title"><Icon name="Search" size={20} /> Search Files</h2>
                <div className="input-group">
                    <input
                        type="text"
                        className="input"
                        placeholder="Enter filename to search..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        onKeyPress={e => e.key === "Enter" && handleSearch()}
                    />
                    <button
                        className="btn btn-primary"
                        onClick={handleSearch}
                        disabled={loading.search || !searchQuery.trim()}
                    >
                        <Icon name="Search" size={16} />
                        {loading.search ? "Searching..." : "Search"}
                    </button>
                </div>
            </section>

            {/* Read File */}
            <section className="card">
                <h2 className="card-title"><Icon name="File" size={20} /> Read File</h2>
                <p style={{ fontSize: "12px", color: "#64748b", marginBottom: "8px" }}>
                    Supports .txt, .pdf, .docx files
                </p>
                <div className="input-group">
                    <input
                        type="text"
                        className="input"
                        placeholder="Full file path (e.g., C:\Users\you\Documents\file.txt)"
                        value={filePath}
                        onChange={e => setFilePath(e.target.value)}
                        onKeyPress={e => e.key === "Enter" && handleReadFile()}
                    />
                    <button
                        className="btn btn-secondary"
                        onClick={handleReadFile}
                        disabled={loading.readFile || !filePath.trim()}
                    >
                        <Icon name="File" size={16} />
                        {loading.readFile ? "Reading..." : "Read"}
                    </button>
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
                                <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", maxHeight: "300px", overflowY: "auto" }}>
                                    {typeof value === "object" ? JSON.stringify(value, null, 2) : String(value)}
                                </pre>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
