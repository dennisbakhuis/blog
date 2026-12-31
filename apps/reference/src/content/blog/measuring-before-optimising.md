---
title: Measuring before optimising
date: 2026-06-02
updated: 2026-06-20
tags: [python, performance]
summary: A slow script, a profiler and the line that was actually slow. The fix was one word; finding it took the measuring.
words: 880
---

The script took forty seconds. The obvious suspect was the parsing loop, so that is where the
first hour went. The profiler disagreed.

![A sandy reef with orange fish under clear water](./reef-at-noon.jpg "A generated test picture, not a real reef -- it's here to show how images come out")

```python
import cProfile
import pstats

with cProfile.Profile() as profile:
    main()

pstats.Stats(profile).sort_stats("cumulative").print_stats(10)
```

The top entry was a membership test against a list inside the loop: `if key in seen:`. Turning
`seen` into a set made the whole script run in under a second.

See also the earlier run, [[demo:42]], and the [[demo:7|first attempt]].

| Version | Time   |
| ------- | ------ |
| list    | 40.2 s |
| set     | 0.8 s  |

The same scene in portrait, stored sideways the way a phone does it:

![The reef again, turned upright](./line-reel.jpg)
