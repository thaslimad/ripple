# One-minute walkthrough

1. Build and start the server using the README. Open http://127.0.0.1:3000 and select **Run checkout demo**. Wait for both scenarios to finish.
2. Compare **Rename only** with **Preserve alias**. Both reach cart.ts and receipt.js directly and app.tsx indirectly. Only the first loses the public calculateTotal binding.
3. Open the finding and the source panel. The local name total is independent of the provider's public name. Expand dependency paths to see why app.tsx is counted once.
4. Select pricing.ts, choose **Simulate**, then **Delete file** and **Run simulation**. Expect two failed requests. Reopen the saved rename using a column selector.
5. Run **Remove export** with calculateTax. Check the receipt location. Refresh the browser and verify the selected scenarios. In persistent mode restart the API and check again.

For a recording, use a clean browser window at 1366 × 900 or larger. Show the original source, comparison and exact import line in one continuous take. Capture a second image of the deletion result. Avoid showing personal URLs, terminals with credentials or unrelated repositories. The browser test can capture test-results/checkout.png after it passes. No screenshot is included from the restricted session.

For an independent terminal check run npm run verify:demo after building. Inspect the four source files and compare the results against your own hand trace.
