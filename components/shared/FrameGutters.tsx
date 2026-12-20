"use client";

import { useEffect, useRef } from "react";
import { joinClasses } from "@/components/shared/shellStyles";

/**
 * Ambient dot field in the gutters either side of the content frame.
 *
 * Two fixed bands hang off the frame edges on wide viewports. Each draws a
 * muted dot grid plus a primary-tinted copy revealed around the pointer.
 * Coordinates are written straight to CSS variables, so pointer movement
 * never re-renders React. The layer is inert and only listens when visible.
 */

const BAND =
  "absolute inset-y-0 w-48 [mask-image:linear-gradient(to_bottom,transparent,black_6rem,black_calc(100%_-_6rem),transparent)]";

const FIELD_FADE = {
  left: "[mask-image:linear-gradient(to_left,black,transparent_78%)]",
  right: "[mask-image:linear-gradient(to_right,black,transparent_78%)]",
};

export function FrameGutters() {
  const leftLit = useRef<HTMLDivElement>(null);
  const rightLit = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia(
      "(min-width: 80rem) and (hover: hover) and (pointer: fine)"
    );
    const MASK_REACH_PX = 128;
    let boxes: {
      el: HTMLDivElement;
      left: number;
      right: number;
      top: number;
      lit: boolean;
    }[] = [];

    const measure = () => {
      boxes = [];
      for (const el of [leftLit.current, rightLit.current]) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        boxes.push({
          el,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          lit: false,
        });
      }
    };

    let frame = 0;
    let clientX = 0;
    let clientY = 0;

    const paint = () => {
      frame = 0;
      for (const box of boxes) {
        const nearBand =
          clientX >= box.left - MASK_REACH_PX &&
          clientX <= box.right + MASK_REACH_PX;
        if (nearBand) {
          box.el.style.setProperty("--gutter-x", `${clientX - box.left}px`);
          box.el.style.setProperty("--gutter-y", `${clientY - box.top}px`);
          if (!box.lit) {
            box.el.style.setProperty("--gutter-lit", "1");
            box.lit = true;
          }
        } else if (box.lit) {
          box.el.style.setProperty("--gutter-lit", "0");
          box.lit = false;
        }
      }
    };

    let measured = false;
    const invalidateMeasure = () => {
      measured = false;
      boxes = [];
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!measured) {
        measure();
        measured = true;
      }
      clientX = event.clientX;
      clientY = event.clientY;
      if (frame === 0) frame = requestAnimationFrame(paint);
    };

    const dim = () => {
      for (const box of boxes) {
        if (box.lit) {
          box.el.style.setProperty("--gutter-lit", "0");
          box.lit = false;
        }
      }
    };

    const stopListening = () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", invalidateMeasure);
      document.documentElement.removeEventListener("pointerleave", dim);
      window.removeEventListener("blur", dim);
      dim();
      invalidateMeasure();
    };

    const updateListeners = () => {
      if (!query.matches) {
        stopListening();
        return;
      }
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("resize", invalidateMeasure);
      document.documentElement.addEventListener("pointerleave", dim);
      window.addEventListener("blur", dim);
    };

    updateListeners();
    query.addEventListener("change", updateListeners);

    return () => {
      query.removeEventListener("change", updateListeners);
      stopListening();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-frame-gutters=""
      className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden select-none xl:block"
    >
      <div className="relative mx-auto h-full w-full max-w-[var(--frame-max-w)]">
        <div className={joinClasses(BAND, "right-full")}>
          <div className={joinClasses("absolute inset-0", FIELD_FADE.left)}>
            <div className="frame-gutter-dots absolute inset-0" />
            <div
              ref={leftLit}
              className="frame-gutter-dots-lit absolute inset-0"
            />
          </div>
        </div>

        <div className={joinClasses(BAND, "left-full")}>
          <div className={joinClasses("absolute inset-0", FIELD_FADE.right)}>
            <div className="frame-gutter-dots absolute inset-0" />
            <div
              ref={rightLit}
              className="frame-gutter-dots-lit absolute inset-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
