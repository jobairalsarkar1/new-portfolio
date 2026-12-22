"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { unlock } from "./actions";

const LENGTH = 4;

export default function CodeEntry({ lockedUntil }: { lockedUntil: string | null }) {
  const router = useRouter();
  const [chars, setChars] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(lockedUntil);
  const [now, setNow] = useState(() => Date.now());
  const [pending, startTransition] = useTransition();
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!locked) {
      boxes.current[0]?.focus();
      return;
    }
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= new Date(locked).getTime()) setLocked(null);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [locked]);

  const submit = (value: string[]) => {
    const code = value.join("");
    if (code.length < LENGTH) {
      setError("Enter all four characters.");
      boxes.current[value.findIndex((char) => !char)]?.focus();
      return;
    }
    startTransition(async () => {
      const result = await unlock(code);
      if (result.ok) {
        router.refresh();
        return;
      }
      setChars(Array(LENGTH).fill(""));
      if ("lockedUntil" in result) {
        setError("");
        setLocked(result.lockedUntil);
        return;
      }
      setError(result.error);
      boxes.current[0]?.focus();
    });
  };

  const type = (index: number, raw: string) => {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const next = [...chars];
    if (clean.length > 1) {
      clean.slice(0, LENGTH - index).split("").forEach((char, offset) => (next[index + offset] = char));
    } else {
      next[index] = clean;
    }
    setChars(next);
    setError("");
    const filled = next.findIndex((char) => !char);
    if (filled === -1) submit(next);
    else if (clean) boxes.current[Math.min(index + clean.length, LENGTH - 1)]?.focus();
  };

  if (locked) {
    const minutes = Math.max(1, Math.ceil((new Date(locked).getTime() - now) / 60_000));
    return (
      <main className="pb-wrap pb-center">
        <Brand />
        <h1>Too many wrong codes</h1>
        <p className="pb-sub">
          Try again in {minutes} {minutes === 1 ? "minute" : "minutes"}.
        </p>
      </main>
    );
  }

  return (
    <main className="pb-wrap pb-center">
      <Brand />
      <h1>Enter your code</h1>
      <p className="pb-sub">Four characters from your card. Each one works once.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(chars);
        }}
      >
        <div className="pb-boxes">
          {chars.map((char, index) => (
            <input
              key={index}
              ref={(element) => {
                boxes.current[index] = element;
              }}
              value={char}
              onChange={(event) => {
                const value = event.target.value;
                // Typing into a filled box keeps only the new character.
                type(index, char && value.length === 2 ? value.replace(char, "") : value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Backspace" && !char && index > 0) boxes.current[index - 1]?.focus();
              }}
              onFocus={(event) => event.target.select()}
              aria-label={`Code character ${index + 1}`}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={pending}
            />
          ))}
        </div>
        <p className="pb-error" role="alert">
          {error}
        </p>
        <button className="pb-button pb-primary" type="submit" disabled={pending}>
          {pending ? "Checking…" : "Open my files"}
        </button>
      </form>
    </main>
  );
}

export function Brand() {
  return (
    <div className="pb-brand">
      <i aria-hidden />
      Jobair&rsquo;s print box
    </div>
  );
}
