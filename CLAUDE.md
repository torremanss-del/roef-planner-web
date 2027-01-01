# Project Overview
- **Goal**: Private social media planner for ROEF's team: plan, write and track Instagram, TikTok, Facebook and LinkedIn posts in the build-up to the Kickstarter launch. See `README.md` for features and setup.
- **Tech Stack**: Plain HTML, CSS and JavaScript in a single file (no framework, no build step, no package manager), supabase-js from a CDN, Supabase (Postgres, Auth, Storage, Realtime, Edge Functions), hosted on GitHub Pages from `main`.

# Directory Structure
- `/index.html`: The live planner
- `/preview/index.html`: Test version of the planner. Uses the same database and logins as the live one, so changes made in it are real
- `/README.md`: Features, setup and how the pieces connect

Create these when first needed:
- `/docs`: Architecture decisions, API specs, and feature plans
- `/.claude/commands`: Custom reusable prompts for Claude Code
- `/_logs`: Session handoff notes and progress tracking

The Supabase Edge Functions and database schema are not in this repo.

# Project Rules
- This repo is public. Never commit secrets or private details (brand rules, plans, prices, personal data), including in `/docs` and `/_logs`.
- When changing either page, update its `const BUILD` value so open tabs offer the new version.

# Workflow & Chat Organization Rules
1. **Plan Before Coding**: For any task touching more than 2 files, outline a step-by-step plan and wait for approval before modifying code.
2. **Keep Context Clean**: Remind me to run `/clear` after completing a distinct feature or bug fix so the context window stays focused.
3. **Update Documentation**: Whenever you add a new module, dependency, or architectural pattern, update the `Directory Structure` section in this `CLAUDE.md` file.
4. **Atomic Changes**: Complete and test one logical change at a time rather than bundling unrelated edits.
5. **Group Chats by Subject**: Name chats `[Category] Subject`; chats about this repo use `[Roef]`. When a new chat covers the same subject as an existing one, say so and suggest continuing in one of them, with a short handoff summary. Only archive the other chat after I agree.
