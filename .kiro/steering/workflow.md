---
inclusion: always
---

# Working Agreement

Before starting each cycle of tasks (a spec, a roadmap block, or any multi-step change), tell the user in Spanish, briefly:

1. **What** you will do: the tasks, the files involved, and any live calls or long runs.
2. **Why** it matters: which requirement, roadmap gate or judging criterion it serves, and what breaks or stays risky without it.
3. **How you'll know it's done:** the check you will run (tests, build, a live run, a screenshot).

Then start. When the cycle ends, report what changed, what was verified, and what is still open.

## Long runs

Don't wait on long runs from the agent (live digs, `npm run dig`, anything over a minute): no sleep-and-poll loops. Give the user the exact command, ask them to run it, and continue when they say it finished. Short checks (tests, build, one request) are fine.
