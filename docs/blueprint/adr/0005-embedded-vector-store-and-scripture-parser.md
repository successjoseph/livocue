# 0005. Embedded vector store and scripture parser for live matching

Status: Superseded by [0017](0017-word-matcher-instead-of-embeddings.md) for the embedding model and vector store. The scripture parser and on-device library stand ([0015](0015-on-device-matcher-and-scripture-parser.md)).

## Context
Live matching has to be fast and cheap. Sending every sentence to a large AI model is slow and costly.

## Decision
- A small vector store inside the application holds embeddings for the slides and document sections of the current presentation. Matching speech to a slide is a nearest-match lookup.
- Scripture is structured data (book, chapter, verse). It is stored on the device and found by direct lookup. A parser detects spoken and written references.
- A small embedding model runs on the device.

## Why
- A vector store needs no large language model. Only a small embedding model turns text into numbers.
- Scripture needs exact lookup, not search.
- The same approach works offline.

## Consequences
- The vector store covers only the current presentation, so it stays small.
- Every slide gets tags and trigger phrases when it is prepared.
- The speech provider receives a word list of scripture book names and key terms from the presentation.
- Slides after the current one carry more weight when matching.
