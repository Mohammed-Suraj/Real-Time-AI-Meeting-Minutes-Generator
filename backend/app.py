from flask import send_from_directory
import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import requests
import time
from dotenv import load_dotenv
from datetime import datetime
from summarizer import summarize

load_dotenv()

app = Flask(__name__)
CORS(app)

DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")
DEEPGRAM_URL = "https://api.deepgram.com/v1/listen"


# ===========================
# DEEPGRAM TRANSCRIPTION CORE
# ===========================
def transcribe_audio(audio_bytes):
    headers = {
        "Authorization": f"Token {DEEPGRAM_API_KEY}",
        "Content-Type": "audio/wav"
    }

    params = {
        "model": "nova-2",
        "punctuate": "true",
        "smart_format": "true",
        "diarize": "false"
    }

    try:
        response = requests.post(
            DEEPGRAM_URL,
            headers=headers,
            params=params,
            data=audio_bytes,
            timeout=20
        )

        if response.status_code != 200:
            print("Deepgram Error:", response.text)
            return None

        data = response.json()

        transcript = data["results"]["channels"][0]["alternatives"][0].get("transcript", "")

        if not transcript.strip():
            return None

        return transcript

    except Exception as e:
        print("Deepgram Crash:", e)
        return None


# ===========================
# HEALTH CHECK
# ===========================
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "timestamp": datetime.now().isoformat()
    })


# ===========================
# AUDIO UPLOAD ENDPOINT
# ===========================
@app.route("/upload_audio", methods=["POST"])
def upload_audio():
    start_time = time.time()

    try:
        if "audio" not in request.files:
            return jsonify({"error": "No audio uploaded"}), 400

        audio_file = request.files["audio"]
        audio_bytes = audio_file.read()

        if len(audio_bytes) == 0:
            return jsonify({"error": "Empty audio"}), 400

        transcript_text = transcribe_audio(audio_bytes)

        if not transcript_text:
            return jsonify({
                "status": "completed",
                "transcript": [{"speaker": "System", "text": "No speech detected in audio"}],
                "summary": "No speech detected. Please upload clearer audio."
            })

        summary_text = summarize(transcript_text, is_final=True)

        return jsonify({
            "status": "completed",
            "transcript": [{"speaker": "Speaker", "text": transcript_text}],
            "summary": summary_text,
            "duration": f"{time.time() - start_time:.1f}s"
        })

    except Exception as e:
        return jsonify({
            "status": "failed",
            "error": str(e)
        })


# ===========================
# LIVE TEXT SUMMARY ENDPOINT
# ===========================
@app.route("/summarize_live", methods=["POST"])
def summarize_live():
    data = request.json
    text = data.get("text", "")

    if len(text.strip()) < 10:
        return jsonify({"summary": ""})

    summary = summarize(text)
    return jsonify({"summary": summary})


if __name__ == "__main__":
    print("🚀 SERVER RUNNING: http://localhost:5001")
    app.run(port=5001, debug=True)
@app.route("/")
def serve_frontend():
    return send_from_directory("../frontend/build", "index.html")

@app.route("/<path:path>")
def serve_static_files(path):
    return send_from_directory("../frontend/build", path)
