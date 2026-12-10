# QA

Read this before adding or removing tests, or before an acceptance run.

## Automated tests

`npm test` runs the unit tests in `tests/` with Node's test runner. They cover:
- the scripture parser, matcher, follower and teleprompter;
- templates, deck editing, sections and plan limits;
- speech setup and AI speech;
- spoken commands and API rate limits.

The pre-commit hook (`.githooks/pre-commit`, installed by `npm install`) runs the secrets check and the tests. CI (`.github/workflows/ci.yml`) runs the secrets check, the build and the tests on every pull request.

Out of scope for automated tests: real microphones, real displays, and live calls to Groq or the Whisper Space. Those are covered by the quality checks below.

## Quality checks in the app (QA-01, QA-02)

Open **Settings > Quality checks** on the build you are testing and press **Run checks**.

| Group | What it covers |
|---|---|
| QA-01 Acceptance criteria | The 16 MVP criteria in FRD section 9 |
| QA-02 Performance | Scripture display (about 1 second) and slide match (about 2 to 3 seconds) from FRD section 7 |
| QA-02 Failure cases | The 9 cases in FRD section 8: mic denied, offline, speech down, AI down, import fail, plan exceeded, invalid payload, local copy missing, window closed |

Each item is marked:
- **auto**: runs the real code in the browser and decides by itself.
- **simulated**: runs the real code with the failure faked.
- **manual**: needs a person, a microphone or a second screen. Do what the item says, then mark it **Passed** or **Failed** and add a note. For a failure, write the steps to repeat it.

Criterion 16 passes only when every failure case passes. Performance items measure the work on the device. Time the speech engine's delay in a live run and add it to the note.

## Recording a run

1. Run the checks on the deployed build, signed in with a real account, in Chrome on the demo machine with a microphone and a second screen.
2. Press **Download**. The report names the build hash, the date and the browser.
3. Save it here as `acceptance-<date>-<build>.md` and open a pull request.
4. Log every failure as a Trello card with the steps to repeat it, and link the card in the report.

## Test material

[test-presentation/](test-presentation/README.md) holds notes for a full test deck and a quick one.
