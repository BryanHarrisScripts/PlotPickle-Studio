# #251 private 3.1.51 selected motion playback repair (not release)

The real authenticated owner-private v19 native panel successfully selected, registered,
independently reopened, explicitly approved, and placed the fixed synthetic 120-frame
H.264 original. Its HTML media element subsequently failed to load the verified bytes
(readyState=0, no dimensions or duration). The actual host's original error code
was not exposed; do not infer a specific codec/CSP cause from that generic failure.

Reuse the existing original-byte MP4 parser and WebCodecs timestamp player, already
present in Studio. First try ordinary native media. On media error/timeout, parse
and require exact silent metadata (dimensions, frame count and duration), then
decode the same bytes with the existing player. No new provider, proxy, surrogate,
transcode, asset, storage schema, source, or approval is created by playback.
Selection invalidates the prior decoder; the first decoded picture must exist
before enabling local registration. A failed preview does not claim playable
motion; verified approved placement remains independently restorable.

Actual local headless Edge + native host/worker with media-src 'none' played both
unchanged fixed original MP4s (5s/120f, 16s/384f) to the final frame, with distinct
actual decoded first/final canvas pixels, separate Register/Approve/Replace,
same-frame Restore and 360px no overflow. A second session also denied WebCodecs:
preview reports unavailable, Register stays disabled, no new writes, exact verified
placed original still has Restore. Ordinary no-CSP desktop/mobile existing 120-shot
native fixture played the full selected five-second original; Graph eye-trace
retrieval and source preserved. Hosted decoder capability remains a required gate.

Run the existing capacity-native-host.mjs with PP350_CAPACITY_RUNTIME pointing
at the exact candidate kit and PP351_BLOCK_NATIVE_MEDIA=1 on the fixed fictional
two-shot snapshot, then motion-codec-fallback-browser.py with its printed local port,
headless Chromium executable and PP351_MOTION_INPUTS pointing at the exact two
fictional MP4+JSON pairs. No external host, actual story or paid calls.
