<!--
  @component
  One post: back link, date line, title, summary, tags and the rendered
  markdown. `jsonLd` is a ready `<script type="application/ld+json">` tag
  (see `jsonLdScript`) placed in the head.
-->
<script lang="ts">
  import { DEFAULT_CONFIG, type BlogConfig } from '../core/config.js';
  import type { Post } from '../core/posts.js';
  import { formatLongDate } from '../core/format.js';

  let {
    post,
    backHref,
    backLabel,
    jsonLd = '',
    config = DEFAULT_CONFIG,
    tagHref = (tag: string) =>
      `${backHref}${backHref.includes('?') ? '&' : '?'}tag=${encodeURIComponent(tag)}`,
  }: {
    post: Post;
    backHref: string;
    backLabel: string;
    jsonLd?: string;
    /** The blog's config, for the interface strings. */
    config?: BlogConfig;
    tagHref?: (tag: string) => string;
  } = $props();

  const Content = $derived(post.component);
  const ui = $derived(config.copy.ui);
  const readingTime = $derived(`${post.readingMinutes} ${ui.minRead}`);
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON.stringify output with `<` escaped -->
  {@html jsonLd}
</svelte:head>

<article class="blog blog-post blog-container blog-narrow">
  <a class="blog-back" href={backHref}><span aria-hidden="true">←</span> {backLabel}</a>
  <header>
    <p class="blog-meta blog-num">
      {formatLongDate(post.date)}
      {#if post.updated}<span class="blog-updated">
          · {ui.updated} {formatLongDate(post.updated)}</span
        >{/if}
      · {readingTime}
    </p>
    <h1>{post.title}</h1>
    {#if post.summary}<p class="blog-summary">{post.summary}</p>{/if}
    <p class="blog-tags">
      {#each post.tags as tag (tag)}<a class="blog-tag" href={tagHref(tag)}>{tag}</a>{/each}
    </p>
  </header>
  <div class="blog-prose">
    <Content />
  </div>
</article>

<style>
  .blog-post {
    padding-top: 48px;
    padding-bottom: var(--blog-space-section);
  }
  .blog-back {
    display: inline-block;
    text-decoration: none;
    font-size: 14px;
    color: var(--blog-color-text-muted);
    margin-bottom: 28px;
  }
  .blog-back:hover {
    color: var(--blog-color-accent);
  }
  header {
    margin-bottom: 36px;
    padding-bottom: 28px;
    border-bottom: 1px solid var(--blog-color-border);
  }
  .blog-meta {
    font-size: 13px;
    color: var(--blog-color-text-faint);
    margin-bottom: 12px;
  }
  h1 {
    font-size: clamp(30px, 5vw, 46px);
    margin-bottom: 14px;
  }
  .blog-summary {
    font-size: 1.15rem;
    color: var(--blog-color-text-muted);
    line-height: 1.55;
  }
  .blog-tags {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin: 0;
  }
  .blog-tag {
    text-decoration: none;
  }
</style>
