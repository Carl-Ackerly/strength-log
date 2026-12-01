# Changelog

## 1.1.0 — 2026-12-01

- Log one active set at a time with Previous Set / Next Set, automatic input saving, previous completed-workout comparison and optional effort ratings. No separate Done control.
- Add extra sets to a dated session without editing the routine template. Set position survives reload through the hash route.
- Show the upcoming exercise and provide previous/next exercise controls.
- Correct default Leg Day to Leg Press, Seated Leg Curl, Leg Extension, Hip Adduction, Hip Abduction and Calf Raise.
- Add schedulable Bodyweight Day, including seconds-based Plank logging. Duration is an entered measurement, with no rest timer or countdown.
- Add muscle-group progress for all twelve requested groups alongside individual exercise records. Changes are normalized within one exercise and measurement; pounds compare at a fixed rep count. Ordinal machine levels are shown separately and excluded from normalized percentage averages.
- Update data schema to version 3; retain the original storage key and v1/v2 import compatibility. Logged snapshots, ratings, resistance units, notebook, preferences and other settings are preserved.
- Keep an original raw backup on-device before the first v3 write. Correct only untouched default Leg templates and completely unstarted default Leg plans. Customized templates and all logged/completed snapshots stay as recorded.
- Keep historical Abdominal Crunch and Hip Thrust records intact. No Abdominal Crunch entries are renamed as Hip Adduction.
- Separate exercise logging, progress calculations and persistence into modules. Future custom workout, martial arts class and abdominal-circuit builders remain deferred.
