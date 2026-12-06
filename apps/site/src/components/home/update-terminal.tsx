"use client";

import { useEffect, useRef, useState } from "react";
import { updateDemo } from "./content";

const fullCommand = updateDemo.command.length;
const lastStep = fullCommand + updateDemo.output.length;

/** Reads a duration token from the page, in milliseconds. */
function durationToken(name: string, fallback: number): number {
  // Minified CSS may write the value in seconds (".32s") rather than milliseconds.
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith("ms") ? value : raw.endsWith("s") ? value * 1000 : value;
}

/**
 * The terminal of the "Update without losing your edits" card. In view it types the command, then
 * shows the output a line at a time, holds and starts again; the loop pauses while the card is off
 * screen or the tab is hidden. With reduced motion, or before it runs, the full output shows.
 */
export function UpdateTerminal() {
  const ref = useRef<HTMLDivElement>(null);
  // One step per typed character, then one per output line; the last step is the full output.
  const [step, setStep] = useState(lastStep);
  const [running, setRunning] = useState(false);
  const started = useRef(false);
  const typed = Math.min(step, fullCommand);
  const lines = Math.max(0, step - fullCommand);

  useEffect(() => {
    const element = ref.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let inView = false;
    const update = () => setRunning(inView && !document.hidden);
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        update();
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    if (!started.current) {
      started.current = true;
      setStep(0);
      return;
    }
    // One character per stagger step, one output line per slow step, then a hold of two loops.
    const delay =
      step < fullCommand
        ? durationToken("--stagger", 40)
        : step < lastStep
          ? durationToken("--duration-slow", 320)
          : durationToken("--duration-loop", 1600) * 2;
    const timer = setTimeout(() => setStep(step < lastStep ? step + 1 : 0), delay);
    return () => clearTimeout(timer);
  }, [running, step]);

  return (
    <div
      ref={ref}
      data-slot="update-terminal"
      className="flex h-full min-h-44 flex-col overflow-hidden rounded-lg bg-code-surface font-mono text-code-text text-xs leading-6 sm:text-[0.8125rem]"
    >
      {/* Screen readers get the whole transcript once; the typing is only drawn. */}
      <p className="sr-only">
        {`$ ${updateDemo.command}. `}
        {updateDemo.output
          .map((line) => (line.tone === "success" ? `✔ ${line.text}` : line.text))
          .join(". ")}
      </p>
      <div aria-hidden="true" className="flex h-full flex-col">
        <div className="border-code-comment/30 border-b px-3.5 py-2.5">
          <span className="me-2 text-code-comment">$</span>
          <span data-slot="terminal-command">{updateDemo.command.slice(0, typed)}</span>
          {typed < fullCommand ? (
            <span className="ms-px inline-block h-3.5 w-1.5 translate-y-0.5 bg-code-text" />
          ) : null}
        </div>
        <ol data-slot="terminal-output" className="flex flex-col px-3.5 py-2.5">
          {updateDemo.output.slice(0, lines).map((line) => (
            <li
              key={line.text}
              className={`flex items-center gap-2 ${line.tone === "comment" ? "text-code-comment" : ""}`}
            >
              {line.tone === "success" ? <span className="text-code-success">✔</span> : null}
              {line.text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
