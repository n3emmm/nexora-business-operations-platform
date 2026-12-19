# NEXORA V1.1 · 1.1.0-rc.2

**Local evaluation with synthetic records.** This candidate supersedes rc.1 for a fresh demonstration. The running acceptance environment and original archives remain separate.

## Changes since rc.1

- Updated the native and CI Node target to 24.24.0 and locked the official n8n 2.50.16 image by digest. See the [runtime and storage review](SECURITY.md).
- Extended the cold-start grace period and added a read-only check for all four webhook registrations. The editor could respond while workflow registration was still pending.
- Separated the original films from the source tree, expanded ignore rules and removed workstation-specific paths from the startup instructions. The walkthrough exceeds the [GitHub single-file limit](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github).
- Documented the user's original acceptance, fresh regression runs, timer observations and recording review. No change to the business logic, database schema, workflow definitions or UI.

## Release assets

|File|Use|
|---|---|
|NEXORA-1.1.0-rc.2-source.zip|Clean source with the workflow definitions and GitHub Actions file|
|trailer.mp4|54-second overview of the original local demonstration|
|walkthrough.mp4|4-minute 45-second technical demonstration|
|SOURCE-SHA256SUMS.txt|Individual paths relative to the extracted project root|
|SHA256SUMS.txt|Hashes of the four other assets|

Use [the startup guide](README.md) in a new directory with private storage. The supplier and incidents are synthetic. Follow-ups are local drafts. Financial amounts use integer USD cents for paid, fulfilled merchandise with shipping tracked separately. Live Gemini and hosted CI remain unverified. See [check results](TEST_REPORT.md) and [all limitations](KNOWN_LIMITATIONS.md).
