Robot Controller UI Design Documentation
1. Introduction

This document outlines the user interface (UI) design for a robot controller application. The application will allow users to monitor, control, and program robots. The design emphasizes a minimalistic, futuristic aesthetic, incorporating a blue and gold color palette. The application will be developed using Svelte and Chad-cn.  This design is inspired by the Shadcn dashboard layout.

2. Goals

Provide a clear and intuitive interface for controlling robots.

Enable users to monitor robot status and system performance.

Facilitate the creation and execution of robot programs.

Offer tools for manual robot manipulation and calibration.

Present a modern and visually appealing design.

3. Target User

The primary users of this application are robot operators, technicians, and programmers. These users require a robust and efficient tool for interacting with robots in various industrial and research settings.

4. UI Design Principles

Minimalism: A clean and uncluttered interface to reduce cognitive load.

Clarity: Clear and concise labeling and organization of elements.

Efficiency: Streamlined workflows for common tasks.

Feedback: Provide timely and informative feedback to user actions.

Consistency: Maintain a consistent look and feel throughout the application.

Futuristic Aesthetic: Incorporate modern design elements, typography, and color schemes.

5. Color Palette

Primary: #0F172A (Dark navy blue) - Background, main panels

Secondary: #1E293B (Darker navy) - Secondary backgrounds, card backgrounds

Accent: #DBA219 (Gold) - Active states, highlights, interactive elements

Text: #F8FAFC (Off-white) - Primary text

Subtle Text: #94A3B8 (Gray) - Secondary text, descriptions

6. Typography

Primary Font: "Inter", sans-serif. (For general UI text)

Secondary Font: "Monospace" (For code, scripting, and console output)

7. UI Components and Layout

The application is divided into the following main sections:

3D Model Canvas: The central area for displaying the robot model or simulation environment.

Left Sidebar: A collapsible panel containing the System Configuration, Scripting, and Jog panels.

Output Console: A text-based display for system messages and logs.

Status Bar: A horizontal bar at the bottom of the window for displaying status information.

Main Toolbar: Optional toolbar for global actions

7.1. Main Layout

Based on the Shadcn dashboard, the layout is structured as follows:

----------------------------------------------------------------------------------------------------
|                                                                                                  |
|                                            Main Toolbar (Optional)                                 |
|                                                                                                  |
----------------------------------------------------------------------------------------------------
| Left Sidebar (Collapsible)          | 3D Model Canvas                                                |
| ----------------------------------  |                                                                |
| - System Configuration             |                                                                |
| - Scripting Panel                    |                                                                |
| - Jog Panel                        |                                                                |
----------------------------------------------------------------------------------------------------
|                                            Output Console                                          |
----------------------------------------------------------------------------------------------------
| Status Bar (Fixed Height - 1em)                                                                    |
----------------------------------------------------------------------------------------------------

7.2. 3D Model Canvas

Occupies the main central area of the application.

Displays a 3D representation of the robot or the simulated environment.

Integrate camera controls (pan, zoom, rotate) using mouse input.

Use a dark background (e.g., #1E293B) for the canvas.

Consider overlaying interactive elements on the canvas (e.g., coordinate displays, measurement tools) with a subtle, semi-transparent style.

7.3. Left Sidebar

A collapsible sidebar, typically located on the left side of the application.

Contains the following panels, organized within a single collapsible container:

System Configuration Panel: For system-wide settings.

Scripting Panel: For creating and editing robot programs.

Jog Panel: For manual robot control.

The sidebar should use a dark background (e.g., #1E293B).

Use a toggle button (collapse/expand) with a clear icon.  The collapsed state should still show icons for each section.

Use Accordion or a similar component to organize the content within each panel if needed.

7.3.1 System Configuration Panel

Contains multiple pages or sections for different configuration categories (e.g., Robot Settings, Network, Calibration, I/O).

Use a tabbed interface or an accordion-style menu for navigation within the Configuration Panel.

Employ Chad-cn components (e.g., Tabs, Accordion, Input, Select) for a consistent and modern look.

Pages should have clear titles and use consistent layout with form elements.

7.3.2. Scripting Panel

Provides an editor for writing robot programs (scripts).

Use a monospaced font (e.g., "Monospace") for code display.

Implement syntax highlighting for the scripting language.

Include controls for running, pausing, and stopping scripts.

Consider integrating a file explorer for managing script files within the panel.

Use a split view, or tabbed view, to show the script and the output of the script execution.

7.3.3. Jog Panel

Provides controls for manually moving the robot axes.

Include buttons or sliders for each axis.

Display the current robot position in real-time.

Implement safety features such as speed control and software limits.

Incorporate buttons for common operations like "Home" or "Zero".

Use tooltips to explain the function of each control.

7.4. Output Console

Located at the bottom of the window, above the status bar.

Displays text-based output from the robot controller (e.g., status messages, errors, warnings).

Use a monospaced font (e.g., "Monospace") for console output.

Implement filtering and search capabilities.

Consider using different colors to differentiate message types (e.g., gold for warnings, red for errors, white for normal output).

Implement an auto-scroll feature to keep the latest messages visible.

Provide a clear button.

7.5. Status Bar

Located at the very bottom of the window.

Fixed height (approximately 1em).

Displays important robot status information (e.g., connection status, robot mode, active program).

Use a subtle background color (e.g., #1E293B).

Use a combination of text and icons for clarity.

Consider adding tooltips to provide more detailed information on hover.

8. Visual Style

Background: Dark navy blue (#0F172A) for the main application background and panels.

Cards and Elements: Use a slightly lighter dark navy (#1E293B) for cards, buttons, and other UI elements to create depth and separation.

Accents: Gold (#DBA219) should be used sparingly for:

Active states (e.g., selected tab, active button).

Highlights (e.g., important information, warnings).

Interactive elements (e.g., links, buttons).

Text: Off-white (#F8FAFC) for primary text, ensuring high contrast against the dark background. Use a slightly darker gray (#94A3B8) for less important information.

Buttons:

Use Chad-cn's button components.

Style buttons with a flat design, subtle rounded corners, and minimal borders.

Use gold for the active or hover state, with a subtle glow or transition.

Input Fields:

Use Chad-cn's input components.

Style input fields with a dark background, light text, and a subtle border.

Use the gold accent color for the focus state.

Typography:

Use the "Inter" font for a clean and modern look.

Use appropriate font weights and sizes to create hierarchy and readability.

Use "Monospace" for any code or console-like text.

Icons:

Use a modern icon set (e.g., Lucide Icons).

Style icons with a thin stroke and a consistent design.

Use the off-white color for icons, and the gold accent color for active or selected states.

Animations and Transitions:

Incorporate subtle animations and transitions to enhance the user experience.

Use smooth transitions for state changes, such as hover effects and panel expansions.

Avoid overly flashy or distracting animations.

9. Additional Considerations

Responsiveness: The UI should be responsive and adapt to different screen sizes.

Accessibility: The design should be accessible to users with disabilities, following WCAG guidelines.

Error Handling: Provide clear and informative error messages.

User Feedback: Incorporate mechanisms for users to provide feedback.

Modularity: Design the UI in a modular way, so that new features can be easily added.