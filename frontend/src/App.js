 
import React, { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import jsPDF from "jspdf";
import "./styles.css";


const SERVER_URL = "http://localhost:5001";
const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "ta", name: "Tamil" }
];

const Logo = () => (
  <svg className="logo-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="2.5" />
    <path d="M35 50L45 60L65 40" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function App() {
  const [transcript, setTranscript] = useState([]);
  const [summary, setSummary] = useState("");
  const [liveHighlights, setLiveHighlights] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [progress, setProgress] = useState(0);
  const [selectedLang, setSelectedLang] = useState("en");
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  const socketRef = useRef(null);
  const recognitionRef = useRef(null);
  const scrollRef = useRef(null);
  const lastInsightPointRef = useRef(0);

  useEffect(() => {
    socketRef.current = io(SERVER_URL);
    socketRef.current.on("connect", () => setConnectionStatus("connected"));
    socketRef.current.on("disconnect", () => setConnectionStatus("disconnected"));
    return () => { if (socketRef.current) socketRef.current.disconnect(); };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  // LIVE MODE SYNC: Summarize every 15s based on real text buffer
  useEffect(() => {
    if (!isRecording || transcript.length === 0) return;
    const fullText = transcript.map(t => t.text).join(" ");
    if (fullText.length - lastInsightPointRef.current > 150) {
      lastInsightPointRef.current = fullText.length;
      fetchLiveSummary(fullText);
    }
  }, [transcript, isRecording]);

  const fetchLiveSummary = async (text) => {
    try {
      const res = await fetch(`${SERVER_URL}/summarize_live`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, is_final: false })
      });
      const data = await res.json();
      if (data.summary && !liveHighlights.includes(data.summary)) {
        setLiveHighlights(prev => [...prev.slice(-3), data.summary]);
      }
    } catch (e) { }
  };

  const startRecording = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setStatusMsg("Sensors unavailable.");
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = selectedLang === 'en' ? 'en-US' : selectedLang === 'hi' ? 'hi-IN' : 'ta-IN';

    recognition.onstart = () => {
      setIsRecording(true);
      setTranscript([]);
      setSummary("");
      setLiveHighlights([]);
      lastInsightPointRef.current = 0;
      setStatusMsg("Listening Live...");
    };

    recognition.onresult = (event) => {
      let final = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript;
        else interim += event.results[i][0].transcript;
      }
      const text = final || interim;
      if (text.trim()) {
        setTranscript(prev => {
          const newT = [...prev];
          const last = newT[newT.length - 1];
          const is_final = !!final;
          if (last && !last.is_final) {
            newT[newT.length - 1] = { text, speaker: "Me", is_final };
          } else {
            newT.push({ text, speaker: "Me", is_final });
          }
          return newT;
        });
      }
    };

    recognition.onerror = () => stopRecording();
    recognition.onend = () => { if (isRecording) recognition.start(); };
    recognition.start();
    recognitionRef.current = recognition;
  };

  const stopRecording = async () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
    }
    const fullText = transcript.map(t => t.text).join(" ");
    if (fullText) {
      setIsLoading(true);
      setStatusMsg("Finalizing Minutes...");
      setProgress(90);
      try {
        const res = await fetch(`${SERVER_URL}/summarize_live`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: fullText, is_final: true })
        });
        const data = await res.json();
        if (data.summary) {
          setSummary(data.summary);
          setStatusMsg("Minutes Complete");
        }
      } catch (e) {
        setStatusMsg("Connection error.");
      } finally {
        setIsLoading(false);
        setProgress(0);
      }
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsLoading(true);
    setTranscript([]);
    setSummary("");

    setProgress(20);
    setStatusMsg("Uplink in progress...");

    const formData = new FormData();
    formData.append("audio", file);

    try {
      const res = await fetch(`${SERVER_URL}/upload_audio`, { method: "POST", body: formData });
      const data = await res.json();

      setProgress(75);
      setStatusMsg("Processing Transcript...");

      if (res.ok) {
        setTranscript(data.transcript);
        setSummary(data.summary);
        setProgress(100);
        setStatusMsg("Recording Verified");
      } else {
        setStatusMsg(data.error || "Audio processing failed.");
      }

    } catch (err) {
      setStatusMsg("Service unavailable.");
    } finally {
      setTimeout(() => {
        setIsLoading(false);
        setProgress(0);
      }, 700);
    }
  };

  const exportPDF = () => {
    if (!summary) return;
    const doc = new jsPDF();
    const width = doc.internal.pageSize.getWidth();
    doc.setFillColor(0, 0, 0);
    doc.rect(0, 0, width, 40, 'F');
    doc.setTextColor(255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("MEETING MINUTES REPORT", 20, 26);

    let y = 55;
    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("MINUTES SUMMARY", 20, y);
    y += 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(summary, width - 40);
    doc.text(lines, 20, y);
    y += (lines.length * 6) + 15;

    if (transcript.length > 0) {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("FULL TRANSCRIPT", 20, y);
      y += 10;
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      transcript.forEach(t => {
        const textLines = doc.splitTextToSize(`${t.speaker}: ${t.text}`, width - 40);
        if (y + (textLines.length * 5) > 280) { doc.addPage(); y = 20; }
        doc.text(textLines, 20, y);
        y += (textLines.length * 5) + 3;
      });
    }
    doc.save(`Meeting-Report-${Date.now()}.pdf`);
  };

  return (
    <div className="app">
      <header className="brand-bar">
        <div className="brand-wrap">
          <Logo />
          <h1>Real-Time AI <span className="brand-mono">Meeting Minutes</span></h1>
        </div>
        <div className="status-badge">
          <span className={`dot ${connectionStatus === "connected" ? "active" : ""}`}></span>
          {connectionStatus === "connected" ? "Live Pipeline" : "Standby"}
        </div>
      </header>

      <div className="hero-compact animate-in">
        <h2>AI-Powered Real-Time Meeting Intelligence</h2>

        <p>Live transcription • Smart summaries • Multi-language support</p>
      </div>

      <main className="container">
        <div className="dashboard-toolbar">
          <div className="controls-left">
            <select className="ui-select" value={selectedLang} onChange={(e) => setSelectedLang(e.target.value)}>
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>

          <div className="action-hub">
            {!isRecording ? (
              <button className="btn btn-primary-stark" onClick={startRecording}>Start Session</button>
            ) : (
              <button className="btn btn-danger-soft" onClick={stopRecording}>Stop Session</button>
            )}

            <label className="btn btn-ghost">
              Upload Audio
              <input type="file" accept="audio/*" onChange={handleUpload} hidden />
            </label>

            <button className="btn btn-ghost" onClick={exportPDF} disabled={!summary}>Download PDF</button>
            <button className="btn btn-ghost" onClick={() => { setTranscript([]); setSummary(""); setLiveHighlights([]); setStatusMsg(""); }}>Clear Feed</button>
          </div>
        </div>

        {isLoading && (
          <div className="synthesis-overlay">
            <div className="progress-track-wrapper">
              <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
            </div>
            <p className="status-caption">{statusMsg}</p>
          </div>
        )}

        <div className="workspace-lux animate-in">
          <section className="dashboard-panel panel-white">
            <div className="panel-header">
              <h3> Live transcription</h3>
              {isRecording && <span className="active-glow">Real-Time Transcription</span>}
            </div>
            <div className="scroll-base" ref={scrollRef}>
              {transcript.length === 0 && !isLoading && <div className="placeholder-lux">Awaiting speech or upload...</div>}
              {transcript.map((item, i) => (
                <div key={i} className="transcript-entry fade-in-item">
                  <span className="entry-label">{item.speaker}</span>
                  <p className="entry-text">{item.text}</p>
                </div>
              ))}
            </div>
          </section>

          <aside className="dashboard-panel panel-white animate-in delay-1">
            <div className="panel-header">
              <h3>AI Summary</h3>
            </div>
            <div className="scroll-base">
              {isLoading && !summary && (
                <div className="skeleton-flow">
                  {[1, 2, 3, 4].map(x => <div key={x} className={`skeleton-node ${x === 1 ? 'title' : ''}`}></div>)}
                </div>
              )}

              {!summary && !isLoading && liveHighlights.length === 0 && <div className="placeholder-lux">Notes will appear here.</div>}

              {summary && summary.split('\n\n').map((block, i) => (
                <div key={i} className="synthesis-section fade-in-item">
                  {block.split('\n').map((line, j) => {
                    const isHeader = line === line.toUpperCase() && line.length > 3;
                    return <p key={j} className={isHeader ? 'header-synthesized' : 'item-synthesized'}>{line.replace(/^- /, '')}</p>
                  })}
                </div>
              ))}
            </div>
          </aside>
        </div>
      </main>

      <footer className="footer-stark">
        <div className="footer-wrap">
          <p className="footer-text">Built by Suraj • Real-Time AI Meeting Minutes • 2026</p>
        </div>
      </footer>
    </div>
  );
}
