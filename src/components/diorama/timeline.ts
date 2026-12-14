/* The master clock: a 60-second AI-construction time-lapse plus a
   cinematic loop tail, fully deterministic.

   Master timeline T (seconds, looping):
     0…60   build — the scrubbable "development sequence"
     60…63  hold the finished AI ecosystem briefly
     63…66  rewind: the world dissolves back to the empty site
   The timeline slider maps to the BUILD range only (0…60); the loop tail
   plays through automatically once PLAYING and is never a scrub target.
   Nothing runs on its own: the experience starts paused — the viewer
   scrubs or presses play.

   Phase table (briefing: The Evolution of Artificial Intelligence):
     P1  0– 4  THE EMPTY SITE          floating terrain block
     P2  4–12  INFRASTRUCTURE          foundations, power, cooling, fiber
     P3 12–22  THE AI DATA CENTER      halls, towers, substation, network
     P4 22–32  HARDWARE INSTALLATION   racks rack-by-rack, robots, workers
     P5 32–40  THE NEURAL NETWORK      thousands of nodes connect above
     P6 40–46  DATA INGESTION          streams pour into the campus
     P7 46–52  AI TRAINING             activation waves, progress rising
     P8 52–56  TESTING & EVALUATION    monitoring stations, safety checks
     P9 56–59  AI DEPLOYMENT           terminals on the edge light up
     P10 59–60 THE FINISHED ECOSYSTEM  peak state */

export const BUILD_SECONDS = 60;
export const HOLD_SECONDS = 3;
export const REWIND_SECONDS = 3;
export const MASTER_SECONDS = BUILD_SECONDS + HOLD_SECONDS + REWIND_SECONDS;

/* 180 simulated development days across the 60-second build. */
export const TOTAL_DAYS = 180;

export interface Phase {
  id: number;
  name: string;
  start: number;
  end: number;
}

export const PHASES: Phase[] = [
  { id: 1, name: "The Empty Site", start: 0, end: 4 },
  { id: 2, name: "Infrastructure", start: 4, end: 12 },
  { id: 3, name: "The AI Data Center", start: 12, end: 22 },
  { id: 4, name: "Hardware Installation", start: 22, end: 32 },
  { id: 5, name: "The Neural Network", start: 32, end: 40 },
  { id: 6, name: "Data Ingestion", start: 40, end: 46 },
  { id: 7, name: "AI Training", start: 46, end: 52 },
  { id: 8, name: "Testing & Evaluation", start: 52, end: 56 },
  { id: 9, name: "AI Deployment", start: 56, end: 59 },
  { id: 10, name: "Finished AI Ecosystem", start: 59, end: 60 },
];

export function phaseAt(t: number): Phase {
  const tt = Math.max(0, Math.min(BUILD_SECONDS, t));
  for (let i = PHASES.length - 1; i >= 0; i -= 1) {
    if (tt >= PHASES[i].start) return PHASES[i];
  }
  return PHASES[0];
}

export function dayAt(t: number): number {
  return Math.max(0, Math.min(TOTAL_DAYS, Math.floor((t / BUILD_SECONDS) * TOTAL_DAYS)));
}

/* Map the master clock to (buildTime, mode). mode: build | hold | rewind. */
export type LoopMode = "build" | "hold" | "rewind";

export function masterToBuild(T: number): { t: number; mode: LoopMode } {
  const m = ((T % MASTER_SECONDS) + MASTER_SECONDS) % MASTER_SECONDS;
  if (m < BUILD_SECONDS) return { t: m, mode: "build" };
  if (m < BUILD_SECONDS + HOLD_SECONDS) return { t: BUILD_SECONDS, mode: "hold" };
  const u = (m - BUILD_SECONDS - HOLD_SECONDS) / REWIND_SECONDS;
  /* easeInOut rewind feels like the documentary reversing its own tape. */
  const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  return { t: BUILD_SECONDS * (1 - e), mode: "rewind" };
}

/* Rapid day/night cycles: exactly 4 cycles across the build (15 s each).
   From t=58 the cycle blends smoothly into a settled permanent night —
   the finale and the hold show the fully glowing night campus. The blend
   is a pure function of t, so scrubbing across 58 plays it both ways. */
export function sunCycle(t: number): {
  dayT: number;
  day: number;
  night: number;
} {
  const cycles = 4;
  const rawDayT = ((Math.max(0, t) / BUILD_SECONDS) * cycles) % 1;
  const settle = Math.max(0, Math.min(1, (t - 58) / 2));
  /* 0.66 sits just past midnight on the cycle → deep, glowing night. */
  const dayT = rawDayT * (1 - settle) + 0.66 * settle;
  const elev = Math.sin(dayT * Math.PI * 2); /* + daylight, − night */
  return {
    dayT,
    day: Math.max(0, elev),
    night: Math.max(0, -elev),
  };
}
