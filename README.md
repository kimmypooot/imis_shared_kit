# @cscro8/ui

The CSC RO VIII design system, shared by **IMIS** (the hub) and the systems
around it (**PROCTAD**, **JPortal**, …), so they look and behave as one product. Change the
look here, once — never in an app.

## What is in it

| | |
|---|---|
| `css/tokens.css` | Brand colours, semantic tokens (`surface`, `text`, `text-muted`, `border`, `primary`, `link`, success/warning/danger/info sets), the **dark theme** (`data-theme="dark"` on `<html>`), radii, the flat elevation set (`shadow-menu`, `shadow-modal`, `shadow-sheen`), the type additions (`text-2xs`, `text-compact`, `text-stat`), named layers (`z-tooltip`, `z-dialog`, `z-toast`), one easing, the animation set (fade-in, rise, pop, shake, breathe, ping-soft, indeterminate, dash, draw), and the shared utilities (`skeleton`, `table-card`, `data-table`, `filter-control`, `form-control`, `scrollbar-on-dark`, `stagger`, `card-interactive`, `ripple`). |
| `js/theme.js` | `createTheme(storageKey)` → `useTheme()` (light / dark / system), `applyTheme`, and `themeBootScript(key)` — the before-first-paint snippet for an app's `<head>`. |
| `src/Components/UI` | ApprovalTrail (a request's steps: done, current, returned, stopped, to come), Button, ActionButton, Badge, StatusBadge, Card, Collapse, DataTable, Table, Pagination, FilterButtons, FilterTiles, Dropdown, EmptyState, LoadingState, BusyRegion, Skeleton, Spinner, ProgressBar, ProgressRing, StatTile, Tabs, Tooltip, UserAvatar, PersonCell, CellFacts, PageHeader (with a "How does this work?" link from the `help` page prop), Icon (+ `iconsExtra.js`), OrbitCircles, `tones.js` |
| `src/Components/Forms` | TextInput (`type="date"` and `"month"` show the DatePicker), DatePicker (a calendar for `yyyy-MM-dd` or `yyyy-MM` values, themed from the tokens and the dark theme; needs `npm install` in this folder for its `@vuepic/vue-datepicker` dependency), PasswordInput, PasswordRequirements, Select, Combobox (a Select you can type into; `allow-custom` keeps what is typed), Textarea, Checkbox, CheckboxGroup, Radio, Switch, FileInput, PhotoPicker, PhotoCropper, FormGroup, InputLabel, HelperText, InputError (`for="field-id"` links a hint or error to its field for screen readers; see `src/Utils/fieldDescriptions.js`) |
| `src/Components/Feedback` | Modal, ConfirmDialog, DialogHost, Alert, ErrorSummary (what to fix, atop a long form) |
| `src/Components/Navigation` | Breadcrumbs, SidebarNav, CommandPalette ("Go to…" on Ctrl/Cmd+K through AppShell's `#command-palette` slot) |
| `src/Composables`, `src/Utils` | `useDialog` (confirm/alert/toast; `focusCancel` for a safe default), `useUnsavedChanges` (asks before leaving a page with unsaved changes), `useCountUp`, `focusTrap`, `focusFirstError` (after a rejected submit, to the first problem field), `text` |

## Using it in an app

```css
/* resources/css/app.css */
@import 'tailwindcss';
@import '@cscro8/ui/tokens.css';
```

```js
// resources/js/Composables/useTheme.js
import { createTheme } from '@cscro8/ui/theme';
export const useTheme = createTheme('imis-theme'); // each app its own key
```

And in the app's `<head>`, before the stylesheet, the boot script (with the
CSP nonce if the app uses one) — see `themeBootScript()` in `js/theme.js`.

Import a component by its path: `import Button from '@cscro8/ui/Components/UI/Button.vue';`.
`Icon` takes either naming style — `checkCircle` or `check-circle`.

Each app also needs, in `vite.config.js`: `resolve.dedupe: ['vue', '@inertiajs/vue3']`
(the kit carries no Vue of its own) and `server.fs.allow: ['.', '../csc-ui']`.
Components must not `@reference` an app stylesheet — use classes in the template.

## Installing

Each app depends on it as `"@cscro8/ui": "file:../csc-ui"`, so this folder sits
next to them (`C:\xampp\htdocs\csc-ui`). **For deployment**: a build needs the
package present. Either build the assets where this folder sits beside the app,
or — once this repository has a remote — switch every app to a git dependency
(`"@cscro8/ui": "git+https://…/csc-ui.git#v0.1.0"`) and tag releases.

## Origin

`css/tokens.css` was moved verbatim from IMIS's `resources/css/app.css`
(2026-11-18); IMIS's compiled CSS was byte-identical before and after.

## App shell

`src/Layouts/AppShell.vue` is the authenticated frame (top bar + navy sidebar);
each app wraps it with its brand, menus and nav items (see the doc comment for
slots and props). By default the sidebar docks on desktop and remembers the
choice; `:docked="false"` keeps it an overlay at every width (JPortal).
`variant="portal"` shows each group's links under a plain heading; `"admin"`
makes groups collapsible. `rail` shrinks a closed, docked sidebar to an icon
strip instead of hiding it, with a group's items in a flyout (URRS);
`nav.accordion` keeps one admin group open at a time; `lockScroll` locks the
page behind the mobile overlay.
