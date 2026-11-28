<script lang="ts">
  interface Props {
    files: string[];
    initialPath: string;
    initialHtml: string;
    base: string; // where the pre-built /<path>.json files live
    repoName: string;
  }
  let { files, initialPath, initialHtml, base, repoName }: Props = $props();

  let current = $state(initialPath);
  let html = $state(initialHtml);
  let loading = $state(false);
  let failed = $state(false);

  // Group files by folder for the sidebar.
  const groups = (() => {
    const map = new Map<string, string[]>();
    for (const f of files) {
      const i = f.lastIndexOf('/');
      const dir = i === -1 ? '' : f.slice(0, i);
      if (!map.has(dir)) map.set(dir, []);
      map.get(dir)!.push(f);
    }
    return [...map.entries()].sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)));
  })();

  async function show(path: string) {
    if (path === current && !failed) return;
    current = path;
    loading = true;
    failed = false;
    try {
      const res = await fetch(`${base}/${path}.json`);
      if (!res.ok) throw new Error(String(res.status));
      html = (await res.json()).html;
    } catch {
      failed = true;
    } finally {
      loading = false;
    }
  }
</script>

<div class="browser">
  <nav class="files" aria-label="Files in {repoName}">
    <p class="repo">{repoName}</p>
    {#each groups as [dir, list]}
      {#if dir === ''}
        {#each list as f}
          <button class:on={f === current} aria-current={f === current ? 'true' : undefined} onclick={() => show(f)}>{f}</button>
        {/each}
      {:else}
        <details open={current.startsWith(dir + '/')}>
          <summary>{dir}/</summary>
          {#each list as f}
            <button class:on={f === current} aria-current={f === current ? 'true' : undefined} onclick={() => show(f)}>{f.slice(dir.length + 1)}</button>
          {/each}
        </details>
      {/if}
    {/each}
  </nav>
  <div class="code" aria-live="polite" aria-busy={loading}>
    <p class="path">{current}</p>
    {#if failed}
      <p class="msg">Couldn't load this file.</p>
    {:else}
      <div class="html" class:dim={loading}>{@html html}</div>
    {/if}
  </div>
</div>

<style>
  .browser {
    display: flex;
    flex-wrap: wrap;
    border: 5px solid var(--ink);
    border-radius: 26px;
    overflow: hidden;
    background: var(--cream);
  }
  .files {
    flex: 1 1 220px;
    max-height: 560px;
    overflow-y: auto;
    padding: 18px 12px;
    background: var(--yellow-tint);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .repo {
    margin: 0 0 8px;
    padding: 0 10px;
    font-weight: 700;
  }
  details {
    margin: 2px 0;
  }
  summary {
    padding: 8px 10px;
    min-height: 44px;
    display: flex;
    align-items: center;
    font-weight: 700;
    font-size: 16px;
    cursor: pointer;
    border-radius: 14px;
    overflow-wrap: anywhere;
  }
  details button {
    margin-left: 12px;
    width: calc(100% - 12px);
  }
  button {
    width: 100%;
    min-height: 40px;
    border: 0;
    border-radius: 14px;
    padding: 6px 10px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 16px;
    line-height: 1.25;
    text-align: left;
    overflow-wrap: anywhere;
    cursor: pointer;
  }
  button:hover {
    background: #fde8b0;
  }
  button.on {
    background: var(--yellow);
    font-weight: 700;
  }
  .code {
    flex: 3 1 380px;
    min-width: 0;
    max-height: 560px;
    overflow: auto;
  }
  .path {
    position: sticky;
    top: 0;
    left: 0;
    margin: 0;
    padding: 12px 22px;
    background: var(--cream);
    border-bottom: 2px solid #eee3d0;
    font-size: 15px;
    font-weight: 700;
  }
  .msg {
    padding: 22px;
  }
  .html {
    transition: opacity 0.15s;
  }
  .dim {
    opacity: 0.4;
  }
  .html :global(pre) {
    margin: 0;
    padding: 18px 22px 24px;
    background: var(--cream) !important;
    font-size: 15px;
    line-height: 1.55;
    tab-size: 2;
  }
</style>
