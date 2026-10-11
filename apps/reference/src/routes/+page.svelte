<script lang="ts">
  import { WritingTile } from '@blog/kit/widgets';
  import { blogConfig, blogUrls } from '$lib/blog-config';

  let { data } = $props();
</script>

<section class="home">
  <h1>{blogConfig.siteName}</h1>
  <p class="lead">
    A reference site for <code>@blog/kit</code>: the posts live in this app, the pages come from the
    kit.
  </p>
  <div class="tile">
    <WritingTile
      posts={data.writing}
      href={blogUrls.list()}
      kindLabel={(kind) => blogConfig.kinds.find((k) => k.kind === kind)?.label ?? kind}
    />
  </div>
</section>

<style>
  .home {
    max-width: 640px;
    margin: 0 auto;
    padding: 48px var(--space-page-x);
    display: grid;
    gap: 24px;
  }

  h1 {
    margin: 0;
  }

  .lead {
    margin: 0;
    color: var(--color-text-muted);
  }

  .tile {
    padding: 22px;
    border-radius: var(--radius-lg);
    border: 1px solid var(--color-border);
    background: var(--color-surface);
  }
</style>
