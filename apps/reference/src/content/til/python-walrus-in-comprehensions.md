---
title: The walrus operator works inside comprehensions
date: 2026-07-19
tags: [python]
summary: Compute once, filter and keep the value.
words: 110
---

An assignment expression lets a comprehension filter on a computed value and keep it:

```python
results = [y for x in data if (y = transform(x)) is not None]
```

That is a syntax error; the walrus needs `:=` and parentheses:

```python
results = [y for x in data if (y := transform(x)) is not None]
```
