# Agentic rough-cut pilot: The Lamp and the Key

Tracks [#125](https://github.com/BryanHarrisScripts/PlotPickle-Studio/issues/125). The pilot mirrors a Studio user's workflow on a fictional Mini-Block: open a pinned source, arrange picture, place sound, render a draft, and independently reopen it. There is no automatic grading or approval of creative content.

## Phases
1. **Read:** Confirm exact source bytes, revision, per-shot links and declared originals. Reject stale edits and report missing or temporary media.
2. **Assemble:** Apply Studio's existing draft cut and cue actions. Place dialogue first, then Foley, ambience and music. Action stays a marker. Re-read exact candidate bytes before attachment. The fixture explicitly simulates the creator's audio locks; production must use real creator authorization and existing locks.
3. **Verify:** Render the Studio-issued plan using the existing renderer. Check exact lengths, the stereo audio mix, full decode, artifact bytes, preserved source/adjacent account and reopened render. Retry without adding duplicate cues.
4. **Studio handoff:** Repeat in a fresh, owner-only disposable Studio workspace through actual Studio UI/tool entry points. Verify normal picture and audio intake, close/reopen the workspace, and play the exact draft on the built-in player. The local test does not satisfy this gate.
5. **Afterglow pilot:** Only then test one read-only source pin with available private Afterglow media in a separate draft. Mark temp or missing material. The original timeline and PPF remain unchanged. No paid generation, voice cloning, master approval or publication.

## Run the synthetic gate

Requires Node 24, FFmpeg with libflite and drawtext, and FFprobe. Use an exact local checkout of the published **2.0.97** Studio worker; don't point this runner at a production URL. All requests go to the in-process Worker, with a file-backed stand-in for its storage. It uses the current Editor CLI in this repository.

```sh
bash docs/developer-briefs/agentic-rough-cut/accept.sh \
  /absolute/local/worker/studio/studio.mjs /absolute/new/disposable-directory
```

This creates three title-card picture fixtures (registered in test setup, **not imported through a live UI**), four temporary sound files, and one 24-second unapproved MP4. Speech uses a stock offline synthetic voice, not a person’s voice. The runner exercises real Studio draft actions, audio candidate import and exact byte readback, simulated fixture-only approval, rendering and attachment. It deliberately interrupts after Foley, resumes from the saved revision, verifies a separate process can reopen the exact draft, and checks a complete retry does not rerender or change the revision. The audio test checks signal in designated windows, not artistic quality or dialogue intelligibility for listeners. No project or credential is bundled or published.
