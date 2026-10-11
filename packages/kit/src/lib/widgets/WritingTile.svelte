<!--
  @component
  A home-page tile with the latest posts: kind, title and date per post and a
  link to the whole list. Feed it `loadLatestWriting(blog)` from a server load.
-->
<script lang="ts">
  import { DEFAULT_KINDS } from '../core/config.js';
  import { formatDate } from '../core/format.js';
  import type { WritingItem } from './latest.js';

  const defaultLabel = (kind: string) => DEFAULT_KINDS.find((k) => k.kind === kind)?.label ?? kind;

  let {
    posts,
    title = 'Writing',
    href = '/blog',
    linkLabel = 'All writing →',
    kindLabel = defaultLabel,
  }: {
    posts: Pick<WritingItem, 'path' | 'title' | 'date' | 'kind'>[];
    title?: string;
    href?: string;
    linkLabel?: string;
    kindLabel?: (kind: string) => string;
  } = $props();
</script>

<div class="blog blog-tile">
  <div class="blog-tile-head">
    <span class="blog-tile-title">{title}</span>
    <a class="blog-tile-link" {href}>{linkLabel}</a>
  </div>
  <ul class="blog-tile-list">
    {#each posts as post (post.path)}
      <li>
        <a href={post.path}>
          <span class="blog-tile-kind">{kindLabel(post.kind)}</span>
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
    font-size: 22px;
    font-weight: 600;
  }
  .blog-tile-link {
    font-size: 13px;
    opacity: 0.7;
    font-family: var(--blog-font-mono);
    text-decoration: none;
  }
  .blog-tile-link:hover {
    opacity: 1;
    color: var(--blog-color-accent);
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
    font-family: var(--blog-font-mono);
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    opacity: 0.6;
    padding-top: 3px;
  }
  .blog-tile-post-title {
    font-size: 15px;
    line-height: 1.35;
  }
  .blog-tile-date {
    grid-column: 2;
    font-size: 12px;
    opacity: 0.55;
  }
</style>
