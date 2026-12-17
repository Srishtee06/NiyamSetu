"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import type { MatryoshkaDim, PreprocessingInfo } from "@/lib/types";

export interface SampleQuery {
  id: string;
  label: string;
  query: string;
}

export const SAMPLE_QUERIES: SampleQuery[] = [
  {
    id: "sample-marathi-tax",
    label: "Marathi · Scheme eligibility",
    query: "माझ्या पतीचा आयकर भरला जातो, मला लाडकी बहीण योजनेचा लाभ मिळेल का?",
  },
  {
    id: "sample-hinglish-water",
    label: "Hinglish · Water complaint",
    query: "ward 4 me 3 din se paani nahi aa raha hai, pipeline tut gayi hai",
  },
  {
    id: "sample-hindi-conflict",
    label: "Hindi · Policy comparison",
    query:
      "किसान सम्मान निधि में क्या राज्य और केंद्र की आय सीमा और पात्रता नियम अलग हैं?",
  },
  {
    id: "sample-marathi-pmay",
    label: "Marathi/Hinglish · Housing exclusion",
    query:
      "PMAY gharakul yojana madhe utpanna maryada kiti aahe ani kon apatra aahe?",
  },
];

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface QueryIntakeProps {
  query: string;
  onQueryChange: (val: string) => void;
  onSubmit: (queryToRun?: string) => void;
  loading: boolean;
  activeDim: MatryoshkaDim;
  preprocessing?: PreprocessingInfo;
}

export default function QueryIntake({
  query,
  onQueryChange,
  onSubmit,
  loading,
  preprocessing,
}: QueryIntakeProps) {
  const [listening, setListening] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      setStatusNote(null);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setStatusNote(
        "Browser Speech Input (Client OS — No AI Model) is unavailable in this browser; please type or click a sample query below."
      );
      return;
    }

    const rec = new SpeechCtor();
    rec.lang = "mr-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setStatusNote(
      "Listening via Browser Speech Input (Client OS — No AI Model)..."
    );
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        onQueryChange(transcript);
        setStatusNote(null);
        onSubmit(transcript);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setStatusNote(
        "Microphone unavailable — please type or click any sample query below."
      );
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      onSubmit();
    }
  };

  return (
    <div className="mx-auto max-w-3xl text-left">
      {/* Spacious Centered Search Box */}
      <form
        onSubmit={handleFormSubmit}
        className="mt-8 rounded-3xl border border-gray-200 bg-white p-4 shadow-[0_15px_60px_rgba(80,70,130,0.09)]"
      >
        <div className="flex items-center gap-2 px-3 pb-3 pt-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Enter your query
          </span>
          <span className="ml-auto text-xs text-gray-400">
            Hindi · Marathi · Hinglish · English
          </span>
        </div>

        <textarea
          value={query}
          aria-label="Enter your query"
          maxLength={2000}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="अपनी समस्या यहाँ लिखें... / Describe your grievance..."
          rows={3}
          className="w-full resize-none rounded-xl bg-[#fafafa] p-4 devanagari text-sm leading-6 text-[#111827] outline-none transition focus:ring-2 focus:ring-violet-100"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-2 pb-1">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">
              ◈ Deterministic vector retrieval
            </span>
            <button
              type="button"
              onClick={toggleVoiceInput}
              title="Browser Speech Input (Client OS — No AI Model)"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                listening
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-gray-200 bg-white text-gray-500 hover:border-violet-200 hover:text-violet-700"
              }`}
            >
              {listening ? (
                <MicOff className="h-3 w-3" />
              ) : (
                <Mic className="h-3 w-3" />
              )}
              <span>{listening ? "Listening..." : "Client OS Mic"}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-full bg-[#211d35] px-7 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-violet-800 disabled:opacity-40 cursor-pointer"
          >
            {loading ? "Analyzing…" : "Analyze & Route →"}
          </button>
        </div>

        {statusNote && (
          <p className="mt-2 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-800">
            {statusNote}
          </p>
        )}

        {preprocessing && preprocessing.matched_transliterations.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 px-2 pt-3 text-xs text-gray-500">
            <span className="text-[11px] uppercase tracking-wider text-gray-400">
              NFC + Hinglish:
            </span>
            {preprocessing.matched_transliterations.slice(0, 6).map((tok) => (
              <span
                key={`${tok.source}-${tok.devanagari}`}
                className="rounded-full bg-violet-50 px-2.5 py-0.5 font-mono text-[11px] text-violet-700"
              >
                {tok.source} → {tok.devanagari}
              </span>
            ))}
          </div>
        )}
      </form>

      {/* Spacious Sample Query Pills */}
      <div className="mt-7 text-left">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Try a sample query
        </p>
        <div className="flex flex-wrap gap-2.5">
          {SAMPLE_QUERIES.map((sample) => {
            const isSelected = query.trim() === sample.query.trim();
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setStatusNote(null);
                  onQueryChange(sample.query);
                  onSubmit(sample.query);
                }}
                className={`rounded-full border px-4 py-2 text-xs transition cursor-pointer ${
                  isSelected
                    ? "border-violet-300 bg-violet-50 font-medium text-violet-800"
                    : "border-gray-200 bg-white text-gray-600 hover:border-violet-300 hover:bg-violet-50"
                }`}
              >
                + {sample.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
