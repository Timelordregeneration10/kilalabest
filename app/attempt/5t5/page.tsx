"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import useWindow from "@/app/hooks/useWindow";
import useScroll from "@/app/hooks/useScroll";
export default function Page() {
  const { scrollTop, scrollDirection } = useScroll();

  const { width: kilaInnerWidth, height: kilaInnerHeight } = useWindow();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const t5tTopRef = useRef<HTMLImageElement | null>(null);
  const t5tBottomRef = useRef<HTMLImageElement | null>(null);
  const t5tBgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (t5tBottomRef.current && t5tTopRef.current && t5tBgRef.current) {
      // if (scrollDirection === "up") {
      //   t5tBottomRef.current.style.transitionTimingFunction = "cubic-bezier(0.33,1,1,1)";
      //   t5tTopRef.current.style.transitionTimingFunction = "cubic-bezier(0.66,1,1,1)";
      // } else if (scrollDirection === "down") {
      //   t5tBottomRef.current.style.transitionTimingFunction = "cubic-bezier(0.66,1,1,1)";
      //   t5tTopRef.current.style.transitionTimingFunction = "cubic-bezier(0.33,1,1,1)";
      // }
      t5tBgRef.current.style.transform = `translateY(-${
        scrollTop
      }px)`;
      t5tBottomRef.current.style.transform = `translateY(-${
        scrollTop
      }px)`;
      t5tTopRef.current.style.transform = `translateY(-${
        scrollTop
      }px)`;
    }
  }, [kilaInnerHeight, scrollTop, scrollDirection]);

  useEffect(() => {
    if (t5tBgRef.current && scrollRef.current) {
      scrollRef.current.style.height =
        String(t5tBgRef.current.scrollHeight) + "px";
    }
  }, [kilaInnerWidth, kilaInnerHeight]);

  return (
    <div
      className="w-full min-h-screen relative overflow-hidden bg-black"
      style={{ height: '6000px' }}
      ref={scrollRef}
    >
      <div
        className="w-full min-h-screen fixed top-0 left-0 z-[21]"
      >
        <Image
          ref={t5tBgRef}
          width={790}
          height={1991}
          src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/5t5bg.webp"
          alt="5t5-bg"
          className="w-screen object-cover relative transition-transform ease-[cubic-bezier(0.33,1,1,1)] duration-400"
        />
        <Image
          ref={t5tTopRef}
          width={653}
          height={2172}
          src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/5t5png.webp"
          alt="5t5-top"
          className="w-[30%] object-contain absolute z-[22] top-[40%] right-[10%] transition-transform ease-[cubic-bezier(0.66,1,1,1)] duration-400"
          style={{
            clipPath: "polygon(0 0, 100% 0, 100% 50%, 0 50%)"
          }}
        />
        <Image
          ref={t5tBottomRef}
          width={653}
          height={2172}
          src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/5t5png.webp"
          alt="5t5-bottom"
          className="w-[30%] object-contain absolute z-[22] top-[40%] right-[10%] transition-transform ease-[cubic-bezier(0.33,1,1,1)] duration-400"
          style={{
            clipPath: "polygon(0 50%, 100% 50%, 100% 100%, 0 100%)"
          }}
        />
      </div>
    
    </div>
  );
}
