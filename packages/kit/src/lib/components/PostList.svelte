<!--
  @component
  Posts grouped by year, newest first. Render it inside an element with the
  `blog` class (BlogListPage does) so the `--blog-*` tokens resolve.
-->
<script lang="ts">
  import { DEFAULT_CONFIG, type BlogConfig } from '../core/config.js';
  import { formatDate, inlineCodeHtml } from '../core/format.js';
  import type { PostSummary } from '../core/posts.js';
  import Period from './Period.svelte';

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
    <ul class={['blog-posts', { compact }]}>
      {#each group.items as post (post.path)}
        <li>
          <a class="blog-post-link" href={post.external ?? post.path}>
            <span class="blog-post-date blog-num">
              {formatDate(post.date)}
              {#if post.period}<span class="blog-post-period">
                  <Period period={post.period} ui={config.copy.ui} />
                </span>{/if}
            </span>
            <span class="blog-post-main">
              <span class="blog-post-title">
                {#if post.kind && badges.get(post.kind)}<span class="blog-kind-badge">
                    {badges.get(post.kind)}
                  </span>{/if}{post.title}{#if post.external}<span aria-hidden="true">
                    {EXTERNAL}
                  </span>{/if}
              </span>
              {#if !compact}<!-- eslint-disable-next-line svelte/no-at-html-tags -- inlineCodeHtml escapes everything but its own code tags -->
                <span class="blog-post-summary">{@html inlineCodeHtml(post.summary)}</span>{/if}
              <span class="blog-post-meta">
                {#each post.tags as tag (tag)}<span class="blog-tag">{tag}</span>{/each}
                {#if !compact}<span class="blog-reading blog-num">
                    {`${post.readingMinutes} ${config.copy.ui.minutes}`}
                  </span>{/if}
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
    border-top: var(--blog-rule-hair) solid var(--blog-color-border);
  }
  .blog-year {
    font-family: var(--blog-font-display);
    font-stretch: var(--blog-sounding-wdth);
    font-style: italic;
    font-size: var(--blog-text-sm);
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
    color: var(--blog-color-link);
    text-decoration: underline;
    text-decoration-thickness: var(--blog-rule-hair);
    text-underline-offset: 0.2em;
  }
  .blog-post-date {
    font-size: var(--blog-text-label);
    color: var(--blog-color-text-muted);
    padding-top: 3px;
  }
  .blog-post-period {
    display: block;
  }
  .blog-post-main {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .blog-post-title {
    font-family: var(--blog-font-display);
    font-stretch: var(--blog-h3-wdth);
    font-size: 1.1875rem;
    font-weight: 600;
    line-height: 1.3;
    text-wrap: balance;
  }
  .compact .blog-post-title {
    font-size: var(--blog-text-base);
    font-weight: 500;
  }
  .blog-kind-badge {
    margin-right: 0.6em;
    font-family: var(--blog-font-body);
    font-stretch: normal;
    font-size: var(--blog-text-label);
    font-style: italic;
    font-weight: 600;
    color: var(--blog-color-text-muted);
  }
  .blog-post-summary {
    color: var(--blog-color-text-muted);
    font-size: var(--blog-text-sm);
    line-height: 1.55;
    max-width: 62ch;
    text-wrap: pretty;
  }
  .blog-post-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 0.5em;
  }
  .blog-post-meta .blog-tag + .blog-tag::before {
    content: '·' / '';
    margin-right: 0.5em;
    font-style: normal;
  }
  .blog-reading {
    font-size: var(--blog-text-label);
    color: var(--blog-color-text-muted);
  }
  .blog-tag + .blog-reading::before {
    content: '·' / '';
    margin-right: 0.5em;
  }
  .blog-post-summary :global(code) {
    padding: 0.1em 0.35em;
    border-radius: var(--blog-radius-sm);
    background: var(--blog-color-surface-2);
    font-family: var(--blog-font-mono);
    font-size: 0.88em;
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
    .blog-post-period {
      display: inline;
    }
    .blog-post-period::before {
      content: '·' / '';
      margin: 0 0.5em 0 0.25em;
    }
  }
</style>
