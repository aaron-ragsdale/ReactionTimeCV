# Target contact

Choose Adaptive gameplay or Fixed assessment under Settings. Classic, Full Classic, Green only and Single target use this setting. Shuffle, Memory and Switch retain their existing rules.

The adaptive cursor shows the green contact radius. The red penalty area is smaller and requires observed contact. Completed adaptive rounds have separate high scores for each hand anchor. Original fixed fingertip records keep their existing keys. Fixed assessment uses the original contact rules. Keep camera, model, hand anchor and difficulty consistent across assessment sessions.

For an on-device comparison, choose Auto test once and hold both hands steady at shoulder height. Use the same camera session for two 30-second Classic rounds, one per contact setting. Record intentional reaches, missed touches, accidental hits and false penalties separately. Download each event CSV before the next round. Save the trial JSON and anchor trace before restarting the camera.

The trial contains contact_mode, hand_step_p95_px, cursor_radius_px, green_radius_px and red_radius_px. Event rows include frame_age_ms and assisted_only. A true assisted_only means this green contact passed only with the wider radius on that segment. Timing starts at browser frame delivery. Moving-hand displacement during play is not a jitter measure.

The browser module in sdk/interaction.mjs is a pinned copy of [OpenSportSense SDK interaction.mjs](https://github.com/aaron-ragsdale/OpenSportSense-SDK/blob/14c994623f7fc0fdce0803f097ad7c3437250ccc/src/interaction.mjs). Update it from that source and verify byte equality. The copy avoids a runtime dependency on a second site.

Guarded fingertips are the default on a fresh setup. Existing explicit browser selections take priority. For a saved configuration, select Guarded fingertips under Hand anchor. A short visual bridge may use wrist displacement, but predicted coordinates never score. Fixed personal records remain tied to the original fingertip average.
