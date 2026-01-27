Real-Time AI Meeting Minutes Generator

A real-time AI-powered web application that captures live meeting audio, converts speech into text, and generates structured meeting minutes including key points, decisions, and action items.
Built for modern virtual meetings, this tool helps automate documentation and reduce manual note-taking using speech recognition + AI summarization.

Designed for:

Online meeting transcription

AI-generated meeting summaries

Easy to use and downlaod as pdf

Productivity automation

Daily Process for final outcome:

Day 1:

Project idea finalized
Researched speech-to-text APIs

Day 2:

Flask backend setup
API integration started

Day 3:

React frontend created
Basic UI layout built

Day 4:

Live microphone transcription added
Real-time transcript display enabled

Day 5:
Audio upload feature implemented
AI summary system added

Day 6:

Improved summary accuracy
Fixed errors & optimized performance

Day 7:

Cleaned GitHub repo
UI polished & project finalized

--How It Works (System Flow):
1️⃣ Live Audio Capture
The app records microphone audio in real-time using the browser Speech API.
2️⃣ Audio Upload Mode
Users can upload recorded meeting audio (WAV / MP3).
Audio is processed using Deepgram Speech-to-Text.
3️⃣ Real-Time Transcription
Speech is converted into live transcript text displayed instantly in the UI.
4️⃣ AI Summary Engine

A custom summarization engine extracts:

✅ Key discussion points
✅ Decisions made
✅ Action items
✅ Important topics
⚠️ The summary is generated ONLY from actual transcript text — no fake filler.
5️⃣ Export & Review
Users can:
Download summaries as PDF
Reset session
View transcript & summary on a single live dashboard

----Key Features:

✔ Real-time live transcription

✔ Audio upload transcription

✔ AI meeting summary generator

✔ Extracts Key Points / Decisions / Action Items

✔ Speaker-aware transcript (if supported)

✔ Single-page dashboard — no redirects

✔ Fast processing (20s timeout safe mode)

✔ Modern black-and-white SaaS UI

✔ PDF export

✔ Error-safe fallback system

---Tech Stack:

Frontend:

React.js
Web Speech API
Tailored modern UI (Black & White Theme)

Backend:

Python (Flask)
Deepgram Speech-to-Text API
Custom NLP summarizer
Flask CORS + REST API

📂 Project Structure


Real-Time-AI-Meeting-Minutes-Generator/
│
├── backend/
│   ├── app.py              # Flask API server
│   ├── summarizer.py       # AI summary logic
│   ├── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.js          # Main React UI
│   │   ├── styles.css
│   ├── public/
│   ├── package.json
│
└── README.md
Example Output

Transcript
"We decided to launch next week. Suraj will finalize backend."
Summary
KEY POINTS

Product launch planned
Backend nearing completion
DECISIONS
Launch approved
ACTION ITEMS
Suraj to finalize backend
🧩 Known Limitations

Cannot directly record Google Meet participants (browser security)

Summary quality depends on audio clarity

Best results with clear voice recordings
Screen shot of final out come:
<img width="1817" height="796" alt="image" src="https://github.com/user-attachments/assets/4e735962-68d1-461f-a7c5-a26e622a258f" />

👨‍💻 Author
Suraj
AI Meeting Intelligence Project — 2026
