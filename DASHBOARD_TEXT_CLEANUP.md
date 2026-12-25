# Dashboard Text Cleanup - Quick Reference

## Key Changes Needed

### CustomerBookingsView.tsx
- **OTP Login Screen** - Remove "Enter email or phone" heading, keep just form
- **Empty States** - Remove explanatory text, keep just icon + "No saved listings"
- **Booking Cards** - Remove descriptive text, show only: status, dates, amount, action buttons
- **Review Forms** - Simplify labels, remove instructions

### PartnerPortal.tsx  
- **Dashboard Stats** - Remove descriptive labels, keep just numbers + 1-word label
- **Listing Cards** - Show only: photo, title, status, price, action
- **Earnings** - Just numbers and dates, no "Total earnings this month:" etc.
- **Instructions** - Remove all step-by-step guides

### AdminPortal.tsx
- **Approval Queue** - Remove descriptions, show only: partner name, status, approve/reject buttons
- **Stats Dashboard** - Just numbers, no context paragraphs
- **Process Guides** - Remove entirely

### SuperAdminPortal.tsx
- **Config Sections** - Remove explanatory text above each setting
- **User Management** - Table with minimal columns
- **Feature Catalogue** - Compact list, no descriptions unless critical

## Pattern Replacements

### Remove These Patterns:
```tsx
// Long headings
<h2>Welcome to your dashboard. Here you can...</h2>
// Replace with:
<h2>Dashboard</h2>

// Verbose empty states
<p>You don't have any bookings yet. When you make a booking...</p>
// Replace with:
<p>No bookings</p>

// Long button labels
<button>Click here to view more details about this listing</button>
// Replace with:
<button>Details</button>

// Helper text
<p className="text-sm text-stone-600">This section shows all your...</p>
// Remove entirely

// Redundant labels
<div>
  <span>Total Amount Payable:</span>
  <span>₦1,030,000</span>
</div>
// Replace with:
<div>
  <span className="text-xs">Total</span>
  <span>₦1,030,000</span>
</div>
```

## Implementation Strategy

Since files are large (50-70KB), use targeted replacements:
1. Remove all paragraph tags with >20 words
2. Shorten headings to 1-3 words
3. Button labels: max 2 words
4. Remove helper/instructional text
5. Empty states: icon + 2 words max

## Verification

After cleanup, each dashboard should:
- Have 50-70% less text
- Feel "breathable" with more whitespace
- Be scannable in 3-5 seconds
- Maintain all functionality
- Keep glassmorphism styling
