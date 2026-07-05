# CLAUDE_LOG.md

## How I broke it into tasks

I went backend-first: data storage, then the AI generation logic on its
own, then the API routes, then the React UI last. Keeping server and
client as two separate pieces I could run independently made it way
easier to tell if something broke because of the AI call, the backend,
or the UI.

## Where Claude Code's first output was wrong

1. **Wrong AI provider.** Built against Claude API first. When I tried
   generating a quiz for real, I hit an auth error, then a "no credits"
   error — my Anthropic account had no funded balance. Instead of paying,
   I had it switch the whole integration to Gemini, since that has a real
   free tier. Turned out to be more than a one-line swap — the client
   file, the package dependency, and the env vars all had to change.

2. **A package version that didn't exist.** After switching to Gemini,
   `npm install` failed with `ETARGET: No matching version found for
   @google/genai@^0.21.0`. Had to look up the actual current version
   (2.10.0) and fix it before install would even run.

3. **My own copy-paste bug, not Claude's.** Pasted my API key into `.env`
   without fully clearing the placeholder first, so it duplicated
   (`sk-ant-sk-ant-api03-...`) and threw an "invalid x-api-key" error that
   looked scarier than it was. Only caught it by reading the file
   character by character.

Also hit a Windows PowerShell "running scripts is disabled" error on my
first `npm install` — fixed by switching my terminal to Command Prompt.

## Decisions: mine vs. Claude's

- **Mine:** added a "mock mode" toggle so I could build and test the
  whole app for free without burning real API calls every time I clicked
  a button. Let me debug the app logic and the AI integration separately.
- **Claude's:** the exact validation rules and repair-prompt wording for
  handling bad JSON from the model. Didn't have a strong opinion, reviewed
  it once written, made sense, kept it.

## Prompt iteration

Tested real generation on Inorganic Chemistry (9-12), Food (K-2), Plants
(6-8), and Animals (6-8). All four worked on the first try, no malformed
JSON, no repair calls triggered. So the "iteration" here was more upfront
than reactive: I built the validation/repair/retry logic before running
into a failure, based on the failure modes the prompt itself warns about.
If I had more time I'd feed a broken sample through the validator directly
just to prove the repair path actually fires, since my real runs never
needed it.

## Extra polish

I was thinking to add score-based badges (Quiz Master / Great Job / Nice Effort / Keep
Practicing) shown to the student after submitting and to the teacher in
the attempts table — makes it feel a little less like a bare number for a
K-12 audience.
