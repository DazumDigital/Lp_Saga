import Image from "next/image";
import { LessonClip } from "@/components/lesson-clip";
import { courseCover, courseVideo, type CourseVideo } from "@/lib/content";

export function CourseMedia({ video = courseVideo }: { video?: CourseVideo | null }) {
  return (
    <div className={`cover-hover${video ? " course-media-video" : ""}${video?.aspectRatio === "9:16" ? " course-media-portrait" : ""}`}>
      <div className="cover-frame">
        {video?.kind === "file" ? (
          <LessonClip src={video.src} poster={courseCover.src} captions={video.captions} />
        ) : video?.kind === "embed" ? (
          <iframe className="course-video" src={video.src} title={video.title} loading="lazy" allow="fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        ) : (
          <Image src={courseCover.src} alt={courseCover.alt} width={courseCover.width} height={courseCover.height} sizes="(max-width: 600px) 180px, 480px" unoptimized preload className="course-cover" />
        )}
      </div>
    </div>
  );
}
