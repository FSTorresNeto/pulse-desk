import { useEffect, useState } from "react";

export type PomodoroMode = "focus" | "short" | "long";

const durations: Record<PomodoroMode, number> = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

export function usePomodoro(initialMode: PomodoroMode = "focus") {
  const [mode, setMode] = useState<PomodoroMode>(initialMode);
  const [secondsLeft, setSecondsLeft] = useState(durations[initialMode]);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(() => {
    const saved = localStorage.getItem("pulsedesk_sessions_today");
    if (!saved) return 0;
    try {
      const data = JSON.parse(saved) as { date: string; sessions: number };
      return data.date === new Date().toISOString().slice(0, 10)
        ? data.sessions
        : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setSecondsLeft((previous) => {
        if (previous <= 1) {
          setIsRunning(false);
          if (mode === "focus") {
            setSessionsCompleted((sessions) => {
              const next = sessions + 1;
              localStorage.setItem(
                "pulsedesk_sessions_today",
                JSON.stringify({
                  date: new Date().toISOString().slice(0, 10),
                  sessions: next,
                }),
              );
              return next;
            });
          }
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning, mode]);

  const switchMode = (nextMode: PomodoroMode) => {
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(durations[nextMode]);
  };

  const reset = () => {
    setIsRunning(false);
    setSecondsLeft(durations[mode]);
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
    return `${minutes}:${remainingSeconds}`;
  };

  return {
    mode,
    secondsLeft,
    isRunning,
    sessionsCompleted,
    setIsRunning,
    switchMode,
    reset,
    formattedTime: formatTime(secondsLeft),
  };
}
