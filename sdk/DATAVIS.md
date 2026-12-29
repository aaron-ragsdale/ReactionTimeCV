The optional results screen uses the local copies of src/datavis.mjs and src/datavis-renderer.mjs from [OpenSportSense SDK 0f07294](https://github.com/aaron-ragsdale/OpenSportSense-SDK/tree/0f07294c1188456ad0981b487968f3cb62cfd4ee/src). Copy both files together when updating the SDK. Run `node --test tests/*.test.mjs` from the game root.

See results loads the SDK after play. It passes the current round directly to the renderer. The results page keeps the last ten rounds in memory. Download CSV or Save SVG before reloading or closing the tab. High scores persist in browser storage.
