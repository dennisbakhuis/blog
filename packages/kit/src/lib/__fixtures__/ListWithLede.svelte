<script lang="ts">
  import BlogListPage from '../components/BlogListPage.svelte';
  import type { BlogConfig } from '../core/config.js';
  import type { BlogListData } from '../core/load.js';

  let { data, config }: { data: BlogListData; config: BlogConfig } = $props();
</script>

<BlogListPage {data} {config}>
  {#snippet lede()}Short <abbr title="Today I learned">TIL</abbr> notes.{/snippet}
</BlogListPage>
