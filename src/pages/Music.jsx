// Music Page — connected to FastAPI /api/music
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Icon } from "../components/Icons/Icons";
import { api } from "../utils/api";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function Music() {
    const { t } = useOutletContext();
    const [loading, setLoading]         = useState({});
    const [songName, setSongName]       = useState("");
    const [songList, setSongList]       = useState([]);
    const [showLibrary, setShowLibrary] = useState(false);
    const [searchFilter, setSearchFilter] = useState("");

    // Player state
    const [isPlaying, setIsPlaying]     = useState(false);
    const [isPaused, setIsPaused]       = useState(false);
    const [currentSong, setCurrentSong] = useState(null);
    const [progress, setProgress]       = useState(0);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [statusMsg, setStatusMsg]     = useState("");
    const [statusType, setStatusType]   = useState("info"); // "info" | "error" | "success"
    const progressInterval              = useRef(null);
    const isPausedRef                   = useRef(false);
    useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);

    // Show status helper
    const showStatus = useCallback((msg, type = "info") => {
        setStatusMsg(msg);
        setStatusType(type);
    }, []);

    // Poll music status while active
    useEffect(() => {
        let active = true;
        const pollId = setInterval(async () => {
            if (!isPlaying && !isPaused) return;
            try {
                const status = await api.musicStatus();
                if (!active) return;
                if (!status) return;
                if (status.current_song) {
                    setCurrentSong(status.current_song.replace(/\.[^/.]+$/, ""));
                }
                if (status.playing) {
                    setIsPlaying(true);
                    setIsPaused(false);
                } else if (!isPausedRef.current) {
                    setIsPlaying(false);
                    setIsPaused(false);
                    setCurrentSong(null);
                    setProgress(0);
                    setElapsedTime(0);
                }
            } catch { /* backend may be unavailable */ }
        }, 4000);
        return () => { active = false; clearInterval(pollId); };
    }, [isPlaying, isPaused]);

    // Progress tick every second while playing
    useEffect(() => {
        if (isPlaying && !isPaused) {
            progressInterval.current = setInterval(() => {
                setElapsedTime(prev => prev + 1);
                setProgress(prev => {
                    if (prev >= 100) {
                        clearInterval(progressInterval.current);
                        setIsPlaying(false);
                        return 0;
                    }
                    return prev + 0.5;
                });
            }, 1000);
        } else {
            clearInterval(progressInterval.current);
        }
        return () => clearInterval(progressInterval.current);
    }, [isPlaying, isPaused]);

    const formatTime = (secs) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${String(s).padStart(2, "0")}`;
    };

    // ── Play by name ─────────────────────────────────────────────────────────
    const handlePlayByName = useCallback(async (nameOverride) => {
        const name = (nameOverride != null ? String(nameOverride) : songName).trim();
        if (!name) return;
        setLoading(prev => ({ ...prev, playName: true }));
        try {
            const result = await api.playMusic(name);
            setLoading(prev => ({ ...prev, playName: false }));
            if (result.success || result.playing) {
                const songTitle = result.song
                    ? String(result.song).replace(/\.[^/.]+$/, "")
                    : name;
                setCurrentSong(songTitle);
                setIsPlaying(true);
                setIsPaused(false);
                setProgress(0);
                setElapsedTime(0);
                showStatus(`Now playing: ${songTitle}`, "success");
            } else {
                showStatus(result.message || `No song found for "${name}"`, "error");
            }
        } catch {
            setLoading(prev => ({ ...prev, playName: false }));
            showStatus("Failed to connect to music backend.", "error");
        }
    }, [songName, showStatus]);

    // ── Play by letter (A-Z grid) ─────────────────────────────────────────────
    // Sends just the letter; backend find_song() handles prefix matching
    const handlePlayByLetter = useCallback(async (letter) => {
        setLoading(prev => ({ ...prev, [letter]: true }));
        showStatus(`Searching for songs starting with "${letter}"…`, "info");
        try {
            const result = await api.playMusic(letter);
            setLoading(prev => ({ ...prev, [letter]: false }));
            if (result.success || result.playing) {
                const songTitle = result.song
                    ? String(result.song).replace(/\.[^/.]+$/, "")
                    : `Song — "${letter}"`;
                setCurrentSong(songTitle);
                setIsPlaying(true);
                setIsPaused(false);
                setProgress(0);
                setElapsedTime(0);
                showStatus(`Now playing: ${songTitle}`, "success");
            } else {
                showStatus(
                    result.message || `No songs found starting with "${letter}" in your music folder.`,
                    "error"
                );
            }
        } catch {
            setLoading(prev => ({ ...prev, [letter]: false }));
            showStatus("Failed to connect to music backend.", "error");
        }
    }, [showStatus]);

    // ── Stop ─────────────────────────────────────────────────────────────────
    const handleStop = useCallback(async () => {
        setLoading(prev => ({ ...prev, stop: true }));
        try { await api.stopMusic(); } catch { /* ignore */ }
        setLoading(prev => ({ ...prev, stop: false }));
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentSong(null);
        setProgress(0);
        setElapsedTime(0);
        showStatus("Music stopped.", "info");
    }, [showStatus]);

    // ── Pause / Resume ───────────────────────────────────────────────────────
    const handlePauseResume = useCallback(async () => {
        if (!currentSong) return;
        if (isPaused) {
            try {
                const res = await api.resumeMusic();
                setIsPaused(false);
                setIsPlaying(true);
                showStatus(res.message || "Resuming…", "success");
            } catch {
                showStatus("Resume failed.", "error");
            }
        } else {
            try {
                const res = await api.pauseMusic();
                if (res.success) {
                    setIsPaused(true);
                    setIsPlaying(false);
                    showStatus(res.message || "Paused.", "info");
                } else {
                    showStatus(res.message || "Pause not available for this player.", "error");
                }
            } catch {
                showStatus("Pause failed.", "error");
            }
        }
    }, [currentSong, isPaused, showStatus]);

    // ── Random ───────────────────────────────────────────────────────────────
    const handlePlayRandom = useCallback(async () => {
        setLoading(prev => ({ ...prev, random: true }));
        showStatus("Picking a random song…", "info");
        try {
            const result = await api.playMusic("random");
            setLoading(prev => ({ ...prev, random: false }));
            if (result.success || result.playing) {
                const name = result.song
                    ? String(result.song).replace(/\.[^/.]+$/, "")
                    : "Random Song";
                setCurrentSong(name);
                setIsPlaying(true);
                setIsPaused(false);
                setProgress(0);
                setElapsedTime(0);
                showStatus(`Now playing: ${name}`, "success");
            } else {
                showStatus(result.message || "No songs found in library.", "error");
            }
        } catch {
            setLoading(prev => ({ ...prev, random: false }));
            showStatus("Failed to play random song.", "error");
        }
    }, [showStatus]);

    // ── Library ───────────────────────────────────────────────────────────────
    const handleLoadLibrary = useCallback(async () => {
        setLoading(prev => ({ ...prev, library: true }));
        try {
            const result = await api.listSongs(200);
            setSongList(result.songs || []);
            setShowLibrary(true);
            showStatus(`Library loaded: ${(result.songs || []).length} songs`, "success");
        } catch {
            showStatus("Failed to load library.", "error");
        }
        setLoading(prev => ({ ...prev, library: false }));
    }, [showStatus]);

    // Filtered song list
    const filteredSongs = searchFilter
        ? songList.filter(s => {
            const label = typeof s === "string" ? s : (s.name || "");
            return label.toLowerCase().includes(searchFilter.toLowerCase());
        })
        : songList;

    const playerState = isPlaying ? "playing" : isPaused ? "paused" : currentSong ? "stopped" : "idle";
    const playerLabel = { playing: "Now Playing", paused: "Paused", stopped: "Stopped", idle: "Not Playing" }[playerState];

    return (
        <div className="page music-page">
            <div className="page-header">
                <h1><Icon name="Music" size={28} /> {t?.("page.music", "Music Controls") || "Music Controls"}</h1>
                <p className="subtitle">{t?.("music.subtitle", "Play and control your music library with voice or manual controls") || "Play and control your music library with voice or manual controls"}</p>
            </div>

            {/* ── Now Playing Card ── */}
            <section className="card player-card">
                <div className="player-container">
                    <div className="player-artwork">
                        <div className={`artwork-circle ${isPlaying ? "spinning" : ""} ${isPaused ? "paused" : ""}`}>
                            <Icon name="Music" size={48} />
                            {isPlaying && (
                                <div className="artwork-ring" />
                            )}
                        </div>
                    </div>
                    <div className="player-info">
                        <h3 className="now-playing-label" style={{
                            color: playerState === "playing" ? "#4ade80"
                                : playerState === "paused" ? "#f59e0b" : "#64748b"
                        }}>
                            {playerLabel}
                        </h3>
                        <p className="song-title">
                            {currentSong || "Select a song to play"}
                        </p>

                        {/* Progress */}
                        <div className="progress-container">
                            <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${progress}%` }} />
                                <div className="progress-knob" style={{ left: `${Math.min(progress, 99)}%` }} />
                            </div>
                            <div className="progress-times">
                                <span>{formatTime(elapsedTime)}</span>
                                <span>{formatTime(Math.max(0, Math.floor(200 * (1 - progress / 100))))}</span>
                            </div>
                        </div>

                        {/* Controls */}
                        <div className="playback-controls">
                            <button
                                className="control-btn"
                                onClick={handlePlayRandom}
                                disabled={loading.random}
                                title="Play Random"
                            >
                                <Icon name="Shuffle" size={20} />
                            </button>
                            <button
                                className={`control-btn play-btn ${isPlaying ? "playing" : ""}`}
                                onClick={handlePauseResume}
                                disabled={!currentSong}
                                title={isPaused ? "Resume" : isPlaying ? "Pause" : "Play"}
                            >
                                <Icon name={isPaused || !isPlaying ? "Play" : "Pause"} size={28} />
                            </button>
                            <button
                                className="control-btn stop-btn"
                                onClick={handleStop}
                                disabled={!currentSong || loading.stop}
                                title="Stop"
                            >
                                <Icon name="Close" size={20} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Status message */}
                {statusMsg && (
                    <div style={{
                        padding: "8px 14px",
                        background: statusType === "error"
                            ? "rgba(239,68,68,0.1)"
                            : statusType === "success"
                            ? "rgba(74,222,128,0.08)"
                            : "rgba(99,102,241,0.1)",
                        border: `1px solid ${statusType === "error"
                            ? "rgba(239,68,68,0.2)"
                            : statusType === "success"
                            ? "rgba(74,222,128,0.15)"
                            : "rgba(99,102,241,0.2)"}`,
                        borderRadius: "10px",
                        marginTop: "12px",
                        fontSize: "13px",
                        color: statusType === "error" ? "#f87171"
                            : statusType === "success" ? "#4ade80" : "#a5b4fc",
                        display: "flex", alignItems: "center", gap: "8px"
                    }}>
                        <span>{statusType === "error" ? "⚠" : statusType === "success" ? "✓" : "ℹ"}</span>
                        {statusMsg}
                    </div>
                )}
            </section>

            {/* ── Play by Name ── */}
            <section className="card">
                <h2 className="card-title"><Icon name="Search" size={20} /> Play by Name</h2>
                <div className="input-group">
                    <input
                        type="text"
                        className="form-input"
                        placeholder="Enter song name or artist…"
                        value={songName}
                        onChange={(e) => setSongName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handlePlayByName()}
                    />
                    <button
                        className="btn btn-primary"
                        onClick={() => handlePlayByName()}
                        disabled={loading.playName || !songName.trim()}
                    >
                        <Icon name="Play" size={16} />
                        {loading.playName ? "Playing…" : "Play"}
                    </button>
                </div>
                <p style={{ fontSize: "12px", color: "#475569", marginTop: "8px" }}>
                    Tip: Enter a song name, artist, or partial title. JARVIS will find the best match.
                </p>
            </section>

            {/* ── A-Z Browser ── */}
            <section className="card">
                <h2 className="card-title"><Icon name="Music" size={20} /> Browse by Letter</h2>
                <p className="card-description" style={{ marginBottom: "14px" }}>
                    Click a letter to play a random song starting with that letter from your library.
                </p>
                <div className="alphabet-grid">
                    {alphabet.map((letter) => (
                        <button
                            key={letter}
                            className={`letter-btn${loading[letter] ? " loading" : ""}`}
                            onClick={() => handlePlayByLetter(letter)}
                            disabled={!!loading[letter]}
                            title={`Play a song starting with ${letter}`}
                        >
                            {loading[letter] ? "…" : letter}
                        </button>
                    ))}
                </div>
            </section>

            {/* ── Quick Controls ── */}
            <section className="card">
                <h2 className="card-title"><Icon name="Zap" size={20} /> Quick Controls</h2>
                <div className="quick-actions-grid">
                    <button
                        className={`quick-action-btn${loading.random ? " loading" : ""}`}
                        onClick={handlePlayRandom}
                        disabled={loading.random}
                        style={{ "--action-color": "#8b5cf6" }}
                    >
                        <div className="action-icon"><Icon name="Shuffle" size={24} /></div>
                        <span className="action-label">{loading.random ? "Playing…" : "Random Song"}</span>
                    </button>
                    <button
                        className={`quick-action-btn${loading.stop ? " loading" : ""}`}
                        onClick={handleStop}
                        disabled={loading.stop || !currentSong}
                        style={{ "--action-color": "#ef4444" }}
                    >
                        <div className="action-icon"><Icon name="Close" size={24} /></div>
                        <span className="action-label">{loading.stop ? "Stopping…" : "Stop Music"}</span>
                    </button>
                    <button
                        className={`quick-action-btn${loading.library ? " loading" : ""}`}
                        onClick={handleLoadLibrary}
                        disabled={loading.library}
                        style={{ "--action-color": "#06b6d4" }}
                    >
                        <div className="action-icon"><Icon name="Files" size={24} /></div>
                        <span className="action-label">{loading.library ? "Loading…" : "View Library"}</span>
                    </button>
                </div>
            </section>

            {/* ── Song Library ── */}
            {showLibrary && (
                <section className="card">
                    <div className="card-header-row">
                        <h2 className="card-title">
                            <Icon name="Music" size={20} /> Song Library ({filteredSongs.length} / {songList.length})
                        </h2>
                        <button className="btn btn-sm btn-secondary" onClick={() => setShowLibrary(false)}>
                            Hide
                        </button>
                    </div>

                    {/* Filter */}
                    <input
                        type="text"
                        className="form-input"
                        placeholder="Filter songs…"
                        value={searchFilter}
                        onChange={e => setSearchFilter(e.target.value)}
                        style={{ marginTop: "10px", marginBottom: "10px" }}
                    />

                    {filteredSongs.length === 0 ? (
                        <p style={{ color: "#64748b", padding: "8px 0" }}>
                            {songList.length === 0
                                ? "No songs found. Make sure your music directory is configured."
                                : "No songs match your filter."}
                        </p>
                    ) : (
                        <div className="results-display" style={{ maxHeight: "360px", overflowY: "auto" }}>
                            {filteredSongs.map((song, i) => {
                                const label = typeof song === "string" ? song : (song.name || "");
                                return (
                                    <div
                                        key={i}
                                        className="result-item"
                                        style={{
                                            cursor: "pointer",
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "10px",
                                            transition: "background 0.15s"
                                        }}
                                        onClick={() => {
                                            setSongName(label);
                                            void handlePlayByName(label);
                                        }}
                                    >
                                        <Icon name="Music" size={14} />
                                        <span>{label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}

            {/* ── Voice commands hint ── */}
            <section className="card" style={{ background: "rgba(99,102,241,0.05)", borderColor: "rgba(99,102,241,0.2)" }}>
                <h2 className="card-title"><Icon name="Mic" size={18} /> Voice Commands</h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>
                    {[
                        "play [song name]", "stop music", "pause music", "resume music",
                        "play random", "go to music"
                    ].map(cmd => (
                        <span key={cmd} style={{
                            padding: "4px 12px",
                            background: "rgba(99,102,241,0.12)",
                            border: "1px solid rgba(99,102,241,0.25)",
                            borderRadius: "20px",
                            fontSize: "12px",
                            color: "#a5b4fc"
                        }}>
                            "{cmd}"
                        </span>
                    ))}
                </div>
            </section>
        </div>
    );
}
