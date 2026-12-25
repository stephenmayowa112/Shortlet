# 🎨 Glassmorphism Design System

## Overview

Shortlet Connect now features a modern 3D glassmorphism design system that creates depth, elegance, and visual hierarchy throughout the application.

---

## Design Philosophy

**Glassmorphism** combines:
- ✨ Transparency & blur effects
- 🌟 Subtle borders & shadows
- 💎 3D depth & elevation
- 🎭 Light refractions
- 🔮 Smooth animations

---

## Available Components

### 1. Glass Cards

#### Basic Glass Card
```tsx
import { GlassCard } from "@/components/ui/GlassCard";

<GlassCard>
  <h2>Your Content</h2>
</GlassCard>
```

#### Variants
```tsx
// Default light glass
<GlassCard variant="default">...</GlassCard>

// Dark glass (for light backgrounds)
<GlassCard variant="dark">...</GlassCard>

// Gold premium glass
<GlassCard variant="gold">...</GlassCard>

// 3D elevated card
<GlassCard variant="3d">...</GlassCard>

// Dashboard stat card
<GlassCard variant="stat">...</GlassCard>

// Listing card
<GlassCard variant="listing">...</GlassCard>

// Dashboard widget
<GlassCard variant="widget">...</GlassCard>
```

#### Effects
```tsx
// Add glow effect
<GlassCard glow>...</GlassCard>

// Add floating animation
<GlassCard float>...</GlassCard>

// Clickable
<GlassCard onClick={() => console.log('clicked')}>...</GlassCard>
```

---

### 2. Glass Buttons

```tsx
import { GlassButton } from "@/components/ui/GlassCard";

// Default glass button
<GlassButton onClick={handleClick}>
  Click Me
</GlassButton>

// Primary (Gold) button
<GlassButton variant="primary" onClick={handleSubmit}>
  Submit
</GlassButton>

// Disabled state
<GlassButton disabled>
  Disabled
</GlassButton>
```

---

### 3. Glass Inputs

```tsx
import { GlassInput } from "@/components/ui/GlassCard";

<GlassInput
  type="text"
  placeholder="Enter your email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

---

### 4. Glass Badges

```tsx
import { GlassBadge } from "@/components/ui/GlassCard";
import { Star } from "lucide-react";

<GlassBadge icon={<Star className="w-4 h-4" />}>
  Featured
</GlassBadge>
```

---

### 5. Glass Navigation

```tsx
import { GlassNav } from "@/components/ui/GlassCard";

<GlassNav>
  <div className="container mx-auto flex items-center justify-between py-4">
    {/* Nav content */}
  </div>
</GlassNav>
```

---

### 6. Glass Modal

```tsx
import { GlassModal } from "@/components/ui/GlassCard";

<GlassModal isOpen={isOpen} onClose={() => setIsOpen(false)}>
  <div className="p-6">
    <h2>Modal Title</h2>
    <p>Modal content...</p>
  </div>
</GlassModal>
```

---

### 7. Glass Search Bar

```tsx
import { GlassSearchBar } from "@/components/ui/GlassCard";

<GlassSearchBar>
  <input type="text" placeholder="Search listings..." />
  <button>Search</button>
</GlassSearchBar>
```

---

## CSS Classes

If you prefer using CSS classes directly:

### Cards
- `.glass-card` - Basic light glass
- `.glass-card-dark` - Dark glass
- `.glass-card-gold` - Gold premium glass
- `.glass-card-3d` - 3D elevated card
- `.glass-stat-card` - Dashboard stat card
- `.glass-listing-card` - Listing card
- `.glass-dashboard-widget` - Dashboard widget

### Interactive Elements
- `.glass-button` - Glass button
- `.glass-button-primary` - Primary gold button
- `.glass-input` - Glass input field
- `.glass-badge` - Glass badge

### Layout
- `.glass-nav` - Glass navigation bar
- `.glass-sidebar` - Glass sidebar
- `.glass-modal` - Glass modal
- `.glass-modal-backdrop` - Modal backdrop
- `.glass-search-bar` - Search bar

### Effects
- `.glass-glow` - Add glow effect
- `.glass-float` - Add floating animation
- `.glass-shimmer` - Add shimmer effect
- `.glass-hero-overlay` - Hero section overlay

### Utility
- `.blur-sm` - Small blur
- `.blur-md` - Medium blur
- `.blur-lg` - Large blur
- `.blur-xl` - Extra large blur
- `.blur-2xl` - 2X large blur

---

## Usage Examples

### Homepage Hero Section

```tsx
<section className="relative min-h-screen">
  {/* Background */}
  <div className="absolute inset-0">
    <Image src="/hero-bg.jpg" fill className="object-cover" />
    <div className="glass-hero-overlay absolute inset-0" />
  </div>

  {/* Content */}
  <div className="relative z-10 container mx-auto px-4 py-20">
    <GlassCard variant="3d" className="max-w-2xl mx-auto p-8">
      <h1 className="text-5xl font-bold text-white mb-4">
        Luxury Shortlets in Lagos
      </h1>
      <p className="text-white/80 mb-6">
        Premium apartments, executive cars, and private yachts
      </p>
      <GlassSearchBar>
        <input type="text" placeholder="Where do you want to stay?" />
        <GlassButton variant="primary">Search</GlassButton>
      </GlassSearchBar>
    </GlassCard>
  </div>
</section>
```

### Dashboard Stats

```tsx
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  <GlassCard variant="stat" glow>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-white/60">Total Bookings</p>
        <h3 className="text-3xl font-bold text-white mt-2">247</h3>
      </div>
      <div className="p-3 glass-badge">
        <Calendar className="w-6 h-6 text-gold" />
      </div>
    </div>
  </GlassCard>

  <GlassCard variant="stat" glow>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-white/60">Revenue</p>
        <h3 className="text-3xl font-bold text-white mt-2">₦12.5M</h3>
      </div>
      <div className="p-3 glass-badge">
        <DollarSign className="w-6 h-6 text-gold" />
      </div>
    </div>
  </GlassCard>

  <GlassCard variant="stat" glow>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-white/60">Active Listings</p>
        <h3 className="text-3xl font-bold text-white mt-2">18</h3>
      </div>
      <div className="p-3 glass-badge">
        <Home className="w-6 h-6 text-gold" />
      </div>
    </div>
  </GlassCard>
</div>
```

### Listing Cards

```tsx
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  {listings.map((listing) => (
    <GlassCard key={listing.id} variant="listing" className="overflow-hidden">
      <div className="relative h-48">
        <Image
          src={listing.image}
          fill
          className="object-cover"
          alt={listing.title}
        />
        <GlassBadge className="absolute top-4 right-4">
          <Star className="w-4 h-4" />
          {listing.rating}
        </GlassBadge>
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold text-white mb-2">{listing.title}</h3>
        <p className="text-white/60 mb-4">{listing.location}</p>
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-gold">
            ₦{listing.price.toLocaleString()}/night
          </span>
          <GlassButton variant="primary">Book Now</GlassButton>
        </div>
      </div>
    </GlassCard>
  ))}
</div>
```

### Dashboard Navigation

```tsx
<GlassNav className="fixed top-0 left-0 right-0 z-50">
  <div className="container mx-auto px-4">
    <div className="flex items-center justify-between py-4">
      <div className="flex items-center gap-8">
        <Logo />
        <div className="hidden md:flex items-center gap-4">
          <GlassButton>Dashboard</GlassButton>
          <GlassButton>Bookings</GlassButton>
          <GlassButton>Listings</GlassButton>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <GlassBadge>
          <Bell className="w-4 h-4" />
          3
        </GlassBadge>
        <Avatar />
      </div>
    </div>
  </div>
</GlassNav>
```

---

## Color Palette

The glassmorphism system works with these colors:

**Primary:**
- Gold: `#9A6B32` (rgba(154, 107, 50, ...))
- Dark: `#111318` (rgba(17, 19, 24, ...))
- White: `#FFFFFF` (rgba(255, 255, 255, ...))

**Glass Opacity Levels:**
- Light: 0.08 - 0.15
- Medium: 0.15 - 0.25
- Strong: 0.25 - 0.4

---

## Best Practices

### ✅ DO:
- Use glassmorphism on colored or image backgrounds
- Combine with subtle shadows for depth
- Use blur effects (8px - 24px range)
- Add hover states for interactive elements
- Maintain sufficient contrast for readability

### ❌ DON'T:
- Use glassmorphism on plain white backgrounds
- Over-blur (> 40px makes text unreadable)
- Use too many glass layers (max 3 levels deep)
- Forget about performance (blur is expensive)
- Ignore accessibility (ensure text contrast)

---

## Performance Tips

1. **Limit Blur Layers:** Use `will-change: transform` on animated glass elements
2. **Reduce on Mobile:** Consider simpler styles for mobile devices
3. **Use CSS Variables:** For dynamic theming
4. **Optimize Images:** Compress background images
5. **Lazy Load:** Load glass components as needed

---

## Browser Support

Glassmorphism uses `backdrop-filter` which is supported in:
- ✅ Chrome/Edge 76+
- ✅ Safari 9+
- ✅ Firefox 103+
- ⚠️ Fallback gracefully for older browsers

---

## Customization

To customize the glass effects, edit `styles/glassmorphism.css`:

```css
/* Adjust blur amount */
.glass-card {
  backdrop-filter: blur(10px); /* Change this value */
}

/* Adjust transparency */
.glass-card {
  background: rgba(255, 255, 255, 0.1); /* Adjust alpha */
}

/* Change border color */
.glass-card {
  border: 1px solid rgba(154, 107, 50, 0.3); /* Your color */
}
```

---

## Resources

- [Glassmorphism CSS Generator](https://glassmorphism.com/)
- [Backdrop Filter MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter)
- [Design Inspiration](https://dribbble.com/tags/glassmorphism)

---

**Created for Shortlet Connect**  
Elevating luxury rentals with modern design ✨
