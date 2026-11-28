<script lang="ts">
  import { onMount, tick } from 'svelte';
  import SocialIcon from './SocialIcon.svelte';
  import ArtViewer from './ArtViewer.svelte';
  import type { ArtPiece, HomeData, PillarId, ProjectCard, WorkData } from './types';

  interface Props {
    home: HomeData;
    projects: ProjectCard[];
    art: ArtPiece[];
    work: WorkData;
    initial?: PillarId | null;
  }
  let { home, projects, art, work, initial = null }: Props = $props();

  const PILLARS: { id: PillarId; title: string; color: string; tint: string; x: string; move: string }[] = [
    { id: 'projects', title: 'Projects', color: 'var(--pink)', tint: 'var(--pink-tint)', x: '40px', move: 'swing 2.4s' },
    { id: 'art', title: 'Art', color: 'var(--yellow)', tint: 'var(--yellow-tint)', x: '20px', move: 'dance 2.4s' },
    { id: 'work', title: 'Work', color: 'var(--cyan)', tint: 'var(--cyan-tint)', x: '20px', move: 'float 2.8s' },
  ];

  let open = $state<PillarId | null>(initial);
  let hover = $state<PillarId | null>(null);
  let viewing = $state<number | null>(null); // art drawing open in the viewer
  let moving = $state(false); // titles and pillars only animate after a click
  let ready = $state(false); // Hello! has been measured, so its travelling copy can take over
  let hx = $state(0);
  let hy = $state(0);
  // Each word's length per 1px of type, so it can pivot from its first letter.
  let ratio = $state<Record<string, number>>({ projects: 3.95, art: 1.65, work: 2.45, hello: 2.65 });

  let h1: HTMLElement | undefined = $state();
  let helloEl: HTMLElement | undefined = $state();
  const closeButtons: Partial<Record<PillarId, HTMLButtonElement>> = $state({});
  let timer: ReturnType<typeof setTimeout> | undefined;

  const docTitle = (id: PillarId | null) =>
    id ? `${PILLARS.find((p) => p.id === id)!.title} · ${home.name}` : home.name;
  const fromPath = (path: string): PillarId | null => {
    const seg = path.replace(/\/+$/, '').split('/').pop();
    return seg === 'projects' || seg === 'art' || seg === 'work' ? seg : null;
  };

  async function go(id: PillarId | null, push = true) {
    if (id === open) return;
    // Switch animation on and let it reach the page before anything changes
    // size. Otherwise, when a clicked button that has focus is removed, the
    // browser recalculates styles mid-update and some pillars snap instead of
    // sliding (leaving a gap of background showing).
    hover = null;
    moving = true;
    await tick();
    open = id;
    clearTimeout(timer);
    timer = setTimeout(() => {
      moving = false;
      measure();
      hoverUnderPointer();
    }, 800);
    if (push) history.pushState({ open: id }, '', id ? `/${id}` : '/');
    document.title = docTitle(id);
    if (id) {
      await tick();
      closeButtons[id]?.focus({ preventScroll: true });
    }
  }

  // Word widths are measured once, from hidden copies at a fixed size, so they
  // never depend on the size a title happens to be shown at (text width isn't
  // perfectly proportional to font size, and re-measuring mid-animation would
  // nudge a title's target and make it jiggle).
  const PROBE_PX = 150;
  const probeEls: Partial<Record<string, HTMLElement>> = $state({});
  function measureWords() {
    const next: Record<string, number> = { ...ratio };
    for (const [id, el] of Object.entries(probeEls)) if (el) next[id] = Math.round((el.offsetWidth / PROBE_PX) * 1000) / 1000;
    ratio = next;
  }
  // While pillars resize they slide under a resting mouse, which would start a
  // hover swell mid-move and fight the animation. So hover is ignored while
  // moving, then picked up from wherever the pointer ended up.
  let pointer: { x: number; y: number } | null = null;
  const trackPointer = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') pointer = { x: e.clientX, y: e.clientY };
  };
  const setHover = (id: PillarId | null) => {
    if (!moving) hover = id;
  };
  function hoverUnderPointer() {
    if (open || !pointer) return;
    const el = document.elementFromPoint(pointer.x, pointer.y)?.closest('section.pillar');
    const id = el ? PILLARS.find((p) => el.classList.contains(`pillar-${p.id}`))?.id : undefined;
    hover = id ?? null;
  }
  function measure() {
    if (moving || !h1) return; // the hello page doesn't move while it's hidden
    hx = h1.offsetLeft;
    hy = h1.offsetTop;
  }

  onMount(() => {
    measure();
    measureWords();
    const ro = new ResizeObserver(() => measure());
    if (h1) ro.observe(h1);
    document.fonts?.ready.then(() => {
      measure();
      measureWords();
    });
    requestAnimationFrame(() => requestAnimationFrame(() => (ready = true)));

    const onPop = () => go(fromPath(location.pathname), false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open && viewing === null) go(null);
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    return () => {
      ro.disconnect();
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
    };
  });

  // Decorative backgrounds, one per pillar.
  const dots = [[8, 6, 58], [80, 14, 50], [30, 22, 40], [66, 32, 62], [14, 52, 64], [48, 58, 34], [6, 76, 42], [84, 90, 38]];
  // Squiggles: [x, y] on desktop (a zigzag down the pillar), [mx, my] on phones
  // (two staggered rows across the band; null hides it on phones), rotation.
  const squiggles = [
    [6, 4, 2, 12, -8],
    [50, 16, 36, 12, 10],
    [10, 30, 70, 12, -10],
    [52, 44, null, null, 14],
    [8, 58, 46, 47, -18],
    [48, 72, 80, 47, 16],
    [12, 86, null, null, -8],
  ];
  const bubbles = [[10, 8, 44, 19.8], [30, 34, 58, 28.6], [82, 12, 20, 17.6], [14, 62, 24, 16.5], [40, 78, 18, 18.7], [88, 84, 34, 25.3]];

  const waveY = 'M20 0' + Array.from({ length: 4 }, (_, i) => ` C 40 ${450 * i + 75}, 40 ${450 * i + 150}, 20 ${450 * i + 225} S 0 ${450 * i + 375}, 20 ${450 * (i + 1)}`).join('');
  const waveX = 'M0 14' + Array.from({ length: 8 }, (_, i) => ` C ${180 * i + 30} 0, ${180 * i + 60} 0, ${180 * i + 90} 14 S ${180 * i + 150} 28, ${180 * (i + 1)} 14`).join('');
</script>

<div class="shell" class:has-open={open} class:moving class:ready onpointermove={trackPointer} onpointerleave={() => (pointer = null)}>
  <div class="probes" aria-hidden="true">
    {#each PILLARS as p (p.id)}
      <span class="probe" bind:this={probeEls[p.id]}>{#each p.title.split('') as ch}<span>{ch}</span>{/each}</span>
    {/each}
    <span class="probe probe-hello" bind:this={probeEls.hello}>{home.greeting}</span>
  </div>
  <header class="intro">
    <div class="intro-body">
      <div class="intro-top">
        <div class="portrait-spot" aria-hidden="true"></div>
        <p class="name">{home.name.split(' ')[0]}<br />{home.name.split(' ').slice(1).join(' ')}</p>
      </div>
      <div class="intro-mid">
        <h1 class="hello-real" bind:this={h1}>{home.greeting}</h1>
        <p class="intro-text">{home.intro}</p>
      </div>
      <nav class="social" aria-label="Social links">
        {#each home.links as link}
          <a href={link.url} aria-label={`${link.label} (opens in a new tab)`} target="_blank" rel="noopener noreferrer"><SocialIcon icon={link.icon} /></a>
        {/each}
      </nav>
    </div>
    {#if open}
      <button class="intro-hit" aria-label="Back to home" onclick={() => go(null)}></button>
    {/if}
    <div class="intro-layer">
      <img class="portrait" src={home.portrait.src} srcset={home.portrait.srcset} sizes="172px" width="172" height="172" alt={`Portrait of ${home.name}`} />
      <div class="hello" bind:this={helloEl} aria-hidden="true" style:--hx="{hx}px" style:--hy="{hy}px" style:--r={ratio.hello}>{home.greeting}</div>
    </div>
  </header>

  {#each PILLARS as p, i (p.id)}
    {@const isOpen = open === p.id}
    <section
      class="pillar pillar-{p.id}"
      class:is-open={isOpen}
      class:is-hover={hover === p.id && !open}
      aria-label={p.title}
      style:--color={p.color}
      style:--tint={p.tint}
      style:--r={ratio[p.id]}
      style:--x={p.x}
      style:z-index={i + 1}
    >
      <svg class="edge" aria-hidden="true" viewBox="0 0 44 1800" preserveAspectRatio="none" style:animation-duration="{60 + 12 * i}s">
        <path d="{waveY} L 44 1800 L 44 0 Z" fill={p.color} />
        <path d={waveY} fill="none" stroke="var(--ink)" stroke-width="5" vector-effect="non-scaling-stroke" />
      </svg>
      <svg class="edge-x" aria-hidden="true" viewBox="0 0 1440 30" preserveAspectRatio="none">
        <path d="{waveX} L 1440 30 L 0 30 Z" fill={p.color} />
        <path d={waveX} fill="none" stroke="var(--ink)" stroke-width="5" vector-effect="non-scaling-stroke" />
      </svg>

      <div class="pattern" aria-hidden="true">
        {#if p.id === 'projects'}
          {#each dots as [x, y, d], k}
            <span class="dot" style:--x="{x}%" style:--y="{y}%" style:--s="{d}px" style:animation-duration="{((2.4 + (k % 5) * 0.35) * 2.6).toFixed(1)}s" style:animation-delay="{-0.4 * k}s"></span>
          {/each}
        {:else if p.id === 'art'}
          {#each squiggles as [x, y, mx, my, r], k}
            <svg class="squiggle" class:desktop-only={mx === null} viewBox="0 0 80 40" style:--x="{x}%" style:--y="{y}%" style:--mx="{mx}%" style:--my="{my}%" style:rotate="{r}deg"><path d="M4 22 C 18 -6, 34 46, 48 18 S 70 10, 76 24" pathLength="100" style:animation-delay="{-(0.7 * k * 2.2 + 4).toFixed(1)}s" /></svg>
          {/each}
        {:else}
          {#each bubbles as [x, y, d, t], k}
            <span class="bubble" style:--x="{x}%" style:bottom="{y}%" style:--s="{d}px" style:animation-duration="{t}s" style:animation-delay="{-((t * ((k * 37) % 100)) / 100).toFixed(1)}s"></span>
          {/each}
        {/if}
      </div>

      {#if !isOpen}
        <button
          class="pillar-hit"
          aria-label={p.title}
          onclick={() => go(p.id)}
          onmouseenter={() => setHover(p.id)}
          onmouseleave={() => setHover(null)}
          onfocus={() => setHover(p.id)}
          onblur={() => setHover(null)}
        ></button>
      {:else}
        <div class="panel">
          <div class="panel-inner" class:fade={moving}>
            <div class="panel-head">
              <h2 class="panel-title">{p.title}</h2>
              <button class="pill" bind:this={closeButtons[p.id]} onclick={() => go(null)}>Close</button>
            </div>
            <div class="panel-body">
              {#if p.id === 'projects'}
                <ul class="project-list">
                  {#each projects as pr}
                    <li class="project">
                      <a class="project-image" href="/projects/{pr.slug}" tabindex="-1" aria-hidden="true">
                        <img src={pr.image.src} srcset={pr.image.srcset} sizes="(max-width: 759px) 100vw, 50vw" width={pr.image.width} height={pr.image.height} alt="" loading="lazy" decoding="async" />
                      </a>
                      <div class="project-text">
                        <h3>{pr.title}{#if pr.year}, {pr.year}{/if}</h3>
                        <p>{pr.summary}</p>
                        <a class="pill" href="/projects/{pr.slug}">Read the case study
                          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
                        </a>
                      </div>
                    </li>
                  {/each}
                </ul>
              {:else if p.id === 'art'}
                <ul class="art-grid">
                  {#each art as a, k}
                    <li style:rotate="{[-2.2, 1.6, -1.2, 2.4][k % 4]}deg">
                      <figure>
                        <button class="art-open" type="button" onclick={() => (viewing = k)} aria-label="View {a.title} larger">
                          <img src={a.image.src} srcset={a.image.srcset} sizes="(max-width: 759px) 45vw, 240px" width={a.image.width} height={a.image.height} alt="" loading="lazy" decoding="async" />
                        </button>
                        <figcaption>{a.title}</figcaption>
                      </figure>
                    </li>
                  {/each}
                </ul>
              {:else}
                <p class="work-intro">{work.intro}</p>
                {#each work.jobs as job}
                  <div class="job">
                    {#if work.jobs.length > 1}<h3 class="employer">{job.employer}</h3>{/if}
                    {#each job.roles as role}
                      <div class="role">
                        <div class="role-head">
                          <h3>{role.title}</h3>
                          <p>{role.period}</p>
                        </div>
                        <div class="role-body">
                          <ul class="achievements">
                            {#each role.achievements as item}<li>{item}</li>{/each}
                          </ul>
                          {#if role.clientProjects.length}
                            <ul class="client-grid" aria-label="Client projects">
                              {#each role.clientProjects as cp}
                                <li>
                                  <a href={cp.link} target="_blank" rel="noopener noreferrer">
                                    <img src={cp.image.src} srcset={cp.image.srcset} sizes="120px" width={cp.image.width} height={cp.image.height} alt="" loading="lazy" decoding="async" />
                                    {cp.label}<span class="visually-hidden"> (opens in a new tab)</span>
                                  </a>
                                </li>
                              {/each}
                            </ul>
                          {/if}
                        </div>
                      </div>
                    {/each}
                  </div>
                {/each}
              {/if}
            </div>
          </div>
        </div>
      {/if}

      <div class="title-layer" aria-hidden="true">
        <div class="title" style:--move={p.move}>
          {#each p.title.split('') as ch, k}<span style:animation-delay="{(k * 0.09).toFixed(2)}s">{ch}</span>{/each}
        </div>
      </div>
    </section>
  {/each}
</div>

<ArtViewer {art} bind:index={viewing} />

<style>
  /* ---------- frame ---------- */
  .probes {
    position: absolute;
    visibility: hidden;
    pointer-events: none;
    height: 0;
    overflow: hidden;
  }
  .probe {
    position: absolute;
    font-family: var(--display);
    font-size: 150px;
    line-height: 1;
    white-space: nowrap;
  }
  .probe span {
    display: inline-block;
    white-space: pre;
  }
  .probe-hello {
    line-height: 0.95;
  }
  .shell {
    container-type: inline-size;
    display: flex;
    height: 100vh;
    height: 100dvh;
    min-height: 640px;
    overflow: hidden;
    background: var(--cream);
  }
  .shell.has-open {
    min-height: 0;
  }
  .intro,
  .pillar {
    position: relative;
    min-width: 0;
    transition: flex 420ms ease-out;
  }
  .intro {
    flex: 1.9 1 0;
    overflow: hidden;
    background: var(--cream);
  }
  .pillar {
    flex: 1 1 0;
    background: var(--color);
  }
  @media (min-width: 760px) and (hover: hover) {
    .shell:not(.has-open) .pillar.is-hover {
      flex: 1.22 1 0;
    }
    .is-hover .title span {
      animation: var(--move) ease-in-out infinite;
    }
  }
  .has-open .intro,
  .has-open .pillar {
    flex: 0 0 128px;
    transition: none;
  }
  .has-open .pillar.is-open {
    flex: 1 1 0;
  }
  .moving .intro,
  .moving .pillar {
    transition: flex 720ms var(--ease);
  }

  /* ---------- hello page ---------- */
  .intro-body {
    width: calc(100cqw * 1.9 / 4.9);
    height: 100%;
    padding: clamp(32px, 4vw, 64px);
    padding-bottom: clamp(48px, 4vw, 64px);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 24px;
  }
  .has-open .intro-body {
    opacity: 0;
    visibility: hidden;
  }
  .moving .intro-body {
    transition: opacity 320ms ease-out 220ms, visibility 0s;
  }
  .moving.has-open .intro-body {
    transition: opacity 160ms ease-out, visibility 0s linear 160ms;
  }
  .intro-top {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  .portrait-spot {
    width: 172px;
    height: 172px;
    flex: none;
  }
  .name {
    margin: 0;
    font-family: var(--display);
    font-size: min(60px, 6.6vh);
    line-height: 1;
  }
  .intro-mid {
    display: flex;
    flex-direction: column;
    gap: 34px;
  }
  .hello-real,
  .hello {
    margin: 0;
    font-family: var(--display);
    font-weight: 400;
    font-size: 140px;
    line-height: 0.95;
    white-space: nowrap;
    text-shadow: 0.036em 0.036em 0 var(--pink), 0.072em 0.072em 0 var(--yellow), 0.108em 0.108em 0 var(--cyan);
  }
  .ready .hello-real {
    opacity: 0;
  }
  .intro-text {
    margin: 0;
    max-width: 23em;
    font-size: 20px;
    line-height: 1.45;
    text-wrap: pretty;
  }
  .social {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    margin-left: -7px;
  }
  .social a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    border-radius: var(--blob);
    transition: background-color 0.2s ease;
  }
  .social a:hover,
  .social a:focus-visible {
    background: var(--yellow);
    color: var(--ink);
  }
  .intro-hit,
  .pillar-hit {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    border: 0;
    padding: 0;
    background: transparent;
    cursor: pointer;
  }
  .pillar-hit:focus-visible,
  .intro-hit:focus-visible {
    outline-offset: -10px;
  }
  .intro-layer {
    position: absolute;
    inset: 0;
    container-type: size;
    pointer-events: none;
  }
  .portrait {
    position: absolute;
    left: clamp(32px, 4vw, 64px);
    top: clamp(32px, 4vw, 64px);
    width: 172px;
    height: 172px;
    border: 5px solid var(--ink);
    border-radius: var(--blob);
    object-fit: cover;
    display: block;
    animation: blob 14s ease-in-out infinite;
  }
  .has-open .portrait {
    left: 10px;
    top: 32px;
    width: 72px;
    height: 72px;
    border-width: 4px;
  }
  .hello {
    position: absolute;
    left: 0;
    top: 0;
    opacity: 0;
    transform-origin: 0 0;
    transform: translate(var(--hx), var(--hy)) rotate(0deg);
  }
  .ready .hello {
    opacity: 1;
  }
  .has-open .hello {
    font-size: 52px;
    transform: translate(calc(34px + 52px), calc(100cqh - 36px - var(--r) * 52px)) rotate(90deg);
  }
  .moving .portrait {
    transition: left 720ms var(--ease), top 720ms var(--ease), width 720ms var(--ease), height 720ms var(--ease), border-width 720ms var(--ease);
  }
  .moving .hello,
  .moving .title {
    transition: transform 720ms var(--ease), font-size 720ms var(--ease);
  }

  /* ---------- pillar decoration ---------- */
  .edge {
    position: absolute;
    left: -38px;
    top: 0;
    width: 44px;
    height: 200%;
    pointer-events: none;
    animation: flow-y 60s linear infinite;
  }
  .edge-x {
    display: none;
  }
  .pattern {
    position: absolute;
    inset: 0;
    overflow: hidden;
    container-type: size;
    pointer-events: none;
    transition: opacity 300ms ease;
  }
  .is-open .pattern {
    opacity: 0;
  }
  /* Shapes keep their spots unless that would cut them off: on desktop the
     next pillar's wave covers the right ~40px, so they stop short of it.
     Rising bubbles fade in and out at the top and bottom edges. */
  .pattern {
    mask-image: linear-gradient(transparent, #000 24px, #000 calc(100% - 24px), transparent);
  }
  .dot,
  .bubble {
    width: var(--s);
    height: var(--s);
  }
  .squiggle {
    --s: 96px;
  }
  .dot,
  .squiggle,
  .bubble {
    left: max(6px, min(var(--x), calc(100% - 44px - var(--s))));
  }
  .dot,
  .squiggle {
    top: var(--y);
  }
  /* The strips beside an open page are only 128px wide, so shapes shrink. */
  @media (min-width: 760px) {
    .has-open .pillar:not(.is-open) .dot,
    .has-open .pillar:not(.is-open) .bubble {
      --s: 22px;
    }
    .has-open .pillar:not(.is-open) .squiggle {
      --s: 56px;
      width: 50px;
      height: 25px;
    }
  }
  .dot {
    position: absolute;
    border-radius: 50%;
    background: #ffb0c5;
    animation: pulse 6s ease-in-out infinite;
  }
  .squiggle {
    position: absolute;
    width: 84px;
    height: 42px;
    overflow: visible;
  }
  .squiggle path {
    fill: none;
    stroke: #ffedbb;
    stroke-width: 9;
    stroke-linecap: round;
    stroke-dasharray: 100;
    animation: draw 16s ease-in-out infinite;
  }
  .bubble {
    position: absolute;
    border: 7px solid #a4ecef;
    border-radius: 50%;
    animation: ascend 20s linear infinite;
  }
  @keyframes pulse {
    0%, 100% { scale: 0.92; }
    50% { scale: 1.06; }
  }
  @keyframes draw {
    0% { stroke-dashoffset: 100; }
    18%, 82% { stroke-dashoffset: 0; }
    100% { stroke-dashoffset: -100; }
  }
  @keyframes ascend {
    0% { transform: translate(0, 60cqh); }
    25% { transform: translate(6px, 12cqh); }
    50% { transform: translate(-5px, -36cqh); }
    75% { transform: translate(6px, -84cqh); }
    100% { transform: translate(0, -132cqh); }
  }

  /* ---------- the travelling titles ---------- */
  .title-layer {
    position: absolute;
    inset: 0;
    z-index: 2;
    container-type: size;
    pointer-events: none;
  }
  .title {
    --fs: min(150px, 16.4cqh);
    position: absolute;
    left: 0;
    top: 0;
    width: max-content;
    font-family: var(--display);
    font-size: var(--fs);
    line-height: 1;
    white-space: nowrap;
    transform-origin: 0 0;
    transform: translate(calc(var(--x) + var(--fs)), calc(100cqh - 40px - var(--r) * var(--fs))) rotate(90deg);
    text-shadow: 0.034em 0.034em 0 var(--tint), 0.067em 0.067em 0 var(--cream);
  }
  .has-open .title {
    --fs: 56px;
    transform: translate(calc(30px + 56px), calc(100cqh - 36px - var(--r) * 56px)) rotate(90deg);
  }
  .has-open .is-open .title {
    --fs: 92px;
    transform: translate(var(--pad), var(--pad)) rotate(0deg);
  }
  .title span {
    display: inline-block;
    white-space: pre;
  }
  @keyframes swing {
    0%, 58%, 100% { translate: 0 0; }
    74% { translate: 0 -12px; }
    88% { translate: 0 2px; }
  }
  @keyframes dance {
    0%, 100% { rotate: 0deg; }
    25% { rotate: -4deg; }
    75% { rotate: 4deg; }
  }
  @keyframes float {
    0%, 100% { translate: 0 0; }
    50% { translate: 0 -10px; }
  }

  /* ---------- open panels ---------- */
  .panel {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .panel-inner {
    position: relative;
    width: calc(100cqw - 384px);
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .panel-inner.fade {
    animation: panel-in 300ms ease-out 460ms both;
  }
  @keyframes panel-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  .panel-head {
    position: relative;
    z-index: 1;
    flex: none;
    padding: var(--pad) var(--pad) 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    background: var(--color);
  }
  .panel-title {
    margin: 0;
    font-family: var(--display);
    font-weight: 400;
    font-size: 92px;
    line-height: 1;
    color: transparent;
  }
  .panel-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    scrollbar-gutter: stable;
    padding: 12px var(--pad) var(--pad);
    display: flex;
    flex-direction: column;
    gap: 32px;
  }

  /* projects */
  .project-list,
  .art-grid,
  .client-grid,
  .achievements {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .project-list {
    display: flex;
    flex-direction: column;
    gap: 48px;
  }
  .project {
    display: flex;
    flex-wrap: wrap;
    gap: 28px 40px;
    align-items: center;
  }
  .project-image {
    flex: 2 1 420px;
    min-width: 0;
  }
  .project-image img {
    width: 100%;
    height: auto;
    display: block;
  }
  .project-text {
    flex: 1 1 280px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    font-size: 21px;
  }
  .project-text h3 {
    margin: 0;
    font-size: 30px;
    line-height: 1.2;
  }
  .project-text p {
    margin: 0;
    text-wrap: pretty;
  }

  /* art */
  .art-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(210px, 44%), 1fr));
    gap: 30px 26px;
  }
  .art-grid figure {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .art-grid img {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    border: 5px solid var(--ink);
    border-radius: 26px;
    background: #ffedbb;
    display: block;
  }
  .art-grid figcaption {
    font-weight: 700;
  }
  .art-open {
    display: block;
    padding: 0;
    border: 0;
    border-radius: 26px;
    background: none;
    cursor: zoom-in;
    transition: transform 0.2s ease-out;
  }
  .art-open:hover {
    transform: scale(1.04) rotate(-1deg);
  }
  .art-open:focus-visible {
    outline: 4px solid var(--ink);
    outline-offset: 4px;
  }

  /* work */
  .work-intro {
    margin: 0;
    max-width: 34em;
    font-size: 26px;
    line-height: 1.4;
    text-wrap: pretty;
  }
  .job {
    display: flex;
    flex-direction: column;
    gap: 40px;
  }
  .employer {
    margin: 0;
    font-family: var(--display);
    font-weight: 400;
    font-size: 40px;
  }
  /* Each role: title and dates on one line, then the achievements in two
     columns across the full width, then its client projects. */
  .role {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .role-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 16px;
  }
  .role-head h3 {
    margin: 0;
    font-size: 27px;
    line-height: 1.2;
  }
  .role-head p {
    margin: 0;
    font-size: 19px;
  }
  .role-body {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .achievements {
    columns: 2 300px;
    column-gap: 40px;
    font-size: 19px;
    line-height: 1.45;
  }
  .achievements li {
    break-inside: avoid;
    margin-bottom: 10px;
    padding-left: 22px;
    position: relative;
  }
  .achievements li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.55em;
    width: 9px;
    height: 9px;
    border-radius: var(--blob);
    background: var(--ink);
  }
  .client-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
    gap: 18px 16px;
  }
  .client-grid a {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.25;
    text-decoration: none;
  }
  .client-grid img {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    border: 4px solid var(--ink);
    border-radius: 20px;
    display: block;
  }

  /* ---------- reduced motion ----------
     For visitors who ask for less motion: keep the slow background motion and
     fades, drop the big movements. Pillars switch instantly instead of
     sliding, titles jump to their new spot, and hover doesn't swell or dance. */
  @media (prefers-reduced-motion: reduce) {
    .art-open:hover {
      transform: none;
    }
    .intro,
    .pillar,
    .moving .intro,
    .moving .pillar,
    .moving .title,
    .moving .hello,
    .moving .portrait {
      transition: none;
    }
    .shell:not(.has-open) .pillar.is-hover {
      flex: 1 1 0;
    }
    .is-hover .title span {
      animation: none;
    }
    .panel-inner.fade {
      animation-delay: 0s;
    }
  }

  /* ---------- phones ---------- */
  @media (max-width: 759px) {
    .shell,
    .shell.has-open {
      flex-direction: column;
      height: auto;
      min-height: 0;
      overflow: clip;
    }
    .intro,
    .pillar,
    .has-open .intro,
    .has-open .pillar,
    .has-open .pillar.is-open {
      flex: none;
      transition: none;
    }
    .pillar:not(.is-open) {
      height: 172px;
    }
    .intro-body {
      width: 100%;
      gap: 32px;
    }
    .has-open .intro-body {
      opacity: 1;
      visibility: visible;
    }
    .intro-hit {
      display: none;
    }
    .name {
      font-size: 52px;
    }
    .hello-real,
    .hello,
    .has-open .hello {
      font-size: 104px;
      transform: translate(var(--hx), var(--hy)) rotate(0deg);
    }
    .has-open .portrait {
      left: clamp(32px, 4vw, 64px);
      top: clamp(32px, 4vw, 64px);
      width: 172px;
      height: 172px;
      border-width: 5px;
    }
    .edge {
      display: none;
    }
    /* Phones: each band has a wave above and below, so shapes stay between
       them, and the screen edge on the right. */
    .dot,
    .squiggle,
    .bubble {
      left: max(4px, min(var(--x), calc(100% - 4px - var(--s))));
    }
    .dot {
      top: clamp(10px, var(--y), calc(100% - 32px - var(--s)));
    }
    .squiggle {
      left: max(4px, min(var(--mx), calc(100% - 4px - var(--s))));
      top: clamp(20px, var(--my), calc(100% - 92px));
    }
    .desktop-only {
      display: none;
    }
    .pattern {
      mask-image: linear-gradient(transparent 4px, #000 30px, #000 calc(100% - 44px), transparent calc(100% - 26px));
    }
    .edge-x {
      display: block;
      position: absolute;
      left: 0;
      top: -24px;
      width: 200%;
      height: 30px;
      pointer-events: none;
      animation: flow-x 60s linear infinite;
      /* above the open section's header bar, so its dips aren't covered */
      z-index: 3;
    }
    .title-layer {
      position: absolute;
    }
    .title,
    .has-open .title {
      --fs: 62px;
      transform: translate(32px, 55px) rotate(0deg);
    }
    /* Only the open section's title stays pinned while you scroll. */
    .has-open .is-open .title {
      --fs: 56px;
      position: sticky;
      transform: translate(24px, 24px) rotate(0deg);
    }
    .panel {
      position: relative;
      overflow: clip;
    }
    .panel-inner {
      width: 100%;
      height: auto;
    }
    .panel-head {
      position: sticky;
      top: 0;
      padding: 24px 24px 14px;
    }
    .panel-title {
      font-size: 56px;
    }
    .panel-body {
      overflow: visible;
      scrollbar-gutter: auto;
      padding: 14px 24px 40px;
    }
  }
</style>
