<script lang="ts">
  import '@blog/kit/styles/tokens.css';
  import '@blog/kit/styles/blog.css';
  import '#lib/theme.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { blogConfig, blogUrls } from '#lib/blog-config.ts';

  let { children } = $props();

  const meta = $derived(page.status === 200 ? page.data.meta : undefined);

  // Lets the E2E suite wait for hydration instead of for network silence.
  onMount(() => {
    document.documentElement.dataset.hydrated = '';
  });
</script>

<svelte:head>
  {#if meta}
    <title>{meta.title}</title>
    <meta name="description" content={meta.description} />
  {/if}
  <link
    rel="alternate"
    type="application/rss+xml"
    title={blogConfig.copy.feedTitle}
    href={blogUrls.feed()}
  />
</svelte:head>

<header class="site-header">
  <a class="brand" href="/">{blogConfig.siteName}</a>
  <nav aria-label="Site">
    <a href={blogUrls.list()}>Blog</a>
    <a href={blogUrls.list({ kind: 'til' })}>TIL</a>
  </nav>
</header>

<main id="main">
  {@render children()}
</main>

<style>
  .site-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: var(--header-h);
    padding: 0 var(--space-page-x);
    border-bottom: 1px solid var(--color-border);
  }

  .brand {
    font-family: var(--font-display);
    font-weight: 700;
    color: var(--color-text);
    text-decoration: none;
  }

  nav {
    display: flex;
    gap: 20px;
  }
</style>
