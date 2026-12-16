<!--
  @component
  The post page for a blog: picks the back link by the post's kind (the first
  kind goes back to the whole list, other kinds to their filter) and adds the
  `Article` JSON-LD.
-->
<script lang="ts">
  import { createUrls, type BlogConfig, type BlogUrls } from '../core/config.js';
  import type { Post, PostNeighbours } from '../core/posts.js';
  import { articleLd, jsonLdScript } from '../core/seo.js';
  import PostPage from './PostPage.svelte';

  let {
    post,
    config,
    urls = createUrls(config),
    neighbours,
    tagHref,
  }: {
    post: Post;
    config: BlogConfig;
    urls?: BlogUrls;
    /** The newer and older post, from `loadPostNeighbours` in a server load; omit for none. */
    neighbours?: PostNeighbours;
    /** Link of a tag on the post; defaults to the back list filtered by the tag. */
    tagHref?: (tag: string, backHref: string) => string;
  } = $props();

  const main = $derived(post.kind === config.kinds[0]?.kind);
  const backHref = $derived(main ? urls.list() : urls.list({ kind: post.kind }));
  const backLabel = $derived(
    (!main && config.copy.kindBackLabels?.[post.kind]) || config.copy.backLabel,
  );
  const jsonLd = $derived(jsonLdScript(articleLd(config, post)));
  const tagLink = $derived(
    tagHref
      ? (tag: string) => tagHref(tag, backHref)
      : (tag: string) => urls.list({ kind: main ? null : post.kind, tag }),
  );
</script>

<PostPage {post} {backHref} {backLabel} {jsonLd} {config} {neighbours} tagHref={tagLink} />
