# 0016. Follow the speaker along the script

Status: Accepted

## Context
Decision 0015 matched speech to slides by topic over the last 45 seconds. In real talks given from notes it changed slides 25 to 45 seconds late, missed sections and sometimes jumped to the wrong slide, because it waits for evidence of a topic instead of knowing where the speaker is in the notes.

## Decision
The presentation keeps the speaker's notes as a script. Each main slide owns a run of sentences, found by locating its notes passage in the script. While presenting, a follower keeps a position: the last script word the speaker was heard saying. It reads the grey in-progress speech as well as finished phrases, tolerates misheard words, finds the position again near the last one, and searches the whole script when the speaker jumps. The slide shown is the one that owns the words a few words ahead of the speaker. When nothing matches for 6 seconds the speaker is off script: the position is held, and after 30 seconds the "when nothing matches" setting applies. When speech matches again anywhere, the position and slide follow. The controls show the script as a reader with the current word marked, in place of the transcript. Scripture references, quotes and spoken closing words still use the matcher from 0015. Decks without a script use the matcher alone.

## Why
It is predictive, because the script is known. In the test talk the slide changed on or just before each section started, where topic matching was late by half a minute or more.

## Consequences
- Decks built before this have no script and must be built again.
- A speaker who never uses the notes gets no help from the follower; the matcher still works.
- Test fixtures use real transcripts of a person reading the test notes, never synthetic speech.
