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
