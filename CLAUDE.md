Read `Slimo-Farlands-Mandatory-Rules.md` before planning or coding. Apply its object, placement, gameplay, performance, persistence and verification requirements to every affected system. Use the six-region Farlands blueprint. Report actual test evidence and every unverified item. Keep these requirements through future edits.

`PLAN.md` holds what is done and what comes next, `README.md` which file does what.

Always use Graphify (repository `where-is-my-username-Say/slimo`) first, to read the code and to update the game, so that few tokens are spent:

1. Find with `graphify_find` or `query_graph`, not by opening files. Read one function with `graphify_node`, not its whole file.
2. Before changing shared code: `graphify_callers` or `graphify_impact`, and `graphify_tests_for` to know which tests to run.
3. Open a file only at the lines you will edit. Never read a whole big file, and never the generated ones.
4. Each push to `main` should refresh the graph. `graph_stats` gives its commit: for anything changed after that commit, use grep. If it stays behind after a push, tell the owner to press Sync on Graphify's Repositories page.
5. `.graphifyignore` lists what is left out of the graph: libraries, copies and leftovers.

The owner also wants RTK (`rtk git status`, `rtk test …`: short command output, `cargo install --git https://github.com/rtk-ai/rtk rtk`) and the Ponytail skill (the smallest change that fully does the job).
