<script lang="ts">
  import { page } from '$app/state';
  import { blogConfig, blogUrls } from '#lib/blog-config.ts';
</script>

<svelte:head>
  <title>{page.status} — {blogConfig.siteName}</title>
</svelte:head>

<section class="error">
  <h1>{page.status === 404 ? 'Not found' : 'Something went wrong'}</h1>
  <p>{page.error?.message}</p>
  <p><a href={blogUrls.list()}>Back to the blog</a></p>
</section>

<style>
  .error {
    max-width: 640px;
    margin: 0 auto;
    padding: 48px var(--space-page-x);
  }
</style>
