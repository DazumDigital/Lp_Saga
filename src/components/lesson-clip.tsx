"use client";

import { useEffect, useRef } from "react";

export function LessonClip({
  src,
  poster,
  captions,
}: {
  src: string;
  poster: string;
  captions: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const synchronize = () => {
      video.autoplay = !reducedMotion.matches;
      if (reducedMotion.matches) video.pause();
      // O navegador pode bloquear autoplay; os controles continuam disponíveis.
      else void video.play().catch(() => {});
    };
    synchronize();
    reducedMotion.addEventListener("change", synchronize);
    return () => reducedMotion.removeEventListener("change", synchronize);
  }, [src]);

  return (
    <video
      ref={ref}
      className="course-video"
      src={src}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      controls
      preload="metadata"
      aria-label="Trecho da aula de pronúncia com Leonardo Hermes"
    >
      <track kind="captions" src={captions} srcLang="pt-BR" label="Português" default />
      Seu navegador não suporta vídeo. A aula está disponível pela Kiwify.
    </video>
  );
}
