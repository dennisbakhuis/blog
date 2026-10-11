<!--
  @component
  Posts grouped by year, newest first. Render it inside an element with the
  `blog` class (BlogListPage does) so the `--blog-*` tokens resolve.
-->
<script lang="ts">
  import { DEFAULT_CONFIG, type BlogConfig } from '../core/config.js';
  import { formatDate } from '../core/format.js';
  import type { PostSummary } from '../core/posts.js';

  let {
    posts,
    compact = false,
    config = DEFAULT_CONFIG,
  }: {
    posts: PostSummary[];
    compact?: boolean;
    /** The blog's config: kind badges and interface strings. */
    config?: BlogConfig;
  } = $props();

  const EXTERNAL = ' ↗';

  const badges = $derived(new Map(config.kinds.map((k) => [k.kind, k.badge])));

  const byYear = $derived(
    posts.reduce<{ year: string; items: PostSummary[] }[]>((acc, post) => {
      const year = post.date.slice(0, 4);
      const group = acc.find((g) => g.year === year);
      if (group) group.items.push(post);
      else acc.push({ year, items: [post] });
      return acc;
    }, []),
  );
</script>

{#each byYear as group (group.year)}
  <section class="blog-year-group">
    <h2 class="blog-year blog-num">{group.year}</h2>
    <ul class="blog-posts" class:compact>
      {#each group.items as post (post.path)}
        <li>
          <a class="blog-post-link" href={post.external ?? post.path}>
            <span class="blog-post-date blog-num">{formatDate(post.date)}</span>
            <span class="blog-post-main">
              <span class="blog-post-title"
                >{#if post.kind && badges.get(post.kind)}<span class="blog-kind-badge"
                    >{badges.get(post.kind)}</span
                  >{/if}{post.title}{#if post.external}<span aria-hidden="true">{EXTERNAL}</span
                  >{/if}</span
              >
              {#if !compact}<span class="blog-post-summary">{post.summary}</span>{/if}
              <span class="blog-post-meta">
                {#each post.tags as tag (tag)}<span class="blog-tag">{tag}</span>{/each}
                {#if !compact}<span class="blog-reading blog-num"
                    >{post.readingMinutes} {config.copy.ui.minutes}</span
                  >{/if}
              </span>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/each}

<style>
  .blog-year-group {
    display: grid;
    grid-template-columns: 80px 1fr;
    gap: 24px;
    padding: 28px 0;
    border-top: 1px solid var(--blog-color-border);
  }
  .blog-year {
    font-size: 15px;
    color: var(--blog-color-text-muted);
    font-weight: 500;
    margin: 4px 0 0;
  }
  .blog-posts {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .blog-posts.compact {
    gap: 12px;
  }
  .blog-post-link {
    display: grid;
    grid-template-columns: 100px 1fr;
    gap: 12px;
    text-decoration: none;
    color: inherit;
  }
  .blog-post-link:hover .blog-post-title {
    color: var(--blog-color-accent);
  }
  .blog-post-date {
    font-size: 13px;
    color: var(--blog-color-text-faint);
    padding-top: 3px;
  }
  .blog-post-main {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .blog-post-title {
    font-family: var(--blog-font-display);
    font-size: 19px;
    font-weight: 600;
    line-height: 1.3;
  }
  .compact .blog-post-title {
    font-size: 16.5px;
    font-weight: 500;
  }
  .blog-kind-badge {
    display: inline-block;
    font-family: var(--blog-font-mono);
    font-size: 10.5px;
    letter-spacing: 0.1em;
    padding: 2px 6px;
    margin-right: 8px;
    border-radius: 4px;
    background: var(--blog-color-accent-soft);
    color: var(--blog-color-accent);
    vertical-align: middle;
  }
  .blog-post-summary {
    color: var(--blog-color-text-muted);
    font-size: 15px;
    line-height: 1.55;
    max-width: 62ch;
  }
  .blog-post-meta {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: center;
  }
  .blog-reading {
    font-size: 12px;
    color: var(--blog-color-text-faint);
    margin-left: 4px;
  }
  @media (max-width: 640px) {
    .blog-year-group {
      grid-template-columns: 1fr;
      gap: 10px;
    }
    .blog-post-link {
      grid-template-columns: 1fr;
      gap: 4px;
    }
  }
</style>
