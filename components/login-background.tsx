"use client";

import { useRef, useEffect } from "react";
import gsap from "gsap";

export function LoginBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const blobsRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const blobs = blobsRef.current.filter(Boolean);
      blobs.forEach((blob, i) => {
        const x = (i % 2 === 0 ? 1 : -1) * (12 + i * 5);
        const y = (i % 3 === 0 ? 1 : -1) * (8 + i * 3);
        gsap.to(blob, {
          x: `${x}%`,
          y: `${y}%`,
          duration: 9 + i,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: i * 0.5,
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
      style={{ background: "linear-gradient(135deg, hsl(211 36% 18%) 0%, hsl(211 36% 28%) 50%, hsl(211 36% 22%) 100%)" }}
    >
      <div
        ref={(el) => { if (el) blobsRef.current[0] = el; }}
        className="absolute -left-[20%] top-[10%] size-[min(80vw,500px)] rounded-full opacity-[0.15]"
        style={{ background: "radial-gradient(circle, hsl(211 50% 55% / 0.5) 0%, transparent 70%)" }}
      />
      <div
        ref={(el) => { if (el) blobsRef.current[1] = el; }}
        className="absolute -right-[15%] top-[50%] size-[min(70vw,400px)] rounded-full opacity-[0.12]"
        style={{ background: "radial-gradient(circle, hsl(160 60% 45% / 0.4) 0%, transparent 70%)" }}
      />
      <div
        ref={(el) => { if (el) blobsRef.current[2] = el; }}
        className="absolute bottom-[5%] left-[30%] size-[min(60vw,350px)] rounded-full opacity-[0.1]"
        style={{ background: "radial-gradient(circle, hsl(211 36% 50% / 0.3) 0%, transparent 70%)" }}
      />
      <div
        ref={(el) => { if (el) blobsRef.current[3] = el; }}
        className="absolute right-[25%] top-[15%] size-[min(50vw,300px)] rounded-full opacity-[0.08]"
        style={{ background: "radial-gradient(circle, hsl(45 80% 60% / 0.2) 0%, transparent 70%)" }}
      />
    </div>
  );
}
