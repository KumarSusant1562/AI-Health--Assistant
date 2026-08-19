import { useEffect, useState } from "react";
import { socket } from "./services/socket";
import VoiceControls from "./components/VoiceControls";

const uiText = {
  en: {
    appTitle: "Hospital AI Health Assistant",
    subtitle: "Speak naturally and complete a quick health intake call.",
    statusLabel: "Status",
    chooseLanguage: "Choose language for this call",
    english: "English",
    hindi: "Hindi",
    startCall: "Start Call",
    endCall: "End Call",
    conversation: "Conversation",
    aiLabel: "AI Nurse",
    youLabel: "You",
    reportTitle: "Health Screening Report",
    reportStatus: "Status",
    reportLanguage: "Language",
    reportName: "Name",
    reportMainConcern: "Main Concern",
    reportDuration: "Duration",
    reportSeverity: "Severity",
    reportRelatedSymptoms: "Related Symptoms",
    reportSummary: "Doctor Summary",
    reportFollowUp: "Follow-Up Flags",
    noMissingFields: "No major missing fields.",
    disclaimer:
      "This tool is for basic intake support and does not provide diagnosis or emergency care advice.",
    connected: "Connected to AI server",
    disconnected: "Disconnected",
    callStarted: "Call started successfully",
    callEnded: "Call ended",
    connecting: "Connecting...",
    generatingReport: "Generating report...",
  },
  hi: {
    appTitle: "Hospital AI Health Assistant",
    subtitle: "Aaram se boliye aur ek chhoti health intake call complete kijiye.",
    statusLabel: "स्थिति",
    chooseLanguage: "इस कॉल की भाषा चुनें",
    english: "English",
    hindi: "हिंदी",
    startCall: "कॉल शुरू करें",
    endCall: "कॉल समाप्त करें",
    conversation: "बातचीत",
    aiLabel: "AI नर्स",
    youLabel: "आप",
    reportTitle: "हेल्थ स्क्रीनिंग रिपोर्ट",
    reportStatus: "स्थिति",
    reportLanguage: "भाषा",
    reportName: "नाम",
    reportMainConcern: "मुख्य समस्या",
    reportDuration: "अवधि",
    reportSeverity: "गंभीरता",
    reportRelatedSymptoms: "संबंधित लक्षण",
    reportSummary: "डॉक्टर सारांश",
    reportFollowUp: "फॉलो-अप संकेत",
    noMissingFields: "कोई बड़ी जानकारी छूटी नहीं है।",
    disclaimer:
      "यह टूल केवल बेसिक health intake के लिए है और diagnosis या emergency सलाह नहीं देता।",
    connected: "AI सर्वर से जुड़ गया",
    disconnected: "डिस्कनेक्टेड",
    callStarted: "कॉल सफलतापूर्वक शुरू हुई",
    callEnded: "कॉल समाप्त",
    connecting: "कनेक्ट हो रहा है...",
    generatingReport: "रिपोर्ट बनाई जा रही है...",
  },
};

function App() {
  const [status, setStatus] = useState("Disconnected");
  const [callStarted, setCallStarted] = useState(false);
  const [messages, setMessages] = useState([]);
  const [report, setReport] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [callLanguage, setCallLanguage] = useState("en");

  const activeLanguage = callStarted || report ? callLanguage : selectedLanguage;
  const t = uiText[activeLanguage];

  const speakText = (text, language = "en") => {
    if (!window.speechSynthesis || !text) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 0.95;

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    socket.on("connect", () => {
      console.log("Connected to server:", socket.id);
      setStatus("connected");
    });

    socket.on("disconnect", () => {
      console.log("Disconnected from server");
      setStatus("disconnected");
      setCallStarted(false);
    });

    socket.on("call-started", (data) => {
      console.log(data.message);

      setStatus("callStarted");

      setCallStarted(true);
    });

    socket.on("ai-message", (data) => {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: data.text,
          language: data.language || "en",
        },
      ]);

      speakText(data.text, data.language || "en");
    });

    socket.on("call-ended-report", (data) => {
      setReport(data.report || null);
      setCallStarted(false);
      setStatus("callEnded");
      window.speechSynthesis?.cancel();
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("call-started");
      socket.off("ai-message");
      socket.off("call-ended-report");
    };
  }, []);

  const handleStartCall = () => {
    setStatus("connecting");
    setMessages([]);
    setReport(null);
    setCallLanguage(selectedLanguage);

    if (!socket.connected) {
      socket.connect();

      socket.once("connect", () => {
        socket.emit("start-call", {
          language: selectedLanguage,
        });
      });
    } else {
      socket.emit("start-call", {
        language: selectedLanguage,
      });
    }
  };

  const handleTranscript = (text) => {
    if (!text?.trim()) {
      return;
    }

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: text.trim(),
      },
    ]);

    socket.emit("user-text", {
      text: text.trim(),
    });
  };

  const handleEndCall = () => {
    if (!socket.connected) {
      setCallStarted(false);
      setStatus("callEnded");
      return;
    }

    setStatus("generatingReport");
    socket.emit("end-call");
  };

  const getLocalizedStatus = () => {
    if (status === "connected") {
      return t.connected;
    }

    if (status === "disconnected") {
      return t.disconnected;
    }

    if (status === "callStarted") {
      return t.callStarted;
    }

    if (status === "callEnded") {
      return t.callEnded;
    }

    if (status === "connecting") {
      return t.connecting;
    }

    if (status === "generatingReport") {
      return t.generatingReport;
    }

    return status;
  };

  return (
    <div className="app">
      <div className="bg-shape bg-shape-one" />
      <div className="bg-shape bg-shape-two" />

      <div className="container">
        <div className="title-row">
          <span className="hospital-badge">+ Care</span>
          <h1>{t.appTitle}</h1>
        </div>

        <p className="subtitle">
          {t.subtitle}
        </p>

        <div className="status">
          <strong>{t.statusLabel}:</strong> {getLocalizedStatus()}
        </div>

        {!callStarted && (
          <>
            <div className="language-picker">
              <p>{t.chooseLanguage}:</p>

              <div className="language-options">
                <button
                  type="button"
                  className={`language-button ${selectedLanguage === "en" ? "active" : ""}`}
                  onClick={() => setSelectedLanguage("en")}
                >
                  {t.english}
                </button>

                <button
                  type="button"
                  className={`language-button ${selectedLanguage === "hi" ? "active" : ""}`}
                  onClick={() => setSelectedLanguage("hi")}
                >
                  {t.hindi}
                </button>
              </div>
            </div>

            <button className="primary-button" onClick={handleStartCall}>
              {t.startCall}
            </button>
          </>
        )}

        {callStarted && (
          <>
            <VoiceControls
              socket={socket}
              onTranscript={handleTranscript}
              language={activeLanguage}
            />

            {messages.length > 0 && (
              <div className="conversation-box">
                <h3>{t.conversation}</h3>

                <div className="conversation-list">
                  {messages.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={`message-bubble ${message.role === "assistant" ? "assistant" : "user"}`}
                    >
                      <strong>{message.role === "assistant" ? t.aiLabel : t.youLabel}:</strong> {message.text}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              className="end-call-button"
              onClick={handleEndCall}
            >
              {t.endCall}
            </button>
          </>
        )}

        {report && (
          <div className="report-box">
            <h2>{t.reportTitle}</h2>

            <p><strong>{t.reportStatus}:</strong> {report.completionStatus}</p>
            <p><strong>{t.reportLanguage}:</strong> {report.languageUsed}</p>
            <p><strong>{t.reportName}:</strong> {report.patientName}</p>
            <p><strong>{t.reportMainConcern}:</strong> {report.mainConcern}</p>
            <p><strong>{t.reportDuration}:</strong> {report.duration}</p>
            <p><strong>{t.reportSeverity}:</strong> {report.severity}</p>
            <p><strong>{t.reportRelatedSymptoms}:</strong> {report.relatedSymptoms}</p>

            <div className="report-summary">
              <strong>{t.reportSummary}:</strong>
              <p>{report.doctorSummary}</p>
            </div>

            <div className="report-summary">
              <strong>{t.reportFollowUp}:</strong>
              {report.followUpFlags?.length > 0 ? (
                <ul>
                  {report.followUpFlags.map((flag, index) => (
                    <li key={`${flag}-${index}`}>{flag}</li>
                  ))}
                </ul>
              ) : (
                <p>{t.noMissingFields}</p>
              )}
            </div>
          </div>
        )}

        <p className="disclaimer">
          {t.disclaimer}
        </p>
      </div>
    </div>
  );
}

export default App;