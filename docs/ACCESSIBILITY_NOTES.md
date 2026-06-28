# Accessibility Notes

This document describes the accessibility features, optimizations, and considerations built into the Skincare Decision Support System.

## Keyboard Operations & Esc Key Dismissal
- [x] **Global Modals & Drawers**: All side drawers and modal overlays register global keyboard listeners for the `Escape` key. Pressing `Escape` instantly invokes the component close/cancel handlers.
  - Affected components:
    - [RightPanelDrawer](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/client/components/chat/RightPanelDrawer.tsx) (for Cart, Reports, Orders, and Preferences)
    - [ReportQuickLookModal](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/client/components/chat/ReportQuickLookModal.tsx)
    - [IngredientEvidenceDrawer](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/client/components/chat/IngredientEvidenceDrawer.tsx)
    - [ConfirmationModal](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/client/components/chat/ConfirmationModal.tsx)
    - [CommandBar](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/client/components/search/CommandBar.tsx)

## Command Bar Focus & Navigation
- [x] **Auto Focus**: Launching the Command Bar via shortcuts autofocuses the query text input.
- [x] **Arrow Key Navigation**: Users can navigate search results using the `ArrowUp` and `ArrowDown` keys. Pressing `Enter` activates/submits the currently selected result index.

## Semantics & ARIA Standards
- [x] **Role Descriptions**: Interactive dialog blocks declare `role="dialog"` or `role="aside"` alongside semantic definitions.
- [x] **Modal Declaration**: Overlay components include `aria-modal="true"` to signal browser assistive technologies to trap page context interactions within the active frame.
- [x] **Labels**: SVG icon buttons (e.g. close buttons) include `aria-label` or `title` properties.
