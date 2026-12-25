
# Modern Soft Glass UI Design System

## Version 2: Light Liquid Glass (current)

This section replaces sections 3, 4, 5, 6.2 and the white surfaces in section 9. Everything else still applies.

- Backdrop: plain and minimal, pale blue `#DBE9FF` fading to `#F3F8FF`. No shapes or pictures.
- Text: dark on white glass, contrast at least 4.5:1. Accent is BGE blue `#2864ED` / `#1947B8`.
- Surfaces: `.glass` (cards), `.glass-panel` (header, bottom bar, menus, dialogs), `.glass-clear` and `.glass-tint` (buttons).
- Bottom navigation: full width with rounded top corners, at most 720px on wide screens. "อื่นๆ" opens a bottom sheet over the blurred page.
- Home page: four counts in one row, a ring for the share finished, a 7-day bar chart, then a list of documents.
- Performance first: real blur is redone on every scrolled frame. Only the header, bottom bar, menus and dialogs blur, never cards or anything inside glass.
- Tokens and the reasons behind them are in `src/styles/globals.css`.

## 1. Design Philosophy

Create a premium enterprise web application inspired by BGE SolarPro.

Design direction:

- Modern Minimal SaaS
- Soft Glassmorphism
- Animated Bottom Navigation
- Mobile-first Responsive Design
- Clean Card-based Layout
- Blue Accent Color
- Smooth Micro-interactions

Core principle: Minimal design, fluid interaction, maximum usability.

## 2. Technology Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS 4
- shadcn/ui
- Lucide React
- Framer Motion

## 3. Color Palette

### Primary

- Primary Blue: #2864ED
- Primary Dark: #1947B8
- Primary Light: #E8F0FF
- Background: #F1F5FA
- Surface: #FFFFFF

### Text

- Heading: #111827
- Body: #475569
- Secondary: #94A3B8

### Status

- Success: #16A34A
- Warning: #F59E0B
- Danger: #EF4444
- Info: #3B82F6

## 4. Visual Language

- Modern Minimalist
- Soft Glass Effect
- Rounded Components
- Subtle Shadows
- Clean White Surfaces
- Generous Spacing
- Smooth Animations

Avoid excessive gradients, neon colors, and heavy shadows.

## 5. Glassmorphism

Apply glass effects selectively to:

- Bottom Navigation
- Top Navigation
- Floating Toolbar
- Modal Dialog
- Dropdown Menu

```css
.glass-panel {
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.75);
  box-shadow: 0 8px 32px rgba(31, 55, 90, 0.06);
}
```

## 6. Animated Bottom Navigation — Core Feature

The application MUST use Bottom Navigation as its primary navigation system.

Do not implement a traditional left sidebar.

### 6.1 Navigation Structure

Default navigation items:

1. Dashboard
2. Startup Check
3. Expenses / Reports
4. Purchase Orders
5. Settings / More

Use Lucide React icons.

Each navigation item contains:

- Icon
- Label
- Active state
- Optional notification badge

### 6.2 Bottom Bar Design

Visual requirements:

- Fixed to bottom of viewport.
- Full-width navigation.
- White translucent glass background.
- backdrop-filter blur(24px).
- Subtle top border.
- Soft shadow.
- Rounded top corners (20–24px).
- Equal-width navigation items.
- Active item uses Primary Blue.
- Inactive items use muted gray.
- Safe-area support for iPhone.

### 6.3 Animation Behavior

Use Framer Motion.

**Active Navigation**

- Smooth animated active indicator.
- Icon scale animation.
- Label fade-in.
- Animated background highlight.
- Spring transition between navigation items.

**Hover / Tap**

- Icon slightly scales.
- Subtle opacity transition.
- Tap feedback using scale 0.95.
- Avoid excessive bouncing.

**Recommended Motion**

- Active indicator: Spring animation.
- Icon animation: 180ms.
- Label transition: 200ms.
- Background transition: 200ms.

### 6.4 Active Indicator

Use Framer Motion `layoutId`.

```tsx
<motion.div
  layoutId="bottom-nav-indicator"
  className="absolute inset-0 rounded-2xl bg-blue-50"
  transition={{
    type: "spring",
    stiffness: 380,
    damping: 30
  }}
/>
```

### 6.5 Expandable More Menu

The More button opens an animated floating glass menu.

Additional menu items:

- Approval
- Master Data
- Reports
- User Management
- System Settings

Requirements:

- Floating glass panel.
- Smooth fade and scale animation.
- Staggered menu item entrance.
- Close when selecting an item.
- Close when clicking outside.

### 6.6 Mobile Safe Area

Support iPhone safe-area insets.

```css
.bottom-navigation {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 50;
}
```

Ensure page content has sufficient bottom padding to prevent overlap.

### 6.7 Responsive Behavior

| Device  | Navigation                                         |
| ------- | -------------------------------------------------- |
| Mobile  | Fixed Bottom Bar                                   |
| Tablet  | Fixed Bottom Bar                                   |
| Desktop | Bottom Bar, centered or full-width based on layout |

Bottom Navigation remains the primary navigation across all screen sizes.

Do not switch to a sidebar on desktop.

## 7. Header Design

- Compact application header.
- Logo and page title.
- Notification icon.
- User profile.
- Optional search.
- Subtle glass effect.

On mobile, prioritize essential information.

## 8. Main Layout

- Single-column mobile layout.
- Responsive grid for tablets.
- Multi-column dashboard for desktop.
- White card surfaces.
- Consistent spacing.
- Fixed bottom navigation.

## 9. Component Design

### Cards

- White background.
- 24px border radius.
- Soft shadow.
- Subtle border.
- 20–24px padding.

### Buttons

- Primary: Blue background.
- Secondary: White with blue border.
- Ghost: Minimal background.
- Danger: White with red border.

### Tabs

- Pill-shaped.
- Blue active state.
- Smooth transitions.

### Status Badge

- Rounded pill.
- Soft background.
- Clear status indicator.

### Tables

- Minimal design.
- Sticky headers where appropriate.
- Responsive horizontal scrolling.
- Mobile card-list alternative for complex tables.

## 10. Typography

Preferred fonts:

- Inter
- Geist Sans
- Noto Sans Thai

Use:

- Bold page headings.
- Semibold card titles.
- Medium body text.
- Muted secondary information.

## 11. Animation System

Use Framer Motion consistently.

| Element                 | Duration |
| ----------------------- | -------: |
| Button interaction      |    150ms |
| Icon interaction        |    180ms |
| Card hover              |    200ms |
| Bottom bar active state |    250ms |
| Floating menu           |    250ms |
| Modal                   |    250ms |
| Page transition         |    200ms |

Respect prefers-reduced-motion.

## 12. Component Architecture

```text
src/
├── app/
├── components/
│   ├── ui/
│   ├── layout/
│   │   ├── app-header.tsx
│   │   ├── bottom-navigation.tsx
│   │   ├── bottom-nav-item.tsx
│   │   └── more-menu.tsx
│   ├── navigation/
│   ├── cards/
│   └── forms/
├── hooks/
│   └── use-navigation.ts
├── lib/
├── styles/
└── types/
```

## 13. Accessibility

- Keyboard-accessible navigation.
- ARIA labels.
- Visible focus indicators.
- Minimum touch target 44x44px.
- Screen reader support.
- Respect reduced motion.
- Maintain sufficient contrast.

## 14. Performance

- Use Server Components by default.
- Bottom Navigation should be a Client Component.
- Avoid unnecessary React re-renders.
- Use CSS transforms for animations.
- Avoid excessive backdrop-filter layers.
- Optimize mobile performance.

## 15. AI Coding Instructions

Before implementing UI:

1. Read design.md.
2. Follow the established design tokens.
3. Bottom Navigation is mandatory.
4. Do not create a left sidebar.
5. Use Framer Motion for navigation interactions.
6. Support mobile, tablet, and desktop.
7. Respect iPhone safe-area insets.
8. Prevent content overlap with Bottom Navigation.
9. Keep components reusable.
10. Maintain consistent design language.

## 16. Final Design Goal

Create a premium responsive enterprise application combining:

- BGE SolarPro-inspired visual design.
- Modern SaaS usability.
- Soft Glass Bottom Navigation.
- Smooth Framer Motion animations.
- Mobile-first architecture.
- Responsive dashboard.

**Core Principle: Bottom Navigation First — Mobile First — Smooth Interaction.**
