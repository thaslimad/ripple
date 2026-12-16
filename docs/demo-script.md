# Ripple in two and a half minutes

Run `npm run build` and `npm run demo`. Open [Ripple](http://127.0.0.1:3000) at 100% zoom. To include the live example, use `npm start` with MongoDB instead and prepare a saved public snapshot in a second tab.

## 0:00–0:20 · Frame the decision

**Show the landing screen.** “I want to rename a pricing function. I can find every module that depends on pricing, but that still leaves a review question. Do all those consumers need to change? Ripple lets me try two approaches before I edit a single file.”

Click **Run checkout demo**.

## 0:20–0:50 · Follow a path

**Point to pricing.ts and open Dependency paths.** “These arrows come from import declarations. Cart and receipt import pricing directly. The app imports both, so it is two hops away. It appears once because we track visited files. Here is one shortest path through cart.”

Open **Source and contracts**. “Pricing exports two functions. Changing one can leave the other caller untouched.”

## 0:50–1:20 · Make the breaking change

**Open Simulate · pricing.ts, choose Breaking rename and run the simulation.** “The proposal changes calculateTotal to sumCart. Column A shows the exact consumer. Cart calls the function total locally, but still imports the public name calculateTotal. That name has disappeared. Receipt still finds calculateTax.”

Point to the file, line and binding under **Newly broken**. Distinguish one broken import from three exposed files.

## 1:20–1:55 · Preserve compatibility

**Reopen the editor, choose Keep alias and point to the extra export line.** “The implementation can keep its new name. This export also publishes the old name for existing callers.”

**Run the simulation in B.** “The same two direct and one indirect consumers are exposed. A breaks one import. B breaks zero. Ripple checks that the specific binding still resolves before calling it preserved. I can ship an alias while migrating callers, then test that the behavior still matches.”

## 1:55–2:20 · Challenge the result

**Choose Delete file in a new simulation, confirm column A and run it.** “With the entire provider gone, both direct module requests fail. The app still imports cart and receipt successfully. I can reopen Rename only from history and see the earlier comparison.”

Open the editor once more. Show `calculateTotal` in the read-only baseline.

## 2:20–2:35 · Close

**If prepared, switch to the imported snapshot and point to its revision.** “The same analysis runs on a pinned public GitHub commit. Unknown checks stay visible, so a reviewer can see what needs investigation. Ripple helps me choose which change to test. It cannot prove runtime correctness.”

For a shorter presentation use the [90-second version](demo.md). For follow-up questions see the [technical walkthrough](technical-walkthrough.md).
