import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";

import {
  getInitialHealthQuestion,
  processHealthMessage,
  extractBasicHealthInfo,
} from "./services/healthAI.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  })
);

app.use(express.json());

const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

console.log(
  "Gemini API Key loaded:",
  process.env.GEMINI_API_KEY ? "YES" : "NO"
);

console.log("Speech-to-Text: Free browser STT");

app.get("/", (req, res) => {
  res.json({
    message: "AI Health Screening Server is running",
  });
});


/* =====================================================
   SESSION MANAGEMENT
===================================================== */

const callSessions = new Map();

const createSession = (language = "en") => {
  return {
    language,

    patientData: {
      name: null,
      mainConcern: null,
      duration: null,
      severity: null,
      relatedSymptoms: [],
      additionalDetails: {},
    },

    flags: [],

    transcript: [],

    completed: false,

    waitingForAdditionalInfo: false,

    symptomsAsked: false,
  };
};


/* =====================================================
   MERGE PATIENT DATA
===================================================== */

const mergePatientData = (oldData, newData) => {
  return {
    name: newData.name || oldData.name || null,

    mainConcern:
      newData.mainConcern ||
      oldData.mainConcern ||
      null,

    duration:
      newData.duration ||
      oldData.duration ||
      null,

    severity:
      newData.severity ||
      oldData.severity ||
      null,

    relatedSymptoms: [
      ...new Set([
        ...(oldData.relatedSymptoms || []),
        ...(newData.relatedSymptoms || []),
      ]),
    ],

    additionalDetails: {
      ...(oldData.additionalDetails || {}),
      ...(newData.additionalDetails || {}),
    },
  };
};


/* =====================================================
   REPORT BUILDER
===================================================== */

const buildReport = (session) => {
  const patient = session.patientData;

  const followUpFlags = [...session.flags];

  if (!patient.name) {
    followUpFlags.push(
      "Patient name was not clearly captured."
    );
  }

  if (!patient.mainConcern) {
    followUpFlags.push(
      "Main health concern was not clearly captured."
    );
  }

  if (!patient.duration) {
    followUpFlags.push(
      "Duration of symptoms was not clearly captured."
    );
  }

  if (!patient.severity) {
    followUpFlags.push(
      "Severity level was not clearly captured."
    );
  }

  const symptoms =
    patient.relatedSymptoms?.length > 0
      ? patient.relatedSymptoms.join(", ")
      : "No additional symptoms reported";

  return {
    completionStatus: session.completed
      ? "Completed basic screening"
      : "Incomplete screening",

    languageUsed:
      session.language === "hi"
        ? "Hindi"
        : "English",

    patientName:
      patient.name || "Not provided",

    mainConcern:
      patient.mainConcern ||
      "Not clearly provided",

    duration:
      patient.duration ||
      "Not clearly provided",

    severity:
      patient.severity ||
      "Not clearly provided",

    relatedSymptoms: symptoms,

    followUpFlags,

    doctorSummary: `
Patient reported ${patient.mainConcern || "an unclear health concern"}.
Duration: ${patient.duration || "not captured"}.
Severity: ${patient.severity || "not captured"}.
Additional symptoms: ${symptoms}.
    `.trim(),

    transcript: session.transcript,
  };
};


/* =====================================================
   CHECK NEGATIVE RESPONSE
===================================================== */

const isNegativeResponse = (text = "") => {
  const normalized = text
    .toLowerCase()
    .trim();

  const negativePatterns = [
    "no",
    "nope",
    "nothing",
    "nothing else",
    "nothing more",
    "no nothing",
    "that's all",
    "that is all",
    "no more",
    "nothing to add",
    "i don't have anything else",
    "i do not have anything else",
    "no i don't",
    "no i do not",
    "no there is nothing else",
    "bas",
    "nahi",
    "kuch nahi",
    "aur kuch nahi",
  ];

  return negativePatterns.some(
    (pattern) =>
      normalized === pattern ||
      normalized.includes(pattern)
  );
};


/* =====================================================
   GET NEXT QUESTION
   This prevents repeated questions
===================================================== */

const getNextQuestion = (session) => {
  const patient = session.patientData;

  if (!patient.name) {
    return session.language === "hi"
      ? "Kripya apna naam batayein."
      : "Could you please tell me your name?";
  }

  if (!patient.mainConcern) {
    return session.language === "hi"
      ? "Aaj aapki mukhya health problem kya hai?"
      : "What is your main health concern today?";
  }

  if (!patient.duration) {
    return session.language === "hi"
      ? "Aapko yeh problem kitne samay se ho rahi hai?"
      : "How long have you been experiencing this problem?";
  }

  if (!patient.severity) {
    return session.language === "hi"
      ? "1 se 10 ke scale par yeh problem kitni severe hai?"
      : "On a scale of 1 to 10, how severe is your problem?";
  }

  if (!session.symptomsAsked) {
    session.symptomsAsked = true;

    return session.language === "hi"
      ? "Kya aapko koi aur symptoms bhi ho rahe hain?"
      : "Are you experiencing any other symptoms?";
  }

  return null;
};


/* =====================================================
   SOCKET CONNECTION
===================================================== */

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);


  /* =====================================================
     START CALL
  ===================================================== */

  socket.on("start-call", async (data = {}) => {
    console.log("Start call event received");

    const language =
      data.language === "hi"
        ? "hi"
        : "en";

    const session = createSession(language);

    callSessions.set(socket.id, session);

    socket.emit("call-started", {
      message: "Call started successfully",
    });

    try {
      const initialResponse =
        await getInitialHealthQuestion({
          language,
        });

      session.transcript.push({
        role: "assistant",
        text: initialResponse.reply,
      });

      socket.emit("ai-message", {
        text: initialResponse.reply,
        language,
      });

    } catch (error) {
      console.error(
        "Initial question error:",
        error.message
      );

      const fallbackQuestion =
        language === "hi"
          ? "Namaste. Basic health screening shuru karne ke liye, kripya apna naam batayein."
          : "Hello. To begin your basic health screening, could you please tell me your name?";

      session.transcript.push({
        role: "assistant",
        text: fallbackQuestion,
      });

      socket.emit("ai-message", {
        text: fallbackQuestion,
        language,
      });
    }
  });


  /* =====================================================
     USER MESSAGE
  ===================================================== */

  socket.on("user-text", async (data = {}) => {
    const userText = data.text?.trim();

    if (!userText) {
      return;
    }

    console.log("User said:", userText);

    const session =
      callSessions.get(socket.id);

    if (!session) {
      socket.emit("ai-message", {
        text: "Please start a new health screening session.",
        language: "en",
      });

      return;
    }


    /* Save user message */

    session.transcript.push({
      role: "user",
      text: userText,
    });


    /* =====================================================
       USER WAS ASKED "ANYTHING ELSE?"
    ===================================================== */

    if (session.waitingForAdditionalInfo) {

      if (isNegativeResponse(userText)) {

        session.completed = true;

        session.waitingForAdditionalInfo = false;

        const completionText =
          session.language === "hi"
            ? "Dhanyavaad. Aapki basic health screening complete ho gayi hai. Ab aap End Call dabakar report dekh sakte hain."
            : "Thank you. Your basic health screening is complete. You can now press End Call to view your report.";

        session.transcript.push({
          role: "assistant",
          text: completionText,
        });

        socket.emit("ai-message", {
          text: completionText,
          language: session.language,
        });

        return;
      }

      session.waitingForAdditionalInfo = false;
    }


    /* =====================================================
       SCREENING ALREADY COMPLETE
    ===================================================== */

    if (session.completed) {

      const completedText =
        session.language === "hi"
          ? "Screening already complete ho chuki hai. Kripya End Call dabakar report dekhein."
          : "The screening is already complete. Please press End Call to view your report.";

      socket.emit("ai-message", {
        text: completedText,
        language: session.language,
      });

      return;
    }


    /* =====================================================
       FIRST: FAST LOCAL EXTRACTION
       This handles simple speech-to-text answers
    ===================================================== */

    const extractedData =
      extractBasicHealthInfo({
        userMessage: userText,
        patientData: session.patientData,
        symptomsAsked: session.symptomsAsked,
      });

    session.patientData = mergePatientData(
      session.patientData,
      extractedData
    );


    /*
      If local extraction already understood
      the important answer, ask the next question
      immediately without wasting a Gemini API call.
    */

    const nextQuestion =
      getNextQuestion(session);

    if (nextQuestion) {

      session.transcript.push({
        role: "assistant",
        text: nextQuestion,
      });

      callSessions.set(
        socket.id,
        session
      );

      socket.emit("ai-message", {
        text: nextQuestion,
        language: session.language,
      });

      return;
    }


    /*
      If all main information is collected,
      ask Gemini for better processing of
      additional symptoms/details.
    */

    try {

      const aiResponse =
        await processHealthMessage({
          userMessage: userText,
          patientData: session.patientData,
          language: session.language,
          symptomsAsked: session.symptomsAsked,
        });


      session.patientData =
        mergePatientData(
          session.patientData,
          aiResponse.patientData
        );


      if (Array.isArray(aiResponse.flags)) {
        session.flags = [
          ...new Set([
            ...session.flags,
            ...aiResponse.flags,
          ]),
        ];
      }


      let reply = aiResponse.reply;


      /*
        If Gemini does not give a useful reply,
        use deterministic flow.
      */

      if (!reply) {

        reply =
          "Thank you. I have collected the basic health information. Is there anything else you would like to add?";
      }


      session.waitingForAdditionalInfo = true;


      session.transcript.push({
        role: "assistant",
        text: reply,
      });


      callSessions.set(
        socket.id,
        session
      );


      socket.emit("ai-message", {
        text: reply,
        language: session.language,
      });

    } catch (error) {

      console.error(
        "Gemini conversation error:",
        error.message
      );


      /*
        Gemini failed, but basic information
        is already collected.
      */

      const fallbackReply =
        session.language === "hi"
          ? "Dhanyavaad. Basic health information collect ho gayi hai. Kya aap kuch aur add karna chahenge?"
          : "Thank you. I have collected the basic health information. Is there anything else you would like to add?";

      session.waitingForAdditionalInfo = true;

      session.transcript.push({
        role: "assistant",
        text: fallbackReply,
      });

      socket.emit("ai-message", {
        text: fallbackReply,
        language: session.language,
      });
    }
  });


  /* =====================================================
     END CALL
  ===================================================== */

  socket.on("end-call", () => {

    console.log("End call event received");

    const session =
      callSessions.get(socket.id);

    if (!session) {
      return;
    }

    const report =
      buildReport(session);

    socket.emit(
      "call-ended-report",
      {
        report,
      }
    );

    callSessions.delete(socket.id);

    console.log("Call session ended");
  });


  /* =====================================================
     DISCONNECT
  ===================================================== */

  socket.on("disconnect", () => {

    callSessions.delete(socket.id);

    console.log(
      "User disconnected:",
      socket.id
    );
  });
});


/* =====================================================
   START SERVER
===================================================== */

httpServer.listen(PORT, () => {
  console.log(
    `Server is running on port ${PORT}`
  );
});