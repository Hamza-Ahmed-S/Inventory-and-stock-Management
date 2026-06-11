import React, { useContext, useRef, useState } from 'react';
import { DataContext } from '../context/DataContext';
import { exportDashboardPDF } from '../utils/pdfUtils';

const Dashboard = () => {
  const {
    getTodaySales,
    getTotalStock,
    getTotalPendingPayments,
    getTotalParties,
    getTotalSales,
    dailySheets,
    stockSheets,
    partyLedgers,
    darkMode,
    exportData,
    importData
  } = useContext(DataContext);

  const fileInputRef = useRef(null);
  const [backupMessage, setBackupMessage] = useState('');

  const handleExport = () => {
    const result = exportData();
    if (result.success) {
      setBackupMessage('✓ Backup downloaded successfully!');
      setTimeout(() => setBackupMessage(''), 3000);
    } else {
      setBackupMessage('✗ ' + result.message);
      setTimeout(() => setBackupMessage(''), 5000);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const result = await importData(file);
      if (result.success) {
        setBackupMessage('✓ Data restored successfully!');
        setTimeout(() => setBackupMessage(''), 3000);
      } else {
        setBackupMessage('✗ ' + result.message);
        setTimeout(() => setBackupMessage(''), 5000);
      }
    }
    // Reset file input
    e.target.value = '';
  };

  const todaySales = getTodaySales();
  const totalStock = getTotalStock();
  const pendingPayments = getTotalPendingPayments();
  const totalParties = getTotalParties();
  const totalSales = getTotalSales();

  const totalExpenses = dailySheets.reduce((sum, entry) => sum + (parseInt(entry.truckDetails?.truckKraya || 0) + parseInt(entry.truckDetails?.brokery || 0)), 0);
  const profit = totalSales - totalExpenses;

  const handleExportPDF = () => {
    exportDashboardPDF({ todaySales, totalSales, totalStock, pendingPayments, totalParties, profit, totalExpenses, dailySheets, stockSheets, partyLedgers, lowStockItems });
  };

  const topParties = Object.values(partyLedgers)
    .sort((a, b) => b.totalSale - a.totalSale)
    .slice(0, 5);

  const recentSales = dailySheets.filter(e => e.type === 'sale').sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  const lowStockItems = stockSheets.filter(s => s.availableKg < parseInt(s.minStockLevel || 50000));

  return (
    <div style={{ padding: '20px', backgroundColor: darkMode ? '#0d1117' : '#f0f4ff', minHeight: '100vh' }}>
      <div className='container'>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h1 className='page-title' style={{ marginBottom: 0 }}>📈 Dashboard</h1>
            <button onClick={handleExportPDF} className='btn btn-primary'>📄 Export PDF</button>
          </div>

          {/* Main Stats */}
          <div className='grid grid-4'>
            <div className='stat-box green'>
              <h3>Today's Sales</h3>
              <div className='value'>₨{todaySales.toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box'>
              <h3>Total Stock</h3>
              <div className='value'>{totalStock.toLocaleString('en-PK')} KG</div>
            </div>
            <div className='stat-box purple'>
              <h3>Total Sales</h3>
              <div className='value'>₨{totalSales.toLocaleString('en-PK')}</div>
            </div>
            <div className={`stat-box ${pendingPayments > 0 ? 'red' : 'green'}`}>
              <h3>Pending Payments</h3>
              <div className='value'>₨{pendingPayments.toLocaleString('en-PK')}</div>
            </div>
          </div>

          {/* Secondary Stats */}
          <div className='grid grid-3' style={{ marginTop: '20px' }}>
            <div className='stat-box orange'>
              <h3>Total Parties</h3>
              <div className='value'>{totalParties}</div>
            </div>
            <div className={`stat-box ${profit > 0 ? 'green' : 'red'}`}>
              <h3>Profit/Loss</h3>
              <div className='value'>₨{profit.toLocaleString('en-PK')}</div>
            </div>
            <div className={`stat-box ${lowStockItems.length > 0 ? 'red' : 'green'}`}>
              <h3>Low Stock Items</h3>
              <div className='value'>{lowStockItems.length}</div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {lowStockItems.length > 0 && (
          <div className='alert alert-warning' style={{ marginBottom: '24px' }}>
            <span>⚠️</span>
            <div>
              <strong>Low Stock Alert!</strong><br/>
              {lowStockItems.map(item => `${item.itemName} (${item.availableKg.toLocaleString('en-PK')} KG)`).join(', ')}
            </div>
          </div>
        )}

        {/* Charts & Details */}
        <div className='grid grid-2'>
          {/* Top Parties */}
          <div className='card'>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: darkMode ? '#f3f4f6' : '#1f2937' }}>👥 Top Parties</h2>
            {topParties.length === 0 ? (
              <p style={{ color: darkMode ? '#9ca3af' : '#6b7280', textAlign: 'center', padding: '20px' }}>No parties yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {topParties.map((party, idx) => (
                  <div key={party.partyName} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px',
                    backgroundColor: darkMode ? '#1f2937' : '#f3f4f6',
                    borderRadius: '6px'
                  }}>
                    <div>
                      <p style={{ fontWeight: '600', color: darkMode ? '#f3f4f6' : '#1f2937' }}>{idx + 1}. {party.partyName}</p>
                      <p style={{ fontSize: '12px', color: darkMode ? '#9ca3af' : '#6b7280' }}>Balance: ₨{party.balance.toLocaleString()}</p>
                    </div>
                    <span style={{ fontSize: '12px', backgroundColor: '#dbeafe', color: '#1e40af', padding: '4px 8px', borderRadius: '4px', fontWeight: '600' }}>
                      ₨{party.totalSale.toLocaleString('en-PK')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Sales */}
          <div className='card'>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: darkMode ? '#f3f4f6' : '#1f2937' }}>🛒 Recent Sales</h2>
            {recentSales.length === 0 ? (
              <p style={{ color: darkMode ? '#9ca3af' : '#6b7280', textAlign: 'center', padding: '20px' }}>No sales yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {recentSales.map(sale => (
                  <div key={sale.id} style={{
                    padding: '12px',
                    backgroundColor: darkMode ? '#1f2937' : '#f3f4f6',
                    borderRadius: '6px'
                  }}>
                    <p style={{ fontWeight: '600', color: darkMode ? '#f3f4f6' : '#1f2937' }}>{sale.partyName}</p>
                    <p style={{ fontSize: '12px', color: darkMode ? '#9ca3af' : '#6b7280' }}>{sale.itemName} x {sale.totalKg.toLocaleString('en-PK')} KG</p>
                    <p style={{ fontSize: '12px', color: '#2563eb', fontWeight: 'bold', marginTop: '4px' }}>₨{sale.totalAmount.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Summary Stats */}
          <div className='card'>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: darkMode ? '#f3f4f6' : '#1f2937' }}>📊 Summary</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', backgroundColor: darkMode ? '#1f2937' : '#f3f4f6', borderRadius: '6px' }}>
                <span style={{ color: darkMode ? '#d1d5db' : '#6b7280' }}>Total Entries</span>
                <strong style={{ color: darkMode ? '#f3f4f6' : '#1f2937' }}>{dailySheets.length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', backgroundColor: darkMode ? '#1f2937' : '#f3f4f6', borderRadius: '6px' }}>
                <span style={{ color: darkMode ? '#d1d5db' : '#6b7280' }}>Stock Items</span>
                <strong style={{ color: darkMode ? '#f3f4f6' : '#1f2937' }}>{stockSheets.length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', backgroundColor: darkMode ? '#1f2937' : '#f3f4f6', borderRadius: '6px' }}>
                <span style={{ color: darkMode ? '#d1d5db' : '#6b7280' }}>Total Expenses</span>
                <strong style={{ color: darkMode ? '#f3f4f6' : '#1f2937' }}>₨{totalExpenses.toLocaleString('en-PK')}</strong>
              </div>
            </div>
          </div>

          {/* Low Stock Items */}
          <div className='card'>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: darkMode ? '#f3f4f6' : '#1f2937' }}>📦 Low Stock Items</h2>
            {lowStockItems.length === 0 ? (
              <p style={{ color: darkMode ? '#10b981' : '#16a34a', textAlign: 'center', padding: '20px', fontWeight: '600' }}>✓ All items in stock</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {lowStockItems.map(item => (
                  <div key={item.id} style={{
                    padding: '12px',
                    backgroundColor: '#fee2e2',
                    borderRadius: '6px',
                    borderLeft: '4px solid #dc2626'
                  }}>
                    <p style={{ fontWeight: '600', color: '#991b1b' }}>{item.itemName}</p>
                    <p style={{ fontSize: '12px', color: '#dc2626' }}>{item.availableKg.toLocaleString('en-PK')} KG / Min: {parseInt(item.minStockLevel || 50000).toLocaleString('en-PK')} KG</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Backup & Restore Section */}
        <div style={{ marginTop: '24px', padding: '20px', backgroundColor: darkMode ? '#1f2937' : '#e0f2fe', borderRadius: '8px', border: `2px solid ${darkMode ? '#0ea5e9' : '#0284c7'}` }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: darkMode ? '#f3f4f6' : '#0c4a6e', display: 'flex', alignItems: 'center', gap: '8px' }}>
            💾 Data Backup & Restore
          </h2>
          <p style={{ color: darkMode ? '#d1d5db' : '#155e75', marginBottom: '16px', fontSize: '14px' }}>
            Backup your data to a file that you can safely store and restore later. In case of browser issues or corruption, you can restore your data from the backup file.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={handleExport}
              style={{
                padding: '10px 20px',
                backgroundColor: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'all 0.3s'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#059669'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#10b981'}
            >
              📥 Download Backup
            </button>
            <button
              onClick={handleImportClick}
              style={{
                padding: '10px 20px',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'all 0.3s'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#2563eb'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#3b82f6'}
            >
              📤 Restore from Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>
          {backupMessage && (
            <div style={{
              marginTop: '12px',
              padding: '10px 12px',
              backgroundColor: backupMessage.includes('✓') ? '#dcfce7' : '#fee2e2',
              color: backupMessage.includes('✓') ? '#166534' : '#991b1b',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500'
            }}>
              {backupMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;