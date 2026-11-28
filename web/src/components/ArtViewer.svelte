<script lang="ts">
  import type { ArtPiece } from './types';

  interface Props {
    art: ArtPiece[];
    /** Which drawing is open, or null when the viewer is closed. */
    index: number | null;
  }
  let { art, index = $bindable() }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let opener: HTMLElement | null = null;
  const piece = $derived(index === null ? null : art[index]);

  // Open and close the native dialog to follow `index`. A modal dialog keeps
  // keyboard focus inside it, closes on Esc and makes the page behind inert.
  $effect(() => {
    if (!dialog) return;
    if (index !== null && !dialog.open) {
      opener = document.activeElement as HTMLElement | null;
      dialog.showModal();
    } else if (index === null && dialog.open) {
      dialog.close();
    }
  });

  function onClose() {
    index = null;
    opener?.focus({ preventScroll: true });
  }
  const step = (by: number) => {
    if (index !== null) index = (index + by + art.length) % art.length;
  };

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else return;
    e.preventDefault();
  }

  // Swipe left or right on touch screens.
  let start: { x: number; y: number } | null = null;
  function onDown(e: PointerEvent) {
    if (e.pointerType !== 'mouse') start = { x: e.clientX, y: e.clientY };
  }
  function onUp(e: PointerEvent) {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }

  // Clicking the dark area around the drawing closes the viewer.
  function onClick(e: MouseEvent) {
    if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('stage')) dialog?.close();
  }

  // Fetch the drawings either side, so stepping through feels instant.
  const neighbours = $derived(
    index === null || art.length < 2 ? [] : [art[(index + 1) % art.length], art[(index - 1 + art.length) % art.length]],
  );
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class="viewer"
  aria-label="Drawing viewer"
  onclose={onClose}
  onkeydown={onKey}
  onclick={onClick}
  onpointerdown={onDown}
  onpointerup={onUp}
  onpointercancel={() => (start = null)}
>
  {#if piece && index !== null}
    <div class="stage">
      {#key index}
        <figure>
          <img
            src={piece.full.src}
            srcset={piece.full.srcset}
            sizes="(max-width: 759px) 92vw, min(80vw, calc(100dvh - 180px))"
            width={piece.full.width}
            height={piece.full.height}
            alt={piece.title}
            style:background-image="url({piece.image.src})"
          />
          <figcaption>
            <span class="title">{piece.title}</span>
            <span class="count" aria-label="Drawing {index + 1} of {art.length}">{index + 1} / {art.length}</span>
          </figcaption>
        </figure>
      {/key}
    </div>

    <button class="btn close" type="button" onclick={() => dialog?.close()} aria-label="Close" autofocus>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
    {#if art.length > 1}
      <button class="btn prev" type="button" onclick={() => step(-1)} aria-label="Previous drawing">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></svg>
      </button>
      <button class="btn next" type="button" onclick={() => step(1)} aria-label="Next drawing">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
      </button>
    {/if}
    <div class="preload" aria-hidden="true">
      {#each neighbours as n}
        <img src={n.full.src} srcset={n.full.srcset} sizes="(max-width: 759px) 92vw, min(80vw, calc(100dvh - 180px))" alt="" />
      {/each}
    </div>
  {/if}
</dialog>

<style>
  .viewer {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--cream);
    overflow: hidden;
    touch-action: pan-y pinch-zoom;
  }
  .viewer::backdrop {
    background: rgb(40 33 39 / 0.94);
  }
  .viewer[open] {
    animation: fade 0.2s ease-out;
  }
  .viewer[open]::backdrop {
    animation: fade 0.2s ease-out;
  }
  :global(html:has(dialog.viewer[open])) {
    overflow: hidden;
  }

  .stage {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 72px 112px 24px;
  }
  figure {
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    animation: fade 0.25s ease-out;
  }
  img {
    display: block;
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: calc(100dvh - 180px);
    aspect-ratio: 1;
    object-fit: contain;
    border: 6px solid var(--yellow);
    border-radius: 28px;
    background: #ffedbb center / cover no-repeat;
  }
  figcaption {
    display: flex;
    align-items: baseline;
    gap: 16px;
    font-size: 22px;
    font-weight: 700;
  }
  .count {
    font-size: 16px;
    opacity: 0.7;
    font-variant-numeric: tabular-nums;
  }

  .btn {
    position: absolute;
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    padding: 0;
    border: 4px solid var(--ink);
    border-radius: 50%;
    background: var(--yellow);
    color: var(--ink);
    cursor: pointer;
    transition: transform 0.15s ease-out, background-color 0.15s;
  }
  .btn:hover {
    background: var(--cream);
    transform: scale(1.08);
  }
  .btn:focus-visible {
    outline: 4px solid var(--cream);
    outline-offset: 3px;
  }
  .close {
    top: 20px;
    right: 24px;
  }
  .prev,
  .next {
    top: 50%;
    translate: 0 -50%;
  }
  .prev {
    left: 28px;
  }
  .next {
    right: 28px;
  }

  .preload {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
  }

  /* Phones: drawing fills the width, arrows sit underneath beside the caption */
  @media (max-width: 759px) {
    .stage {
      padding: 84px 4vw 120px;
    }
    img {
      max-height: calc(100dvh - 260px);
      border-width: 5px;
      border-radius: 22px;
    }
    figcaption {
      font-size: 19px;
      text-align: center;
      flex-wrap: wrap;
      justify-content: center;
    }
    .close {
      top: 16px;
      right: 16px;
      width: 52px;
      height: 52px;
    }
    .prev,
    .next {
      top: auto;
      bottom: 32px;
      translate: none;
    }
    .prev {
      left: calc(50% - 76px);
    }
    .next {
      right: calc(50% - 76px);
    }
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    figure {
      animation: none;
    }
    .btn:hover {
      transform: none;
    }
  }
</style>
