import Image from "next/image";
import { courseCover, courseVideo, type CourseVideo } from "@/lib/content";

export function CourseMedia({ video = courseVideo }: { video?: CourseVideo | null }) {
  return (
    <div className={`cover-hover${video?.aspectRatio === "9:16" ? " course-media-portrait" : ""}`}>
      <div className="cover-frame">
        {video?.kind === "file" ? (
          <video className="course-video" src={video.src} poster={courseCover.src} controls playsInline preload="none" aria-label="Apresentação do curso com Leonardo Hermes">
            <track kind="captions" src={video.captions} srcLang="pt-BR" label="Português" default />
            Seu navegador não suporta vídeo. A aula está disponível pela Kiwify.
          </video>
        ) : video?.kind === "embed" ? (
          <iframe className="course-video" src={video.src} title={video.title} loading="lazy" allow="fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        ) : (
          <Image src={courseCover.src} alt={courseCover.alt} width={courseCover.width} height={courseCover.height} sizes="(max-width: 600px) 180px, 480px" unoptimized preload className="course-cover" />
        )}
      </div>
    </div>
  );
}
