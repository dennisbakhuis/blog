<!--
  @component
  A home-page tile with the latest posts: kind, title and date per post and a
  link to the whole list. Feed it `loadLatestWriting(blog)` from a server load.
-->
<script lang="ts">
  import { DEFAULT_CONFIG, createUrls, kindLabel, type BlogConfig } from '../core/config.js';
  import { formatDate } from '../core/format.js';
  import Arrow from '../components/Arrow.svelte';
  import type { WritingItem } from './latest.js';

  let {
    posts,
    config = DEFAULT_CONFIG,
    title = config.copy.ui.latestTitle,
    href = createUrls(config).list(),
    linkLabel = config.copy.ui.latestLink,
  }: {
    posts: Pick<WritingItem, 'path' | 'title' | 'date' | 'kind'>[];
    /** The blog's config: kind labels, the list's URL and the tile's strings. */
    config?: BlogConfig;
    title?: string;
    href?: string;
    linkLabel?: string;
  } = $props();
</script>

<div class="blog blog-tile">
  <div class="blog-tile-head">
    <span class="blog-tile-title">{title}</span>
    <a class="blog-tile-link" {href}>{linkLabel} <Arrow /></a>
  </div>
  <ul class="blog-tile-list">
    {#each posts as post (post.path)}
      <li>
        <a href={post.path}>
          <span class="blog-tile-kind">{kindLabel(config, post.kind)}</span>
          <span class="blog-tile-post-title">{post.title}</span>
          <span class="blog-tile-date blog-num">{formatDate(post.date)}</span>
        </a>
      </li>
    {/each}
  </ul>
</div>

<style>
  .blog-tile {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .blog-tile-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    margin-bottom: 12px;
  }
  .blog-tile-title {
    font-family: var(--blog-font-display);
    font-size: var(--blog-text-h3);
    font-stretch: var(--blog-h3-wdth);
    font-weight: 600;
  }
  .blog-tile-link {
    font-size: var(--blog-text-label);
    color: var(--blog-color-link);
    text-decoration: none;
  }
  .blog-tile-link:hover {
    color: var(--blog-color-link-hover);
    text-decoration: underline;
  }
  .blog-tile-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .blog-tile-list a {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 2px 10px;
    text-decoration: none;
    color: inherit;
  }
  .blog-tile-list a:hover .blog-tile-post-title {
    color: var(--blog-color-accent);
  }
  .blog-tile-kind {
    font-size: var(--blog-text-label);
    font-style: italic;
    color: var(--blog-color-text-muted);
    padding-top: 2px;
  }
  .blog-tile-post-title {
    font-size: var(--blog-text-sm);
    line-height: 1.35;
  }
  .blog-tile-date {
    grid-column: 2;
    font-size: var(--blog-text-label);
    color: var(--blog-color-text-muted);
  }
</style>
