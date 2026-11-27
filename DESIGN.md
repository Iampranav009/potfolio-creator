# Portfolio Link design

Portfolio Link gives creators a mobile-first page for their work and social links. The editor keeps controls and a live phone preview side by side on desktop. The published page uses a centered, phone-width layout.

## Visual system

Use Manrope for navigation, form controls, and default profile text. Offer Instrument Serif as the editorial option for display names and body text. Use clear type hierarchy, comfortable spacing, and a visible focus outline.

| Role | Color |
| --- | --- |
| App background | `#f5f5f8` |
| Surface | `#ffffff` |
| Primary text | `#201f29` |
| Secondary text | `#5e5b6e` |
| Border | `#dfdde8` |
| Primary action | `#3b2b65` |
| Accent | `#e4dcff` |

Use Lucide for interface icons and recognizable SVG logos for social platforms. Give icon-only buttons accessible names. Creator link icons can use brand colors or inherit the page theme.

## Creator editor

- **Content** manages link titles, destinations, visibility, order, icons, and the featured call to action.
- **Header** manages the avatar, banner, display name, name font, bio, social links, and compact or hero layout.
- **Design** offers Linen, Dusk, and Mint themes, plus Apricot, Lilac, Tide, and Midnight gradients. Creators can change colors, button shape, and body font.
- **Enhance** previews suggestions for a featured link, text contrast, or bio length before applying them.

On desktop, the settings and preview panes scroll independently. The preview uses a phone frame with its own scrollable screen. On mobile, the **Edit / Preview** switch shows one pane at a time. Keep the save status, **Publish**, and **Copy link** easy to find.

## Published profile

The Portfolio Link mark sits at the top left and the profile share menu at the top right. The creator header, socials, and links follow. The featured link has stronger visual emphasis, and each link has its own share button. Use a subtle entrance animation and hover fade, and respect reduced-motion preferences.

The sharing dialog shows the selected URL, a copy action, icon-only sharing destinations, and device sharing when available. The profile dialog can also show the creator’s social accounts. Keep keyboard dismissal and focus return available.

The footer links to **Cookie preferences**, **Report page**, **Privacy**, **Explore**, **About this account**, and **More from Portfolio**.

## Implementation references

- [Global styles and responsive layout](app/globals.css)
- [Profile themes, fonts, and appearance](lib/profile.ts)
- [Creator editor](ui/Editor.svelte) and [phone preview](ui/Preview.svelte)
- [Public profile](app/u/%5Bhandle%5D/page.tsx) and [share dialog](app/u/%5Bhandle%5D/ShareMenu.tsx)
