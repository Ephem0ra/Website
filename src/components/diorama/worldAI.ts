/* THE EVOLUTION OF ARTIFICIAL INTELLIGENCE — the single-world campus.

   A futuristic AI research site on the floating cutaway block: three data
   halls with glass inspection fronts and ~500 instanced GPU racks, an
   open rack annex, a cooling plant (three towers + four CRAC units),
   a lattice-pylon substation, autonomous AGVs, a construction crew, a
   fiber/data spine feeding a central exchange hub, monitoring screens for
   the evaluation phase and edge terminals that light up on deployment.

   This file is the COMPOSER: it owns the shared materials and context and
   wires the per-domain modules under ai/ (halls, racks, cooling, power,
   fiber, life, ops, grounds — one senior-expert session per module file;
   neuralNet.ts supplies the floating network as its own World). Each
   module's apply/tick is a deterministic function of t (scrub-safe):
   infrastructure rises in PHASE 2 (4…12), the data center in PHASE 3
   (12…22), hardware lands in PHASE 4 (22…32), data flows from PHASE 6
   (40…46), evaluation screens run in PHASE 8 (52…56), deployment
   terminals light up in PHASE 9 (56…59). */

import {
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Group,
} from "three";
import {
  PALETTE,
  type InfoEntry,
  type World,
} from "./theme";
import {
  HALLS,
  ANNEX,
  ANNEX_ROWS,
  ANNEX_COLS,
  RACK_TOTAL,
  HUB,
  FIBER_RUNS,
  rackFaceTexture,
  type AiCtx,
  type AiMaterials,
  type AiModule,
} from "./ai/context";
import { buildHalls } from "./ai/halls";
import { buildRacks } from "./ai/racks";
import { buildCooling } from "./ai/cooling";
import { buildPower } from "./ai/power";
import { buildFiber } from "./ai/fiber";
import { buildLife } from "./ai/life";
import { buildOps } from "./ai/ops";
import { buildGrounds } from "./ai/grounds";

export function buildAIWorld(): World {
  const group = new Group();
  group.name = "aiWorld";
  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  /* Shared materials — built once, owned by the composer, used by all
     modules through ctx. Module-specific materials stay in the modules. */
  const ledTex = track(rackFaceTexture());
  const mats: AiMaterials = {
    wall: track(new MeshStandardMaterial({
      color: 0x2a3138, roughness: 0.5, metalness: 0.5, envMapIntensity: 1.1,
    })),
    roof: track(new MeshStandardMaterial({
      color: 0x171c22, roughness: 0.55, metalness: 0.6, envMapIntensity: 0.9,
    })),
    glass: track(new MeshPhysicalMaterial({
      color: PALETTE.glassTint, roughness: 0.06, metalness: 0.1,
      transparent: true, opacity: 0.3, envMapIntensity: 1.8,
      side: 2 /* DoubleSide */,
    })),
    frame: track(new MeshStandardMaterial({
      color: PALETTE.titanium, roughness: 0.4, metalness: 0.8,
    })),
    slab: track(new MeshStandardMaterial({
      color: 0x0d1014, roughness: 0.28, metalness: 0.6, envMapIntensity: 1.2,
    })),
    rack: track(new MeshStandardMaterial({
      color: 0x14171c, roughness: 0.45, metalness: 0.7,
    })),
    led: track(new MeshStandardMaterial({
      color: 0x0a0d12, emissive: 0xffffff, emissiveIntensity: 0.85,
      emissiveMap: ledTex, map: ledTex,
      roughness: 0.4, metalness: 0.3,
    })),
  };

  const ctx: AiCtx = {
    group,
    track,
    mats,
    layout: {
      HALLS,
      ANNEX,
      ANNEX_ROWS,
      ANNEX_COLS,
      RACK_TOTAL,
      HUB,
      FIBER_RUNS,
    },
  };

  const halls = buildHalls(ctx);
  const racks = buildRacks(ctx);
  const cooling = buildCooling(ctx);
  const power = buildPower(ctx);
  const fiber = buildFiber(ctx);
  const life = buildLife(ctx);
  const ops = buildOps(ctx);
  const grounds = buildGrounds(ctx);
  const modules: AiModule[] = [halls, racks, cooling, power, fiber, life, ops, grounds];

  /* ================= Timeline application ================= */
  const apply = (t: number, sun: Parameters<AiModule["apply"]>[1]) => {
    for (const m of modules) m.apply(t, sun);
  };

  const tick = (dt: number, t: number) => {
    for (const m of modules) m.tick(dt, t);
  };

  /* ================= Info + pickables ================= */
  const infos: InfoEntry[] = [
    {
      id: "data-center",
      title: "AI Data Center",
      body: "Server halls with glass inspection fronts: ~500 GPU racks in cold-aisle rows, LED activity per machine, rooftop HVAC and a monitoring mast. Compute made architectural.",
      task: "Houses the GPU racks that train and run the AI — the compute heart of the campus.",
      relates: "Powered by the substation, cooled by the cooling plant; the racks below build the neural network floating above the roofs.",
    },
    {
      id: "cooling",
      title: "Cooling Plant",
      body: "Three cooling towers and four CRAC units feed the halls through coolant runs — a data center is, before all else, a thermodynamic machine.",
      task: "Carries away the heat of the racks. The fans spin up as the machines come online — compute only keeps running if cooling keeps running.",
      relates: "Serves the data center halls next door; powered through the substation.",
    },
    {
      id: "substation",
      title: "Power Substation",
      body: "A lattice feed pylon with catenary lines, a transformer yard of four units, an MV switchgear annex and a cable trench into the halls.",
      task: "Converts grid power and distributes it to every hall, rack and cooling unit — AI compute is an energy story.",
      relates: "Feeds the data center and the cooling plant; without this small yard every flickering rack would go dark.",
    },
    {
      id: "agv",
      title: "Autonomous Site",
      body: "AGV units patrol a supply loop while the construction crew works the aisles.",
      task: "Keeps the site supplied during installation: AGVs move material, the crew finishes the racks.",
      relates: "Active while the compute deployment phase installs the machines; the finished campus runs itself.",
    },
    {
      id: "hub",
      title: "Data Exchange Hub",
      body: "The spine where everything meets: fiber trasses from every hall terminate here, and data streams flow through the exchange.",
      task: "Routes training data into the campus and the finished model out to the edge.",
      relates: "Connects the halls to the neural network above and, at deployment, to the terminals on the platform edge.",
    },
  ];

  halls.pickables.forEach((p) => { p.userData.info = infos[0]; });
  cooling.pickables.forEach((p) => { p.userData.info = infos[1]; });
  power.pickables.forEach((p) => { p.userData.info = infos[2]; });
  life.pickables.forEach((p) => { p.userData.info = infos[3]; });
  fiber.pickables.forEach((p) => { p.userData.info = infos[4]; });

  const pickables = [
    ...halls.pickables,
    ...cooling.pickables,
    ...power.pickables,
    ...life.pickables,
    ...fiber.pickables,
  ];

  return {
    group, apply, tick, pickables,
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}
