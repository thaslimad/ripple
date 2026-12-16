# Demonstrate Ripple in 90 seconds

## Before the presentation

Build the repository and run `npm run demo`. Open http://127.0.0.1:3000 in a clean browser window. Use the bundled example for a repeatable presentation. Use persistent mode separately to show MongoDB and GitHub.

| Time    | Action and narration                                                                                                                                                                                |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0–12 s  | “I want to rename a shared function. A dependency graph tells me who uses the module. I also need to know which import would actually break.” Click **Run checkout demo**.                          |
| 12–27 s | “Ripple reads these four source files as text. Arrows go from importer to provider. Pricing has two direct consumers. The app reaches it through both, but counts once.” Open **Dependency paths**. |
| 27–42 s | “The cart imports calculateTotal under a local alias. Renaming the provider to sumCart removes the requested public name.” Point to the file, line and column in A.                                 |
| 42–58 s | “B keeps the public name with an explicit export alias. Exposure is unchanged. The previously valid binding still resolves.” Show the comparison summary and both counts.                           |
| 58–73 s | “I can test my own proposal against the original.” Open **Simulate**, choose **Keep alias**, and show both source panes. Then choose **Delete file** and run it.                                    |
| 73–83 s | “Deletion loses two module requests. A file can be indirectly exposed without having a broken import.” Reopen **Rename only** from scenario A.                                                      |
| 83–90 s | “The original source never changed. This is static evidence about names and paths. Behavior still needs tests.”                                                                                     |

## Genuine screenshots

Run `npm run test:e2e` after building. It uses a private test port and writes PNGs to the ignored test-results directory. For manual capture use 1366 × 900, 100% browser zoom, a clean profile and full-page screenshots. Hide personal repositories and local configuration.

1. **01-intro** — purpose, checkout button and two edit options.
2. **02-comparison** — four real nodes, directional edges, A versus B and preserved name.
3. **03-paths** — expanded path from app through cart to pricing.
4. **04-editor** — original source next to the proposed alias.
5. **05-mobile** — narrow workspace, legible controls and no page overflow.

### Refresh the README images

Build first and run `npm start` with MongoDB on the default settings. With the app listening on port 3000, run `npm run screenshots` in another terminal. This reruns the checkout browser test on 3199, then imports a fresh public `sindresorhus/array-move` snapshot on 3000 and saves one removal scenario. It requires live GitHub access. It checks the commit format, selected node and visible finding for `arrayMoveImmutable` before copying five full-page captures to `docs/screenshots` and inserting the GitHub image into the README.

Review the landing page, dependency paths, editor, comparison and real import at 100% zoom. Check the pinned revision and finding against the page. The narrow-screen check remains in test-results for review. Keep personal project names and private proposals out of images. Run `npm run format:check` and inspect `git status --short` before committing the selected files.

## Independent verification

- [ ] Read the four files and predict the two direct consumers and one indirect consumer.
- [ ] Recreate both presets, inspect the cart evidence and verify one versus zero.
- [ ] Delete pricing, remove calculateTax separately, then verify original source and saved history.
- [ ] Restart the persistent server and reopen a scenario. Check its revision.
- [ ] Import a small public repository and compare an actual source line to the pinned revision.
- [ ] Explain one unknown check and one limitation without looking at notes.
