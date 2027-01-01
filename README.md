# REACH! Reaction Game

REACH! is a browser-based webcam reaction game. Players reach toward targets on screen, using local MediaPipe Pose Landmarker tracking. No controller, account, or paid inference service is required.

## Play

Choose See results to open [Your results](https://aaron-ragsdale.github.io/ReactionTimeCV/#results). Opening results disables the video track and pauses inference. Back to game restores the existing session and waits for fresh markers. Stop camera releases the device. The last ten rounds are available for charting and CSV export until this tab reloads or closes. Stopped rounds can be reviewed but do not count as high scores. High scores stay in this browser and can be exported as JSON. Fixed assessment with the original fingertip anchor retains its previous records. Other anchors and adaptive gameplay have separate scores.

New players start with Lite, 360p, guarded fingertips and adaptive contact in supported modes. Existing tracking preferences take priority. Use Settings to reset them or open diagnostics.

Open the [game](https://aaron-ragsdale.github.io/ReactionTimeCV/), select Calibrate, and keep your shoulders and at least one hand visible. When the hand markers are steady, select Start game. Full Classic and Lateral Shuffle require full-body visibility. Choose among Classic, Full Classic, Green only, Single target, Lateral Shuffle, Memory Sequence, and Switch; select a difficulty and 30, 60, 90, or 120 seconds. Use Full Screen for a larger play area, Show pose for tracking feedback, and Download CSV for scored events.

### Starting, sound and contact

After calibration, hold either hand on the on-screen PLAY button for about a second to start, or use Start game. The same button appears after each round. Sound cues mark the countdown, hits, red hits and misses; the Sound button turns them off and the choice is saved.

With adaptive contact, a green target scores when a hand crosses its edge or stays on it for at least 80 ms. The second rule covers fast reaches where tracking drops out and the hand reappears on the target. Reaction time uses the first observed contact, and `contact_kind` in the CSV records `cross` or `hold`. Red targets still need a crossing. Fixed assessment, Switch and the other modes are unchanged. Adaptive high scores from before this rule are kept and labelled "earlier scoring".

## Camera pilot

[Open Auto test](https://aaron-ragsdale.github.io/ReactionTimeCV/?test=1). The ordinary link opens Manual. This pilot lives entirely in ReactionTimeCV.

1. Use the same room, lighting and approximate body size in the preview. Select a test label and the matching camera. The label is for analysis only. If camera names are hidden, enable once, then stop the camera and select the desired input.
2. Run Classic, Normal, 30 seconds with Fixed baseline and Auto test on each setup. Reverse the order for the external webcam to reduce practice effects. Keep both hands at shoulder height until ready. Use the same player. Gameplay still randomizes targets.
3. After each round choose Export test, then Stop camera. Enabling again starts a new file. Keep the six JSON files. They include per-second measurements, trial decisions and round events, without video or camera IDs.
4. Compare gameplay rows (playing true) within each device first. Check pose FPS, browser frame age, both-hand visibility, render stalls and missed targets together. Frame age measures time from browser frame delivery to result receipt. Hand visibility is a proxy, not ground truth. A single pair is a smoke test. Repeat in reverse order before drawing conclusions.

Fixed requests 360p Lite, GPU and worker preferred, raw lighting. Auto starts there, discards the first interval, then measures three stable intervals. If slow, it tries 240p Lite. With weaker hand coverage it tries 720p, using Full only with timing headroom. It keeps the baseline if the alternative fails to improve measurements within the pilot thresholds in camera-trial.mjs. Actual resolution can differ from the request. The existing adaptive lighting policy runs after Auto setup. Model and resolution stay fixed during play. The pilot compares the combined setup policies and does not independently measure each change.

Run the simulated camera lifecycle test with `node --test camera-trial.test.mjs` on Node 24.

## Camera and performance (v12.1)

Camera settings and diagnostics are collapsed by default. Open Settings and expand Camera settings & diagnostics to change the model, processor, resolution, or enhancement. The camera shows markers during calibration. After at least 800 ms and four consistent pose samples, the game checks for one second of fresh hand observations. Auto test waits for that preview before comparing profiles. Full Classic and Lateral Shuffle check body position before the countdown.

After calibration, press Start game once. If tracking is visible the three-second countdown starts immediately. Otherwise the game waits for a hand or the required full-body view. Cancel clears the request. Once running, the countdown continues through marker dropouts. The model, lighting correction and adaptive cursor size remain fixed across rounds. Recalibrate starts a fresh camera trial. Export any research traces you need before recalibrating.

- **Tracking model:** Lite (fast) or Full (detail).
- **Inference engine:** Worker preferred attempts a separate inference worker, with automatic main-thread fallback if worker initialization fails. Main thread provides a frame-driven comparison option.
- **Processor:** GPU or CPU. Main-thread GPU initialization falls back to CPU if necessary.
- **Camera resolution:** Auto, 480p, 720p, or 1080p (requested; actual resolution depends on hardware).
- **Low-light enhancement:** Off is the baseline. Adaptive and On apply experimental gamma correction to the model input; the camera preview stays unchanged. Adaptive mode uses estimated image brightness, not a physical light sensor.
- **Diagnostics:** Actual camera resolution and delivered frame rate, render and tracking FPS, 95th-percentile inference time and browser-frame age, hand visibility, estimated brightness, and engine/delegate. Export diagnostics downloads one row per measurement interval; the data stays in the browser until exported.
- Stop the camera between tests to change engine, model, processor, and resolution. Enhancement can be switched between rounds.

The tracking loop processes new camera frames without an artificial delay after inference. Only one inference may be in flight; newer frames are skipped while busy rather than queued. Collision estimates use frame-delivery timestamps, not inference-completion times. These timestamps are not hardware capture or display-onset measurements.

## Suggested performance test

Use the same game mode, camera placement, lighting, and duration for each trial. Start with Lite, GPU, Worker preferred, enhancement off. Compare 480p and 720p; repeat in low light with enhancement off and adaptive. Optionally compare the Main thread setting. Export diagnostics and game events after each trial. Compare tracking FPS, frame age, confidence/visibility, missed valid reaches, and false hits. Raw versus enhanced performance must be validated on real cameras; higher resolution or enhancement may increase processing time or reduce accuracy. If worker inference fails to initialize, the game uses the main thread. If it stops during a round, try the main-thread option or CPU before restarting.

## Privacy

Camera frames are processed on your device; the model and runtime are downloaded from public hosting. Camera frames are not uploaded by the game. Exports are local CSV files. Personal records remain in browser storage.


## Live execution experiment
The default is Lite + GPU + worker preferred, using the same pinned MediaPipe classic bundle (0.10.36-rc.20260613) as CVModelLab's execution benchmark. Main-thread mode uses the same version and model; worker uses a separate OffscreenCanvas for the model. One bitmap in flight, no queue. Fallback path is displayed and included in diagnostics; a requested GPU delegate does not prove every operation ran on GPU. Raw landmark scoring, collision rules, initial stabilization, visual smoothing and game modes are unchanged. No model prediction or adaptive inference added in this comparison.

To test: enable camera with Lite/GPU/Worker preferred, leave low-light enhancement off, keep both hands visible, and play a 60-second round. Expand Camera settings & diagnostics and export diagnostics CSV before restarting camera. Stop camera and repeat with Main thread/GPU, Worker/CPU, Main/CPU. Record model, resolution, browser and device profile from CVModelLab. Compare median/p95 model-call time, accepted pose updates/s, observed busy skips, p95 render callback gaps and frame age (browser frame observation to result, not physical latency). Results are per ~1-second window; visibility and hardware acceleration are not accuracy proof. Keep the tab visible. No automatic SDK changes.


## Hand-anchor experiment
Camera settings now include the original mean of usable pinky/index/thumb landmarks (wrist fallback) and a wrist-only experimental anchor, with no new filtering or prediction. Both use exactly the same inference and collision code. The optional Compare anchors overlay shows both raw candidate positions. Wrist-only rounds do not update original personal records. Export anchor trace for paired per-hand coordinates, valid-finger masks, source choice, edge region, timestamp and adjacent-frame displacement. Step values represent observed motion plus tracking error, not ground-truth jitter; hold still and rotate the hand in place as a controlled comparison. No image data exported. Trace retains up to 36,000 hand rows in memory; starting camera resets it.

### Experimental hand tracking (2026-12-24)
The original fingertip and raw wrist controls remain selectable. Each has separate high scores. Camera settings → **Hand anchor** now includes wrist One Euro, ordinary Kalman, hybrid Kalman, raw simulated hand, anatomically guarded simulated hand, and guarded simulated hand + One Euro. Stop the camera before changing the anchor/extension. Start with wrist One Euro and compare with guarded projected One Euro. Hybrid wrist predictions are hollow display-only points; collision history uses only current measured/filtered/constructed points and is cleared when intermediate pending results are overwritten. Experimental scores are not validated evidence of tracking accuracy.

The simulated hand is a point 35% of the observed elbow-to-wrist vector beyond the wrist (editable extension). Geometry is computed in image pixels at the same capped 640×480 fit as CVModelLab, then mapped once to the mirrored game canvas. The provisional guard withholds nearly collapsed/abnormally shortened or stretched forearms using recent observed lengths and allows reseeding after three consecutive length rejections; perspective can produce legitimate length changes. Missing elbow/wrist, degenerate or off-image projections are withheld, not invented. The exact original temporal filters are streamed incrementally on source timestamps. Trace exports include every matched anchor, geometry, filter parameters, work time, selected score eligibility and original game coordinates; all coordinates remain local. See [CVModelLab hand benchmark](https://aaron-ragsdale.github.io/CVModelLab/projection.html) and [research pilot results](https://github.com/aaron-ragsdale/Research/blob/main/resource-aware-pose-estimation/experiments/2026-12-24-temporal-summary.md). Default original anchor remains unchanged pending independent validation.


## Adaptive lighting trial (experimental)
Camera settings → Low-light enhancement → **Adaptive · light + tracking trial**. Off remains the raw default; On remains forced gamma 0.65 as control. Probe only a 64×36 raw image every 500 ms (global and center brightness and shadow fraction, not physical lux or verified person segmentation). Three consecutive dim probes, adequate raw accepted samples, at least 25% pose presence and selected scored-hand coverage below 92% trigger a 2.5-second gamma trial (0.85 if dim, 0.65 if very dim). Retain only with ≥8 percentage-point coverage gain, ≥80% baseline accepted pose rate, and frame-age p95 ≤100 ms if measurable. Recheck every 3.5 seconds and disable on loss of benefit, sustained clear scene or unavailable light probe. Rejected trials cool down for 10 seconds. The game locks the selected gamma after calibration until a new calibration or camera restart. Coverage is an availability proxy, not spatial accuracy, and sequential trial outcomes are confounded by movements; thresholds are experimental. Gamma LUT cached, raw path entirely bypasses full-frame transform; probes still cost some work. Logs actual accepted gamma counts, gamma per trace row, lighting class, shadow fractions, probe p95, state/reason, baseline and trial metrics. The 13 synthetic policy/mocked worker tests passed; browser/real game behavior still needs validation. No GPU gamma path or SDK changes in this update.

## Round dashboards

Open See results and pick a round. The chart menu adapts to the recorded events. Tap a mark for details, edit the chart title, then save the current view as SVG. Download CSV preserves the original events. Save before closing or refreshing the tab.

The game passes one round to the optional [DataVis modules](sdk/DATAVIS.md). Add shared mode logic in the SDK. The results screen uses the returned metrics and views without maintaining a separate list of charts.
