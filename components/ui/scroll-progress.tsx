"use client"

import { useEffect, useRef } from "react"
import { joinClasses } from "@/components/shared/shellStyles"

export function ScrollProgress({
  className,
}: {
  className?: string
}) {
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = 0
    const paint = () => {
      frame = 0
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress = docHeight > 0 ? Math.min(window.scrollY / docHeight, 1) : 0
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`
      }
    }
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(paint)
    }

    paint()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })

    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className={joinClasses(
        "pointer-events-none fixed inset-x-0 top-0 z-50 h-px bg-border",
        className
      )}
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-primary transition-transform duration-75 ease-out"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  )
}
