# CLAUDE.md — Money Manager

This file documents the codebase for AI assistants working in this repository.

---

## Project Overview

**Money Manager** is a client-side personal finance web application built with vanilla JavaScript, HTML, and CSS. It requires no build step, no dependencies, and no server — open `index.html` directly in a browser to run it.

Core features:
- Track income and expense transactions with categories and dates
- Dashboard showing running balance, total income, and total expenses
- Filter transaction history by type (all / income / expenses)
- Monthly budget tracker with a color-coded progress bar
- Data persistence via `localStorage` (survives page refreshes)
- XSS protection on all user-supplied text

---

## Repository Structure

```
/
├── index.html        # App shell: HTML structure and DOM element definitions
├── app.js            # All application logic (state, events, rendering, storage)
├── style.css         # All styles (layout, components, responsive breakpoints)
└── dashboard_baby    # Empty placeholder file — ignore
```

There are no subdirectories, build outputs, test files, or configuration files.

---

## Architecture

### Single-file, no-framework design

The entire application lives in three files with a clear separation of concerns:

| File         | Responsibility                                              |
|--------------|-------------------------------------------------------------|
| `index.html` | Static DOM skeleton; defines element IDs referenced by JS  |
| `app.js`     | State management, event handling, rendering, storage I/O   |
| `style.css`  | Visual presentation; zero logic                            |

`app.js` is loaded at the bottom of `<body>` and runs `init()` immediately on parse. There is no module system, bundler, or transpiler.

### State

All mutable state lives as module-level `let` variables in `app.js`:

| Variable        | Type      | Description                                      |
|-----------------|-----------|--------------------------------------------------|
| `transactions`  | `Array`   | All transaction objects, newest-first            |
| `currentType`   | `string`  | Active form mode: `'income'` or `'expense'`      |
| `currentFilter` | `string`  | Active list filter: `'all'`, `'income'`, or `'expense'` |
| `monthlyBudget` | `number`  | User-set monthly spending limit (`0` = unset)    |

### Transaction data model

Each transaction is a plain object:

```js
{
  id: 1738935478123,      // Date.now() — millisecond timestamp used as unique ID
  type: 'income',         // 'income' | 'expense'
  description: 'string',  // User-supplied text (HTML-escaped on render)
  amount: 42.50,          // Positive float; sign is derived from type
  category: 'salary',     // Value from CATEGORIES constant (see below)
  date: '2026-02-23'      // ISO date string (YYYY-MM-DD)
}
```

### localStorage schema

Two keys are written by `saveToStorage()` and read by `loadFromStorage()`:

| Key               | Value                           |
|-------------------|---------------------------------|
| `mm_transactions` | JSON-serialized `transactions`  |
| `mm_budget`       | JSON-serialized `monthlyBudget` |

---

## Key Functions (`app.js`)

| Function                  | Lines    | Purpose                                                   |
|---------------------------|----------|-----------------------------------------------------------|
| `init()`                  | 54–62    | Bootstrap: load storage → set defaults → bind events → render |
| `setupEventListeners()`   | 65–92    | Attaches all click/submit handlers                        |
| `handleAddTransaction(e)` | 120–150  | Validates form, creates transaction object, re-renders    |
| `deleteTransaction(id)`   | 153–159  | Removes by ID, re-renders                                 |
| `renderTransactions()`    | 168–210  | Rebuilds transaction list HTML from filtered state        |
| `updateDashboard()`       | 220–234  | Recalculates and writes balance/income/expense totals     |
| `updateBudgetDisplay()`   | 253–296  | Computes current-month expenses, updates bar + text       |
| `saveToStorage()`         | 299–302  | Persists state to localStorage                            |
| `loadFromStorage()`       | 304–313  | Restores state from localStorage on startup               |
| `escapeHtml(text)`        | 213–217  | XSS mitigation — always use for user-supplied strings     |
| `formatCurrency(amount)`  | 237–240  | Returns `$X.XX` string; handles negatives with leading `-`|
| `updateCategoryOptions()` | 101–106  | Repopulates `<select>` when income/expense type changes   |

---

## Categories

Defined in the top-level `CATEGORIES` constant (`app.js:6–25`). Two groups:

**Income** (`CATEGORIES.income`): `salary`, `freelance`, `investment`, `gift`, `other-income`

**Expense** (`CATEGORIES.expense`): `food`, `transport`, `housing`, `utilities`, `entertainment`, `shopping`, `health`, `education`, `other-expense`

To add a new category, append an object `{ value, label, icon }` to the appropriate array. The `value` is stored in `localStorage`; changing an existing `value` will break deserialization of stored data.

---

## CSS Conventions

- **Color palette** (defined by class, not CSS variables):
  - Income green: `#27ae60`
  - Expense red: `#e74c3c`
  - Primary dark: `#16213e`
  - Accent blue: `#3498db`
  - Background: `#f0f2f5`
- **Layout**: Single column, `max-width: 600px`, centered with `margin: 0 auto`
- **Responsive breakpoint**: `@media (max-width: 480px)` — dashboard switches from 3-column grid to single column
- **Component pattern**: Each UI section has a wrapping class (`.form-section`, `.budget-section`, etc.) that applies `background: white`, `border-radius: 12px`, and `box-shadow`

---

## HTML Conventions

- Every element that JS reads or writes has a unique `id` (e.g., `id="balance"`, `id="transaction-list"`)
- DOM references are captured once at module level (lines 34–51 in `app.js`) and reused — do not move IDs without updating those references
- The `<select id="category">` is intentionally empty in HTML; `updateCategoryOptions()` populates it dynamically

---

## Development Workflow

### Running the app

```bash
# No build required — open directly in a browser
open index.html          # macOS
xdg-open index.html      # Linux
start index.html         # Windows
```

Or serve with any static file server if needed (e.g., `python3 -m http.server`).

### Making changes

1. Edit `index.html`, `app.js`, or `style.css` directly
2. Hard-refresh the browser (`Ctrl+Shift+R` / `Cmd+Shift+R`) to pick up changes
3. Use browser DevTools → Application → Local Storage to inspect/clear stored data during testing

### There are no tests, linters, or build steps to run.

---

## Security Notes

- **XSS**: All user-supplied text (`description`) is passed through `escapeHtml()` before being inserted into innerHTML. Never bypass this for untrusted input.
- **No server**: No authentication, API keys, or network requests exist. All data is local to the user's browser.
- **No input sanitization beyond length**: There is no max length enforced on the description field. If adding server-side storage in future, validate and sanitize server-side.

---

## Patterns to Follow When Modifying

- **After any state mutation**, call the relevant render/update functions: `renderTransactions()`, `updateDashboard()`, `updateBudgetDisplay()`, `saveToStorage()`
- **New DOM elements** referenced in JS: add the `id` to `index.html` and capture the reference in the DOM elements block (`app.js:34–51`)
- **New categories**: add to `CATEGORIES` in `app.js`. Use `kebab-case` for the `value` property
- **Currency display**: always use `formatCurrency()`, never format inline
- **HTML in JS**: always escape user content with `escapeHtml()`; static strings can be inlined safely

---

## Known Limitations

- No multi-currency support; amounts are treated as USD
- `id` generation uses `Date.now()` — duplicate IDs possible if two transactions are added within the same millisecond (rare in practice)
- Budget tracking is month-scoped but uses the client's local clock with no timezone awareness
- No data export or import functionality
- All data is lost if the user clears browser storage
