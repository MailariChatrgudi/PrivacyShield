---
name: privacy-review
description: Check PrivacyShield code against its hard privacy rules. Use after any change to routes, logging, storage, hashing, uploads or removal requests, or before a commit.
---

# Privacy review

Read the "Hard rules" in AGENTS.md, then check the code. Report only; fix after approval.

Check that:
- No raw password, email, phone, text or file content is logged, printed or stored.
- Passwords are hashed in the browser; only the prefix is requested. Outbound XposedOrNot URLs are never logged.
- No raw value appears in a URL, localStorage or an error message.
- Uploads are processed in memory and never written to disk.
- Removal items hold only a keyed hash; the only email sent is the login code; login codes are hashed; users see only their own items.
- Prefix inputs are validated and SQL uses parameters, never string formatting.
- No secrets or real personal data are committed.

For each problem give the file, line, why it matters and a fix. If nothing is wrong,
list what you checked.
