# Requirements Document

## Introduction

Deadline Graveyard is a spooky deadline tracker for students. Students add tasks (title, course, deadline). Each task appears as an animated ghost in a "haunted house" view. As a deadline approaches, the ghost's anger increases, driving its scale, color, and animation speed. Overdue tasks become poltergeists that shake the screen. Completing a task "lays the ghost to rest" and leaves a tombstone in a Graveyard view. The app also shows stats (ghosts laid to rest, streak, most haunted course). The application is a client-side React + Vite + TypeScript app with Tailwind CSS and Framer Motion, persisting data in localStorage, with no backend.

## Glossary

- **App**: The Deadline Graveyard web application.
- **Task**: A student deadline entry with a title, course, and deadline (date and time).
- **Ghost**: The visual representation of an active Task rendered in the Haunted_House_View.
- **Poltergeist**: An overdue Task whose deadline has passed and is still active.
- **Anger**: A value in [0, 1] computed from elapsed time relative to total time between Task creation and deadline; drives Ghost visual intensity.
- **Anger_State**: One of calm, restless, angry, or furious, derived from remaining time until the deadline.
- **Haunted_House_View**: The main screen where active Ghosts are displayed.
- **Graveyard_View**: The screen where tombstones for laid-to-rest Tasks are displayed.
- **Tombstone**: The visual record of a laid-to-rest Task, showing the task title and completion date.
- **Lay_To_Rest**: The action of completing a Task, which removes its Ghost and creates a Tombstone.
- **Streak**: The count of consecutive days on which at least one Task was laid to rest.
- **Most_Haunted_Course**: The course with the greatest count of active Ghosts plus Poltergeists.
- **Local_Store**: The localStorage-backed persistence layer of the App.
- **User**: A student using the App.
- **Virtual_Clock**: The App's internal notion of the current time, equal to the real current time plus the Time_Travel offset; used for all Anger, Anger_State, and Poltergeist computations.
- **Time_Travel_Mode**: An optional demo mode, hidden by default, in which the User can fast-forward the Virtual_Clock by up to 7 days.
- **Banish**: The action of permanently deleting a Task without creating a Tombstone, preceded by a confirmation step.
- **Empty_State**: The message and call-to-action shown in the Haunted_House_View when no active Ghosts or Poltergeists exist.
- **ICS_File**: A text file in the iCalendar (RFC 5545) format with the .ics extension.
- **ICS_Parser**: The client-side component that converts ICS_File text into a list of Calendar_Events.
- **ICS_Serializer**: The client-side component that converts a list of Calendar_Events into ICS_File text.
- **Calendar_Event**: A parsed VEVENT entry with a title, a deadline, and a course.
- **Import_Preview**: The list of importable Calendar_Events, each with a checkbox, shown before any Task is created from an ICS_File.
- **Ghost_Alerts**: The optional browser notifications, delivered through the Notification API, sent when a Ghost becomes furious or a Task becomes a Poltergeist.
- **Alert_Permission**: The browser's Notification permission state (default, granted, or denied).
- **Spooky_Sound**: A short sound synthesized at runtime with the Web Audio API, without audio files.
- **Sound_Toggle**: The User control that enables or disables Spooky_Sound, off by default.
- **PWA**: Progressive Web App; the App installed on a device from a Web_Manifest and operating offline through the Service_Worker.
- **Web_Manifest**: The web app manifest file declaring the App's name, icons, and theme color.
- **Service_Worker**: The script that caches App assets so the App loads without a network connection.
- **Onboarding_Overlay**: The dismissible three-step first-run overlay introducing ghosts, anger, and lay to rest.
- **Undo_Toast**: A transient message with an Undo control shown after a Lay_To_Rest or Banish action.

## Requirements

### Requirement 1: Task Creation

**User Story:** As a student, I want to add a task with a title, course, and deadline, so that I can track my upcoming deadlines.

#### Acceptance Criteria

1. WHEN the User submits the add-task form with a title, a course, and a deadline (date and time), THE App SHALL create a Task and render a new Ghost in the Haunted_House_View.
2. WHEN the User submits the add-task form with an empty title, THEN THE App SHALL reject the submission and display a validation error message.
3. WHEN the User submits the add-task form with a deadline earlier than the current time, THEN THE App SHALL reject the submission and display a validation error message.
4. WHEN a Task is created, THE App SHALL record the creation timestamp used in the Anger computation.
5. WHEN a Task is created, THE App SHALL persist the Task (title, course, deadline, creation timestamp) to the Local_Store.

### Requirement 2: Anger Computation

**User Story:** As a student, I want each ghost's anger to reflect how close its deadline is, so that I can gauge urgency at a glance.

#### Acceptance Criteria

1. WHEN the App computes Anger for a Task, THE App SHALL compute Anger as clamp(1 - (deadline - now) / (deadline - created), 0, 1).
2. WHERE the Task deadline equals the Task creation timestamp, THE App SHALL produce an Anger value of 1, without division by zero.
3. WHEN the elapsed time since Task creation increases while the deadline is in the future, THE App SHALL produce an Anger value greater than or equal to the previously computed Anger value.
4. FOR ALL Task timestamps (created, now, deadline), THE App SHALL produce an Anger value within [0, 1].
5. WHEN the time remaining equals the total time between creation and deadline, THE App SHALL produce an Anger value of 0.
6. WHEN the deadline has passed, THE App SHALL produce an Anger value of 1.
7. WHILE the App is running, THE App SHALL recompute Anger and Anger_State for all Ghosts at least once every 30 seconds, without a page reload.
8. WHERE Time_Travel_Mode is active, THE App SHALL compute Anger and Anger_State using the Virtual_Clock instead of the real current time.

### Requirement 3: Anger States

**User Story:** As a student, I want tasks classified into calm, restless, angry, and furious states, so that urgency is communicated consistently.

#### Acceptance Criteria

1. WHILE more than 3 days remain until the Task deadline, THE App SHALL classify the Task as calm.
2. WHILE between 1 and 3 days remain until the Task deadline, THE App SHALL classify the Task as restless.
3. WHILE between 3 hours and 24 hours remain until the Task deadline, THE App SHALL classify the Task as angry.
4. WHILE fewer than 3 hours remain until the Task deadline, THE App SHALL classify the Task as furious.
5. WHEN the remaining-time boundaries overlap, THE App SHALL apply the most urgent matching classification (furious over angry, angry over restless, restless over calm).
6. WHILE Time_Travel_Mode is active, THE App SHALL derive the remaining time used for classification from the Virtual_Clock.

### Requirement 4: Ghost Visualization

**User Story:** As a student, I want each task rendered as an animated ghost whose appearance intensifies with anger, so that I can feel the urgency of approaching deadlines.

#### Acceptance Criteria

1. WHEN a Task is active, THE App SHALL render its Ghost in the Haunted_House_View.
2. WHILE Anger increases, THE App SHALL increase the Ghost's scale.
3. WHILE Anger increases, THE App SHALL shift the Ghost's color from pale through green to red.
4. WHILE Anger increases, THE App SHALL increase the Ghost's animation speed.
5. WHEN a Task's Anger_State changes, THE App SHALL reflect the corresponding visual attributes of the new Anger_State.
6. WHEN the Haunted_House_View contains no active Ghosts or Poltergeists, THE App SHALL display an Empty_State with a friendly spooky message and a call-to-action control that opens the add-task form to summon the first Ghost.

### Requirement 5: Poltergeists

**User Story:** As a student, I want overdue tasks to become poltergeists that shake the screen, so that I cannot ignore missed deadlines.

#### Acceptance Criteria

1. WHEN a Task's deadline passes and the Task remains active, THE App SHALL mark the Task as a Poltergeist and render it with a distinct Poltergeist visual.
2. WHILE a Poltergeist is displayed, THE App SHALL gently shake the Haunted_House_View screen.
3. WHERE the User's device signals prefers-reduced-motion, THE App SHALL disable the screen-shake and Poltergeist motion animations and convey overdue status through non-motion visuals.
4. WHEN a Poltergeist is laid to rest, THE App SHALL stop the screen shake associated with that Poltergeist.

### Requirement 6: Lay To Rest, Banish, and Tombstones

**User Story:** As a student, I want to mark a task done and see a tombstone in its place, or banish a task entirely, so that completed work feels rewarding and mistaken entries can be removed.

#### Acceptance Criteria

1. WHEN the User activates the Lay_To_Rest control for a Task, THE App SHALL fade out the Task's Ghost and create a Tombstone in the Graveyard_View.
2. WHEN a Tombstone is created, THE App SHALL display the Task's title, the Task's course, and the completion date on the Tombstone.
3. WHEN the User activates the Lay_To_Rest control, THE App SHALL record the completion timestamp in the Local_Store.
4. WHEN a Tombstone is created, THE App SHALL stop rendering the corresponding Ghost and Poltergeist behavior, including any screen shake.
5. WHERE the User's device signals prefers-reduced-motion, THE App SHALL skip the fade-out animation and transition the Ghost directly to its laid-to-rest state.
6. WHEN the User activates the Banish control for a Task, THE App SHALL request confirmation before deleting the Task.
7. WHEN the User confirms the Banish action, THE App SHALL delete the Task, remove its Ghost and any Poltergeist behavior, and create no Tombstone.
8. WHEN the User cancels the Banish confirmation, THE App SHALL keep the Task unchanged.

### Requirement 7: Stats

**User Story:** As a student, I want stats on laid-to-rest ghosts, streak, and most haunted course, so that I stay motivated.

#### Acceptance Criteria

1. WHEN the Stats view is displayed, THE App SHALL show the count of Tasks laid to rest.
2. WHEN the Stats view is displayed, THE App SHALL show the Streak of consecutive days with at least one Task laid to rest.
3. WHEN the Stats view is displayed, THE App SHALL show the Most_Haunted_Course, the course with the greatest count of active Ghosts plus Poltergeists.
4. IF no active Ghosts or Poltergeists exist, THEN THE App SHALL display a message indicating no haunted course.
5. WHEN a Task is laid to rest, THE App SHALL update the Streak based on the completion timestamps of laid-to-rest Tasks.

### Requirement 8: Persistence and Serialization

**User Story:** As a student, I want my tasks, tombstones, and stats to persist between sessions, so that nothing is lost on reload.

#### Acceptance Criteria

1. WHEN the App state changes, THE App SHALL serialize the state (Tasks, Tombstones, completion timestamps) to the Local_Store.
2. WHEN the App starts and the Local_Store contains saved state, THE App SHALL deserialize the state and restore Tasks, Ghosts, Poltergeists, and Tombstones.
3. FOR ALL state serialized by the App, deserializing the serialized state SHALL produce state equal to the original (round-trip property).
4. WHEN the Local_Store contains corrupt or unparseable data, THEN THE App SHALL discard the corrupt data, start with empty state, and continue operating.
5. THE App SHALL operate entirely client-side without any backend network calls.

### Requirement 9: Accessibility and Responsive UI

**User Story:** As a student, I want a spooky but readable, mobile-friendly, accessible UI, so that I can use the app comfortably on any device.

#### Acceptance Criteria

1. WHEN text is rendered on its background, THE App SHALL meet WCAG 2.1 AA contrast (at least 4.5:1 for normal text, 3:1 for large text and UI components).
2. WHEN the App is displayed on a viewport narrower than 768px, THE App SHALL remain fully usable with all controls reachable without horizontal scrolling.
3. WHEN interactive elements are rendered, THE App SHALL provide text or accessible-label alternatives for all icon-only controls.
4. WHILE prefers-reduced-motion is signaled, THE App SHALL reduce decorative animations across the App.
5. WHEN the User navigates the App, THE App SHALL support keyboard operation for all interactive controls.

### Requirement 10: Technology Stack

**User Story:** As a developer, I want the project built on React, Vite, TypeScript, Tailwind CSS, and Framer Motion with no backend, so that the app is a lightweight static client.

#### Acceptance Criteria

1. THE App SHALL be built with React and TypeScript bundled by Vite.
2. THE App SHALL use Tailwind CSS for styling.
3. THE App SHALL use Framer Motion for Ghost and Poltergeist animations.
4. WHEN the project is initialized, THE App build setup SHALL preserve the existing LICENSE and README.md files in the repository root.

### Requirement 11: Property-Based Testing

**User Story:** As a developer, I want property-based tests over the Anger computation, so that its correctness is verified across many generated inputs.

#### Acceptance Criteria

1. THE Anger computation SHALL be tested with fast-check under Vitest such that, for all generated created/now/deadline timestamps, the result lies within [0, 1].
2. THE Anger computation SHALL be tested with fast-check under Vitest such that, for all generated monotonic time advances, the computed Anger never decreases.
3. THE state serializer and deserializer SHALL be tested with fast-check under Vitest such that, for all generated states, deserializing the serialized state equals the original state (round-trip property).
4. WHEN a property-based test fails, THEN THE Vitest test run SHALL report the failing counterexample generated by fast-check.

### Requirement 12: Time Travel (Demo Mode)

**User Story:** As a student, I want a hidden demo mode that fast-forwards the App's clock, so that I can watch ghosts transition from calm to poltergeist without waiting for real time to pass.

#### Acceptance Criteria

1. WHILE Time_Travel_Mode is inactive, THE App SHALL hide the Time_Travel control from the Haunted_House_View by default.
2. WHEN the User activates the Time_Travel control via the keyboard shortcut or the small on-screen toggle button, THE App SHALL reveal a slider that adjusts the Virtual_Clock offset from 0 to 7 days into the future.
3. WHILE the User moves the Time_Travel slider, THE App SHALL recompute Anger, Anger_State, and Poltergeist status for all Tasks using the Virtual_Clock, so Ghosts visibly transition calm, then restless, then angry, then furious, then Poltergeist.
4. WHEN the Virtual_Clock offset returns to 0, THE App SHALL resume computing Anger, Anger_State, and Poltergeist status from the real current time.
5. WHERE Time_Travel_Mode is active, THE App SHALL compute all Anger, Anger_State, Poltergeist, and deadline comparisons against the Virtual_Clock.
6. WHEN the User reloads the App, THE App SHALL reset the Time_Travel offset to 0 and compute time from the real current time.

### Requirement 13: Calendar Import (.ics)

**User Story:** As a student, I want to import deadlines from a calendar file, so that I can summon many ghosts without typing each task.

#### Acceptance Criteria

1. THE App SHALL provide an "Import from calendar (.ics)" option that lets the User select an ICS_File from the local device.
2. WHEN the User selects an ICS_File, THE ICS_Parser SHALL read the file contents in the browser without any network call.
3. WHEN the ICS_Parser reads a VEVENT entry, THE ICS_Parser SHALL map the SUMMARY property to the Calendar_Event title.
4. WHEN the ICS_Parser reads a VEVENT entry, THE ICS_Parser SHALL map the DTSTART property, or the DUE property when DTSTART is absent, to the Calendar_Event deadline.
5. WHEN a VEVENT entry contains a CATEGORIES property, THE ICS_Parser SHALL use the first category as the Calendar_Event course.
6. WHEN a VEVENT entry contains no CATEGORIES property and contains a LOCATION property, THE ICS_Parser SHALL use the LOCATION value as the Calendar_Event course.
7. WHEN a VEVENT entry contains neither a CATEGORIES property nor a LOCATION property, THE ICS_Parser SHALL set the Calendar_Event course to "Imported".
8. WHEN a Calendar_Event deadline is earlier than the Virtual_Clock time, THE App SHALL exclude the Calendar_Event from the Import_Preview.
9. WHEN a Calendar_Event has the same title, course, and deadline as an existing active Task or as another Calendar_Event in the same file, THE App SHALL exclude the Calendar_Event from the Import_Preview.
10. WHEN the ICS_Parser finishes reading an ICS_File, THE App SHALL display the Import_Preview with one checkbox per Calendar_Event, each checked by default.
11. WHEN the User confirms the Import_Preview, THE App SHALL create one Task and one Ghost for each checked Calendar_Event and persist the Tasks to the Local_Store.
12. WHEN the User cancels the Import_Preview, THE App SHALL create no Task.
13. IF the ICS_File contains no importable Calendar_Event, THEN THE App SHALL display a message stating that no upcoming events were found.
14. IF the ICS_Parser receives malformed or non-ICS text, THEN THE ICS_Parser SHALL return the Calendar_Events parsed so far, or an empty list, without throwing an exception.
15. FOR ALL input strings, THE ICS_Parser SHALL return a result without throwing an exception.
16. THE ICS_Serializer SHALL format a list of Calendar_Events into valid ICS_File text.
17. FOR ALL valid lists of Calendar_Events, parsing the serialized list SHALL produce a list equal to the original list (round-trip property).

### Requirement 14: Ghost Alerts (Browser Notifications)

**User Story:** As a student, I want optional notifications when a ghost turns furious or becomes a poltergeist, so that I notice urgent deadlines when the App is not in focus.

#### Acceptance Criteria

1. THE App SHALL display an "Enable ghost alerts" control while Ghost_Alerts are not enabled.
2. THE App SHALL request Alert_Permission only after the User activates the "Enable ghost alerts" control.
3. WHERE Alert_Permission is granted, WHEN a Task's Anger_State changes to furious, THE App SHALL send one notification naming the Task title and course.
4. WHERE Alert_Permission is granted, WHEN a Task becomes a Poltergeist, THE App SHALL send one notification naming the Task title and course.
5. WHERE Alert_Permission is granted, THE App SHALL send at most one notification per Task per transition to furious and at most one per Task for becoming a Poltergeist.
6. IF Alert_Permission is denied, THEN THE App SHALL send no notification and SHALL display a message explaining that alerts are blocked in browser settings.
7. IF the browser does not support the Notification API, THEN THE App SHALL hide the "Enable ghost alerts" control and continue operating.
8. WHEN a Task is laid to rest or banished, THE App SHALL send no further notifications for that Task.
9. WHERE Time_Travel_Mode is active, THE App SHALL send no notifications for transitions caused by the Virtual_Clock offset.
10. THE App SHALL persist the User's Ghost_Alerts choice in the Local_Store.

### Requirement 15: Spooky Sounds

**User Story:** As a student, I want optional synthesized spooky sounds, so that urgent moments are noticeable without audio files or surprise noise.

#### Acceptance Criteria

1. THE App SHALL provide a Sound_Toggle that is off by default.
2. THE App SHALL synthesize every Spooky_Sound with the Web Audio API and load no audio files.
3. WHILE the Sound_Toggle is off, THE App SHALL play no Spooky_Sound.
4. WHERE the Sound_Toggle is on, WHEN a Task's Anger_State changes to furious or a Task becomes a Poltergeist, THE App SHALL play one Spooky_Sound lasting no more than 2 seconds.
5. WHERE the Sound_Toggle is on, WHEN a Task is laid to rest, THE App SHALL play one Spooky_Sound lasting no more than 2 seconds.
6. WHERE the User's device signals prefers-reduced-motion, THE App SHALL keep the Sound_Toggle off until the User turns the Sound_Toggle on.
7. WHEN the User turns the Sound_Toggle on, THE App SHALL create or resume the audio context within that user interaction.
8. IF the browser does not support the Web Audio API, THEN THE App SHALL hide the Sound_Toggle and continue operating.
9. THE App SHALL provide an accessible text label for the Sound_Toggle and persist its state in the Local_Store.

### Requirement 16: Installable PWA with Offline Support

**User Story:** As a student, I want to install the App on my phone and use it offline, so that I can check deadlines anywhere.

#### Acceptance Criteria

1. THE App SHALL serve a Web_Manifest that declares the App name, a short name, a start URL, standalone display mode, and a dark theme color matching the background token `#0b0a12`.
2. THE Web_Manifest SHALL reference a ghost icon in SVG format and in PNG format at 192x192 and 512x512 pixels.
3. THE App SHALL register a Service_Worker on load in a secure context.
4. WHEN the App loads for the first time with network access, THE Service_Worker SHALL cache the App shell assets, including HTML, scripts, styles, fonts, and icons.
5. WHILE the device has no network connection, THE App SHALL load from the Service_Worker cache and operate with all existing features that need no network.
6. WHEN a new version of the App is deployed, THE Service_Worker SHALL replace the previous cache on activation.
7. IF the browser does not support service workers, THEN THE App SHALL operate without offline support.
8. THE Service_Worker SHALL make no request to any origin other than the App origin and the font host used by the App.

### Requirement 17: First-Run Onboarding and Undo

**User Story:** As a new student, I want a short spooky introduction, and as any student I want to undo accidental completions or deletions, so that I can learn the App quickly and recover from mistakes.

#### Acceptance Criteria

1. WHEN the App starts and the Local_Store contains no onboarding-completed flag, THE App SHALL display the Onboarding_Overlay.
2. THE Onboarding_Overlay SHALL present three steps in order: ghosts, anger, and lay to rest.
3. WHEN the User activates the Next control, THE Onboarding_Overlay SHALL show the following step.
4. WHEN the User activates the Skip control or finishes the third step, THE App SHALL close the Onboarding_Overlay and store the onboarding-completed flag in the Local_Store.
5. WHEN the User presses the Escape key while the Onboarding_Overlay is displayed, THE App SHALL close the Onboarding_Overlay and store the onboarding-completed flag.
6. WHILE the Onboarding_Overlay is displayed, THE App SHALL keep keyboard focus within the Onboarding_Overlay and return focus to the previous element when the Onboarding_Overlay closes.
7. WHERE the User's device signals prefers-reduced-motion, THE Onboarding_Overlay SHALL display its steps without motion animation.
8. WHEN a Task is laid to rest, THE App SHALL display an Undo_Toast with an Undo control for 6 seconds.
9. WHEN the User confirms a Banish action, THE App SHALL display an Undo_Toast with an Undo control for 6 seconds.
10. WHEN the User activates the Undo control within 6 seconds, THE App SHALL restore the Task to its state before the action, remove any Tombstone and completion timestamp created by the action, and persist the restored state.
11. WHEN 6 seconds elapse without activation of the Undo control, THE App SHALL dismiss the Undo_Toast and keep the action final.
12. WHEN a second Lay_To_Rest or Banish action occurs while an Undo_Toast is displayed, THE App SHALL replace the Undo_Toast and make the earlier action final.
13. THE Undo_Toast SHALL be announced to assistive technology through a polite live region and SHALL be operable by keyboard.
14. FOR ALL Tasks, laying the Task to rest and then undoing SHALL produce state equal to the state before the action (round-trip property); the same SHALL hold for Banish followed by undo.

### Requirement 18: Property-Based Test Coverage of Correctness Properties

**User Story:** As a developer, I want every correctness property in the design covered by an automated property-based test, so that regressions in core logic are caught.

#### Acceptance Criteria

1. THE project SHALL include a fast-check property test under Vitest for each correctness property defined in design.md, including the optional property tests listed in tasks.md.
2. THE project SHALL include fast-check property tests for the ICS_Parser never-throw property, the ICS_Parser and ICS_Serializer round-trip property, and the Lay_To_Rest and Banish undo round-trip property.
3. THE project SHALL configure each property test to run at least 100 generated cases.
4. WHEN a property test fails, THE Vitest test run SHALL report the failing counterexample generated by fast-check.
5. WHEN the full Vitest suite runs, THE project SHALL pass every property test with no skipped property tests.
