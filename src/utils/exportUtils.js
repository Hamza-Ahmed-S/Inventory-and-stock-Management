import jsPDF from 'jspdf';
import 'jspdf-autotable';

// ============ DATA BACKUP & RESTORE ============

/**
 * Export all application data as a JSON file
 */
export const exportDataAsJSON = (allData) => {
  try {
    const backup = {
      version: '2.0.0',
      exportDate: new Date().toISOString(),
      data: allData
    };

    const dataStr = JSON.stringify(backup, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    
    const timestamp = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `StockPro_Backup_${timestamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    return { success: true, message: 'Data exported successfully!' };
  } catch (error) {
    console.error('Export error:', error);
    return { success: false, message: 'Failed to export data: ' + error.message };
  }
};

/**
 * Import data from a JSON backup file
 * Returns parsed data or null if invalid
 */
export const importDataFromJSON = (file) => {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const backup = JSON.parse(e.target.result);
          
          // Validate backup structure
          if (!backup.data || !backup.exportDate) {
            reject(new Error('Invalid backup file format'));
            return;
          }
          
          resolve(backup.data);
        } catch (parseError) {
          reject(new Error('Invalid JSON file: ' + parseError.message));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      
      reader.readAsText(file);
    } catch (error) {
      reject(error);
    }
  });
};

// ============ PDF EXPORTS ============

export const exportDailySheetPDF = (entries, date) => {
  const doc = new jsPDF();
  
  doc.setFontSize(16);
  doc.text('Daily Sales & Purchases Report', 14, 15);
  doc.setFontSize(10);
  doc.text(`Date Range: ${date}`, 14, 25);
  
  const tableData = entries.map(entry => [
    entry.date,
    entry.partyName,
    entry.itemName,
    `${(entry.totalKg / 1000).toFixed(2)}T`,
    entry.itemRate.toLocaleString(),
    entry.totalAmount.toLocaleString(),
    entry.type === 'sale' ? '🛒' : '📦',
    entry.truckDetails?.truckNumber || '-'
  ]);

  doc.autoTable({
    head: [['Date', 'Party', 'Item', 'Qty', 'Rate/KG', 'Total', 'Type', 'Truck']],
    body: tableData,
    startY: 35,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' }
  });

  const totalAmount = entries.reduce((sum, e) => sum + e.totalAmount, 0);
  doc.setFontSize(12);
  doc.text(`Total: ₨${totalAmount.toLocaleString()}`, 14, doc.lastAutoTable.finalY + 15);

  doc.save(`Daily_Sheet_${date}.pdf`);
};

export const exportPartyLedgerPDF = (partyName, ledger) => {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text(`Party Ledger - ${partyName}`, 14, 15);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 25);

  // Summary
  doc.setFontSize(11);
  doc.text(`Total Sales: ₨${ledger.totalSale.toLocaleString()}`, 14, 35);
  doc.text(`Total Purchases: ₨${ledger.totalPurchase.toLocaleString()}`, 14, 42);
  doc.text(`Total Paid: ₨${ledger.totalPaid.toLocaleString()}`, 14, 49);
  doc.setFont(undefined, 'bold');
  doc.text(`Balance: ₨${ledger.balance.toLocaleString()}`, 14, 56);
  doc.setFont(undefined, 'normal');

  // Table
  const tableData = ledger.entries.map(entry => [
    entry.date,
    entry.itemName,
    `${(entry.quantity / 1000).toFixed(2)}T`,
    entry.rate.toLocaleString(),
    entry.total.toLocaleString(),
    entry.type === 'sale' ? 'Sale' : 'Purchase',
    entry.truckDetails?.truckNumber || '-',
    entry.truckDetails?.truckKraya?.toLocaleString() || '-'
  ]);

  doc.autoTable({
    head: [['Date', 'Item', 'Qty', 'Rate', 'Amount', 'Type', 'Truck', 'Kraya']],
    body: tableData,
    startY: 65,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' }
  });

  doc.save(`Party_Ledger_${partyName}.pdf`);
};

export const exportPaymentsPDF = (payments, date) => {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text('Payments Report', 14, 15);
  doc.setFontSize(10);
  doc.text(`Date: ${date}`, 14, 25);

  const tableData = payments.map(p => [
    p.date,
    p.partyName,
    p.amount.toLocaleString(),
    p.paymentMethod,
    p.referenceNumber || '-',
    p.description || '-'
  ]);

  doc.autoTable({
    head: [['Date', 'Party', 'Amount', 'Method', 'Reference', 'Description']],
    body: tableData,
    startY: 35,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' }
  });

  const total = payments.reduce((sum, p) => sum + parseInt(p.amount || 0), 0);
  doc.setFontSize(12);
  doc.text(`Total: ₨${total.toLocaleString()}`, 14, doc.lastAutoTable.finalY + 15);

  doc.save(`Payments_${date}.pdf`);
};