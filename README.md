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


How the Application Works

The overall workflow of the application is:

User
  │
  ▼
Voice Input / Text Input
  │
  ▼
Browser Speech-to-Text
  │
  ▼
React Frontend
  │
  ▼
Socket.IO
  │
  ▼
Node.js + Express Backend
  │
  ▼
Google Gemini AI
  │
  ▼
Extract Patient Information
  │
  ▼
Check Missing Information
  │
  ▼
Generate Relevant Follow-up Question
  │
  ▼
Send Response to Frontend
  │
  ▼
Display / Text-to-Speech
  │
  ▼
Complete Screening
  │
  ▼
Generate Health Screening Report
How to Use the Application
Step 1: Start the Application

First, start both the frontend and backend servers.

Open the application in your browser.

Click the Start Call button to begin a new health screening session.

Installation Guide
Prerequisites

Make sure you have the following installed:

Node.js
npm
A Google Gemini API Key

Check your Node.js version:

node -v

Check your npm version:

npm -v
Backend Setup

Open a terminal and navigate to the server folder:

cd server

Install the required dependencies:

npm install

If dependencies are missing, install them manually:

npm install express cors dotenv socket.io @google/genai
Environment Variables

Inside the server folder, create a file named:

.env

Add the following:

GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000

Example:

GEMINI_API_KEY=AIzaXXXXXXXXXXXXXXXXXXXXXXXXXXXX
PORT=5000

Do not share or upload your actual API key.

Start the Backend Server

Inside the server folder, run:

node server.js

If the server starts successfully, you should see:

Gemini API Key loaded: YES
Speech-to-Text: Free browser STT
Server is running on port 5000

The backend runs on:

http://localhost:5000
Frontend Setup

Open another terminal.

Navigate to the frontend folder:

cd client

Install dependencies:

npm install

Start the development server:

npm run dev

Vite will display a URL similar to:

http://localhost:5173

Open this URL in your browser.

Running the Complete Application

You need to run both servers.

Terminal 1: Backend
cd server
node server.js

Backend:

http://localhost:5000
Terminal 2: Frontend
cd client
npm run dev

Frontend:

http://localhost:5173

Open the frontend URL in your browser and start the health screening.
