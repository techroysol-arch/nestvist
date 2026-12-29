import { useState } from "react";
import { Play } from "lucide-react";
import "./VistaFilm.css";

export default function VistaFilm({ id, Brand }) {
  // YouTube loads only after the visitor presses play.
  const [playing, setPlaying] = useState(false);
  return (
    <div
      className="scene story vista"
      role="region"
      aria-label="The story behind NESVIST"
    >
      <div className="wrap">
        <div className="vista-label">Our story</div>
        <h2>
          Why we built <Brand inline />
        </h2>
        <p>
          NESVIST comes from “next vista.” We built it to help you find opportunities you didn’t know were within reach.
        </p>
        <div className="vista-player">
          {playing ? (
            <iframe
              src={
                "https://www.youtube-nocookie.com/embed/" +
                id +
                "?autoplay=1&playsinline=1&rel=0"
              }
              title="Why we built NESVIST"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <button
              aria-label="Play video: Why we built NESVIST, 1 minute 42 seconds"
              onClick={() => setPlaying(true)}
            >
              <img src="/vista-poster.jpg" alt="" loading="lazy" />
              <span className="vista-play">
                <Play />
              </span>
              <span className="vista-caption">Watch the film</span>
              <span className="vista-time">01:42</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
