# 0017. Word matcher instead of embeddings

Status: Accepted. Supersedes the embeddings and vector store in [0005](0005-embedded-vector-store-and-scripture-parser.md). The scripture parser and library in 0005 stand.

## Context
[0005](0005-embedded-vector-store-and-scripture-parser.md) planned a small embedding model on the device and a vector store per presentation. The word-scoring matcher ([0015](0015-on-device-matcher-and-scripture-parser.md)) and the script follower ([0016](0016-follow-the-speaker-along-the-script.md)) were built first. VEC-01 then tried embeddings on the device. In Success's test the embedding matcher was slower on the devices we present from than the word matcher, and it did not follow the speaker better. VEC-01 was reverted.

## Decision
- Live matching stays on the word matcher and the script follower. No embedding model and no vector store ship.
- Documents are divided into sections with file and page (DOC-01, DOC-02). Sections are the unit for provenance and for the QA view, and slides point to the section they came from.
- AI is still called only for unclear cases ([0006](0006-limited-live-ai.md)).

## Why
- Speed in the room matters more than a small gain in recall. The word matcher takes about 4 ms per phrase in the quality checks; the speech engine's delay is the larger part of the 2 to 3 second target.
- No model download, so the first talk on a new computer starts at once and works offline.
- The follower already uses the speaker's own script, which is a stronger signal than similarity to slide text.

## Consequences
- Paraphrase that shares few words with the script is matched less well. The follower's tolerance for skipped and misheard words, and AI for unclear cases, cover most of it.
- FRD acceptance criterion 4 ("store document content in the vector store") is met by the section index and the script model rather than a vector store. Settings > Quality checks says so.
- If embeddings are tried again, they must beat the word matcher on the same devices before they ship.
