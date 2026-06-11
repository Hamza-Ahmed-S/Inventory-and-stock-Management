# Inventory Management — Trading Management Desktop App

A full-featured **Windows desktop application** for managing a trading business. Built with React and Electron, runs completely offline with no backend or database required.

---

## Features

### Daily Sheet
- Record daily **sale** and **purchase** entries
- Fields: party name, item, rate/kg, quantity, truck number, truck kraya, broker, brokery, expenses, date
- Purchases automatically create or update stock entries
- Sales are always allowed regardless of current stock level
- Draft auto-save so unsaved forms survive app restarts
- Filter by date, party, or type — export filtered view to PDF

### Stock Sheet
- Inventory automatically updated from Daily Sheet purchases
- Tracks **original purchased quantity** (`Total KG`) separately from **live available stock** (`Available KG`)
- Low stock alerts when available stock drops below threshold
- Manual add / edit / delete with sold-quantity preservation on edit
- PDF export

### Party Ledger
- Parties auto-created from Daily Sheet entries — no manual setup
- Per-party stats: total sales, purchases, payments made, and outstanding balance
- Add / edit / delete payments with date and note
- Full transaction history per party
- PDF export for single party or all parties at once

### Payments
- Standalone tab — **completely isolated** from stock, ledger, and daily sheet
- Record **Received** or **Paid** payments with name, amount, note, and date
- Stats: Total Payments, Total Received, Total Paid, Net Balance
- Search by name, filter by type
- PDF export

### Dashboard
- Business overview: today's sales, total stock, total sales, pending payments, profit/loss
- Top 5 parties, recent 5 sales, low stock alerts
- Data **Backup** (export JSON) and **Restore** (import JSON)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6 |
| Routing | HashRouter (Electron `file://` compatible) |
| Styling | Custom CSS + inline styles |
| PDF Export | jsPDF + jspdf-autotable |
| Desktop | Electron 42 |
| Build/Package | electron-builder 24.13.3 |
| Data Storage | localStorage (no backend, no database) |

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- npm (comes with Node.js)

### Install & Run

```bash
# Clone the repository
git clone https://github.com/Hamza-Ahmed-S/Inventory-and-stock-Management.git
cd Inventory-and-stock-Management

# Install dependencies
npm install

# Run in browser (development)
npm start

# Run as desktop app (development)
npm run electron:dev
```

### Build for Windows

> **Note:** Building requires either Windows Developer Mode enabled (`Settings → System → For Developers`) or running the terminal as Administrator. This is needed for electron-builder's code-signing tools.

```bash
npm run electron:build
```

If the build fails with a symbolic link error, the app is still built successfully in `dist\win-unpacked\`. You can zip that folder and distribute it as a portable app:

```powershell
Compress-Archive -Path "dist\win-unpacked\*" -DestinationPath "dist\Inventory-Management-Portable.zip"
```

---

## Running Without Building

Extract `dist\win-unpacked\` (or the portable ZIP) and double-click **Inventory Management.exe**. No installation or Node.js required.

---

## Project Structure

```
inventory-management/
├── electron.js              # Electron main process
├── package.json
├── public/
│   └── index.html
└── src/
    ├── App.js               # Router, sidebar, header
    ├── config.js            # Company branding — change COMPANY_NAME here
    ├── context/
    │   └── DataContext.js   # All app state and business logic
    ├── pages/
    │   ├── Dashboard.jsx
    │   ├── DailySheet.jsx
    │   ├── StockSheet.jsx
    │   ├── PartyLedger.jsx
    │   ├── Payments.jsx
    │   └── Expenses.jsx
    ├── utils/
    │   ├── pdfUtils.js      # All PDF export functions
    │   └── exportUtils.js   # JSON backup/restore
    └── styles/
        └── global.css
```

---

## Data Storage

All data is stored locally in the browser's `localStorage` — nothing is sent to any server. Keys used:

```
trading_dailySheets
trading_stockSheets
trading_partyLedgers
trading_payments
trading_expenses
trading_darkMode
```

Use the **Backup** button on the Dashboard to export your data as a JSON file, and **Restore** to import it on another machine.

---

## Rebranding

All visible branding (web header, PDF headers and footers) comes from a single constant in [src/config.js](src/config.js):

```js
export const COMPANY_NAME = 'My Company';
```

Change that one value to rebrand the app. To rename the product itself (window title, installer, executable name), also update `name` / `productName` in `package.json` and the `APP_TITLE` constant in `electron.js`.

---

## Author

**Hamza Ahmed Siddiqui**
GitHub: [@Hamza-Ahmed-S](https://github.com/Hamza-Ahmed-S)

---

## License

This project is licensed under the **GNU General Public License v3.0**.
See the [LICENSE](LICENSE) file for full terms.

In short: you are free to use, modify, and distribute this software, but any
modified version you distribute must also be released under GPL v3 and include
the source code.
