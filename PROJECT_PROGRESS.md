# Project Progress

This file tracks meaningful project progress for StockPro / Inventory Management.

## Update Template

- Date: YYYY-MM-DD
- Status: planned | in progress | completed
- Summary: short description of the change
- Files: `path/to/file`
- Notes: important implementation details, follow-ups, or decisions

## Progress Log

### 2026-06-11

- Status: completed
- Summary: Removed all hardcoded "Kazim Traders" branding for open-source release; branding now centralized in `src/config.js` (`COMPANY_NAME = 'My Company'`)
- Files: `src/config.js` (new), `src/App.js`, `src/utils/pdfUtils.js`, `electron.js`, `package.json`, `package-lock.json`, `README.md`, `PROJECT_CONTEXT.md`, `PROJECT_PROGRESS.md`
- Notes: package name → `inventory-management`, productName/shortcutName → `Inventory Management`, appId → `com.inventorymanagement.app`. Window title uses an `APP_TITLE` constant in `electron.js` (main process can't import the ES module config — keep in sync manually). Verified with `npm run build`.

### 2026-06-02

- Status: completed
- Summary: Fixed Daily Sheet to Stock Sheet sync so purchase entries update stock correctly, and sales remain allowed even without existing stock
- Files: `src/context/DataContext.js`
- Notes: Added safer stock impact handling for add, edit, delete, and party deletion flows. Normalized item-name matching and verified with `npm run build`.
