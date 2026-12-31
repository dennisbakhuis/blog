// @vitest-environment node
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import sharp from 'sharp';
import { build, type Rollup } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { imageWidths, rewriteImages } from './images.js';
import { BLOG_EXTENSIONS, blogMarkdown } from './markdown.js';

let root: string;
let posts: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'blog-kit-root-'));
  posts = await mkdtemp(join(tmpdir(), 'blog-kit-images-'));
  await image('wide.jpg', 1000, 500);
  await image('small.png', 300, 200);
  await image('turned photo.jpg', 700, 500, 6);
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(posts, { recursive: true, force: true });
});

async function image(name: string, width: number, height: number, orientation = 1) {
  const picture = sharp({ create: { width, height, channels: 3, background: '#1f7fa6' } });
  await picture
    .withExif({
      IFD0: { Make: 'SecretCam' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '20/1 12/1 0/1' },
    })
    .withMetadata({ orientation })
    .toFile(join(posts, name));
}

async function rewritten(source: string): Promise<string | undefined> {
  return (await rewriteImages(source, { file: join(posts, 'post.md') }))?.toString();
}

describe('imageWidths', () => {
  it('never enlarges and keeps the largest width there is', () => {
    expect(imageWidths(4000)).toEqual([480, 800, 1600]);
    expect(imageWidths(1600)).toEqual([480, 800, 1600]);
    expect(imageWidths(1000)).toEqual([480, 800, 1000]);
    expect(imageWidths(300)).toEqual([300]);
    expect(imageWidths(4000, [600, 1200])).toEqual([600, 1200]);
  });
});

describe('rewriteImages', () => {
  it('makes a figure with a caption of an image on its own', async () => {
    const code = await rewritten(
      '---\ntitle: T\n---\n\n![A "blue" \\{sea\\}](wide.jpg "It\'s <b>")\n',
    );
    expect(code).toContain(
      'import __blogImage0 from "./wide.jpg?blog-image&w=480;800;1000&format=avif;webp',
    );
    expect(code).toContain('<figure class="blog-figure"><picture>');
    expect(code).toContain("<figcaption>It's &lt;b&gt;</figcaption></figure>");
    expect(code).toContain('alt="A &quot;blue&quot; &#123;sea&#125;"');
    expect(code).toContain('fetchpriority="high"');
    expect(code).not.toContain('loading="lazy"');
  });

  it('leaves an image in a sentence inline and keeps a link around a figure', async () => {
    const code = await rewritten('Text ![a](small.png "T") text.\n\n[![b](small.png)](/dive/1)\n');
    expect(code).toMatch(/Text <picture>.*title="T".*<\/picture> text\./);
    expect(code).toContain('<figure class="blog-figure"><a href="/dive/1"><picture>');
    expect(code).not.toContain('<figcaption>');
    expect(code?.match(/^import /gm)).toHaveLength(1);
  });

  it('loads an image further down lazily', async () => {
    const code = await rewritten(`${'Words. '.repeat(200)}\n\n![a](small.png)\n`);
    expect(code).toContain('loading="lazy" decoding="async"');
    expect(code).not.toContain('fetchpriority');
  });

  it('adds its imports to the post’s own script', async () => {
    const code = await rewritten('<script>\n  let a = 1;\n</script>\n\n![a](small.png)\n');
    expect(code?.match(/<script>/g)).toHaveLength(1);
    expect(code).toMatch(/<script>\nimport __blogImage0 .*\n\n {2}let a = 1;/);
  });

  it('takes the width of a turned photo after turning it', async () => {
    const code = await rewritten('![a](turned%20photo.jpg)\n');
    expect(code).toContain('"./turned photo.jpg?blog-image&w=480;500&');
  });

  it('leaves other images, code and posts without images alone', async () => {
    expect(await rewritten('No images.\n')).toBeUndefined();
    expect(await rewritten('`![](x.jpg)`\n\n```md\n![](x.jpg)\n```\n')).toBeUndefined();
    expect(await rewritten('![a](/static.jpg) ![b](https://example.org/b.jpg)\n')).toBeUndefined();
  });

  it('fails without alt text, naming the file and line', async () => {
    await expect(rewritten('One\n\n![](wide.jpg)\n')).rejects.toThrow(
      /post\.md:3: image "wide\.jpg" has no alt text/,
    );
    await expect(rewritten('![ ](https://example.org/b.jpg)\n')).rejects.toThrow(/no alt text/);
  });

  it('fails on a missing, unsupported or unreadable file', async () => {
    await expect(rewritten('![a](./gone.jpg)\n')).rejects.toThrow(
      /post\.md:1: image "\.\/gone\.jpg" does not exist/,
    );
    await expect(rewritten('![a](drawing.svg)\n')).rejects.toThrow(/must be a \.jpg/);
    await writeFile(join(posts, 'broken.jpg'), 'not a picture');
    await expect(rewritten('![a](broken.jpg)\n')).rejects.toThrow(/broken\.jpg" cannot be read/);
  });
});

describe('a build with images outside the project', () => {
  it('fails on an image without alt text', async () => {
    const path = join(posts, 'mute.md');
    await writeFile(path, '![](wide.jpg)\n');
    await expect(
      build({
        root,
        configFile: false,
        logLevel: 'silent',
        plugins: [blogMarkdown(), svelte({ extensions: BLOG_EXTENSIONS, configFile: false })],
        build: { write: false, ssr: path, rolldownOptions: { external: /^svelte/ } },
      }),
    ).rejects.toThrow(/mute\.md:1: image "wide\.jpg" has no alt text/);
  });

  it('writes hashed AVIF and WebP without metadata', async () => {
    const path = join(posts, 'built.md');
    await writeFile(path, '![Sea](wide.jpg "Caption -- \\"here\\"")\n');
    const result = (await build({
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [blogMarkdown(), svelte({ extensions: BLOG_EXTENSIONS, configFile: false })],
      build: {
        write: false,
        ssr: path,
        ssrEmitAssets: true,
        rolldownOptions: { external: /^svelte/ },
      },
    })) as Rollup.RolldownOutput;
    const assets = result.output.filter((file) => file.type === 'asset');
    const made = await Promise.all(
      assets.map(async (asset) => ({
        name: asset.fileName,
        meta: await sharp(Buffer.from(asset.source)).metadata(),
      })),
    );
    expect(made.map(({ meta }) => `${meta.format} ${meta.width}`).sort()).toEqual(
      ['heif 480', 'heif 800', 'heif 1000', 'webp 480', 'webp 800', 'webp 1000'].sort(),
    );
    for (const { name, meta } of made) {
      expect(name).toMatch(/wide-[\w-]{8}\.(avif|webp)$/);
      expect([meta.exif, meta.xmp, meta.iptc, meta.icc, meta.orientation]).toEqual(
        Array(5).fill(undefined),
      );
    }
    const code = result.output.find((file) => file.type === 'chunk')!.code;
    expect(code).toContain('1000w');
    expect(code).toContain('Caption – “here”');
  });
});
