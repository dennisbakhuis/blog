<!--
  @component
  A small inline arrow for links, decorative only. Points right by default.
-->
<script lang="ts">
  let { direction = 'right' }: { direction?: 'left' | 'right' } = $props();
</script>

<svg class="blog-arrow" viewBox="0 0 12 12" aria-hidden="true" focusable="false"
  ><path d={direction === 'left' ? 'M10 6 H2 M5 3 L2 6 L5 9' : 'M2 6 H10 M7 3 L10 6 L7 9'} /></svg
>

<style>
  .blog-arrow {
    width: 0.8em;
    height: 0.8em;
    flex: none;
    vertical-align: -0.05em;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
  }
</style>
