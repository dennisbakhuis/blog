<script lang="ts">
  import { BlogListPage } from '@blog/kit';
  import { blogConfig, blogUrls } from '#lib/blog-config.ts';

  let { data } = $props();
</script>

<BlogListPage {data} config={blogConfig} urls={blogUrls}>
  {#snippet lede()}Sample articles and short <abbr title="Today I learned">TIL</abbr> notes for the kit.{/snippet}
</BlogListPage>
