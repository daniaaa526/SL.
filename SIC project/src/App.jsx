import React, { useState, useEffect, useRef } from "react";
import { Trash2, Mic } from "lucide-react";

export default function App() {
  const videoRef = useRef(null);
  const [livePred, setLivePred] = useState("-");
  const [text, setText] = useState("");
  const [buffer, setBuffer] = useState([]);
  const [lastCommitted, setLastCommitted] = useState("");
  const [voices, setVoices] = useState([]);
  const [voiceIndex, setVoiceIndex] = useState(0);
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const BUFFER_SIZE = 5;

  useEffect(() => {
    const populateVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);
    };
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }, []);

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch((err) => console.error("Webcam error:", err));
  }, []);

  const speakText = (t) => {
    if (!t) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(t);
    if (voices[voiceIndex]) utter.voice = voices[voiceIndex];
    utter.rate = rate;
    utter.pitch = pitch;
    window.speechSynthesis.speak(utter);
  };

  const commitLabel = (label) => {
    let newText = text;
    if (label === "NOTHING") return;
    if (label === "DELETE") {
      newText = newText.slice(0, -1);
    } else if (label === "SPACE") {
      newText += " ";
      if (autoSpeak) speakText(newText.trim());
    } else {
      newText += label;
    }
    setText(newText);
  };

  const onModelPrediction = (label, confidence = 1.0) => {
    setLivePred(`${label} (${(confidence * 100).toFixed(0)}%)`);
    const newBuffer = [...buffer, label].slice(-BUFFER_SIZE);
    setBuffer(newBuffer);
    const counts = {};
    newBuffer.forEach((l) => (counts[l] = (counts[l] || 0) + 1));
    let [mode, modeCount] = [null, 0];
    for (const k in counts) {
      if (counts[k] > modeCount) {
        mode = k;
        modeCount = counts[k];
      }
    }
    if (modeCount >= 3 && mode !== lastCommitted) {
      setLastCommitted(mode);
      commitLabel(mode);
    }
  };

  useEffect(() => {
    window.onModelPrediction = onModelPrediction;
  }, [buffer, lastCommitted, text]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl">
        <h1 className="text-4xl font-bold text-center text-indigo-700 mb-6">
          SL → Speech Translator
        </h1>

        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="rounded-xl shadow-md border border-gray-400 w-full mb-4"
        ></video>

        <div className="text-center text-lg mb-4">
          Live prediction:{" "}
          <span className="font-semibold text-indigo-600">{livePred}</span>
        </div>

        <textarea
          className="w-full p-4 rounded-lg border border-gray-300 shadow-md text-lg focus:ring-2 focus:ring-indigo-400"
          rows="4"
          value={text}
          readOnly
        ></textarea>

        <div className="mt-4 flex flex-wrap gap-3 justify-center">
          <label className="flex items-center space-x-2 text-gray-700 bg-gray-100 px-3 py-2 rounded-lg shadow">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
            />
            <span>Auto-speak on SPACE</span>
          </label>

          <button
            onClick={() => speakText(text)}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-800 text-white rounded-lg shadow-md transform hover:scale-105 transition duration-200"
          >
            <Mic size={18} /> Speak Now
          </button>

          <button
            onClick={() => setText("")}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-red-500 to-red-700 text-white rounded-lg shadow-md transform hover:scale-105 transition duration-200"
          >
            <Trash2 size={18} /> Clear Text
          </button>
        </div>

        <div className="mt-6 bg-gray-50 p-4 rounded-xl shadow-inner">
          <h2 className="font-semibold mb-3 text-gray-800">Voice Settings</h2>

          <div className="mb-4">
            <label className="block mb-1">Voice</label>
            <select
              value={voiceIndex}
              onChange={(e) => setVoiceIndex(parseInt(e.target.value))}
              className="w-full p-2 border rounded-lg"
            >
              {voices.map((v, i) => (
                <option key={i} value={i}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-4 mb-4">
            <label className="text-gray-700 font-medium">Rate</label>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              className="w-1/2 accent-indigo-600"
            />
            <span className="text-gray-600">{rate.toFixed(1)}</span>
          </div>

          <div className="flex items-center space-x-4">
            <label className="text-gray-700 font-medium">Pitch</label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={pitch}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              className="w-1/2 accent-indigo-600"
            />
            <span className="text-gray-600">{pitch.toFixed(1)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
