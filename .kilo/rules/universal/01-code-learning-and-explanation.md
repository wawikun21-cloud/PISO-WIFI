# Code Learning and Explanation

## Objective
Code should be understandable and maintainable by the project owner, not merely generated and left unexplained.

## Requirements
- Prefer clear, conventional code over compressed or clever code.
- Use descriptive names that communicate purpose.
- Keep functions and components focused.
- Explain new architectural patterns before relying on them extensively.
- For a meaningful feature, explain its purpose, files involved, data flow, and how to verify it.
- Explain non-obvious logic, security decisions, calculations, and state transitions.
- Distinguish existing code from newly introduced code when describing a change.
- Provide complete updated files when the user asks for complete files; otherwise keep edits focused.
- Do not explain every trivial syntax detail unless requested.
- Do not hide important behavior inside unexplained abstractions or generated code.

## Feature explanation format
For substantial work, explain:
1. What the feature does.
2. Which files are involved and each file's responsibility.
3. How the user action travels through the application.
4. How data is validated, processed, stored, and returned.
5. How errors and permissions are handled.
6. How to test the feature.

## Learning workflow
- Implement in small, reviewable steps.
- Invite the user to inspect or trace important parts when useful.
- If the user asks to learn a concept, teach the concept before giving a large implementation.
- Never imply the user understands code simply because code was generated.
