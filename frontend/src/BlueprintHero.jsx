import { useEffect, useState } from "react";
import blueprint from "./blueprintMachines.json";

// Cutout photos made by product-photos/hero_blueprint.py, keyed by slug.
const photos = Object.fromEntries(
  Object.entries(import.meta.glob("../../assets/images/hero/*.webp", { eager: true, import: "default" })).map(
    ([path, url]) => [path.split("/").pop().replace(".webp", ""), url]
  )
);

const CYCLE_MS = 7500; // keep in step with --bp-cycle in styles.css
const { size, machines } = blueprint;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/* Default opening animation: a technical drawing of a machine draws itself on a blueprint
   grid, then turns into the real photo. Cycles through the machines in blueprintMachines.json. */
export default function BlueprintHero() {
  const [index, setIndex] = useState(0);
  const still = reducedMotion();

  useEffect(() => {
    if (still || machines.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % machines.length), CYCLE_MS);
    return () => clearInterval(timer);
  }, [still]);

  useEffect(() => {
    // Warm the cache for the next photo so it never pops in late.
    const next = machines[(index + 1) % machines.length];
    if (next) new Image().src = photos[next.slug];
  }, [index]);

  const m = machines[index];
  const [x0, y0, x1, y1] = m.box;
  const gap = 34;

  return (
    <div className={`hero-stage blueprint-hero${still ? " is-still" : ""}`} aria-label="Mechmark machines">
      <div className="bp-cycle" key={m.slug}>
        <div className="bp-copy">
          <span className="bp-eyebrow">Designed &amp; built in Kerala</span>
          <strong className="bp-model">{m.model}</strong>
          <span className="bp-name">{m.name}</span>
          <span className="bp-sheet">
            Drawing {String(index + 1).padStart(2, "0")} / {String(machines.length).padStart(2, "0")}
          </span>
        </div>

        <div className="bp-machine">
          <img className="bp-photo" src={photos[m.slug]} alt={`${m.model} ${m.name}`} />
          <svg className="bp-drawing" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
            <g className="bp-lines">
              {m.edges.map((d, i) => (
                <path key={`e${i}`} d={d} pathLength="1" className="bp-edge" style={{ animationDelay: `${0.7 + i * 0.025}s` }} />
              ))}
              {m.outline.map((d, i) => (
                <path key={`o${i}`} d={d} pathLength="1" className="bp-outline" />
              ))}
            </g>
            <g className="bp-dims">
              <path d={`M${x0 - gap} ${y0}V${y1}M${x0 - gap - 10} ${y0}h20M${x0 - gap - 10} ${y1}h20`} pathLength="1" />
              <path d={`M${x0} ${y1 + gap}H${x1}M${x0} ${y1 + gap - 10}v20M${x1} ${y1 + gap - 10}v20`} pathLength="1" />
            </g>
          </svg>
        </div>
      </div>
      <span className="bp-progress" key={`p${m.slug}`} />
    </div>
  );
}
