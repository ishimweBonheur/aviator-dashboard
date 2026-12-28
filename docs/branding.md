# AviCore Operations Platform

Edit product copy in [brand.config.ts](../src/config/brand.config.ts) and theme colors in [index.css](../src/index.css). Keep the static title, metadata and icons in sync when changing the brand. The existing storage keys and API names remain unchanged.

## React components

```tsx
import BrandLogo from '@/components/branding/BrandLogo'
import BrandIcon from '@/components/branding/BrandIcon'
import BrandWordmark from '@/components/branding/BrandWordmark'

<BrandLogo />
<BrandLogo variant="white" size={178} />
<BrandLogo subtitle={false} tagline className="mx-auto" />
<BrandIcon variant="white" size={32} alt="" />
<BrandWordmark className="text-base" />
```

- BrandLogo defaults to a 184px wide lockup with the Operations Platform subtitle. Choose auto, light, dark, white (red surfaces), or icon. Auto follows the document theme including system preference. The icon variant uses the automatic 36px mark. Use BrandIcon for an explicit icon color.
- Size sets width in CSS pixels. Height follows the artwork. Use alt for a custom accessible name and an empty string inside an already labeled control. The tagline is optional. Icon-only mode omits both text lines.
- BrandWordmark renders the name in Montserrat ExtraBold and inherits the surrounding color. All three components accept className.

## Artwork

[Vector assets](../src/assets/branding) contain logo-light.svg, logo-dark.svg, logo-white.svg, logo-icon.svg, logo-icon-white.svg and logo-monochrome.svg. The mark was redrawn from the supplied board. The full logos include outlined Montserrat lettering so they work independently of installed fonts.

[Browser assets](../public) include favicon.svg, favicon.ico (16, 32 and 48px), favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png (180px), icon-192x192.png and icon-512x512.png.

## Browser previews

The [branding test](../tests/branding.spec.ts) and [authentication tests](../tests/auth.spec.ts) capture these views using local test fixtures.

- [Expanded dashboard in light mode](screenshots/dashboard-light.png)
- [Expanded dashboard in dark mode](screenshots/dashboard-dark.png)
- [Collapsed sidebar](screenshots/dashboard-collapsed.png)
- [Light login](screenshots/login-light.png) and [dark login](screenshots/login-dark.png)
- [Light account dialog](screenshots/signup-light.png) and [dark account dialog](screenshots/signup-dark.png)

## Integration files

The frontend entry point is index.html. Under src, integration touches components/layout/{Sidebar,Header,UserDropdown}.tsx, components/auth/{AuthBranding,AuthHeader,AuthFooter,SessionExpiryDialog}.tsx, pages/auth/LoginPage.tsx, pages/errors/{ForbiddenPage,UnauthorizedPage}.tsx and providers/AuthProvider.tsx.
