🌸 MindBloom Frontend

A clean and intuitive frontend interface for MindBloom, a wellness and journaling web application designed to help users track their mood, reflect on their thoughts, and build healthier habits.

Features
 Daily mood check-ins
 Personal journaling system
 Mood trends visualization
 Calendar for tracking events and deadlines
 Weekly reflection questionnaire
 Voice check-in (record → Whisper transcription → emotion & risk analysis)
 AI-written wellbeing recommendations
 Clean, aesthetic, and user-friendly UI
 
Tech Stack
 React (Vite)
 JavaScript (ES6+)
 HTML5 & CSS3
 Inline styling (custom UI components)
 Web Audio API (mic capture + WAV encoding)

🚀 Running the app

The frontend needs the Flask backend to be running, otherwise the AI
analysis buttons will show an error. See ../Backend/README.md for the full
setup.

1. Clone the repository
git clone <repo-link>
cd Major-Project/frontend
2. Install dependencies
npm install
3. Run the development server
npm run dev

Then open the app in your browser at:

http://localhost:5173

The Vite dev server proxies all /api requests to
http://localhost:5000 (see vite.config.js), so the frontend talks to Flask
using the same origin and CORS is not an issue.

🎤 Voice check-in

Go to Daily Check-in and switch to the 🎙️ Speak tab.

Click the microphone, speak, then click again to stop (max 60 seconds).
The audio is decoded and re-encoded to 16 kHz mono WAV in the browser —
the format the backend's Whisper transcriber requires — then posted to
/api/voice-predict.

Requires microphone permission, and must be opened on localhost or HTTPS.

📁 Project structure

src/
├── App.jsx                  # all pages + shared UI (Card, SubmitBtn, …)
├── theme.js                 # shared colour palette (C)
├── components/
│   └── VoiceRecorder.jsx    # mic button, live waveform, timer
└── lib/
    └── voiceRecorder.js     # mic capture + WAV normalisation

🔧 Useful commands

npm run dev      # start dev server
npm run build    # production build into dist/
npm run preview  # preview the production build
npm run lint     # check for lint errors
