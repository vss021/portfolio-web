# Third-party skills in this folder

Copied (not linked) from pinned commits on 2026-12-23, unless the table gives another date. Every
file was read before adding, except in react-best-practices and composition-patterns: there both
SKILL.md files were read in full and the individual rule files only pattern-scanned. No hooks,
scripts or MCP servers were found, instructions only. To update a skill, review the upstream diff first, then copy the new files and update the commit below.

| Skill                                                                                                                                                          | Source                                                             | Commit                                   | License                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------- | --------------------------------------------- |
| frontend-design                                                                                                                                                | github.com/anthropics/skills (skills/frontend-design)              | c82f95bc9d46711013adb11f692bcd915f559ce0 | Apache-2.0                                    |
| distinctive-ui, design-critique, design-tokens, layout-spacing, typography-system, responsive-design, accessibility-audit, ui-states, dark-mode, motion-design | github.com/emircanacardev/claude-design-skills (skills/)           | 370e8b6e08f527b97e430256fdf0040bf3847412 | MIT                                           |
| frontend-design-audit (skill + references; the auto-fix `:quick` command is intentionally left out)                                                            | github.com/mistyhx/frontend-design-audit                           | 40c9a5f91a523dc152deb789033ef556ca8fd252 | MIT                                           |
| web-design-guidelines (rules snapshot `references/command.md`, SHA-256 d246b026…0234 verified)                                                                 | github.com/vercel-labs/agent-skills (skills/web-design-guidelines) | 18e8440f8e9eebe072fe1617bf19af957e942a97 | MIT (per README; no LICENSE file in the repo) |
| react-best-practices, composition-patterns (added 2026-12-25)                                                                                                  | github.com/vercel-labs/agent-skills (skills/)                      | 18e8440f8e9eebe072fe1617bf19af957e942a97 | MIT (per SKILL.md)                            |

This app is a React 18 + Vite SPA using RTK Query. From react-best-practices, skip the `server-*`
rules, use `React.lazy` where it says `next/dynamic`, and RTK Query where it says SWR. From
composition-patterns, skip the `react19-*` rules until the app moves to React 19.

Where skills disagree, the project brief wins. web-design-guidelines asks for Title Case headings
and second-person copy; frontend-design asks for sentence case. This portfolio uses sentence case
and first person (it speaks for its owner), and applies every other web-design-guidelines rule.

Not added: manikandan-22/ux-guidelines has no license, so its text is not copied here.
