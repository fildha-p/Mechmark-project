import { useEffect, useRef, useState } from "react";
import { useContent } from "../siteContent.jsx";
import { clamp, createScene, lin, ss } from "./scene.js";
import "./story.css";

const pictures = Object.fromEntries(
  Object.entries(import.meta.glob("../../../assets/images/story/*.webp", { eager: true, import: "default" })).map(
    ([path, url]) => [path.split("/").pop().replace(".webp", ""), url]
  )
);

// show: [from, to] in story time (0-10). slug: the product page the machine's name links to.
const CAPTIONS = [
  { show: [0, 0.8], title: "From coconut to pure oil", text: "Scroll to follow one coconut through our machines.", kind: "intro" },
  { show: [0.95, 2.1], title: "It starts with a fresh coconut", kind: "soft" },
  { show: [2.45, 4.3], title: "Dry", text: "Warm air turns fresh coconut into copra, tray by tray.", machine: "Multi Purpose Electric Dryer", slug: "dryers" },
  { show: [4.5, 5.95], title: "Cut", text: "The copra is cut into small, even pieces.", machine: "Heavy Copra Cutter", slug: "copra-cutter" },
  { show: [6.1, 7.7], title: "Press", text: "The oil press squeezes the oil out of the copra.", machine: "Mini Commercial Automatic Oil Press", slug: "mco3-oil-press" },
  { show: [7.85, 9.0], title: "Filter", text: "The filter plates hold back the fine bits, and clear oil runs out.", machine: "Filter Press", slug: "filter-press-10-10" },
  { show: [9.3, 10], title: "Pure coconut oil", text: "Dried, cut, pressed and filtered with Mechmark machines." }
];
const STEPS = [["Dry", 2.4], ["Cut", 4.6], ["Press", 6.1], ["Filter", 7.85]];

// Once seen, the story is not played again until the page is reloaded: coming back from a product
// page shows its last picture, so nobody has to scroll through it twice.
let seen = false;

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function startShort() {
  const hash = window.location.hash;
  return seen || reducedMotion() || (hash.length > 1 && hash !== "#top");
}

/* Homepage opening: scroll-driven story of a coconut being dried, cut, pressed and filtered into oil. */
export default function CoconutStory() {
  const { productFamilies } = useContent();
  const [short, setShort] = useState(startShort);
  const track = useRef(null);
  const canvas = useRef(null);
  const rail = useRef(null);
  const captions = useRef([]);

  useEffect(() => {
    const images = {};
    const scene = createScene(canvas.current, images);
    const stage = canvas.current.parentElement;
    let T = short ? 10 : 0;
    let clock = short ? 1 : 0;
    let last = 0;
    let frame = 0;
    let visible = true;

    const paint = () => {
      scene.draw(T, clock);
      captions.current.forEach((el, i) => {
        const [from, to] = CAPTIONS[i].show;
        const into = from <= 0 ? 1 : ss(from, from + 0.28, T);
        const out = to >= 10 ? 0 : ss(to - 0.28, to, T);
        const opacity = into * (1 - out);
        el.style.opacity = opacity;
        el.style.transform = `translateY(${((1 - into) * 34 - out * 34).toFixed(1)}px)`;
        el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
      });
      const third = STEPS.findLastIndex(([, at]) => T >= at);
      const done = third < 0 ? 0 : third >= 3 ? 1 : (third + lin(STEPS[third][1], STEPS[third + 1][1], T)) / 3;
      rail.current.style.setProperty("--oil", done);
      rail.current.style.opacity = ss(2, 2.5, T) * (1 - ss(9, 9.3, T));
      [...rail.current.children].forEach((el, i) => el.classList.toggle("is-on", T >= STEPS[i][1]));
    };

    // How far the pinned stage has travelled through the tall section.
    const scrolled = () => {
      const box = track.current.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(stage).top) || 0;
      return clamp((top - box.top) / (box.height - stage.offsetHeight)) * 10;
    };

    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (!visible) return;
      clock += dt;
      const target = scrolled();
      T += (target - T) * (1 - Math.exp(-dt * 9));
      if (Math.abs(target - T) < 0.0005) T = target;
      if (T > 9.5) seen = true;
      paint();
    };

    for (const [name, url] of Object.entries(pictures)) {
      images[name] = new Image();
      if (short) images[name].onload = paint;
      images[name].src = url;
    }
    const sizes = new ResizeObserver(() => {
      scene.layout();
      paint();
    });
    sizes.observe(stage);
    if (short) {
      return () => sizes.disconnect();
    }

    const inView = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) T = scrolled(); // do not play the whole story backwards when jumping back up
    });
    inView.observe(stage);
    // Menu links jump straight to their section instead of racing through the story.
    const onClick = (event) => {
      if (!event.target.closest?.('a[href^="#"]')) return;
      const root = document.documentElement;
      root.style.scrollBehavior = "auto";
      setTimeout(() => (root.style.scrollBehavior = ""), 120);
    };
    document.addEventListener("click", onClick, true);
    frame = requestAnimationFrame(tick);
    return () => {
      if (T > 0.5) seen = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      inView.disconnect();
      document.removeEventListener("click", onClick, true);
    };
  }, [short]);

  const skip = () => {
    seen = true;
    document.getElementById("intro")?.scrollIntoView({ behavior: "instant" });
  };
  const replay = () => {
    seen = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    setShort(false);
  };

  return (
    <section className={`story${short ? " is-short" : ""}`} aria-label="From coconut to pure oil" ref={track}>
      <div className="story-stage">
        <canvas
          ref={canvas}
          role="img"
          aria-label="A coconut is dried, cut, pressed and filtered into oil by Mechmark machines"
        />
        {CAPTIONS.map(({ title, text, machine, slug, kind }, i) => (
          <div
            className={`story-caption${kind ? ` is-${kind}` : ""}`}
            key={title}
            ref={(el) => {
              if (el) captions.current[i] = el;
            }}
          >
            <p className="story-title">{title}</p>
            {text && <p className="story-text">{text}</p>}
            {machine &&
              (productFamilies.some((family) => family.slug === slug) ? (
                <a className="story-machine" href={`#${slug}`}>
                  {machine}
                </a>
              ) : (
                <span className="story-machine">{machine}</span>
              ))}
            {kind === "intro" && (
              <span className="story-hint" aria-hidden="true">
                Scroll
              </span>
            )}
          </div>
        ))}
        <ol className="story-rail" ref={rail} aria-hidden="true">
          {STEPS.map(([label]) => (
            <li key={label}>{label}</li>
          ))}
        </ol>
        {!short && (
          <button type="button" className="story-button" onClick={skip}>
            Skip intro
          </button>
        )}
        {/* With "reduce motion" on, the story never starts by itself, but it can still be asked for. */}
        {short && (
          <button type="button" className={`story-button${reducedMotion() ? " is-play" : ""}`} onClick={replay}>
            {reducedMotion() ? "Watch animation" : "Watch again"}
          </button>
        )}
      </div>
    </section>
  );
}
