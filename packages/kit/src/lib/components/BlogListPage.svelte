<!--
  @component
  The list page: heading and lede, a filter sidebar with the kinds, the tags
  and the RSS link, the count line and the posts by year. The sidebar shows at
  the top of the page and slides away while reading; its buttons pin it open
  or hide it, remembered in localStorage under `config.localStorageKey`.
-->
<script lang="ts">
  import { onMount, tick, type Snippet } from 'svelte';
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

  const uid = $props.id();
  const sidebarId = `blog-filters-${uid}`;

  const PHONE_QUERY = '(max-width: 800px)';

  type Mode = 'auto' | 'shown' | 'hidden';
  let mode = $state<Mode>('auto');
  let scrollY = $state(0);
  let mounted = $state(false);
  let phone = $state(false);
  let phoneOpen = $state(false);
  let sidebar = $state<HTMLElement>();
  let toggle = $state<HTMLButtonElement>();
  const visible = $derived(
    phone ? phoneOpen : mode === 'shown' || (mode === 'auto' && scrollY < 140),
  );
  const activeCount = $derived((data.kind ? 1 : 0) + (data.tag ? 1 : 0));
  const shownTags = $derived(
    data.tags.filter(({ tag, count }) => count >= config.minTagPosts || tag === data.tag),
  );

  onMount(() => {
    mounted = true;
    let cleanup: (() => void) | undefined;
    const query = typeof matchMedia === 'function' ? matchMedia(PHONE_QUERY) : null;
    if (query) {
      phone = query.matches;
      const onChange = (event: MediaQueryListEvent) => (phone = event.matches);
      query.addEventListener('change', onChange);
      cleanup = () => query.removeEventListener('change', onChange);
    }
    try {
      const stored = localStorage.getItem(config.localStorageKey);
      if (stored === 'hidden' || stored === 'shown') mode = stored;
    } catch {
      // storage unavailable, keep the default
    }
    return cleanup;
  });

  async function setOpen(open: boolean, moveFocus = true) {
    if (phone) phoneOpen = open;
    else setMode(open ? 'shown' : 'hidden');
    if (!moveFocus) return;
    await tick();
    if (open) sidebar?.querySelector<HTMLElement>('nav a')?.focus();
    else toggle?.focus();
  }

  function onToggle() {
    setOpen(!visible, !visible || sidebar?.contains(document.activeElement) === true);
  }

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

<svelte:head>
  <noscript>
    <style>
      .blog-sidebar.pending {
        max-height: none;
        opacity: 1;
      }
    </style>
  </noscript>
</svelte:head>

<section class={['blog blog-page blog-container', { 'with-sidebar': visible }]}>
  <header class="blog-head">
    <div>
      <h1>{listTitle(config, data.kind)}</h1>
      <p class="blog-lede">
        {#if lede}{@render lede()}{:else}{config.copy.lede}{/if}
      </p>
    </div>
  </header>

  <div class="blog-layout">
    <aside
      id={sidebarId}
      bind:this={sidebar}
      class={['blog-sidebar', { visible, pending: !mounted }]}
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
            onclick={() => setOpen(false)}
          >
            {ui.hide}
          </button>
        </div>

        <h2 class="blog-group-label">{ui.kind}</h2>
        <nav class="blog-kinds" aria-label={ui.kindNav}>
          {#each kinds as k (k.kind ?? 'all')}
            <a
              class={['blog-kind', { active: data.kind === k.kind }]}
              aria-current={data.kind === k.kind ? 'page' : undefined}
              href={urls.list({ kind: k.kind, tag: data.tag })}
            >
              {k.plural}
            </a>
          {/each}
        </nav>

        {#if shownTags.length}
          <h2 class="blog-group-label">{ui.tags}</h2>
          <nav class="blog-tags" aria-label={ui.tagNav}>
            <a
              class={['blog-tag-row', { active: !data.tag }]}
              aria-current={!data.tag ? 'page' : undefined}
              href={urls.list({ kind: data.kind })}
            >
              <span>{ui.allTags}</span>
            </a>
            {#each shownTags as { tag, count } (tag)}
              <a
                class={['blog-tag-row', { active: data.tag === tag }]}
                aria-current={data.tag === tag ? 'page' : undefined}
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
            ? ` · ${kindDef(config, data.kind)?.plural}`
            : ''}{data.tag ? ` · ${data.tag}` : ''}
        </p>
        {#if mounted}
          <button
            type="button"
            class="blog-btn blog-btn-ghost blog-btn-sm blog-filters-toggle"
            bind:this={toggle}
            aria-expanded={visible}
            aria-controls={sidebarId}
            onclick={onToggle}
          >
            {ui.filters}{activeCount ? ` (${activeCount})` : ''}
          </button>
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
    font-family: var(--blog-font-display);
    font-stretch: var(--blog-head-wdth);
    font-size: var(--blog-text-h1);
    line-height: 1.1;
    text-wrap: balance;
  }
  .blog-lede {
    color: var(--blog-color-text-muted);
    font-size: var(--blog-text-lede);
    line-height: 1.5;
    max-width: 56ch;
    margin-bottom: 8px;
    text-wrap: pretty;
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
    font-stretch: var(--blog-ui-wdth);
    font-weight: 600;
    font-size: var(--blog-text-sm);
  }
  .blog-group-label {
    font-family: var(--blog-font-display);
    font-stretch: var(--blog-ui-wdth);
    font-size: var(--blog-text-label);
    font-weight: 600;
    line-height: 1.3;
    color: var(--blog-color-text);
    margin: 14px 0 2px;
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
    min-height: 36px;
    padding: 6px 10px;
    border-radius: var(--blog-radius-sm);
    text-decoration: none;
    font-size: var(--blog-text-sm);
    color: var(--blog-color-text-muted);
  }
  .blog-kind:hover,
  .blog-tag-row:hover {
    background: var(--blog-color-surface);
    color: var(--blog-color-text);
  }
  .blog-kind.active,
  .blog-tag-row.active {
    background: var(--blog-color-accent2-soft);
    color: var(--blog-color-accent2-ink);
    font-weight: 600;
  }
  .blog-tags {
    max-height: 50vh;
    overflow-y: auto;
  }
  .blog-count {
    font-size: var(--blog-text-label);
  }
  .blog-rss {
    margin-top: 14px;
    font-size: var(--blog-text-label);
    color: var(--blog-color-link);
  }
  .blog-rss:hover {
    color: var(--blog-color-link-hover);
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
    font-size: var(--blog-text-label);
    color: var(--blog-color-text-muted);
  }
  .blog-clear {
    font-size: var(--blog-text-label);
    color: var(--blog-color-link);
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
    .blog-sidebar.pending {
      max-height: 0;
      opacity: 0;
    }
    .blog-sidebar-inner {
      width: 100%;
      padding: 20px 0 8px;
      border-bottom: var(--blog-rule-hair) solid var(--blog-color-border);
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
    .blog-kind,
    .blog-tag-row {
      min-height: 44px;
      border: var(--blog-rule-hair) solid var(--blog-color-border);
    }
    .blog-count {
      margin-left: 2px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .blog-layout,
    .blog-sidebar {
      transition: none;
    }
  }
</style>
