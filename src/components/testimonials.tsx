import Image from "next/image";
import { testimonials, type Testimonial } from "@/lib/content";

export function Testimonials({ items = testimonials }: { items?: Testimonial[] }) {
  if (items.length < 3) return null;
  return (
    <section className="testimonials-section" aria-labelledby="testimonials-title">
      <div className="container">
        <h2 id="testimonials-title">Quem já participou</h2>
        <div className="testimonials-grid">
          {items.slice(0, 6).map((item, index) => (
            <figure key={index} className="testimonial">
              {item.kind === "image" ? (
                <Image src={item.src} alt={item.alt} width={item.width} height={item.height} sizes="(max-width: 600px) 90vw, 360px" />
              ) : (
                <>
                  <blockquote>{item.text}</blockquote>
                  <figcaption>
                    {item.photo ? <Image src={item.photo} alt="" width={40} height={40} /> : null}
                    {item.name}
                  </figcaption>
                </>
              )}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
