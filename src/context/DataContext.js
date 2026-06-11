import React, { createContext, useState, useEffect, useCallback } from 'react';
import { exportDataAsJSON, importDataFromJSON } from '../utils/exportUtils';

export const DataContext = createContext();

export const DataProvider = ({ children }) => {
  const [dailySheets, setDailySheets] = useState([]);
  const [stockSheets, setStockSheets] = useState([]);
  const [partyLedgers, setPartyLedgers] = useState({});
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [darkMode, setDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const normalizeItemName = useCallback((itemName) => (itemName || '').trim().toLowerCase(), []);

  // Load from localStorage - ONLY ONCE on mount
  useEffect(() => {
    const loadData = () => {
      try {
        const savedDaily = localStorage.getItem('trading_dailySheets');
        const savedStock = localStorage.getItem('trading_stockSheets');
        const savedLedgers = localStorage.getItem('trading_partyLedgers');
        const savedPayments = localStorage.getItem('trading_payments');
        const savedExpenses = localStorage.getItem('trading_expenses');
        const savedDark = localStorage.getItem('trading_darkMode');

        if (savedDaily) setDailySheets(JSON.parse(savedDaily));
        if (savedStock) setStockSheets(JSON.parse(savedStock));
        if (savedLedgers) setPartyLedgers(JSON.parse(savedLedgers));
        if (savedPayments) setPayments(JSON.parse(savedPayments));
        if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
        if (savedDark) setDarkMode(JSON.parse(savedDark));

        console.log('Data loaded from localStorage');
      } catch (error) {
        console.error('Error loading data:', error);
      }
      setIsLoading(false);
    };

    loadData();
  }, []);

  // Save daily sheets to localStorage
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('trading_dailySheets', JSON.stringify(dailySheets));
      console.log('Daily sheets saved');
    }
  }, [dailySheets, isLoading]);

  // Save stock sheets
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('trading_stockSheets', JSON.stringify(stockSheets));
      console.log('Stock sheets saved');
    }
  }, [stockSheets, isLoading]);

  // Save party ledgers
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('trading_partyLedgers', JSON.stringify(partyLedgers));
      console.log('Party ledgers saved');
    }
  }, [partyLedgers, isLoading]);

  // Save payments
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('trading_payments', JSON.stringify(payments));
      console.log('Payments saved');
    }
  }, [payments, isLoading]);

  // Save expenses
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('trading_expenses', JSON.stringify(expenses));
    }
  }, [expenses, isLoading]);

  // Save dark mode
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('trading_darkMode', JSON.stringify(darkMode));
    }
  }, [darkMode, isLoading]);

  // ============ PARTY LEDGER FUNCTIONS ============

  const recalcLedger = (ledger) => {
    const totalSale = ledger.entries
      .filter(e => e.type === 'sale')
      .reduce((sum, e) => sum + e.total, 0);
    const totalPurchase = ledger.entries
      .filter(e => e.type === 'purchase')
      .reduce((sum, e) => sum + e.total, 0);
    const payments = ledger.payments || [];
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const partyType = ledger.entries.length > 0 ? ledger.entries[ledger.entries.length - 1].type : 'sale';
    const balance = partyType === 'sale'
      ? totalSale - totalPaid
      : totalPurchase - totalPaid;
    return { ...ledger, payments, totalSale, totalPurchase, totalPaid, balance };
  };

  const rebuildAllLedgers = useCallback((sheets) => {
    const ledgers = {};
    sheets.forEach(entry => {
      const { partyName } = entry;
      if (!ledgers[partyName]) {
        ledgers[partyName] = {
          partyName,
          entries: [],
          payments: [],
          totalSale: 0,
          totalPurchase: 0,
          totalPaid: 0,
          balance: 0
        };
      }
      ledgers[partyName].entries.push({
        id: entry.id,
        type: entry.type,
        itemName: entry.itemName,
        quantity: entry.totalKg,
        rate: entry.itemRate,
        total: entry.totalAmount,
        date: entry.date,
        truckDetails: entry.truckDetails
      });
    });
    setPartyLedgers(prev => {
      Object.keys(ledgers).forEach(name => {
        // Migrate old totalPaid number to payments array if needed
        const prevPayments = prev[name]?.payments ||
          (prev[name]?.totalPaid > 0
            ? [{ id: Date.now(), amount: prev[name].totalPaid, date: new Date().toISOString().split('T')[0], note: 'Migrated' }]
            : []);
        ledgers[name].payments = prevPayments;
        ledgers[name] = recalcLedger(ledgers[name]);
      });
      Object.keys(prev).forEach(name => {
        if (!ledgers[name] && (prev[name].payments?.length > 0 || prev[name].totalPaid > 0)) {
          ledgers[name] = { ...prev[name], entries: [], totalSale: 0, totalPurchase: 0 };
          ledgers[name] = recalcLedger(ledgers[name]);
        }
      });
      return ledgers;
    });
  }, []);

  // ============ DAILY SHEET FUNCTIONS ============
  // ============ STOCK SHEET FUNCTIONS ============
  const addStock = useCallback((stock) => {
    const totalKg = parseInt(stock.quantity || 0);
    const truckKraya = parseInt(stock.truckKraya || 0);
    const brokery = parseInt(stock.brokery || 0);
    const expenses = parseInt(stock.expenses || 0);

    const newStock = {
      ...stock,
      id: Date.now(),
      totalKg: totalKg,
      availableKg: totalKg,
      totalAmount: (parseInt(stock.itemRate || 0) * totalKg) + truckKraya + brokery + expenses
    };
    setStockSheets(prev => [...prev, newStock]);
  }, []);

  const updateStock = useCallback((id, updatedStock) => {
    const totalKg = parseInt(updatedStock.quantity || 0);
    const truckKraya = parseInt(updatedStock.truckKraya || 0);
    const brokery = parseInt(updatedStock.brokery || 0);
    const expenses = parseInt(updatedStock.expenses || 0);

    setStockSheets(prev => prev.map(stock => {
      if (stock.id !== id) return stock;
      const soldKg = stock.totalKg - stock.availableKg;
      return {
        ...updatedStock,
        totalKg,
        availableKg: Math.max(0, totalKg - soldKg),
        totalAmount: (parseInt(updatedStock.itemRate || 0) * totalKg) + truckKraya + brokery + expenses
      };
    }));
  }, []);

  const deleteStock = useCallback((id) => {
    setStockSheets(prev => prev.filter(s => s.id !== id));
  }, []);

  const getAvailableStock = useCallback((itemName) => {
    const normalizedItemName = normalizeItemName(itemName);
    const stock = stockSheets.find(s => normalizeItemName(s.itemName) === normalizedItemName);
    return stock ? stock.availableKg : 0;
  }, [normalizeItemName, stockSheets]);

  // ============ STOCK AUTO-UPDATE FUNCTIONS ============
  const updateStockFromSale = useCallback((itemName, quantityKgSold) => {
    const normalizedItemName = normalizeItemName(itemName);
    setStockSheets(prev => prev.map(stock =>
      normalizeItemName(stock.itemName) === normalizedItemName
        ? { ...stock, availableKg: Math.max(0, stock.availableKg - quantityKgSold) }
        : stock
    ));
  }, [normalizeItemName]);

  const updateStockFromPurchase = useCallback((itemName, quantityKgAdded, entry) => {
    const normalizedItemName = normalizeItemName(itemName);
    setStockSheets(prev => {
      const exists = prev.some(stock => normalizeItemName(stock.itemName) === normalizedItemName);
      const purchaseAmount = parseInt(entry?.totalAmount || 0);

      if (exists) {
        return prev.map(stock =>
          normalizeItemName(stock.itemName) === normalizedItemName
            ? {
                ...stock,
                totalKg: stock.totalKg + quantityKgAdded,
                availableKg: stock.availableKg + quantityKgAdded,
                totalAmount: (stock.totalAmount || 0) + purchaseAmount
              }
            : stock
        );
      }
      // Auto-create stock entry from purchase
      const truckKraya = parseInt(entry?.truckKraya || 0);
      const brokery = parseInt(entry?.brokery || 0);
      const expenses = parseInt(entry?.expenses || 0);
      const itemRate = parseInt(entry?.itemRate || 0);
      const newStock = {
        id: Date.now(),
        itemName: (entry?.itemName || itemName || '').trim(),
        itemRate,
        totalKg: quantityKgAdded,
        availableKg: quantityKgAdded,
        totalAmount: purchaseAmount || (itemRate * quantityKgAdded) + truckKraya + brokery + expenses,
        truckNumber: entry?.truckNumber || '',
        truckKraya,
        brokerName: entry?.brokerName || '',
        brokery,
        expenses,
        date: entry?.date || new Date().toISOString().split('T')[0],
        minStockLevel: '50000'
      };
      return [...prev, newStock];
    });
  }, [normalizeItemName]);

  const restoreStockFromSale = useCallback((itemName, quantityKg) => {
    const normalizedItemName = normalizeItemName(itemName);
    setStockSheets(prev => prev.map(stock =>
      normalizeItemName(stock.itemName) === normalizedItemName
        ? { ...stock, availableKg: stock.availableKg + quantityKg }
        : stock
    ));
  }, [normalizeItemName]);

  const reverseStockFromPurchase = useCallback((itemName, quantityKg, entry) => {
    const normalizedItemName = normalizeItemName(itemName);
    const purchaseAmount = parseInt(entry?.totalAmount || 0);

    setStockSheets(prev => prev.flatMap(stock => {
      if (normalizeItemName(stock.itemName) !== normalizedItemName) {
        return [stock];
      }

      const soldKg = Math.max(0, stock.totalKg - stock.availableKg);
      const nextTotalKg = Math.max(0, stock.totalKg - quantityKg);
      const nextAvailableKg = Math.max(0, nextTotalKg - soldKg);
      const nextTotalAmount = Math.max(0, (stock.totalAmount || 0) - purchaseAmount);

      if (nextTotalKg === 0 && nextAvailableKg === 0) {
        return [];
      }

      return [{
        ...stock,
        totalKg: nextTotalKg,
        availableKg: nextAvailableKg,
        totalAmount: nextTotalAmount
      }];
    }));
  }, [normalizeItemName]);

  const applyStockImpact = useCallback((entry) => {
    if (entry.type === 'sale') {
      updateStockFromSale(entry.itemName, entry.totalKg);
    } else if (entry.type === 'purchase') {
      updateStockFromPurchase(entry.itemName, entry.totalKg, entry);
    }
  }, [updateStockFromPurchase, updateStockFromSale]);

  const reverseStockImpact = useCallback((entry) => {
    if (entry.type === 'sale') {
      restoreStockFromSale(entry.itemName, entry.totalKg);
    } else if (entry.type === 'purchase') {
      reverseStockFromPurchase(entry.itemName, entry.totalKg, entry);
    }
  }, [restoreStockFromSale, reverseStockFromPurchase]);

  // ============ DAILY SHEET FUNCTIONS ============
  const addDailyEntry = useCallback((entry) => {
    const totalKg = parseInt(entry.quantity || 0);
    const truckKraya = parseInt(entry.truckKraya || 0);
    const brokery = parseInt(entry.brokery || 0);
    const expenses = parseInt(entry.expenses || 0);

    const newEntry = {
      ...entry,
      id: Date.now(),
      totalKg,
      totalAmount: (parseInt(entry.itemRate || 0) * totalKg) + truckKraya + brokery + expenses,
      truckDetails: {
        truckNumber: entry.truckNumber,
        truckKraya,
        brokerName: entry.brokerName,
        brokery,
        expenses
      }
    };

    setDailySheets(prev => {
      const updated = [...prev, newEntry];
      rebuildAllLedgers(updated);
      return updated;
    });

    applyStockImpact(newEntry);
  }, [applyStockImpact, rebuildAllLedgers]);

  const updateDailyEntry = useCallback((id, updatedEntry) => {
    const totalKg = parseInt(updatedEntry.quantity || 0);
    const truckKraya = parseInt(updatedEntry.truckKraya || 0);
    const brokery = parseInt(updatedEntry.brokery || 0);
    const expenses = parseInt(updatedEntry.expenses || 0);

    setDailySheets(prev => {
      const existingEntry = prev.find(entry => entry.id === id);
      const nextEntry = {
        ...updatedEntry,
        id,
        totalKg,
        totalAmount: (parseInt(updatedEntry.itemRate || 0) * totalKg) + truckKraya + brokery + expenses,
        truckDetails: {
          truckNumber: updatedEntry.truckNumber,
          truckKraya,
          brokerName: updatedEntry.brokerName,
          brokery,
          expenses
        }
      };

      if (existingEntry) {
        reverseStockImpact(existingEntry);
        applyStockImpact(nextEntry);
      }

      const updated = prev.map(entry => entry.id === id ? nextEntry : entry);
      rebuildAllLedgers(updated);
      return updated;
    });
  }, [applyStockImpact, rebuildAllLedgers, reverseStockImpact]);

  const deleteDailyEntry = useCallback((id) => {
    const entryToDelete = dailySheets.find(e => e.id === id);
    if (entryToDelete) {
      reverseStockImpact(entryToDelete);
    }
    setDailySheets(prev => {
      const updated = prev.filter(e => e.id !== id);
      rebuildAllLedgers(updated);
      return updated;
    });
  }, [dailySheets, rebuildAllLedgers, reverseStockImpact]);

  const addPaymentToParty = useCallback((partyName, amount, date, note) => {
    setPartyLedgers(prev => {
      if (!prev[partyName]) return prev;
      const newPayment = { id: Date.now(), amount, date: date || new Date().toISOString().split('T')[0], note: note || '' };
      const payments = [...(prev[partyName].payments || []), newPayment];
      return { ...prev, [partyName]: recalcLedger({ ...prev[partyName], payments }) };
    });
  }, []);

  const editPaymentInParty = useCallback((partyName, paymentId, amount, date, note) => {
    setPartyLedgers(prev => {
      if (!prev[partyName]) return prev;
      const payments = (prev[partyName].payments || []).map(p =>
        p.id === paymentId ? { ...p, amount, date: date || p.date, note: note ?? p.note } : p
      );
      return { ...prev, [partyName]: recalcLedger({ ...prev[partyName], payments }) };
    });
  }, []);

  const deletePaymentFromParty = useCallback((partyName, paymentId) => {
    setPartyLedgers(prev => {
      if (!prev[partyName]) return prev;
      const payments = (prev[partyName].payments || []).filter(p => p.id !== paymentId);
      return { ...prev, [partyName]: recalcLedger({ ...prev[partyName], payments }) };
    });
  }, []);

  const deleteParty = useCallback((partyName) => {
    setDailySheets(prev => {
      const partyEntries = prev.filter(e => e.partyName === partyName);
      partyEntries.forEach(entry => {
        reverseStockImpact(entry);
      });
      return prev.filter(e => e.partyName !== partyName);
    });
    setPartyLedgers(prev => {
      const updated = { ...prev };
      delete updated[partyName];
      return updated;
    });
  }, [reverseStockImpact]);

  // ============ STANDALONE PAYMENTS ============
  const addStandalonePayment = useCallback((payment) => {
    const newPayment = {
      ...payment,
      id: Date.now()
    };
    setPayments(prev => [...prev, newPayment]);
  }, []);

  const deletePayment = useCallback((id) => {
    setPayments(prev => prev.filter(p => p.id !== id));
  }, []);

  // ============ DASHBOARD CALCULATIONS ============
  const getTodaySales = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    return dailySheets
      .filter(entry => entry.date === today && entry.type === 'sale')
      .reduce((sum, entry) => sum + entry.totalAmount, 0);
  }, [dailySheets]);

  const getTotalStock = useCallback(() => {
    return stockSheets.reduce((sum, stock) => sum + stock.availableKg, 0);
  }, [stockSheets]);

  const getTotalPendingPayments = useCallback(() => {
    return Object.values(partyLedgers).reduce((sum, ledger) => sum + Math.max(0, ledger.balance), 0);
  }, [partyLedgers]);

  const getTotalParties = useCallback(() => {
    return Object.keys(partyLedgers).length;
  }, [partyLedgers]);

  const getTotalSales = useCallback(() => {
    return dailySheets
      .filter(entry => entry.type === 'sale')
      .reduce((sum, entry) => sum + entry.totalAmount, 0);
  }, [dailySheets]);

  // ============ BACKUP & RESTORE FUNCTIONS ============
  const exportData = useCallback(() => {
    const allData = {
      dailySheets,
      stockSheets,
      partyLedgers,
      payments,
      expenses,
      darkMode
    };
    return exportDataAsJSON(allData);
  }, [dailySheets, stockSheets, partyLedgers, payments, expenses, darkMode]);

  const importData = useCallback(async (file) => {
    try {
      const importedData = await importDataFromJSON(file);
      
      // Restore all data from the imported file
      if (importedData.dailySheets) setDailySheets(importedData.dailySheets);
      if (importedData.stockSheets) setStockSheets(importedData.stockSheets);
      if (importedData.partyLedgers) setPartyLedgers(importedData.partyLedgers);
      if (importedData.payments) setPayments(importedData.payments);
      if (importedData.expenses) setExpenses(importedData.expenses);
      if (importedData.darkMode !== undefined) setDarkMode(importedData.darkMode);

      // Also update localStorage
      if (importedData.dailySheets) localStorage.setItem('trading_dailySheets', JSON.stringify(importedData.dailySheets));
      if (importedData.stockSheets) localStorage.setItem('trading_stockSheets', JSON.stringify(importedData.stockSheets));
      if (importedData.partyLedgers) localStorage.setItem('trading_partyLedgers', JSON.stringify(importedData.partyLedgers));
      if (importedData.payments) localStorage.setItem('trading_payments', JSON.stringify(importedData.payments));
      if (importedData.expenses) localStorage.setItem('trading_expenses', JSON.stringify(importedData.expenses));
      if (importedData.darkMode !== undefined) localStorage.setItem('trading_darkMode', JSON.stringify(importedData.darkMode));

      return { success: true, message: 'Data restored successfully!' };
    } catch (error) {
      console.error('Import error:', error);
      return { success: false, message: 'Failed to import data: ' + error.message };
    }
  }, []);

  const value = {
    // Daily Sheet
    dailySheets,
    addDailyEntry,
    updateDailyEntry,
    deleteDailyEntry,

    // Stock Sheet
    stockSheets,
    addStock,
    updateStock,
    deleteStock,
    getAvailableStock,

    // Party Ledger
    partyLedgers,
    addPaymentToParty,
    editPaymentInParty,
    deletePaymentFromParty,
    deleteParty,

    // Standalone Payments
    payments,
    addStandalonePayment,
    deletePayment,

    // Expenses
    expenses,
    setExpenses,

    // Dashboard
    getTodaySales,
    getTotalStock,
    getTotalPendingPayments,
    getTotalParties,
    getTotalSales,

    // Theme
    darkMode,
    setDarkMode,

    // Backup & Restore
    exportData,
    importData,

    // Loading
    isLoading
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
