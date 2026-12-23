# Major-Project-
Title : Emotion and sentiment analysis using in Students Advance AI

*Run project using : pip install -r requirements.txt (No neend to install libraries again)
*http://127.0.0.1:5000/

# 🧠 Mental Health Analysis System

# 🧠 Mental Health Analysis System – Backend

## 📌 Overview

This backend is built using Flask and provides a REST API for analyzing user mental health based on:

* Text input (emotion + sentiment)
* Questionnaire data (stress/risk assessment)

It combines Natural Language Processing (NLP) and Machine Learning (ML) to generate a final risk level along with recommendations.

---

## 🚀 Features

* 🔹 Emotion Detection using Transformer-based model
* 🔹 Stress/Risk Prediction using ML model
* 🔹 Hybrid Intelligence (combines emotion + risk score)
* 🔹 Recommendation System based on final risk
* 🔹 REST API for frontend integration
* 🔹 Robust error handling

---

## 🧱 Project Structure

```
backend/
│
├── data/
│   ├── bert/
│   │   ├── dev.tsv
│   │   ├── test.tsv
│   │   ├── emotions.txt
│   │   └── sentiment140_clean.csv
│   │
│   └── risk/
│       └── StressLevelDataset.csv
│
├── services/
│   ├── bert_model.py        # Emotion detection model
│   ├── risk_model.py        # Stress prediction model
│   ├── data_preprocessing.py
│   ├── test_bert.py
│   └── test_data.py
│
├── app.py                  # Main Flask API
├── models.py
├── utils.py
├── requirements.txt
└── venv/ (ignored)
```

# 🚀 Running the Project

MindBloom has a Flask backend and a React (Vite) frontend. **They must run in two separate terminals.**

### One-time setup

**Terminal 1 — Backend** (only needed the first time):

```bash
cd Backend
python -m venv venv

# Windows
.\venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
pip install -r req.txt          # voice: whisper, transformers, torch, sounddevice, scipy
```

> `req.txt` contains the **voice** dependencies your teammate added. It is a
> separate file from `requirements.txt`, so **both** must be installed.

**Copy the environment file and add your Gemini key:**

```bash
copy .env.example .env
```

Then open `.env` and paste your key from https://aistudio.google.com/apikey :

```
GEMINI_API_KEY=your_key_here
```

> Without a key the app still runs — it just falls back to built-in
> CASTLE-aligned recommendations instead of AI-written ones.

**Terminal 2 — Frontend** (only needed the first time):

```bash
cd frontend
npm install
```

---

### Every time you run the project

You need **two terminals open at the same time**.

**Terminal 1 — start the backend:**

```bash
cd Backend
.\venv\Scripts\activate
python app.py
```

Wait for this line (first run downloads ~280 MB of AI models, so it is slow):

```
 * Running on http://127.0.0.1:5000
```

**Terminal 2 — start the frontend:**

```bash
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## 🎤 Using the Voice Check-in

1. Go to **Daily Check-in** in the sidebar (or click **Voice Check-in** on the Dashboard)
2. Switch to the **🎙️ Speak** tab
3. Click the microphone and speak (maximum 60 seconds)
4. Click again to stop, or wait for the ring to fill
5. Whisper transcribes your speech, BERT detects emotion, and Gemini writes a
   personalised recommendation
6. Confirm the mood and press **Save to Journal**

**Notes**
- The browser will ask for microphone permission — choose **Allow**
- The mic only works on `localhost` or **HTTPS** (not plain `http://` on a LAN IP)
- Your audio is converted to 16 kHz mono WAV in the browser and is never stored —
  it is processed and discarded

---

## 🔌 Verifying the API manually (optional)

With the backend running, test the text endpoint:

```bash
curl -X POST http://127.0.0.1:5000/api/predict ^
  -H "Content-Type: application/json" ^
  -d "{\"text\":\"I feel stressed about my exam\",\"questionnaire\":{\"anxiety_level\":4,\"self_esteem\":2,\"sleep_quality\":2,\"academic_pressure\":5,\"social_support\":3}}"
```

Or record from the mic with your teammate's script:

```bash
python test_voice_mic.py
```

---

## 🛑 Stopping the servers

Press `Ctrl + C` in both terminals. If something is stuck on a port:

```powershell
netstat -ano | findstr :5000
taskkill /PID <pid> /F
```

---

## ⚠️ Common issues

| Problem | Fix |
|---|---|
| `No module named 'whisper'` | Run `pip install -r req.txt` in the activated venv |
| `No module named 'soundfile'` | `pip install soundfile` |
| "Could not reach the backend" in the UI | The Flask server is not running — start Terminal 1 |
| `WARNING: GEMINI_API_KEY not set` | Expected without a key; add one to `.env` to enable AI text |
| "We could not detect any speech in that recording" | The mic sent silence. Check it is unmuted and set as the default input device, then use the **MIC** level bar in the recorder to confirm it moves while you speak. |
| Transcript shows odd numbers like `1.5% 2.5%` | Old backend. Whisper invents text for silence. Update `services/voice_transcriber.py` (silence guard) and restart Flask. |
| Mic level bar stays empty while speaking | The browser is using the wrong input device. Click the 🔒/🎤 icon in the address bar → Site settings → Microphone → **Allow**, and pick the right device in Windows Sound settings. |
| Transcripts feel inaccurate | Whisper model is set in `services/voice_transcriber.py` as `WHISPER_MODEL`. Use `"small"` (accurate) or `"medium"` (best, slower). |
| Microphone blocked / greyed out | Allow microphone for `localhost:5173` in the browser's site settings |
| Port 5000 already in use | Close the other Flask instance, or stop the process using the port |
| First run feels frozen | It is downloading Whisper + BERT models (`base` ~140 MB, `small` ~460 MB). This is one-time only |

---


## 🔗 API Endpoint

### POST `/predict`

#### Request Body

```
{
  "text": "I feel stressed and anxious",
  "questionnaire": {
    "anxiety_level": 14,
    "self_esteem": 20,
    "sleep_quality": 2,
    "academic_pressure": 3,
    "social_support": 2
  }
}
```

---

## 📤 Response

```
{
  "input": "I feel stressed and anxious",
  "analysis": {
    "emotion": "sadness",
    "risk_score": 1,
    "final_risk": "Medium",
    "recommendation": "Try relaxation techniques and take regular breaks."
  },
  "status": "success"
}
```

---

## 🧠 System Workflow

1. User input (text + questionnaire)
2. Text → Emotion detection (BERT model)
3. Questionnaire → Risk prediction (ML model)
4. Hybrid logic combines both outputs
5. Final risk level generated
6. Recommendation provided

---

## ⚠️ Notes

* Datasets are **not included in the repository** (managed locally)
* Virtual environment (`venv/`) is ignored via `.gitignore`
* Flask development server is used (not for production)

---

## 🔮 Future Improvements

* Chatbot integration
* Multi-language support
* Real-time monitoring system
* Deployment (AWS / GCP)
* Advanced dashboard

---

## 👥 Team

Developed as a final year major project by a team of four members.

---

## 📄 License

This project is for academic and research purposes.


*API Testing:<img width="500" height="150" alt="image" src="https://github.com/user-attachments/assets/57759cf7-6df0-42e4-aa31-5206233d2112" />

<img width="746" height="243" alt="image" src="https://github.com/user-attachments/assets/f0c8fe7f-c946-4558-8b8f-3fca387a2ede" />


