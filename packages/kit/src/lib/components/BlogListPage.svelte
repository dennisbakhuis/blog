<!--
  @component
  The list page: heading and lede, a filter sidebar with the kinds, the tags
  and the RSS link, the count line and the posts by year. The sidebar shows at
  the top of the page and slides away while reading; its buttons pin it open
  or hide it, remembered in localStorage under `config.localStorageKey`.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import {
    createUrls,
    kindDef,
    listTitle,
    type BlogConfig,
    type BlogUrls,
  } from '../core/config.js';
  import type { BlogListData } from '../core/load.js';
  import PostList from './PostList.svelte';

  let {
    data,
    config,
    urls = createUrls(config),
    lede,
  }: {
    data: BlogListData;
    config: BlogConfig;
    urls?: BlogUrls;
    /** Markup under the heading in place of the plain-text `copy.lede`. */
    lede?: Snippet;
  } = $props();

  const ui = $derived(config.copy.ui);
  const kinds = $derived([{ kind: null, plural: ui.everything }, ...config.kinds]);

  type Mode = 'auto' | 'shown' | 'hidden';
  let mode = $state<Mode>('auto');
  let scrollY = $state(0);
  const visible = $derived(mode === 'shown' || (mode === 'auto' && scrollY < 140));
  const activeCount = $derived((data.kind ? 1 : 0) + (data.tag ? 1 : 0));

  onMount(() => {
    try {
      const stored = localStorage.getItem(config.localStorageKey);
      if (stored === 'hidden' || stored === 'shown') mode = stored;
    } catch {
      // storage unavailable, keep the default
    }
  });

  function setMode(next: Mode) {
    mode = next;
    try {
      localStorage.setItem(config.localStorageKey, next);
    } catch {
      // storage unavailable
    }
  }
</script>

<svelte:window bind:scrollY />

<section class="blog blog-page blog-container" class:with-sidebar={visible}>
  <header class="blog-head">
    <div>
      <p class="blog-kicker">{config.copy.kicker}</p>
      <h1>{listTitle(config, data.kind)}</h1>
      <p class="blog-lede">
        {#if lede}{@render lede()}{:else}{config.copy.lede}{/if}
      </p>
    </div>
  </header>

  <div class="blog-layout">
    <aside
      class="blog-sidebar"
      class:visible
      aria-label={ui.filters}
      aria-hidden={!visible}
      inert={!visible}
    >
      <div class="blog-sidebar-inner">
        <div class="blog-sidebar-head">
          <span class="blog-sidebar-title">{ui.filters}</span>
          <button
            type="button"
            class="blog-btn blog-btn-ghost blog-btn-sm"
            onclick={() => setMode('hidden')}>{ui.hide}</button
          >
        </div>

        <p class="blog-group-label">{ui.kind}</p>
        <nav class="blog-kinds" aria-label={ui.kindNav}>
          {#each kinds as k (k.kind ?? 'all')}
            <a
              class="blog-kind"
              class:active={data.kind === k.kind}
              href={urls.list({ kind: k.kind, tag: data.tag })}>{k.plural}</a
            >
          {/each}
        </nav>

        {#if data.tags.length}
          <p class="blog-group-label">{ui.tags}</p>
          <nav class="blog-tags" aria-label={ui.tagNav}>
            <a class="blog-tag-row" class:active={!data.tag} href={urls.list({ kind: data.kind })}>
              <span>{ui.allTags}</span>
            </a>
            {#each data.tags as { tag, count } (tag)}
              <a
                class="blog-tag-row"
                class:active={data.tag === tag}
                href={urls.list({ kind: data.kind, tag })}
              >
                <span>{tag}</span>
                <span class="blog-count blog-num">{count}</span>
              </a>
            {/each}
          </nav>
        {/if}

        <a class="blog-rss" href={urls.feed()}>{ui.rss}</a>
      </div>
    </aside>

    <div class="blog-main">
      <div class="blog-listbar">
        <p class="blog-count-line blog-num">
          {data.posts.length}
          {data.posts.length === 1 ? ui.post : ui.posts}{data.kind
            ? ` · ${kindDef(config, data.kind)?.plural.toLowerCase()}`
            : ''}{data.tag ? ` · ${data.tag}` : ''}
        </p>
        {#if !visible}
          <button
            type="button"
            class="blog-btn blog-btn-ghost blog-btn-sm"
            onclick={() => setMode('shown')}
            >{ui.filters}{activeCount ? ` (${activeCount})` : ''}</button
          >
        {/if}
        {#if activeCount}
          <a class="blog-clear" href={urls.list()}>{ui.clear}</a>
        {/if}
      </div>
      <PostList
        posts={data.posts}
        compact={kindDef(config, data.kind)?.compact ?? false}
        {config}
      />
    </div>
  </div>
</section>

<style>
  .blog-page {
    padding-top: 56px;
    padding-bottom: var(--blog-space-section);
  }
  .blog-head {
    max-width: 720px;
  }
  h1 {
    font-size: clamp(34px, 5vw, 52px);
  }
  .blog-lede {
    color: var(--blog-color-text-muted);
    font-size: 1.1rem;
    max-width: 56ch;
    margin-bottom: 8px;
  }
  .blog-layout {
    display: grid;
    grid-template-columns: 0 minmax(0, 1fr);
    gap: 0;
    align-items: start;
    transition:
      grid-template-columns 0.3s ease,
      gap 0.3s ease;
  }
  .with-sidebar .blog-layout {
    grid-template-columns: 232px minmax(0, 1fr);
    gap: 40px;
  }
  .blog-sidebar {
    position: sticky;
    top: calc(var(--blog-header-h) + 16px);
    overflow: hidden;
    opacity: 0;
    transform: translateX(-12px);
    transition:
      opacity 0.25s ease,
      transform 0.25s ease;
    pointer-events: none;
  }
  .blog-sidebar.visible {
    opacity: 1;
    transform: none;
    pointer-events: auto;
  }
  .blog-sidebar-inner {
    width: 232px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 28px;
  }
  .blog-sidebar-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  .blog-sidebar-title {
    font-family: var(--blog-font-display);
    font-weight: 600;
    font-size: 15px;
  }
  .blog-group-label {
    font-family: var(--blog-font-mono);
    font-size: 10.5px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--blog-color-text-muted);
    margin: 10px 0 2px;
  }
  .blog-kinds,
  .blog-tags {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .blog-kind,
  .blog-tag-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: var(--blog-radius-sm);
    text-decoration: none;
    font-size: 14px;
    color: var(--blog-color-text-muted);
  }
  .blog-kind:hover,
  .blog-tag-row:hover {
    background: var(--blog-color-surface);
    color: var(--blog-color-text);
  }
  .blog-kind.active,
  .blog-tag-row.active {
    background: var(--blog-color-accent-soft);
    color: var(--blog-color-accent);
    font-weight: 500;
  }
  .blog-tags {
    max-height: 50vh;
    overflow-y: auto;
  }
  .blog-count {
    font-size: 12px;
    opacity: 0.7;
  }
  .blog-rss {
    margin-top: 14px;
    font-size: 13px;
    color: var(--blog-color-text-faint);
    text-decoration: none;
  }
  .blog-rss:hover {
    color: var(--blog-color-accent);
  }
  .blog-main {
    min-width: 0;
    max-width: 760px;
  }
  .blog-listbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 28px 0 4px;
    min-height: 44px;
  }
  .blog-count-line {
    margin: 0;
    font-size: 13px;
    color: var(--blog-color-text-faint);
  }
  .blog-clear {
    font-size: 13px;
    color: var(--blog-color-text-muted);
  }
  @media (max-width: 800px) {
    .blog-layout,
    .with-sidebar .blog-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
    .blog-sidebar {
      position: static;
      max-height: 0;
      transform: none;
      transition:
        max-height 0.3s ease,
        opacity 0.25s ease;
    }
    .blog-sidebar.visible {
      max-height: 80vh;
    }
    .blog-sidebar-inner {
      width: 100%;
      padding: 20px 0 8px;
      border-bottom: 1px solid var(--blog-color-border);
    }
    .blog-kinds {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 4px;
    }
    .blog-tags {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 4px;
      max-height: none;
    }
    .blog-tag-row {
      border: 1px solid var(--blog-color-border);
    }
  }
</style>
