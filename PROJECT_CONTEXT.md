# StockPro / Inventory Management — Full Project Context

## What This App Is

A **trading management desktop app**. Built in React, packaged as a Windows desktop app using Electron. The app is called "StockPro" internally; all user-visible branding comes from the `COMPANY_NAME` constant in `src/config.js` (default: "My Company") so anyone cloning the repo can rebrand by editing that one file.

The app manages:
- Daily sale and purchase entries
- Stock/inventory tracking
- Party (customer/supplier) ledgers with payment history
- PDF exports for all sections
- Data backup and restore (JSON file)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6 |
| Routing | `HashRouter` (required for Electron `file://` protocol) |
| Styling | Custom CSS (`src/styles/global.css`) + inline styles |
| PDF Export | jsPDF + jspdf-autotable |
| Icons | lucide-react |
| Desktop | Electron 42 |
| Build/Package | electron-builder 24.13.3 |
| Data Storage | `localStorage` (no backend, no database) |
| Platform | Windows 11 |

---

## File Structure

```
StockPro/
├── electron.js              # Electron main process
├── package.json             # Scripts, electron-builder config
├── public/
│   └── favicon.ico
├── build/                   # React production build (generated)
├── dist/                    # Electron packaged output (generated)
│   ├── win-unpacked/        # Portable app folder
│   └── Inventory-Management-Portable.zip  # Ready to share
└── src/
    ├── App.js               # Router, sidebar, header layout
    ├── config.js            # COMPANY_NAME branding constant
    ├── index.js             # React entry point
    ├── context/
    │   └── DataContext.js   # ALL app state and business logic
    ├── pages/
    │   ├── Dashboard.jsx    # Stats, backup/restore
    │   ├── DailySheet.jsx   # Daily sale/purchase entries
    │   ├── StockSheet.jsx   # Inventory records
    │   ├── PartyLedger.jsx  # Customer/supplier accounts
    │   ├── Payments.jsx     # Standalone payments
    │   └── Expenses.jsx     # Expenses tracking
    ├── utils/
    │   ├── pdfUtils.js      # All PDF export functions
    │   └── exportUtils.js   # JSON backup/restore
    └── styles/
        └── global.css       # All CSS classes
```

---

## Pages

### Dashboard (`/`)
- Stats: Today's Sales, Total Stock (KG), Total Sales, Pending Payments, Total Parties, Profit/Loss, Low Stock Items
- Shows: Top 5 parties by sales, Recent 5 sales, Low stock alerts
- Has Data Backup (download JSON) and Restore (upload JSON) buttons
- PDF export available

### Daily Sheet (`/daily-sheet`)
- Add sale or purchase entries
- Fields: Type (sale/purchase), Party Name, Item Name, Rate/KG, Quantity (KG), Truck Number, Truck Kraya, Broker Name, Brokery, Expenses, Date
- **Sales**: subtract from `availableKg` in stock — works even if no stock exists (no blocking check)
- **Purchases**: add to existing stock item OR auto-create a new stock entry if item doesn't exist yet
- Filter by date, party name, type
- Draft saving (localStorage) so unsaved forms are recovered on reload
- PDF export of filtered view

### Stock Sheet (`/stock-sheet`)
- Shows inventory — original purchase records
- Each row shows the **original entered quantity** (`totalKg`) — this never changes when sales happen
- `availableKg` tracks live available stock (decreases with sales, increases with purchases)
- Low stock alert when `availableKg` < `minStockLevel` (default 50,000 KG)
- Can manually add, edit, delete stock entries
- Edit preserves sold quantity: if 10,000 KG was sold and you change total to 80,000 KG, available becomes 70,000 KG
- PDF export

### Party Ledger (`/party-ledger`)
- Parties are auto-created from Daily Sheet entries (no manual party creation)
- Left panel: list of all parties with balance
- Right panel: selected party details
  - Stats: Total Sales, Total Purchases, Total Paid, Balance
  - Payment History: add/edit/delete payments with date and note
  - Transaction History: all sale/purchase entries for this party
- Delete party (removes all their entries and reverses stock impact)
- PDF export: single party or all parties

---

## Core Data Logic (DataContext.js)

### State
```js
dailySheets   // Array of all sale/purchase entries
stockSheets   // Array of stock inventory items
partyLedgers  // Object keyed by party name { partyName: { entries, payments, totals } }
payments      // Standalone payments array
expenses      // Expenses array
darkMode      // boolean
```

### Stock — Two Fields Per Item (CRITICAL)

Every stock item has two quantity fields:

| Field | What it means | Changes when? |
|---|---|---|
| `totalKg` | Original purchased quantity entered | Only when manually editing the stock entry |
| `availableKg` | How much is actually available right now | Decreases on sale, increases on purchase/delete |

- **Stock Sheet table** always shows `totalKg` (the original record, never affected by sales)
- **Dashboard "Total Stock"** shows sum of `availableKg` (goes down with sales)
- **Low stock alerts** compare `availableKg` vs `minStockLevel`

### When a Daily Entry is Added
```
Sale   → updateStockFromSale(itemName, qty)
           → availableKg -= qty  (capped at 0)

Purchase → updateStockFromPurchase(itemName, qty, entry)
           → if item exists: totalKg += qty, availableKg += qty
           → if item does NOT exist: auto-create stock entry with all details
```

### When a Daily Entry is Deleted
```
Sale deleted   → availableKg += qty  (restore stock)
Purchase deleted → availableKg -= qty  (remove the addition)
```

### When a Party is Deleted
All their entries are iterated and each stock impact is reversed.

### When a Stock Entry is Edited
```js
soldKg = stock.totalKg - stock.availableKg  // how much was sold
newAvailableKg = newTotalKg - soldKg         // preserve sold history
```

### Party Ledger Auto-Build
`rebuildAllLedgers(dailySheets)` is called every time daily sheets change. It rebuilds all party ledgers from scratch by iterating all entries, preserving existing payment records.

---

## Stock Logic Design Decisions

**Why two fields?**
The user wanted Stock Sheet to be an **immutable record of purchases** — showing exactly what was entered. But the dashboard needed to show declining stock as sales happen. Solution: keep `totalKg` (permanent record) and `availableKg` (live tracking) as separate fields.

**Why sales are allowed without stock?**
Removed the stock check that previously blocked sales when `availableKg` was 0. Sales should always be recordable regardless of stock.

**Why purchases auto-create stock entries?**
When a purchase is entered in Daily Sheet, the user expects it to show up in Stock Sheet automatically — they shouldn't need to manually add it to both places.

---

## PDF Exports (pdfUtils.js)

All PDFs share a common header and footer via `drawHeader()` and `drawFooter()`.

### Header layout
- Blue background bar (26mm tall)
- **Company name** (`COMPANY_NAME` from `src/config.js`, uppercased) centered, font size 18, bold, white
- Page title centered below in smaller text
- Date/subtitle on the right in the purple accent block
- Blue accent line at bottom of header

### Footer
- Page number on the left
- Company name (`COMPANY_NAME`, uppercased) on the right
- Timestamp in center

### Exports available
- `exportDashboardPDF()` — dashboard stats + stock + party summary
- `exportDailySheetPDF()` — filtered daily entries
- `exportStockSheetPDF()` — all stock items
- `exportPartyLedgerPDF(ledgers, selectedParty)` — single party or all parties

---

## Electron Setup

### electron.js (main process)
```js
const isDev = !app.isPackaged;
// Dev: loads http://localhost:3000
// Prod: loads build/index.html via file:// protocol
```

### package.json scripts
```json
"electron:dev"   → concurrently runs React dev server + Electron
"electron:build" → npm run build + electron-builder --win
```

### Why HashRouter?
Electron loads files via `file://` protocol. `BrowserRouter` uses real URL paths which don't work with `file://`. `HashRouter` uses `#/` style URLs which work correctly.

---

## Building and Distribution

### Known Issue — NSIS Installer Fails
electron-builder tries to download `winCodeSign` (a code-signing tool) which contains macOS symlinks. Windows blocks symlink creation without Developer Mode or Administrator privileges. This error appears:
```
ERROR: Cannot create symbolic link : A required privilege is not held by the client.
```

### Workaround — Portable ZIP
The app **does build successfully** to `dist\win-unpacked\`. We zip that folder:
```
dist\Inventory-Management-Portable.zip  (174 MB)
```

### How friend installs it
1. Download `Inventory-Management-Portable.zip`
2. Right-click → Extract All
3. Open extracted folder → double-click `Inventory Management.exe`
4. No installation needed, no Node.js required

### To get a proper .exe installer
Run terminal as Administrator OR enable Windows Developer Mode (Settings → System → For Developers), then run:
```
npm run electron:build
```

---

## App Header Layout

```
[ ☰ ]  Monday, June 02, 2026        MY COMPANY        [ 🌙 ]
 ^left                               ^absolute center      ^right
```

The company name uses `position: absolute; left: 50%; transform: translateX(-50%)` so it stays centered regardless of sidebar state.

---

## Data Persistence

All data is stored in `localStorage` under these keys:
```
trading_dailySheets
trading_stockSheets
trading_partyLedgers
trading_payments
trading_expenses
trading_darkMode
```

Backup/Restore: Dashboard has buttons to export all data as a `.json` file and restore from it.

---

## Change Tracking Workflow

- Maintain a root-level file named `PROJECT_PROGRESS.md`
- Record every meaningful project change there with the date, summary, files touched, and current status
- Update `PROJECT_PROGRESS.md` whenever a feature, fix, refactor, packaging change, or important project decision is made

---

## CSS Classes (global.css)

Key classes used throughout:
- `.container` — max-width centered wrapper
- `.card` — white/dark rounded card with shadow
- `.stat-box`, `.stat-box.green`, `.stat-box.red`, `.stat-box.purple`, `.stat-box.orange` — colored stat cards
- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-small` — buttons
- `.input-field` — styled inputs
- `.input-group` — label + input wrapper
- `.form-grid` — 2-column form layout
- `.form-section` — form container with background
- `.table-wrapper` — horizontally scrollable table container
- `.badge`, `.badge-sale`, `.badge-purchase`, `.badge-success`, `.badge-warning` — status badges
- `.alert`, `.alert-warning`, `.alert-info` — alert banners
- `.sidebar`, `.sidebar-item`, `.sidebar-item.active` — sidebar nav
- `.header` — top header bar
- `.grid.grid-2`, `.grid.grid-3`, `.grid.grid-4` — responsive grid layouts
- `.page-title` — large page heading
- `.empty-state`, `.empty-state-icon`, `.empty-state-text` — empty state display
- `.dark-mode` — applied to `body` when dark mode is on

---

## Things NOT to Change (Design Decisions)

1. **Do not change `totalKg` display in Stock Sheet table** — it must always show the original purchase quantity, never the current available quantity
2. **Do not add back the stock check in DailySheet** — sales must be allowed even when `availableKg` is 0
3. **Do not switch back to BrowserRouter** — it breaks Electron file:// loading
4. **`"homepage": "./"` in package.json** — required for React build to use relative paths in Electron
5. **`"extends": null` in build config** — prevents electron-builder from using the react-cra preset which looks for electron.js in the wrong place
### Additional Rule

- Always keep `PROJECT_PROGRESS.md` updated as the running log of completed work, in-progress changes, fixes, and important project decisions
