# Security Policy

## Local-First Security Design
MSA Agent Reliability Lab is engineered to operate locally without mandatory external API keys or telemetry:
- **No Arbitrary Execution:** Untrusted model output is strictly treated as text/JSON data and is never passed to a shell or filesystem mutation routine.
- **No Committed Secrets:** `.env` files are gitignored; `.env.example` contains placeholders only.
- **Export Secret Scrubbing:** All JSON, Markdown, and CSV exports run through regex-based secret redaction before output.
- **Path Traversal Prevention:** Export and artifact read/write helpers canonicalize and constrain paths to approved directories.
- **Explicit Approval Gates:** Destructive mutations (database purge, instruction deletion, external pushes) require explicit confirmation tokens.

## Reporting a Vulnerability
If you discover a vulnerability in this repository, please do not open a public issue with exploit details. Contact the maintainer (`Md Sadique Amin` / `Sadique721`) via GitHub security advisories or private repository communication with reproduction steps, impact assessment, and affected files.
