<!--
  @component
  The years a story is about, e.g. `2017–2026`. A range is read aloud
  with a word in place of the dash, which screen readers skip or misread.
-->
<script lang="ts">
  import type { BlogUiCopy } from '../core/config.js';

  let { period, ui }: { period: string; ui: BlogUiCopy } = $props();

  const range = $derived(period.includes('–'));
  const spoken = $derived(period.replace('–', ` ${ui.periodTo} `));
</script>

<span class="blog-period">
  <span class="blog-period-years" aria-hidden={range ? 'true' : undefined}>{period}</span>
  {#if range}<span class="blog-period-spoken">{spoken}</span>{/if}
</span>

<style>
  .blog-period {
    position: relative;
  }
  .blog-period-years {
    white-space: nowrap;
  }
  .blog-period-spoken {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
