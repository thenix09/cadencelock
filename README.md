# CadenceLock Lite

A physical-keyboard rhythm matching demo built with HTML, CSS and vanilla JavaScript. No build step or runtime dependencies.

## Run locally

Open this folder in VS Code or Antigravity. Run `python -m http.server 8000` (or `python3 -m http.server 8000`) and visit http://localhost:8000. Use the same browser and origin to keep your profile. For hosting, serve the files together from an HTTPS site.

1. Enter a practice phrase of 2–64 characters three times, pressing Enter after each repetition. Try “script wars 2026”. A mismatch leaves earlier accepted samples intact.
2. Watch the illustrative idle waveform turn into measured intervals. Each pair shows the expected gap in silver-blue and the current gap in aqua. The first sample has no baseline. Hover a bar for milliseconds.
3. Try unlocking at your original speed, then faster. Change the matching mode or tolerance before the next attempt. History shows the last five decisions in this page session.
4. Use Reset profile to remove the saved profile and start again.

![Enrollment screen](enroll.png)
![Successful verification with interval comparison](unlock.png)
![Denied attempt with score ring](denied.png)

## Q1 — How do corrections and Shift stay synchronized?

In app.js, `handleKeydown` prevents native text editing and appends a character and a `performance.now()` timestamp together. Five letters give five timestamps. Each Backspace uses `field.value.slice(0,-1)` and `timestamps.pop()`, leaving three of each after two corrections. Shift has a multi-character key name, so it adds nothing. The capital letter adds one character and one timestamp. Four characters now produce three gaps in `getIntervals`. The final gap includes the time spent correcting.

Editing is end-only. Escape, Clear and replacing a full selection call `clearInput`. Repeated keydowns are suppressed. The same field blocks paste, copy, cut, drop and native beforeinput in both modes. This demo targets physical keyboards, not IME composition or predictive text.

## Q2 — What does 200 ms versus 300 ms score?

The form averages the three samples at each gap position. In strict mode, `similarity([200],[300])` returns **50%**. The calculation is 1 − |300 − 200| / 200 = 0.5. Each contribution is floored at zero. For a zero expected gap, only a zero actual gap earns credit. The function averages contributions, multiplies by 100 and rounds to the nearest integer. Different gap counts score zero.

The slider changes the required score, calculated as 100 minus tolerance. At 25% tolerance a 50% score fails. At 50% tolerance it passes if the phrase also matches. The slider never changes the score itself.

Normalized mode multiplies each actual interval by mean(expected) / mean(actual) when the actual mean is positive. The one-gap example becomes 200 ms and earns 100%. Use a longer phrase for meaningful relative rhythm. Bars always show raw milliseconds.

## Privacy and limits

This is a demonstration, not an access control system. Use a throwaway phrase. The browser stores an unsalted SHA-256 digest and average gaps in localStorage under cadence.v1. Anyone with browser access can inspect or replace them. No backend receives your typing. Timing varies with hardware, scheduling and practice.
