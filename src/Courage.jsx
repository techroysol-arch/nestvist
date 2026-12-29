import { useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import "./Courage.css";

const lines = [
  ["The cheat code to life is just having", "delusional confidence."],
  ["Apply with the confidence of someone who already has", "the offer letter."],
  ["You’ve imagined rejection in detail.", "Give success a turn."],
  ["Let them tell you no.", "Stop doing their job."],
  ["What if you’re exactly who they hoped would apply?", "Send it."],
  ["The audacity to try is how you get", "the experience they want."],
  ["Somebody’s going to get that email.", "Why not you?"],
  ["Your dream job is allowed to be", "your first big break."],
  ["You can be nervous and still", "press submit."],
  ["Act like you belong in the room.", "Start with the application."],
  [
    "You’ve talked yourself out of enough things.",
    "Talk yourself into this one.",
  ],
  ["Be a little delusional about your potential.", "Be honest on your CV."],
];

export default function Courage() {
  const [index, setIndex] = useState(() => {
    const day = Math.floor(Date.now()/86400000);
    try {
      const start = Number(localStorage.getItem("nv-quote-start")) || day;
      localStorage.setItem("nv-quote-start",String(start));
      return Math.max(0, day-start) % lines.length;
    } catch { return 0; }
  });
  const [lead, accent] = lines[index];
  return (
    <aside className="courage" aria-label="Daily courage">
      <div className="courage-label">
        <Sparkles aria-hidden="true" /> Daily dose of audacity
      </div>
      <div aria-live="polite">
        <strong key={index}>
          {lead} <em>{accent}</em>
        </strong>
      </div>
      <svg className="quote-flight" viewBox="0 0 330 170" aria-hidden="true">
        <path
          d="M0 149C154 169 169 51 106 76S124 182 233 66"
          stroke="#6391ff"
          strokeWidth="2"
          strokeDasharray="5 6"
          fill="none"
        />
        <g className="plane">
          <path d="M154 46L298 12 228 90 211 66Z" fill="#fff" />
          <path d="M154 46L298 12 211 66Z" fill="#739aff" />
          <path d="M211 66L298 12 223 75 205 98Z" fill="#143fbf" />
          <path d="M205 98L223 75 238 82Z" fill="#072d99" />
          <path d="M223 75L298 12 266 103Z" fill="#336aff" />
        </g>
        <path
          d="M146 7l4 13 13 4-13 4-4 13-4-13-13-4 13-4zm142 97 3 10 10 3-10 3-3 10-3-10-10-3 10-3z"
          fill="#5687ff"
        />
      </svg>
      <div className="quote-nav">
        <button
          aria-label="Previous encouraging quote"
          onClick={() => setIndex((index + lines.length - 1) % lines.length)}
        >
          <ArrowLeft />
        </button>
        <span>
          {String(index + 1).padStart(2, "0")} / {lines.length}
        </span>
        <button
          aria-label="Next encouraging quote"
          onClick={() => setIndex((index + 1) % lines.length)}
        >
          <ArrowRight />
        </button>
      </div>
    </aside>
  );
}
