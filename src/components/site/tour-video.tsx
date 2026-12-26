"use client";

import { useRef, useState } from "react";

/** The 75 second tour. It loads only when someone presses play. */
export function TourVideo({ className }: { className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <div id="video" className={className}>
      <video
        ref={video}
        src="/site/tour.mp4"
        poster="/site/tour.jpg"
        preload="none"
        playsInline
        controls={playing}
        onPlay={() => setPlaying(true)}
        aria-label="A 75 second tour of Cactus, with captions on screen and music"
        className="block size-full object-cover"
      />
      {!playing && (
        <button
          type="button"
          aria-label="Play the 75 second video"
          onClick={() => {
            setPlaying(true);
            void video.current?.play().catch(() => {});
          }}
          className="absolute inset-0 flex size-full items-center justify-center"
        >
          <span className="flex size-[clamp(56px,8vw,104px)] items-center justify-center rounded-full bg-[#0af97a]">
            <svg viewBox="0 0 24 24" fill="#03031c" stroke="#03031c" strokeWidth="3" strokeLinejoin="round" aria-hidden="true" className="ml-[7%] size-[38%]">
              <path d="M6 4l14 8-14 8z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
