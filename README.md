# AI Health Screening Application

An AI-powered health screening application that allows users to interact with an AI Nurse through voice or text.

The application collects basic health information such as:

- Patient name
- Main health concern
- Duration of symptoms
- Severity level
- Related symptoms
- Additional information

The application uses Google Gemini AI to understand the user's responses and ask relevant follow-up questions based on the information already provided.

> **Disclaimer:** This application is designed for basic health information collection and screening purposes only. It does not diagnose diseases, prescribe medicine, or replace a qualified healthcare professional.

---

# Features

- AI-powered health screening conversation
- Voice input using browser Speech Recognition
- Text-based input
- AI-generated follow-up questions
- Google Gemini AI integration
- Real-time communication using Socket.IO
- Patient information extraction
- Dynamic conversation flow
- Session-based patient data
- English and Hindi language support
- Text-to-Speech support
- Speech-to-Text support
- Health screening report generation
- Conversation transcript
- Follow-up flags for important symptoms

---

# Technology Stack

## Frontend

- React.js
- JavaScript
- CSS
- Vite
- Socket.IO Client
- Browser Speech Recognition API
- Browser Speech Synthesis API

## Backend

- Node.js
- Express.js
- Socket.IO
- Google Gemini AI
- dotenv
- CORS

---

# Project Structure

```text
ai-health-screening/
│
├── client/
│   │
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── ...
│   │
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   │
│   ├── services/
│   │   └── healthAI.js
│   │
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── .gitignore
│
└── README.md
