import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error(
    "WARNING: GEMINI_API_KEY is missing."
  );
} else {
  console.log(
    "Gemini API Key loaded: YES"
  );
}


/* =====================================================
   GEMINI CLIENT
===================================================== */

const ai = new GoogleGenAI({
  apiKey: API_KEY,
});


/*
  Current model you were using successfully.
*/

const MODEL = "gemini-3.6-flash";


/* =====================================================
   SLEEP
===================================================== */

const sleep = (ms) =>
  new Promise((resolve) =>
    setTimeout(resolve, ms)
  );


/* =====================================================
   NORMALIZE TEXT
===================================================== */

const normalizeText = (text = "") => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[.,!?]/g, " ")
    .replace(/\s+/g, " ");
};


/* =====================================================
   NORMALIZE PATIENT DATA
===================================================== */

const normalizePatientData = (data = {}) => {
  return {
    name: data.name || null,

    mainConcern:
      data.mainConcern || null,

    duration:
      data.duration || null,

    severity:
      data.severity || null,

    relatedSymptoms:
      Array.isArray(data.relatedSymptoms)
        ? data.relatedSymptoms
        : [],

    additionalDetails:
      data.additionalDetails || {},
  };
};


/* =====================================================
   EXTRACT SYMPTOMS
===================================================== */

const detectSymptoms = (text = "") => {
  const normalized =
    normalizeText(text);

  const symptoms = [];

  const symptomPatterns = {
    nausea: [
      "nausea",
      "nauja",
      "nauseous",
    ],

    dizziness: [
      "dizziness",
      "dizzy",
      "diziness",
    ],

    fever: [
      "fever",
      "temperature",
    ],

    vomiting: [
      "vomiting",
      "vomit",
      "throwing up",
    ],

    weakness: [
      "weakness",
      "weak",
      "tiredness",
    ],

    "chest pain": [
      "chest pain",
      "pain in chest",
    ],

    "breathing difficulty": [
      "difficulty breathing",
      "breathing problem",
      "shortness of breath",
      "breathlessness",
    ],

    cough: [
      "cough",
      "coughing",
    ],

    "sore throat": [
      "sore throat",
      "throat pain",
    ],
  };

  for (const [symptom, patterns] of Object.entries(
    symptomPatterns
  )) {
    if (
      patterns.some((pattern) =>
        normalized.includes(pattern)
      )
    ) {
      symptoms.push(symptom);
    }
  }

  return symptoms;
};


/* =====================================================
   EXTRACT NAME
===================================================== */

const extractName = (text = "") => {
  const cleaned =
    text.trim();

  if (!cleaned) {
    return null;
  }


  /*
    My name is Ram
    I am Ram
  */

  const patterns = [
    /my name is\s+([a-zA-Z]+)/i,
    /i am\s+([a-zA-Z]+)/i,
    /i'm\s+([a-zA-Z]+)/i,
    /this is\s+([a-zA-Z]+)/i,
  ];

  for (const pattern of patterns) {
    const match =
      cleaned.match(pattern);

    if (match?.[1]) {
      return match[1];
    }
  }


  /*
    Single word answer:
    Ram
    Sushant
  */

  const words =
    cleaned
      .replace(/[.,!?]/g, "")
      .split(/\s+/)
      .filter(Boolean);

  if (
    words.length === 1 &&
    /^[a-zA-Z]+$/.test(words[0])
  ) {
    return words[0];
  }

  return null;
};


/* =====================================================
   EXTRACT HEALTH CONCERN
===================================================== */

const extractMainConcern = (text = "") => {
  const normalized =
    normalizeText(text);

  const concerns = [
    "headache",
    "back pain",
    "stomach pain",
    "chest pain",
    "neck pain",
    "leg pain",
    "knee pain",
    "tooth pain",
    "fever",
    "cough",
    "cold",
    "dizziness",
    "weakness",
    "breathing problem",
    "shortness of breath",
    "vomiting",
    "diarrhea",
    "sore throat",
  ];

  for (const concern of concerns) {
    if (normalized.includes(concern)) {
      return concern;
    }
  }

  return null;
};


/* =====================================================
   EXTRACT DURATION
===================================================== */

const extractDuration = (text = "") => {
  const normalized =
    normalizeText(text);

  const durationPattern =
    /(?:for|since|around|about|nearly|approximately)?\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|an)\s+(day|days|week|weeks|month|months|year|years|hour|hours)/i;

  const match =
    normalized.match(durationPattern);

  if (match) {
    return `${match[1]} ${match[2]}`;
  }

  return null;
};


/* =====================================================
   EXTRACT SEVERITY
===================================================== */

const extractSeverity = (text = "") => {
  const normalized =
    normalizeText(text);

  const patterns = [
    /(\d+)\s*(?:out of|\/)\s*10/i,
    /(?:around|about|approximately)?\s*(\d+)\s*(?:out of ten)/i,
  ];

  for (const pattern of patterns) {
    const match =
      normalized.match(pattern);

    if (match?.[1]) {

      const number =
        Number(match[1]);

      if (
        number >= 1 &&
        number <= 10
      ) {
        return `${number}/10`;
      }
    }
  }

  return null;
};


/* =====================================================
   FAST LOCAL EXTRACTION

   Used before calling Gemini.

   This makes the application:
   - faster
   - cheaper
   - less affected by API quota
   - able to handle simple answers
===================================================== */

export const extractBasicHealthInfo = ({
  userMessage,
  patientData = {},
  symptomsAsked = false,
}) => {

  const currentData =
    normalizePatientData(patientData);

  const result = {
    ...currentData,
  };


  /* NAME */

  if (!result.name) {

    const name =
      extractName(userMessage);

    if (name) {
      result.name = name;
    }
  }


  /* MAIN CONCERN */

  if (!result.mainConcern) {

    const concern =
      extractMainConcern(userMessage);

    if (concern) {
      result.mainConcern = concern;
    }
  }


  /* DURATION */

  if (!result.duration) {

    const duration =
      extractDuration(userMessage);

    if (duration) {
      result.duration = duration;
    }
  }


  /* SEVERITY */

  if (!result.severity) {

    const severity =
      extractSeverity(userMessage);

    if (severity) {
      result.severity = severity;
    }
  }


  /* RELATED SYMPTOMS */

  const symptoms =
    detectSymptoms(userMessage);

  if (symptoms.length > 0) {

    result.relatedSymptoms = [
      ...new Set([
        ...(result.relatedSymptoms || []),
        ...symptoms,
      ]),
    ];
  }


  return result;
};


/* =====================================================
   EXTRACT JSON FROM GEMINI
===================================================== */

const extractJSON = (text) => {

  if (!text) {
    throw new Error(
      "Empty response from Gemini"
    );
  }

  let cleaned =
    text.trim();

  cleaned = cleaned
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const firstBrace =
    cleaned.indexOf("{");

  const lastBrace =
    cleaned.lastIndexOf("}");

  if (
    firstBrace === -1 ||
    lastBrace === -1
  ) {
    throw new Error(
      "Gemini did not return valid JSON"
    );
  }

  cleaned =
    cleaned.substring(
      firstBrace,
      lastBrace + 1
    );

  /*
    Sometimes malformed output
    contains escaped quotes.
  */

  cleaned = cleaned.replace(
    /\\"/g,
    '"'
  );

  return JSON.parse(cleaned);
};


/* =====================================================
   CALL GEMINI

   Only 1 retry to avoid slow responses.
===================================================== */

const callGemini = async (
  prompt
) => {

  let lastError;

  for (
    let attempt = 1;
    attempt <= 2;
    attempt++
  ) {

    try {

      console.log(
        `Gemini request attempt ${attempt}/2`
      );

      const response =
        await ai.models.generateContent({
          model: MODEL,

          contents: prompt,

          config: {
            temperature: 0.1,

            maxOutputTokens: 500,

            responseMimeType:
              "application/json",
          },
        });


      const text =
        response.text?.trim();


      console.log(
        "Gemini raw response:",
        text
      );


      if (!text) {
        throw new Error(
          "Gemini returned empty response"
        );
      }

      return extractJSON(text);

    } catch (error) {

      lastError = error;

      console.error(
        `Gemini attempt ${attempt} failed:`,
        error.message
      );


      /*
        Do not retry quota errors.
        Retrying makes response slower.
      */

      if (
        error.message?.includes("429") ||
        error.message?.includes("RESOURCE_EXHAUSTED")
      ) {
        break;
      }


      if (attempt < 2) {

        await sleep(700);

      }
    }
  }

  throw lastError;
};


/* =====================================================
   INITIAL QUESTION

   No Gemini API call.
   Faster response.
===================================================== */

export const getInitialHealthQuestion =
  async ({
    language = "en",
  } = {}) => {

    return {
      reply:
        language === "hi"
          ? "Namaste. Basic health screening shuru karne ke liye, kripya apna naam batayein."
          : "Hello. To begin your basic health screening, could you please tell me your name?",

      patientData: {
        name: null,
        mainConcern: null,
        duration: null,
        severity: null,
        relatedSymptoms: [],
        additionalDetails: {},
      },

      flags: [],

      isComplete: false,
    };
  };


/* =====================================================
   PROCESS HEALTH MESSAGE WITH GEMINI
===================================================== */

export const processHealthMessage =
  async ({
    userMessage,
    patientData,
    language = "en",
    symptomsAsked = false,
  }) => {

    const currentData =
      normalizePatientData(
        patientData
      );


    const prompt = `
You are an AI assistant for a BASIC HEALTH SCREENING APPLICATION.

Your role is to collect and organize health information.

You MUST NOT diagnose a disease.
You MUST NOT prescribe medicine.
You MUST NOT claim to be a doctor.

CURRENT PATIENT DATA:

${JSON.stringify(currentData)}

USER'S NEW MESSAGE:

"${userMessage}"

LANGUAGE:

${language === "hi"
  ? "Hindi"
  : "English"}

TASK:

Analyze the new user message and update patient information.

IMPORTANT RULES:

1. Preserve all existing patient data.

2. Never replace existing valid information with null.

3. Correct obvious speech-to-text mistakes where possible.

4. Extract additional symptoms.

5. The screening information already includes:
   - Name
   - Main health concern
   - Duration
   - Severity

6. Do not ask these questions again if the data already exists.

7. The user has already been asked about additional symptoms:
${symptomsAsked ? "YES" : "NO"}

8. Give a short natural response.

9. If all information has been collected, say:

"Thank you. I have collected the basic health screening information. Is there anything else you would like to add?"

10. Set "isComplete" to true when all basic information is available.

RETURN ONLY VALID JSON.

EXACT FORMAT:

{
  "reply": "string",
  "patientData": {
    "name": null,
    "mainConcern": null,
    "duration": null,
    "severity": null,
    "relatedSymptoms": [],
    "additionalDetails": {}
  },
  "flags": [],
  "isComplete": false
}

NO MARKDOWN.
NO BACKTICKS.
NO EXTRA TEXT.
ONLY JSON.
`;


    const result =
      await callGemini(prompt);


    return {

      reply:
        result.reply ||
        "Thank you. I have collected the basic health information. Is there anything else you would like to add?",

      patientData:
        normalizePatientData(
          result.patientData
        ),

      flags:
        Array.isArray(
          result.flags
        )
          ? result.flags
          : [],

      isComplete:
        Boolean(
          result.isComplete
        ),
    };
  };