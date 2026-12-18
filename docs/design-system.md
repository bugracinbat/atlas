# Design system

## Visual language
ATLAS uses a map-first command-center layout, not a card-grid dashboard. Deep blue-black panels support a restrained cyan, mint and amber palette. Geography is the largest interactive surface. Panels expose actual functionality, not decorative telemetry.

| Token | Value | Use |
|---|---|---|
| ink | #06101B | Outer background |
| panel | #0B1B2A | Floating surfaces |
| line | #203B4D | Surface boundaries |
| text | #ECF5F8 | Primary copy |
| muted | #A5BBC9 | Secondary copy |
| cyan | #22D3EE | Interaction and selected objects |
| amber | #FBBF24 | Hypothetical connections and scenario state |
| mint | #2DD4BF | Model throughput and active status |
| danger | #FB7185 | Reserved for errors and disruptions |

Hypothetical connections use dashed amber lines; unverified imported assets use violet. The evidence chip and source/declared lifecycle fields distinguish a user claim from independently verified data. No route is presented as confirmed existing infrastructure. A cyan point marks a geographic reference hub, not an asset's operating status.

## Primitives
- **IconButton:** accessible name and title; disabled and focus-visible states.
- **Toggle:** button with switch role and explicit checked state.
- **RangeField:** visible label, value output, unit, range bounds and keyboard-adjustable input.
- **SectionHeading:** consistent semantic heading, icon and optional action.
- **StatusBadge:** meaningful scenario context, not an invented quality indicator.

## Responsive behavior
Desktop: layers, central map, scenario panel. Tablet: map above two side panels. Narrow screens: map, layers and scenario stack. Collapsed panels remain operable through expand buttons. Native scroll accommodates long content.

## Accessibility
- Named controls and native buttons/inputs; keyboard support for panel controls, search, projection, zoom and ranges.
- Canvas has a text description and reference hubs are available through ordinary DOM controls.
- A skip link, visible focus state, semantic headings and landmarks.
- Reduced-motion media query.
- Baseline automated WCAG 2.0/2.1 A/AA checks via axe-core. Automated checks are not a full conformance audit; manual screen-reader and usability review should accompany future releases.

## Extension rules
Use semantic tokens rather than arbitrary hardcoded colors in new controls. Distinguish existing, proposed and unverified asset statuses using more than color. Every new interactive feature needs a meaningful label, an intentional empty/error state when relevant, and browser coverage.

## Country intelligence
The country workspace includes an explicit asset/country selection mode, native country/indicator selectors, dated metric cards with source links, fixed-bin swatches with text ranges, a no-data state, and paired relative bars with numeric labels. The layout stacks at tablet widths, and labels remain available without color or pointer input.

## Energy network explorer
The energy explorer uses labeled selectors, source-dated lifecycle and capacity cards, visible/hidden state, and a dedicated evidence legend. Capacity is shown with original units and source dates. Selection and filtering remain keyboard-operable; the responsive detail view stacks below the catalog.


The transportation explorer reuses the evidence panel layout and semantic map palette, with mode-specific icons, a separate overlay switch and explicit hidden selections. Documented projects in construction use the blue dashed style.

The corridor editor includes an explicit draft state, coordinate rows and reference-city controls, accessible reorder/delete buttons, amber draft graphics, and a map-picking banner. Layouts stack on narrow screens.

The simulation workbench separates editable inputs from the last completed result. A stale-state banner, source identity, explicit units, responsive metric grid, zero-referenced cumulative cash-flow chart and expandable data table clarify the model. The chart is supported by a textual accessible data table.

The comparison panel uses detached snapshot cards, distinguishable line colors/dashes, horizontally scrollable metrics/assumptions tables, and a zero-centered two-lane sensitivity chart with explicit numerical values and a full table. Inputs remain in the workbench above.

## Temporal controls

The timeline groups explicit modes, bounded year slider, stepped navigation and opt-in playback near the map. An expandable record table distinguishes time-filtered versus layer-hidden assets; fictional stages use amber labels without changing the hypothetical dashed map encoding. Schedules use labeled year inputs, explicit save and validation. No automatic playback or motion is required.

## Network analytics

The workbench uses compact graph metrics, labeled scope/evidence and endpoint selectors, an expandable accessible degree table and a baseline/experiment comparison. Cyan dashed path highlighting traces only selected segments; it is non-pickable and independent of provenance colors. The map label identifies the analytical overlay, and the result is also available as a text sequence.

## Saved workspaces

Explicit name, save-new, update, select, load and confirmed delete actions sit above the timeline. Status and error text distinguish disabled local storage, successful save with revision, stale-write conflicts and current active record. Loading replaces committed state and clears drafts; no automatic write occurs.
