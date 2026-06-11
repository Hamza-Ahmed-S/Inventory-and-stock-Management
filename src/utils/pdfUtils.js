import jsPDF from 'jspdf';
import { COMPANY_NAME } from '../config';

const BRAND_BLUE = [37, 99, 235];
const BRAND_DARK = [15, 23, 42];
const HEADER_BG = [37, 99, 235];
const ROW_ALT = [248, 250, 255];
const ROW_WHITE = [255, 255, 255];
const TEXT_DARK = [30, 41, 59];

const TEXT_LIGHT = [148, 163, 184];
const GREEN = [5, 150, 105];
const RED = [220, 38, 38];
const ORANGE = [234, 88, 12];

const pk = (n) => Number(n || 0).toLocaleString('en-PK');

export function createDoc() {
  return new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
}

export function drawHeader(doc, title, subtitle, pageW) {
  doc.setFillColor(...HEADER_BG);
  doc.rect(0, 0, pageW, 26, 'F');

  doc.setFillColor(79, 70, 229);
  doc.rect(pageW - 70, 0, 70, 26, 'F');

  doc.setTextColor(255, 255, 255);

  // Company name — large, centered
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(COMPANY_NAME.toUpperCase(), pageW / 2, 11, { align: 'center' });

  // Report title — smaller, centered below
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(title, pageW / 2, 20, { align: 'center' });

  // Subtitle — right side
  doc.setFontSize(8);
  doc.text(subtitle, pageW - 5, 14, { align: 'right' });

  doc.setFillColor(...BRAND_BLUE);
  doc.rect(0, 26, pageW, 1, 'F');
}

export function drawFooter(doc, pageNum, totalPages, pageW, pageH) {
  doc.setFillColor(248, 250, 255);
  doc.rect(0, pageH - 10, pageW, 10, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(0, pageH - 10, pageW, pageH - 10);
  doc.setTextColor(...TEXT_LIGHT);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString('en-PK')}`, 10, pageH - 4);
  doc.text(`Page ${pageNum} of ${totalPages}`, pageW / 2, pageH - 4, { align: 'center' });
  doc.text(COMPANY_NAME.toUpperCase(), pageW - 10, pageH - 4, { align: 'right' });
}

export function drawStatCard(doc, x, y, w, h, label, value, color = BRAND_BLUE) {
  doc.setFillColor(...color);
  doc.roundedRect(x, y, w, h, 2, 2, 'F');
  doc.setFillColor(255, 255, 255, 0.1);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text(label.toUpperCase(), x + 4, y + 7);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  const valStr = String(value);
  const fontSize = valStr.length > 14 ? 7 : valStr.length > 10 ? 8 : 10;
  doc.setFontSize(fontSize);
  doc.text(valStr, x + 4, y + 15);
}

export function drawTable(doc, headers, colWidths, rows, startY, pageW, pageH) {
  const tableW = colWidths.reduce((a, b) => a + b, 0);
  const startX = (pageW - tableW) / 2;
  let y = startY;
  let pageNum = 1;

  // header row
  doc.setFillColor(...HEADER_BG);
  doc.rect(startX, y, tableW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  let x = startX;
  headers.forEach((h, i) => {
    doc.text(h, x + 2, y + 5.5);
    x += colWidths[i];
  });
  y += 8;

  rows.forEach((row, rowIdx) => {
    if (y > pageH - 18) {
      drawFooter(doc, pageNum, '?', pageW, pageH);
      doc.addPage();
      pageNum++;
      y = 28;

      // repeat header
      doc.setFillColor(...HEADER_BG);
      doc.rect(startX, y, tableW, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      x = startX;
      headers.forEach((h, i) => {
        doc.text(h, x + 2, y + 5.5);
        x += colWidths[i];
      });
      y += 8;
    }

    const bg = rowIdx % 2 === 0 ? ROW_WHITE : ROW_ALT;
    doc.setFillColor(...bg);
    doc.rect(startX, y, tableW, 7, 'F');

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(startX, y + 7, startX + tableW, y + 7);

    doc.setTextColor(...TEXT_DARK);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    x = startX;
    row.forEach((cell, i) => {
      const cellStr = String(cell ?? '-');
      // color coding
      if (cellStr === 'SALE') doc.setTextColor(...GREEN);
      else if (cellStr === 'PURCHASE') doc.setTextColor(234, 88, 12);
      else if (cellStr.startsWith('+')) doc.setTextColor(...GREEN);
      else if (cellStr.startsWith('-') && cellStr !== '-') doc.setTextColor(...RED);
      else doc.setTextColor(...TEXT_DARK);

      doc.text(cellStr.substring(0, 22), x + 2, y + 5);
      x += colWidths[i];
    });
    y += 7;
  });

  return { finalY: y, pageNum };
}

export function exportDailySheetPDF(filteredSheets, saleAmount, purchaseAmount, totalAmount, searchDate) {
  const doc = createDoc();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  drawHeader(doc, 'Daily Sheet Report', searchDate ? `Date: ${searchDate}` : 'All Dates', pageW);

  // stat cards
  const cardY = 32, cardH = 20, cardW = 55, gap = 6;
  const cardsX = (pageW - (cardW * 4 + gap * 3)) / 2;
  drawStatCard(doc, cardsX, cardY, cardW, cardH, "Total Entries", filteredSheets.length, BRAND_BLUE);
  drawStatCard(doc, cardsX + cardW + gap, cardY, cardW, cardH, "Total Sales", `Rs.${pk(saleAmount)}`, GREEN);
  drawStatCard(doc, cardsX + (cardW + gap) * 2, cardY, cardW, cardH, "Total Purchases", `Rs.${pk(purchaseAmount)}`, ORANGE);
  drawStatCard(doc, cardsX + (cardW + gap) * 3, cardY, cardW, cardH, "Net Total", `Rs.${pk(totalAmount)}`, [79, 70, 229]);

  const headers = ['Date', 'Type', 'Party Name', 'Item', 'Qty (KG)', 'Rate/KG', 'Total (Rs.)', 'Truck Kraya', 'Brokery', 'Expenses', 'Truck #'];
  const colWidths = [20, 16, 35, 28, 22, 20, 28, 22, 20, 20, 22];

  const rows = filteredSheets.map(e => [
    e.date,
    e.type === 'sale' ? 'SALE' : 'PURCHASE',
    e.partyName,
    e.itemName,
    pk(e.totalKg) + ' KG',
    'Rs.' + pk(e.itemRate),
    'Rs.' + pk(Math.round(e.totalAmount)),
    e.truckDetails?.truckKraya ? 'Rs.' + pk(e.truckDetails.truckKraya) : '-',
    e.truckDetails?.brokery ? 'Rs.' + pk(e.truckDetails.brokery) : '-',
    e.truckDetails?.expenses ? 'Rs.' + pk(e.truckDetails.expenses) : '-',
    e.truckDetails?.truckNumber || '-',
  ]);

  drawTable(doc, headers, colWidths, rows, 58, pageW, pageH);
  drawFooter(doc, 1, 1, pageW, pageH);
  doc.save(`DailySheet_${searchDate || 'All'}_${Date.now()}.pdf`);
}

export function exportStockSheetPDF(stockSheets) {
  const doc = createDoc();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const today = new Date().toLocaleDateString('en-PK');

  drawHeader(doc, 'Stock Sheet Report', `As of ${today}`, pageW);

  const totalKg = stockSheets.reduce((s, i) => s + i.availableKg, 0);
  const totalValue = stockSheets.reduce((s, i) => s + i.availableKg * i.itemRate, 0);
  const lowCount = stockSheets.filter(i => i.availableKg < parseInt(i.minStockLevel || 50000)).length;

  const cardY = 32, cardH = 20, cardW = 60, gap = 6;
  const cardsX = (pageW - (cardW * 3 + gap * 2)) / 2;
  drawStatCard(doc, cardsX, cardY, cardW, cardH, "Total Items", stockSheets.length, BRAND_BLUE);
  drawStatCard(doc, cardsX + cardW + gap, cardY, cardW, cardH, "Total Stock (KG)", pk(totalKg) + ' KG', GREEN);
  drawStatCard(doc, cardsX + (cardW + gap) * 2, cardY, cardW, cardH, "Stock Value", `Rs.${pk(Math.round(totalValue))}`, [79, 70, 229]);

  if (lowCount > 0) {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(...RED);
    doc.setLineWidth(0.4);
    doc.roundedRect(10, 56, pageW - 20, 8, 1, 1, 'FD');
    doc.setTextColor(...RED);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`⚠  ${lowCount} item(s) below minimum stock level`, 14, 61.5);
  }

  const headers = ['Item Name', 'Rate/KG', 'Total (KG)', 'Available (KG)', 'Min Level (KG)', 'Stock Value', 'Truck Kraya', 'Brokery', 'Expenses', 'Date', 'Status'];
  const colWidths = [36, 22, 22, 26, 26, 30, 22, 20, 20, 20, 18];

  const rows = stockSheets.map(s => {
    const isLow = s.availableKg < parseInt(s.minStockLevel || 50000);
    return [
      s.itemName,
      'Rs.' + pk(s.itemRate),
      pk(s.totalKg) + ' KG',
      pk(s.availableKg) + ' KG',
      pk(parseInt(s.minStockLevel || 50000)) + ' KG',
      'Rs.' + pk(Math.round(s.availableKg * s.itemRate)),
      s.truckKraya ? 'Rs.' + pk(s.truckKraya) : '-',
      s.brokery ? 'Rs.' + pk(s.brokery) : '-',
      s.expenses ? 'Rs.' + pk(s.expenses) : '-',
      s.date || '-',
      isLow ? 'LOW' : 'OK',
    ];
  });

  drawTable(doc, headers, colWidths, rows, lowCount > 0 ? 68 : 58, pageW, pageH);
  drawFooter(doc, 1, 1, pageW, pageH);
  doc.save(`StockSheet_${today}.pdf`);
}

export function exportPartyLedgerPDF(partyLedgers, selectedParty) {
  const doc = createDoc();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const today = new Date().toLocaleDateString('en-PK');

  const isSingle = selectedParty && partyLedgers[selectedParty];
  const title = isSingle ? `Party Ledger: ${selectedParty}` : 'Party Ledger — All Parties';
  drawHeader(doc, title, today, pageW);

  if (isSingle) {
    const ledger = partyLedgers[selectedParty];
    const cardY = 32, cardH = 20, cardW = 55, gap = 6;
    const cardsX = (pageW - (cardW * 4 + gap * 3)) / 2;
    drawStatCard(doc, cardsX, cardY, cardW, cardH, "Total Sales", `Rs.${pk(ledger.totalSale)}`, GREEN);
    drawStatCard(doc, cardsX + cardW + gap, cardY, cardW, cardH, "Total Purchases", `Rs.${pk(ledger.totalPurchase)}`, ORANGE);
    drawStatCard(doc, cardsX + (cardW + gap) * 2, cardY, cardW, cardH, "Total Paid", `Rs.${pk(ledger.totalPaid)}`, BRAND_BLUE);
    drawStatCard(doc, cardsX + (cardW + gap) * 3, cardY, cardW, cardH, "Balance Due", `Rs.${pk(ledger.balance)}`, ledger.balance > 0 ? RED : GREEN);

    const headers = ['Date', 'Type', 'Item', 'Qty (KG)', 'Rate/KG', 'Amount (Rs.)', 'Truck #', 'Truck Kraya', 'Broker', 'Brokery', 'Expenses'];
    const colWidths = [20, 16, 30, 22, 20, 28, 20, 22, 25, 20, 20];
    const rows = ledger.entries.map(e => [
      e.date,
      e.type === 'sale' ? 'SALE' : 'PURCHASE',
      e.itemName,
      pk(e.quantity) + ' KG',
      'Rs.' + pk(e.rate),
      'Rs.' + pk(Math.round(e.total)),
      e.truckDetails?.truckNumber || '-',
      e.truckDetails?.truckKraya ? 'Rs.' + pk(e.truckDetails.truckKraya) : '-',
      e.truckDetails?.brokerName || '-',
      e.truckDetails?.brokery ? 'Rs.' + pk(e.truckDetails.brokery) : '-',
      e.truckDetails?.expenses ? 'Rs.' + pk(e.truckDetails.expenses) : '-',
    ]);
    drawTable(doc, headers, colWidths, rows, 58, pageW, pageH);
  } else {
    const parties = Object.values(partyLedgers);
    const totalSales = parties.reduce((s, l) => s + l.totalSale, 0);
    const totalBalance = parties.reduce((s, l) => s + Math.max(0, l.balance), 0);

    const cardY = 32, cardH = 20, cardW = 60, gap = 6;
    const cardsX = (pageW - (cardW * 3 + gap * 2)) / 2;
    drawStatCard(doc, cardsX, cardY, cardW, cardH, "Total Parties", parties.length, BRAND_BLUE);
    drawStatCard(doc, cardsX + cardW + gap, cardY, cardW, cardH, "Total Sales", `Rs.${pk(totalSales)}`, GREEN);
    drawStatCard(doc, cardsX + (cardW + gap) * 2, cardY, cardW, cardH, "Pending Balance", `Rs.${pk(totalBalance)}`, RED);

    const headers = ['Party Name', 'Total Sales (Rs.)', 'Total Purchases (Rs.)', 'Total Paid (Rs.)', 'Balance (Rs.)', 'Transactions'];
    const colWidths = [55, 45, 50, 40, 40, 30];
    const rows = parties.map(l => [
      l.partyName,
      'Rs.' + pk(l.totalSale),
      'Rs.' + pk(l.totalPurchase),
      'Rs.' + pk(l.totalPaid),
      'Rs.' + pk(l.balance),
      l.entries.length,
    ]);
    drawTable(doc, headers, colWidths, rows, 58, pageW, pageH);
  }

  drawFooter(doc, 1, 1, pageW, pageH);
  doc.save(`PartyLedger_${isSingle ? selectedParty + '_' : ''}${today}.pdf`);
}

export function exportDashboardPDF({ todaySales, totalSales, totalStock, pendingPayments, totalParties, profit, totalExpenses, dailySheets, stockSheets, partyLedgers, lowStockItems }) {
  const doc = createDoc();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const today = new Date().toLocaleDateString('en-PK');

  drawHeader(doc, 'Business Summary Report', today, pageW);

  // Row 1 stat cards
  const cardH = 20, cardW = 45, gap = 5;
  const row1Cards = [
    ["Today's Sales", `Rs.${pk(todaySales)}`, GREEN],
    ["Total Sales", `Rs.${pk(totalSales)}`, BRAND_BLUE],
    ["Total Stock", `${pk(totalStock)} KG`, [79, 70, 229]],
    ["Pending Payments", `Rs.${pk(pendingPayments)}`, pendingPayments > 0 ? RED : GREEN],
    ["Total Parties", totalParties, ORANGE],
    ["Profit / Loss", `Rs.${pk(profit)}`, profit >= 0 ? GREEN : RED],
  ];
  const row1W = cardW * 6 + gap * 5;
  const row1X = (pageW - row1W) / 2;
  row1Cards.forEach(([label, value, color], i) => {
    drawStatCard(doc, row1X + i * (cardW + gap), 32, cardW, cardH, label, value, color);
  });

  // Section: Recent Sales
  let y = 60;
  doc.setFillColor(...BRAND_BLUE);
  doc.rect(10, y, 3, 10, 'F');
  doc.setTextColor(...BRAND_DARK);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Recent Sales (Last 10)', 16, y + 7);
  y += 13;

  const recentSales = [...dailySheets]
    .filter(e => e.type === 'sale')
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);

  if (recentSales.length === 0) {
    doc.setTextColor(...TEXT_LIGHT);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.text('No sales recorded yet.', 14, y + 5);
    y += 12;
  } else {
    const sHeaders = ['Date', 'Party', 'Item', 'Qty (KG)', 'Rate/KG', 'Total (Rs.)', 'Truck #'];
    const sWidths = [22, 40, 32, 26, 22, 32, 22];
    const sRows = recentSales.map(e => [
      e.date, e.partyName, e.itemName,
      pk(e.totalKg) + ' KG', 'Rs.' + pk(e.itemRate),
      'Rs.' + pk(Math.round(e.totalAmount)),
      e.truckDetails?.truckNumber || '-',
    ]);
    const { finalY } = drawTable(doc, sHeaders, sWidths, sRows, y, pageW, pageH);
    y = finalY + 10;
  }

  // Section: Stock Summary
  doc.setFillColor(5, 150, 105);
  doc.rect(10, y, 3, 10, 'F');
  doc.setTextColor(...BRAND_DARK);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Stock Summary', 16, y + 7);
  y += 13;

  const stHeaders = ['Item', 'Available (KG)', 'Rate/KG', 'Value (Rs.)', 'Status'];
  const stWidths = [50, 35, 28, 38, 20];
  const stRows = stockSheets.map(s => {
    const isLow = s.availableKg < parseInt(s.minStockLevel || 50000);
    return [s.itemName, pk(s.availableKg) + ' KG', 'Rs.' + pk(s.itemRate), 'Rs.' + pk(Math.round(s.availableKg * s.itemRate)), isLow ? 'LOW' : 'OK'];
  });
  const { finalY: finalY2 } = drawTable(doc, stHeaders, stWidths, stRows, y, pageW, pageH);
  y = finalY2 + 10;

  // Section: Top Parties
  if (y < pageH - 40) {
    doc.setFillColor(79, 70, 229);
    doc.rect(10, y, 3, 10, 'F');
    doc.setTextColor(...BRAND_DARK);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Top Parties by Sales', 16, y + 7);
    y += 13;

    const topParties = Object.values(partyLedgers).sort((a, b) => b.totalSale - a.totalSale).slice(0, 8);
    const pHeaders = ['Party Name', 'Total Sales (Rs.)', 'Total Purchases (Rs.)', 'Total Paid (Rs.)', 'Balance (Rs.)'];
    const pWidths = [55, 45, 50, 38, 38];
    const pRows = topParties.map(p => [
      p.partyName, 'Rs.' + pk(p.totalSale), 'Rs.' + pk(p.totalPurchase), 'Rs.' + pk(p.totalPaid), 'Rs.' + pk(p.balance),
    ]);
    drawTable(doc, pHeaders, pWidths, pRows, y, pageW, pageH);
  }

  drawFooter(doc, 1, 1, pageW, pageH);
  doc.save(`Dashboard_Report_${today}.pdf`);
}

export function exportPartyPaymentsPDF(partyName, entries) {
  const doc = createDoc();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const today = new Date().toLocaleDateString('en-PK');

  drawHeader(doc, `Payments: ${partyName}`, today, pageW);

  const totalReceived = entries.filter(p => p.type === 'received').reduce((s, p) => s + parseInt(p.amount || 0), 0);
  const totalPaid = entries.filter(p => p.type === 'paid').reduce((s, p) => s + parseInt(p.amount || 0), 0);
  const netBalance = totalReceived - totalPaid;
  const cardW = (pageW - 20) / 4;

  drawStatCard(doc, 10,           32, cardW - 2, 20, 'Total Entries',  entries.length,                   BRAND_BLUE);
  drawStatCard(doc, 10 + cardW,   32, cardW - 2, 20, 'Received',       'Rs.' + pk(totalReceived),         GREEN);
  drawStatCard(doc, 10 + cardW*2, 32, cardW - 2, 20, 'Paid',           'Rs.' + pk(totalPaid),             RED);
  drawStatCard(doc, 10 + cardW*3, 32, cardW - 2, 20, 'Net Balance',    'Rs.' + pk(Math.abs(netBalance)),  netBalance >= 0 ? GREEN : RED);

  const headers = ['Type', 'Date', 'Amount', 'Note'];
  const colWidths = [35, 35, 50, 137];
  const rows = entries.map(p => [
    p.type === 'received' ? 'Received' : 'Paid',
    p.date || '',
    (p.type === 'received' ? '+' : '-') + 'Rs.' + pk(p.amount),
    p.note || '-'
  ]);

  drawTable(doc, headers, colWidths, rows, 58, pageW, pageH);
  drawFooter(doc, 1, 1, pageW, pageH);
  doc.save(`Payments_${partyName}_${today}.pdf`);
}

export function exportPaymentsPDF(payments) {
  const doc = createDoc();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const today = new Date().toLocaleDateString('en-PK');

  drawHeader(doc, 'Payments Report', today, pageW);

  // Summary stats
  const totalReceived = payments.filter(p => p.type === 'received').reduce((s, p) => s + parseInt(p.amount || 0), 0);
  const totalPaid = payments.filter(p => p.type === 'paid').reduce((s, p) => s + parseInt(p.amount || 0), 0);
  const netBalance = totalReceived - totalPaid;
  const cardW = (pageW - 20) / 4;

  drawStatCard(doc, 10,           32, cardW - 2, 20, 'Total Payments', payments.length,              BRAND_BLUE);
  drawStatCard(doc, 10 + cardW,   32, cardW - 2, 20, 'Received',       'Rs.' + pk(totalReceived),    GREEN);
  drawStatCard(doc, 10 + cardW*2, 32, cardW - 2, 20, 'Paid',           'Rs.' + pk(totalPaid),        RED);
  drawStatCard(doc, 10 + cardW*3, 32, cardW - 2, 20, 'Net Balance',    'Rs.' + pk(Math.abs(netBalance)), netBalance >= 0 ? GREEN : RED);

  const headers = ['Type', 'Date', 'Name', 'Amount', 'Note'];
  const colWidths = [30, 28, 60, 40, 99];
  const rows = payments.map(p => [
    p.type === 'received' ? 'Received' : 'Paid',
    p.date || '',
    p.name || p.partyName || '',
    (p.type === 'received' ? '+' : '-') + 'Rs.' + pk(p.amount),
    p.note || p.description || '-'
  ]);

  drawTable(doc, headers, colWidths, rows, 58, pageW, pageH);
  drawFooter(doc, 1, 1, pageW, pageH);

  doc.save(`Payments_Report_${today}.pdf`);
}
