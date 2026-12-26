import { BrandLogo } from "@/components/BrandLogo";
import AboutBackground from "./AboutBackground";
import { cabinetDescription, cabinetResetPath } from "./cabinetInscription";
import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, List, X } from "@phosphor-icons/react";
import Crosshair from "./react-bits/Crosshair";
import GradientText from "./react-bits/GradientText";
import Magnet from "./react-bits/Magnet";
import SwarmCursor from "./react-bits/SwarmCursor";
import CursorGrid from "./react-bits/CursorGrid";
import SpecularButton from "./react-bits/SpecularButton";
const LiveArtwork = lazy(() => import("./LiveArtwork").then(m => ({ default: m.LiveArtwork })));
const GalleryCabinet = lazy(() => import("./GalleryCabinet"));
import "./landing.css";
const workspace = `${import.meta.env.BASE_URL}?space=personal`;
const initialExhibitPositions = [.26, .74, .5];
const worlds = [
  {
    name: "Maple Hollow",
    members: 4,
    template: "treehouse" as const,
    text: "Woodland scene with a cabin and winding stairs.",
  },
  {
    name: "Pocket House",
    members: 3,
    template: "dollhouse" as const,
    text: "Miniature case home with an opening lid and furnished interior.",
  },
  {
    name: "Palm Isle",
    members: 5,
    template: "pond" as const,
    text: "Coastal scene with a beach, palms and interactive water.",
  },
];
function LandingPage() {
  const [menu, setMenu] = useState(false);
  const [exhibit, setExhibit] = useState<number | null>(null);
  const [positions,setPositions] = useState(initialExhibitPositions);
  const [resetCount, setResetCount] = useState(0);
  const drag = useRef<{id:number; index:number; start:number; origin:number; moved:boolean} | null>(null);
  const suppressClick = useRef(false);
  const exhibitTrigger = useRef<HTMLButtonElement>(null);
  const closeExhibit = useCallback(() => {
    setExhibit(null);
    requestAnimationFrame(() => exhibitTrigger.current?.focus({preventScroll: true}));
  }, []);
  useEffect(() => {
    if (exhibit === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeExhibit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exhibit, closeExhibit]);
  const menuButton = useRef<HTMLButtonElement>(null);
  const features = useRef<HTMLElement>(null);
  const hero = useRef<HTMLElement>(null);
  return (
    <main
      className="landing"
      id="top"
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu) {
          setMenu(false);
          menuButton.current?.focus();
        }
      }}
    >
      <section className="hero" ref={hero}>
        <SwarmCursor
          scopeRef={hero}
          className="hero-swarm"
          count={290}
          size={1.9}
          spread={90}
          swirl={0.6}
          clickEffect="burst"
          lightMode
          color="#427f73"
          accentColor="#e62897"
          idle="hide"
          intro={false}
        />
        <header className="header">
          <a className="brand" href="#top">
            <BrandLogo />
          </a>
          <button
            className="menu-toggle"
            ref={menuButton}
            aria-controls="landing-navigation"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <List size={25} />
          </button>
          <nav
            id="landing-navigation"
            className={menu ? "open" : ""}
            aria-label="Main navigation"
          >
            {[
              ["features", "Features"],
              ["worlds", "Explore Worlds"],
              ["about", "About"],
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>
                {label}
              </a>
            ))}
          </nav>
          <a className="header-demo" href={workspace}>Launch Demo</a>
        </header>
        <div className="hero-copy">
          <h1>
            <GradientText colors={["#e62897", "#FF9FFC", "#B497CF"]} animationSpeed={8} variant="flow">
              Make Every Effort Visible.
            </GradientText>
          </h1>
          <p>
            Plan projects, track progress and
            <br className="desktop-break" /> build a shared 3D workspace.
          </p>
          <div className="actions">
            <Magnet padding={100} magnetStrength={2} maxOffset={10}>
              <a className="button primary" href="#start">
                Quick Start <ArrowRight size={30} />
              </a>
            </Magnet>
            <Magnet padding={100} magnetStrength={2} maxOffset={10}>
              <a className="button secondary" href={workspace}>
                Launch Demo
              </a>
            </Magnet>
          </div>
        </div>
        <div
          className="hero-art"
          role="img"
          aria-label="White low-poly trees on mint and pink miniature blocks"
        >
          <Suspense fallback={<span className="model-loading">Loading forest…</span>}><LiveArtwork /></Suspense>
        </div>
      </section>
      <section id="features" className="section features" ref={features}>
        <Crosshair containerRef={features} color="#315d52" targetEffect="lock" thickness={1} opacity={0.85} smoothing={0.35} showCoordinates />
        <p className="eyebrow">FEATURES</p>
        <h2>
          From Tasks to Team Progress
        </h2>
        <ol className="steps">
          {[
            "Plan Tasks",
            "Submit Deliverables",
            "Track Progress",
            "Unlock Scene Stages",
          ].map((item, index) => (
            <li key={item} data-crosshair-target>
              <span>0{index + 1}</span>
              <h3>{item}</h3>
            </li>
          ))}
        </ol>
        <div className="feature-details">
          <article>
            <h3>Project Calendar</h3>
            <p>
              Review scheduled and unscheduled tasks with color-coded projects.
            </p>
          </article>
          <article>
            <h3>Personal Forest</h3>
            <p>
              Drag to explore the forest, then select a plot to review a completed task.
            </p>
          </article>
          <article>
            <h3>Team Worlds</h3>
            <p>
              Submit deliverables to complete tasks and unlock stages in your team’s 3D scene.
            </p>
          </article>
          <article>
            <h3>Companion Customization</h3>
            <p>
              Customize your companion’s name, shape and color.
            </p>
          </article>
        </div>
      </section>
      <section id="worlds" className="section worlds">
        <div className={exhibit === null ? "cabinet" : "cabinet is-focused"}>
          <div className="cabinet-poster" aria-hidden="true">
            {["cabin", "case", "island"].map((name,i)=><img key={name} src={new URL(`./assets/${name}.png`,import.meta.url).href} style={{left:`${positions[i]*100}%`}} className={`poster-figure exhibit-${i}`} alt=""/>)}
          </div>
          <Suspense fallback={null}><GalleryCabinet positions={positions} resetCount={resetCount} focused={exhibit} onReturn={closeExhibit}/></Suspense>
          <header className="cabinet-inscription">
            <p className="eyebrow">EXPLORE WORLDS</p>
            <h2>Team World Gallery</h2>
            <p className="cabinet-engraved-copy">{cabinetDescription}</p>
          </header>
          <button
            type="button"
            className="cabinet-reset"
            hidden={exhibit !== null}
            aria-label="Reset gallery arrangement"
            title="Reset gallery arrangement"
            onClick={() => {
              setPositions(initialExhibitPositions);
              setExhibit(null);
              setResetCount(count => count + 1);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={cabinetResetPath} />
            </svg>
          </button>
          {worlds.map((world,i)=><button key={world.name} type="button" className={`exhibit-hit exhibit-${i}`}
            aria-label={`View ${world.name} close-up`} hidden={exhibit !== null}
            style={{left:`${positions[i]*100}%`}}
            onPointerDown={event=>{
              if (!event.isPrimary || event.button!==0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              suppressClick.current=false;
              drag.current={id:event.pointerId,index:i,start:event.clientX,origin:positions[i],moved:false};
            }}
            onPointerMove={event=>{
              const gesture=drag.current;
              if (!gesture || gesture.id!==event.pointerId || gesture.index!==i) return;
              const dx=event.clientX-gesture.start;
              if (!gesture.moved && Math.abs(dx)<5) return;
              gesture.moved=true;
              suppressClick.current=true;
              const next=gesture.origin+dx/event.currentTarget.parentElement!.clientWidth;
              setPositions(previous=>{
                const min=i===1 ? previous[0]+.31 : i===2 ? .25 : .18;
                const max=i===0 ? previous[1]-.31 : i===2 ? .75 : .82;
                return previous.map((x,index)=>index===i ? Math.min(max,Math.max(min,next)) : x);
              });
            }}
            onLostPointerCapture={()=>{drag.current=null;}}
            onClick={event=>{
              if (!suppressClick.current || event.detail===0) {
                exhibitTrigger.current = event.currentTarget;
                setExhibit(i);
                const cabinet = event.currentTarget.closest(".cabinet")?.getBoundingClientRect();
                if (cabinet) {
                  window.scrollBy({
                    top: cabinet.top + (cabinet.height - window.innerHeight) / 2,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
                  });
                }
              }
              suppressClick.current=false;
            }}>
          </button>)}
        </div>
        <p className="cabinet-compact-copy">{cabinetDescription}</p>
        <span className="sr-only" role="status">{exhibit !== null
          ? `${worlds[exhibit].name} close-up. Drag to rotate. Click outside or press Esc to return.`
          : ""}</span>
      </section>
      <section id="start" className="section start">
        <CursorGrid
          className="start-grid"
          cellSize={60}
          color="#5cd0c6"
          gridColor="#348579"
          highlight="area"
          gridStyle="lines"
          radius={140}
          holdTime={400}
          fadeDuration={800}
          fillOpacity={0.06}
          gridOpacity={0.08}
          spotlight={0.6}
          clickPulse
          intro={false}
        />
        <p className="eyebrow">QUICK START</p>
        <h2>Explore Gridtogether</h2>
        <p>Browse the Personal Forest or select a team project to view tasks and progress.</p>
        <SpecularButton
          href={workspace}
          size="lg"
          radius={60}
          tint="#79cfbc"
          tintOpacity={1}
          textColor="#24584b"
          lineColor="#ffffff"
          baseColor="#79cfbc"
          intensity={1}
          idleIntensity={0.35}
          shineSize={10}
          shineFade={34}
          thickness={1.2}
          glow={1}
          followMouse
          proximity={250}
        >
          Launch Demo <ArrowRight size={24} />
        </SpecularButton>
        <p className="note">Demo data is saved in this browser.</p>
      </section>
      <section id="about" className="section about">
        <AboutBackground />
        <p className="eyebrow">ABOUT GRIDTOGETHER</p>
        <h2>
          A Workspace for Creative Teams
        </h2>
        <div>
          <p className="about-lead">
            Project planning and 3D progress tracking in one place.
          </p>
          <p>
            Designed for course projects and creative teams of 3–5. Review your contributions in the Personal Forest and track shared progress in Team Worlds.
          </p>
          <p className="note">
            The demo opens without an account. Changes stay in this browser.
          </p>
        </div>
      </section>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LandingPage />
  </React.StrictMode>,
);
