<!--
  @component
  One post: back link, date line (or the years of `period`), title, summary, tags and the rendered
  markdown, then the newer and older post and a short author block. `jsonLd` is a ready `<script type="application/ld+json">` tag
  (see `jsonLdScript`) placed in the head.
-->
<script lang="ts">
  import { DEFAULT_CONFIG, createUrls, type BlogConfig } from '../core/config.js';
  import type { Post, PostNeighbours } from '../core/posts.js';
  import { formatLongDate, inlineCodeHtml } from '../core/format.js';
  import Arrow from './Arrow.svelte';
  import Period from './Period.svelte';

  let {
    post,
    backHref,
    backLabel,
    jsonLd = '',
    config = DEFAULT_CONFIG,
    neighbours = {},
    tagHref = (tag: string) =>
      `${backHref}${backHref.includes('?') ? '&' : '?'}tag=${encodeURIComponent(tag)}`,
  }: {
    post: Post;
    backHref: string;
    backLabel: string;
    jsonLd?: string;
    /** The blog's config, for the interface strings. */
    config?: BlogConfig;
    /** The newer and older post of the same kind, from `loadPostNeighbours` in a server load. */
    neighbours?: PostNeighbours;
    tagHref?: (tag: string) => string;
  } = $props();

  const Content = $derived(post.component);
  const ui = $derived(config.copy.ui);
  const links = $derived([
    ...(config.author.links ?? []),
    { label: ui.rss, href: createUrls(config).feed() },
  ]);
  const readingTime = $derived(`${post.readingMinutes} ${ui.minRead}`);
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON.stringify output with `<` escaped -->
  {@html jsonLd}
</svelte:head>

<article class="blog blog-post blog-container blog-narrow">
  <a class="blog-back" href={backHref}><Arrow direction="left" /> {backLabel}</a>
  <header>
    <p class="blog-meta blog-num">
      {#if post.period}<Period period={post.period} {ui} />{:else}{formatLongDate(post.date)}{/if}
      {#if post.updated && !post.period}<span class="blog-updated">
          · {ui.updated}
          {formatLongDate(post.updated)}
        </span>{/if}
      · {readingTime}
    </p>
    <h1>{post.title}</h1>
    {#if post.summary}<!-- eslint-disable-next-line svelte/no-at-html-tags -- inlineCodeHtml escapes everything but its own code tags -->
      <p class="blog-summary">{@html inlineCodeHtml(post.summary)}</p>{/if}
    {#if post.tags.length}
      <ul class="blog-tags">
        {#each post.tags as tag (tag)}<li>
            <a class="blog-tag" href={tagHref(tag)}>{tag}</a>
          </li>{/each}
      </ul>
    {/if}
  </header>
  <div class="blog-prose">
    <Content />
  </div>

  <footer class="blog-end">
    {#if neighbours.newer || neighbours.older}
      <nav class="blog-adjacent" aria-label={ui.postNav}>
        {#if neighbours.older}
          <a class="blog-adjacent-link" rel="prev" href={neighbours.older.path}>
            <span class="blog-adjacent-label"><Arrow direction="left" /> {ui.older}</span>
            <span class="blog-adjacent-title">{neighbours.older.title}</span>
          </a>
        {/if}
        {#if neighbours.newer}
          <a class="blog-adjacent-link next" rel="next" href={neighbours.newer.path}>
            <span class="blog-adjacent-label">{ui.newer} <Arrow /></span>
            <span class="blog-adjacent-title">{neighbours.newer.title}</span>
          </a>
        {/if}
      </nav>
    {/if}

    <section class="blog-author" aria-label={ui.writtenBy}>
      <p class="blog-author-name">{ui.writtenBy} {config.authorName}</p>
      {#if config.author.bio}<p class="blog-author-bio">{config.author.bio}</p>{/if}
      <ul class="blog-author-links">
        {#each links as link (link.href)}<li><a href={link.href}>{link.label}</a></li>{/each}
      </ul>
    </section>

    <a class="blog-return" href={backHref}><Arrow direction="left" /> {backLabel}</a>
  </footer>
</article>

<style>
  .blog-post {
    padding-top: 48px;
    padding-bottom: var(--blog-space-section);
  }
  .blog-back {
    display: inline-block;
    text-decoration: none;
    font-size: var(--blog-text-sm);
    color: var(--blog-color-text-muted);
    margin-bottom: 28px;
  }
  .blog-back:hover {
    color: var(--blog-color-link);
  }
  header {
    margin-bottom: 36px;
    padding-bottom: 28px;
    border-bottom: var(--blog-rule-hair) solid var(--blog-color-border);
  }
  .blog-meta {
    font-size: var(--blog-text-label);
    color: var(--blog-color-text-muted);
    margin-bottom: 12px;
  }
  h1 {
    font-family: var(--blog-font-display);
    font-stretch: var(--blog-head-wdth);
    font-size: var(--blog-text-h1);
    line-height: 1.1;
    margin-bottom: 14px;
    text-wrap: balance;
  }
  .blog-summary {
    font-size: var(--blog-text-lede);
    color: var(--blog-color-text-muted);
    line-height: 1.5;
    max-width: 60ch;
    text-wrap: pretty;
  }
  .blog-tags {
    display: flex;
    flex-wrap: wrap;
    column-gap: 0.5em;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .blog-summary :global(code) {
    padding: 0.1em 0.35em;
    border-radius: var(--blog-radius-sm);
    background: var(--blog-color-surface-2);
    font-family: var(--blog-font-mono);
    font-size: 0.85em;
  }
  .blog-tags li + li::before {
    content: '·' / '';
    margin-right: 0.5em;
    color: var(--blog-color-text-muted);
  }
  .blog-end {
    margin-top: 56px;
    padding-top: 28px;
    border-top: var(--blog-rule-ink) solid var(--blog-color-border-strong);
    max-width: 68ch;
  }
  .blog-adjacent {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-bottom: 32px;
  }
  .blog-adjacent-link {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-height: 44px;
    padding: 12px 14px;
    border: var(--blog-rule-hair) solid var(--blog-color-border-control);
    border-radius: var(--blog-radius);
    text-decoration: none;
    color: var(--blog-color-text);
  }
  .blog-adjacent-link.next {
    grid-column: 2;
    text-align: right;
  }
  .blog-adjacent-link:hover {
    background: var(--blog-color-accent-soft);
    border-color: var(--blog-color-accent);
  }
  .blog-adjacent-label {
    font-size: var(--blog-text-label);
    font-style: italic;
    color: var(--blog-color-text-muted);
  }
  .blog-adjacent-title {
    font-family: var(--blog-font-display);
    font-stretch: var(--blog-h3-wdth);
    font-weight: 600;
    line-height: 1.3;
    text-wrap: balance;
  }
  .blog-author {
    margin-bottom: 24px;
  }
  .blog-author-name {
    margin: 0 0 4px;
    font-family: var(--blog-font-display);
    font-stretch: var(--blog-h3-wdth);
    font-weight: 600;
  }
  .blog-author-bio {
    margin: 0 0 8px;
    color: var(--blog-color-text-muted);
    font-size: var(--blog-text-sm);
    text-wrap: pretty;
  }
  .blog-author-links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: var(--blog-text-sm);
  }
  .blog-author-links a {
    color: var(--blog-color-link);
  }
  .blog-author-links a:hover {
    color: var(--blog-color-link-hover);
  }
  .blog-return {
    font-size: var(--blog-text-sm);
    color: var(--blog-color-link);
  }
  .blog-return:hover {
    color: var(--blog-color-link-hover);
  }
  @media (max-width: 640px) {
    .blog-adjacent {
      grid-template-columns: 1fr;
    }
    .blog-adjacent-link.next {
      grid-column: 1;
    }
  }
</style>
