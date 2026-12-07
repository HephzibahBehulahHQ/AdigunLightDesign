# AdigunLightDesign help

The main navigation has four actions: Design opens the 2D canvas, Studio opens
the 3D view, Fixture Library opens the available generic fixture profiles, and
Lux AI opens the assistant. Cue editing remains docked in the timeline. The
workspace views are not repeated in a second navigation strip. Project actions
and exports remain grouped in the command ribbon.

The top-right row contains save status, Account, Language, Settings, Search and
Help. Account shows guest until a configured build verifies a registered login.
Settings changes appearance. Search finds fixtures, active-canvas objects/colors,
cues and saved palette names; selecting a saved palette opens its comparison.
The globe keeps all four languages available. Narrow screens hide the save text.

In the 3D viewport, use X/Y/Z to choose an axis view. Y looks down from above,
including the ceiling; Z returns to a straight front view. The Scene ribbon's
Reset camera action restores the starting view. Camera controls require WebGL
and do not change project data.

If sign-in is enabled for the build, Account accepts an existing account's email
and password. The password field clears after each attempt. Sessions remain in
memory and end on reload; sign-out affects this session. Registration, email-link
flows and cloud saving are not available yet. An unconfigured build explains why
sign-in is unavailable and continues to support local editing.

In the fixture inspector's Light tab, use the intensity and beam sliders, then
Apply to commit. Intensity percentage is a normalized virtual channel value,
not measured brightness. Beam is an uncalibrated 0–255 control, not degrees.

Choose Measure to open the 2D canvas. Drag between two points to measure their
distance in canvas coordinates. With the canvas focused, arrows move the endpoint,
Shift moves ten units, Enter sets the starting point and Escape resets. The
measurement is temporary and excluded from project saves and exports. These
coordinates are not physical room measurements. Canceling a pointer gesture
restores the previous measurement and never moves canvas objects.

Outside text fields, use V for Select, B for Palette Brush, L for Fixture,
M for Material, T for Text, S for Shape, R for Measure and O for Orbit. These
invoke the same tool actions as clicking their buttons. Text and Shape create
an object once per key press. Disabled tools remain unavailable by keyboard;
AI Pin has no active shortcut while its tool is disabled. Ctrl/Cmd+S and
Ctrl/Cmd+Z retain their Save and Undo behavior.

## Contents

- [Using the Bot window](#using-the-bot-window)
- [The live co-pilot](#the-live-co-pilot)

## Using the Bot window

Use AI Co-Pilot in the navigation to open or restore Lux. It floats above the
workspace without a modal backdrop. Drag its title bar to move it, or focus
the title bar and use arrows (Shift moves ten pixels). Drag the bottom-right
handle to resize; its arrow keys also resize it. The window stays within the
viewport. On small screens it fills the screen and retains a close control.

The title-bar controls minimize to a compact bar, maximize with an outer margin,
restore previous geometry and close. Escape inside the window closes it and
returns focus to the AI control. Reopening focuses the chat input. Normal Tab
navigation remains available; the window does not trap focus from the canvas.

Position, size, minimized/maximized and open/closed state are saved locally per
project. Storage failure leaves an in-memory layout and reports that it could
not be saved. Account-backed layout synchronization is not implemented yet.

New local suggestions and service replies mark the AI navigation control and
announce a status notification without opening the window or moving focus.
Opening or focusing the window acknowledges unread state. Moving or resizing
the window never saves project design data. Browser/touch interaction and actual
canvas interaction around the window remain unverified; automated coverage uses
state and event-surface tests.

## The live co-pilot

Open the Lux panel and use **Live co-pilot · local** to turn local suggestions
on or off. Guests can use it. It observes current project state without sending
network requests. Remote Lux chat is a separate optional service requiring
configuration and explicit consent for each request.

The current local analyzer offers help for fixtures with no virtual DMX patch
and asks about your project goal. These are informational offers, not hardware
fault diagnoses. Enter your goal under **Project goal** and choose **Remember
for this session**. The answer is held in memory, not saved to the project.

The analyzer also identifies channels targeted by multiple timeline tracks.
Later tracks in first-appearance order take priority once they start targeting
a channel, including values held between cues. This can be intentional layering;
the message is informational and does not declare the show unsafe or invalid.

Suggestions appear inside the existing panel. **Dismiss** suppresses an offer
for two minutes; **Tell me more** expands its explanation. Suggestions are
limited to one per 25 seconds and suppressed while dragging, typing, editing a
focused field or when the page is hidden. Closing Lux keeps suggestions
non-blocking: new offers set its navigation badge without reopening it. Changing
project state removes the displayed suggestion.

**Accept** requires a verified registered account. In a configured build, an
unpatched-fixture offer opens a proposed virtual-universe-1 patch using the first
free address range. Review the exact before/after data, then Confirm to apply.
Cancel, changed project/account state or unavailable addresses prevent the action.
The unconfigured default build keeps authenticated acceptance unavailable.

All Bot mutation confirmations, including request-based Lux suggestions and
local palette actions, now recheck login and apply changes only in memory.
They never automatically save the project. Use Save to persist locally or Undo
to restore the previous state. Ordinary manual editing keeps its existing local
saving behavior. Live Auth and browser acceptance remain unverified.

Expand **What does this do?** to inspect the selected fixture, palette swatch or
2D object. Facts refresh from the local project: fixture profile, saved virtual
dimmer, patch and cue membership; swatch color, opacity and lock; or object type,
position, fill and size. Virtual values do not establish physical brightness or
hardware output. Explanations use the current selection, not hover detection.

Broader incomplete-workflow analysis and live browser verification remain
pending. No electrical-ladder analysis or physical DMX feedback is provided.

In 2D, select a rectangle or ellipse and drag its cyan lower-right handle to resize. Release to commit one undoable size change; pointer cancellation restores the original. Width and height remain editable in the inspector for keyboard operation. Text uses its font-size control.

The scheduled timeline ruler supports pointer scrubbing: drag to preview the playhead and release to pause the virtual arrangement at that time. Cancellation restores the indicator. Focus the ruler and use arrow keys (0.1s), Shift+arrow (1s), Home or End. Seeking is bounded by the actual arrangement duration; this does not alter cues or send hardware output.

Ruler seeking preserves fractional arrangement endpoints (including durations below 0.1 seconds) and restores the wrapped playhead position when looping playback causes an editor refresh.

Undo/redo retains the most recent 100 project snapshots per session. After more edits, the oldest undo snapshots are discarded; the current project remains intact. A new edit clears redo. Failed mutations do not change the source project. Snapshot count is bounded, but memory usage still depends on project size.

## Landing, company links and Studio

The landing page keeps its actual interactive lighting preview: choose a look, adjust fixture intensity and use Edit this look to open the corresponding native project. The rightmost Open Studio → entry opens the existing `#AdigunStudio` workspace. The left arrow in the module row returns to this product's landing without replacing its project. Browser Back/Forward retain the route contract.

The official company mark and all five individual brand links are visible together, including on narrow screens. Native account, language, settings, search and Help controls remain accessible. Official company/contact/social links are available on the landing and inside the Studio footer. The Studio keeps a fixed document viewport; its existing panels and footer links scroll internally. This changes chrome only: project schema, validated lighting operations, palettes, virtual DMX, timeline, storage and hardware boundaries are unchanged.
