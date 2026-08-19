import { useEffect, useRef, useState } from "react";

const voiceText = {
  en: {
    noSpeechDetected: "No meaningful speech was detected.",
    processVoiceFailed: "Failed to process your voice.",
    browserSttNotSupported:
      "Browser speech recognition is not supported. Please use Chrome or use backend mode.",
    noSpeechRetry: "No speech detected. Please try again.",
    micPermissionDenied: "Microphone permission denied. Please allow microphone access.",
    speechError: "Speech recognition error",
    noAudioRecorded: "No audio was recorded. Please try again.",
    notConnected: "Not connected to the server.",
    processRecordedAudioFailed: "Failed to process the recorded audio.",
    micDenied:
      "Microphone permission was denied. Please allow microphone access.",
    noMicFound:
      "No microphone was found. Please connect a microphone and try again.",
    micAccessFailed: "Unable to access the microphone. Please try again.",
    processing: "Processing...",
    startRecording: "Start Recording",
    stopRecording: "Stop Recording",
    listening: "Listening",
    recording: "Recording",
    speakNow: "Speak now",
    processingVoice: "Processing your voice...",
    sttMode: "STT Mode",
    sttFree: "Free browser speech recognition",
    sttBackend: "Backend audio upload",
    youSaid: "You said",
    recordingCompleted: "Recording completed",
  },
  hi: {
    noSpeechDetected: "कोई स्पष्ट आवाज़ नहीं मिली।",
    processVoiceFailed: "आपकी आवाज़ प्रोसेस नहीं हो सकी।",
    browserSttNotSupported:
      "इस ब्राउज़र में speech recognition समर्थित नहीं है। कृपया Chrome उपयोग करें या backend mode चुनें।",
    noSpeechRetry: "कोई आवाज़ नहीं मिली। कृपया फिर से बोलें।",
    micPermissionDenied: "माइक्रोफोन अनुमति नहीं मिली। कृपया माइक्रोफोन अनुमति दें।",
    speechError: "Speech recognition त्रुटि",
    noAudioRecorded: "कोई ऑडियो रिकॉर्ड नहीं हुआ। कृपया फिर से प्रयास करें।",
    notConnected: "सर्वर से कनेक्ट नहीं है।",
    processRecordedAudioFailed: "रिकॉर्ड की गई आवाज़ प्रोसेस नहीं हो सकी।",
    micDenied:
      "माइक्रोफोन अनुमति अस्वीकृत हुई। कृपया माइक्रोफोन अनुमति दें।",
    noMicFound:
      "कोई माइक्रोफोन नहीं मिला। कृपया माइक्रोफोन जोड़कर फिर से प्रयास करें।",
    micAccessFailed: "माइक्रोफोन एक्सेस नहीं हो पाया। कृपया फिर से प्रयास करें।",
    processing: "प्रोसेस हो रहा है...",
    startRecording: "रिकॉर्डिंग शुरू करें",
    stopRecording: "रिकॉर्डिंग रोकें",
    listening: "सुन रहा है",
    recording: "रिकॉर्डिंग",
    speakNow: "अब बोलें",
    processingVoice: "आपकी आवाज़ प्रोसेस की जा रही है...",
    sttMode: "STT मोड",
    sttFree: "मुफ्त ब्राउज़र speech recognition",
    sttBackend: "बैकएंड ऑडियो अपलोड",
    youSaid: "आपने कहा",
    recordingCompleted: "रिकॉर्डिंग पूरी हुई",
  },
};

function VoiceControls({ socket, onTranscript, language = "en" }) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [error, setError] = useState("");
  const [recordingTime, setRecordingTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [serverMessage, setServerMessage] = useState("");
  const [transcription, setTranscription] = useState("");
  const [transcriptionError, setTranscriptionError] = useState("");
  const [sttMode, setSttMode] = useState("backend");

  const t = voiceText[language] || voiceText.en;

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const browserRecognitionRef = useRef(null);

  useEffect(() => {
    const BrowserSpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (BrowserSpeechRecognition) {
      setSttMode("browser");
    }
  }, []);

  useEffect(() => {
  if (!socket) return;

  const handleTranscriptionResult = (data) => {
    console.log("Transcription result:", data);

    setIsProcessing(false);

    if (data.success && data.text) {
      setTranscription(data.text);
      setTranscriptionError("");

      if (onTranscript) {
        onTranscript(data.text);
      }
    } else {
      setTranscriptionError(
        t.noSpeechDetected
      );
    }
  };

  const handleTranscriptionError = (data) => {
    console.error("Transcription error:", data);

    setIsProcessing(false);

    setTranscriptionError(
      data.message ||
        t.processVoiceFailed
    );
  };

  socket.on(
    "transcription-result",
    handleTranscriptionResult
  );

  socket.on(
    "transcription-error",
    handleTranscriptionError
  );

  return () => {
    socket.off(
      "transcription-result",
      handleTranscriptionResult
    );

    socket.off(
      "transcription-error",
      handleTranscriptionError
    );
  };
}, [socket, onTranscript, t.noSpeechDetected, t.processVoiceFailed]);

  const startBrowserRecognition = () => {
    const BrowserSpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!BrowserSpeechRecognition) {
      setError(
        t.browserSttNotSupported
      );
      return;
    }

    const recognition = new BrowserSpeechRecognition();

    recognition.lang = language === "hi" ? "hi-IN" : "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    browserRecognitionRef.current = recognition;

    recognition.onresult = (event) => {
      let finalTranscript = "";

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index += 1
      ) {
        const result = event.results[index];

        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        }
      }

      if (finalTranscript.trim()) {
        const cleanedTranscript = finalTranscript.trim();

        setTranscription(cleanedTranscript);
        setTranscriptionError("");

        if (onTranscript) {
          onTranscript(cleanedTranscript);
        }
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "no-speech") {
        setTranscriptionError(t.noSpeechRetry);
      } else if (event.error === "not-allowed") {
        setTranscriptionError(
          t.micPermissionDenied
        );
      } else {
        setTranscriptionError(`${t.speechError}: ${event.error}`);
      }
    };

    recognition.onend = () => {
      clearInterval(timerRef.current);
      setIsRecording(false);
    };

    recognition.start();
  };

  const startRecording = async () => {
    if (sttMode === "browser") {
      setTranscription("");
      setTranscriptionError("");
      setError("");
      setAudioUrl(null);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((previousTime) => previousTime + 1);
      }, 1000);

      setIsRecording(true);
      startBrowserRecognition();
      return;
    }

    try {
      setTranscription("");
      setTranscriptionError("");
      setError("");
      setAudioUrl(null);
      setRecordingTime(0);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
  try {
    const audioBlob = new Blob(audioChunksRef.current, {
      type: "audio/webm",
    });

    if (audioBlob.size === 0) {
      setError(t.noAudioRecorded);
      return;
    }

    const url = URL.createObjectURL(audioBlob);

    setAudioUrl(url);

    console.log("Audio Blob:", audioBlob);
    console.log("Audio size:", audioBlob.size);

    if (!socket || !socket.connected) {
      setError(t.notConnected);
      return;
    }

    setIsProcessing(true);

    const audioBuffer = await audioBlob.arrayBuffer();

    socket.emit("user-audio", {
      audio: audioBuffer,
      mimeType: audioBlob.type,
    });

    console.log("Audio sent to backend");
  } catch (error) {
    console.error("Audio processing error:", error);

    setIsProcessing(false);

    setError(t.processRecordedAudioFailed);
  } finally {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
    }
  }
};
      timerRef.current = setInterval(() => {
        setRecordingTime((previousTime) => previousTime + 1);
      }, 1000);

      mediaRecorder.start();

      setIsRecording(true);

      console.log("Recording started");
    } catch (err) {
      console.error("Microphone error:", err);

      if (err.name === "NotAllowedError") {
        setError(
          t.micDenied
        );
      } else if (err.name === "NotFoundError") {
        setError(
          t.noMicFound
        );
      } else {
        setError(t.micAccessFailed);
      }
    }
  };

  const stopRecording = () => {
    if (sttMode === "browser") {
      if (browserRecognitionRef.current) {
        browserRecognitionRef.current.stop();
      }

      clearInterval(timerRef.current);
      setIsRecording(false);
      return;
    }

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();

      clearInterval(timerRef.current);

      setIsRecording(false);

      console.log("Recording stopped");
    }
  };

  return (
    <div className="voice-controls">
      {!isRecording ? (
  <button
    className="record-button"
    onClick={startRecording}
    disabled={isProcessing}
  >
    {isProcessing ? t.processing : `🎤 ${t.startRecording}`}
  </button>
) : (
        <button
          className="stop-button"
          onClick={stopRecording}
        >
          ⏹ {t.stopRecording}
        </button>
      )}

      {isRecording && (
        <p className="recording-status">
          🔴 {sttMode === "browser" ? t.listening : t.recording}... {t.speakNow} ({recordingTime}s)
        </p>
      )}

      {isProcessing && (
        <p className="processing-status">
            ⏳ {t.processingVoice}
        </p>
      )}

      <p className="server-message">
        {t.sttMode}: {sttMode === "browser" ? t.sttFree : t.sttBackend}
      </p>

      {transcription && (
  <div className="transcription-box">
    <h3>{t.youSaid}:</h3>

    <p>{transcription}</p>
  </div>
)}
{transcriptionError && (
  <p className="error-message">
    {transcriptionError}
  </p>
)}
      {serverMessage && (
        <p className="server-message">
            {serverMessage}
        </p>
    )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {audioUrl && (
        <div className="audio-preview">
          <p>{t.recordingCompleted}:</p>

          <audio controls src={audioUrl} />
        </div>
      )}
    </div>
  );
}

export default VoiceControls;