import { BrandLogo } from "@/components/BrandLogo";
import React, { useState, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Dialog } from "radix-ui";
import { ArrowRight, List, X } from "@phosphor-icons/react";
import Crosshair from "./react-bits/Crosshair";
import GradientText from "./react-bits/GradientText";
import Magnet from "./react-bits/Magnet";
const LiveArtwork = lazy(() => import("./LiveArtwork").then(m => ({ default: m.LiveArtwork })));
import "./landing.css";
const workspace = `${import.meta.env.BASE_URL}?space=personal`;
const worlds = [
  {
    name: "枫眠谷",
    members: 4,
    template: "treehouse" as const,
    text: "A woodland retreat, from winding steps to a cabin in the trees.",
  },
  {
    name: "方寸之间",
    members: 3,
    template: "dollhouse" as const,
    text: "A miniature case home, from its shell to the smallest details.",
  },
  {
    name: "椰风屿",
    members: 5,
    template: "pond" as const,
    text: "A coastal world, from the beach to the water and palms.",
  },
];
function LandingPage() {
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const features = useRef<HTMLElement>(null);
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
      <section className="hero">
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
          <Dialog.Root>
            <Dialog.Trigger className="login">Log In</Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="login-overlay" />
              <Dialog.Content className="login-dialog">
                <Dialog.Title>Your next little world awaits.</Dialog.Title>
                <Dialog.Description>
                  Account sign-in is planned. You can explore the demo now.
                </Dialog.Description>
                <a className="button primary" href={workspace}>
                  Continue as Guest <ArrowRight />
                </a>
                <Dialog.Close className="dialog-close" aria-label="Close">
                  <X size={22} />
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </header>
        <div className="hero-copy">
          <h1>
            <GradientText colors={["#e62897", "#FF9FFC", "#B497CF"]} animationSpeed={8} variant="flow">
              Make Every Effort Visible.
            </GradientText>
          </h1>
          <p>
            A creative workspace where team progress
            <br className="desktop-break" /> builds a shared 3D world.
          </p>
          <div className="actions">
            <Magnet padding={100} magnetStrength={2} maxOffset={10}>
              <a className="button primary" href="#start">
                Get Started <ArrowRight size={30} />
              </a>
            </Magnet>
            <Magnet padding={100} magnetStrength={2} maxOffset={10}>
              <a className="button secondary" href={workspace}>
                Continue as Guest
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
          See how your work
          <br />
          takes shape.
        </h2>
        <ol className="steps">
          {[
            "Plan the task",
            "Submit your work",
            "See progress update",
            "Build your world",
          ].map((item, index) => (
            <li key={item} data-crosshair-target>
              <span>0{index + 1}</span>
              <h3>{item}</h3>
            </li>
          ))}
        </ol>
        <div className="feature-details">
          <article>
            <h3>Plan across projects.</h3>
            <p>
              See scheduled and unscheduled tasks, grouped by project color.
              Keep your next step in view.
            </p>
          </article>
          <article>
            <h3>Grow your personal forest.</h3>
            <p>
              Revisit completed work across projects, one plot at a time. Drag
              to explore, then select a memory.
            </p>
          </article>
          <article>
            <h3>Build a world together.</h3>
            <p>
              Completed tasks with submitted work help each teammate’s part of
              the scene take shape.
            </p>
          </article>
          <article>
            <h3>Make it yours.</h3>
            <p>
              Give your companion a look of its own as you explore your
              workspace.
            </p>
          </article>
        </div>
      </section>
      <section id="worlds" className="section worlds">
        <p className="eyebrow">EXPLORE WORLDS</p>
        <h2>
          Small worlds.
          <br />
          Something you build together.
        </h2>
        <div className="world-grid">
          {worlds.map((world) => (
            <article key={world.name}>
              <div className="world-image">
                <Suspense fallback={<span className="model-loading">Loading scene…</span>}><LiveArtwork template={world.template} /></Suspense>
              </div>
              <div className="world-title">
                <h3>{world.name}</h3>
                <span>{world.members} teammates</span>
              </div>
              <p>{world.text}</p>
              <details>
                <summary>How to explore</summary>
                <p>
                  Open the demo, choose Projects in the top navigation, then
                  select {world.name}.
                </p>
                <a href={workspace}>Open the demo ↗</a>
              </details>
            </article>
          ))}
        </div>
      </section>
      <section id="about" className="section about">
        <p className="eyebrow">ABOUT GRIDTOGETHER</p>
        <h2>
          Made for small
          <br />
          creative teams.
        </h2>
        <div>
          <p className="about-lead">
            A shared place to see what you’ve made together.
          </p>
          <p>
            For course projects, design teams and creative groups of 3–5. Your
            personal forest remembers your contribution. Your team’s world
            brings everyone’s work together.
          </p>
          <p className="note">
            Explore a browser-based demo today. Account sign-in and live team
            sync are planned.
          </p>
        </div>
      </section>
      <section id="start" className="section start">
        <p className="eyebrow">LET’S BEGIN</p>
        <h2>Your effort has a place here.</h2>
        <p>Open the demo. Pick a team world. Explore tasks and progress.</p>
        <a className="button primary" href={workspace}>
          Open the demo <ArrowRight size={24} />
        </a>
        <p className="note">Changes are saved in this browser.</p>
      </section>
      <footer>
        <a href="#top" className="brand">
          <BrandLogo />
        </a>
        <a href="#features">Features</a>
        <a href="#worlds">Explore Worlds</a>
        <a href="#about">About</a>
        <a href={workspace}>Continue as Guest ↗</a>
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LandingPage />
  </React.StrictMode>,
);
