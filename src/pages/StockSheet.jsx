import React, { useState, useContext, useEffect } from 'react';
import { DataContext } from '../context/DataContext';
import { exportStockSheetPDF } from '../utils/pdfUtils';

const DRAFT_KEY = 'stockSheet_draft';

const emptyForm = () => ({
  itemName: '',
  itemRate: '',
  quantity: '',
  truckNumber: '',
  truckKraya: '',
  brokerName: '',
  brokery: '',
  expenses: '',
  date: new Date().toISOString().split('T')[0],
  minStockLevel: '50000'
});

const StockSheet = () => {
  const { stockSheets, addStock, updateStock, deleteStock, darkMode } = useContext(DataContext);
  const [showForm, setShowForm] = useState(false);
  const [searchItem, setSearchItem] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [hasDraft, setHasDraft] = useState(() => !!localStorage.getItem(DRAFT_KEY));

  const [formData, setFormData] = useState(() => {
    const draft = localStorage.getItem(DRAFT_KEY);
    return draft ? JSON.parse(draft) : emptyForm();
  });

  useEffect(() => {
    if (!editingId) {
      const isEmpty = !formData.itemName && !formData.itemRate && !formData.quantity;
      if (isEmpty) {
        localStorage.removeItem(DRAFT_KEY);
        setHasDraft(false);
      } else {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(formData));
        setHasDraft(true);
      }
    }
  }, [formData, editingId]);

  const handleAddStock = (e) => {
    e.preventDefault();
    
    if (!formData.itemName || !formData.itemRate || !formData.quantity) {
      alert('Please fill all required fields');
      return;
    }

    const quantityKg = parseInt(formData.quantity || 0);
    if (quantityKg === 0) {
      alert('Please enter quantity');
      return;
    }

    if (editingId) {
      updateStock(editingId, formData);
      setEditingId(null);
    } else {
      addStock(formData);
    }

    localStorage.removeItem(DRAFT_KEY);
    setHasDraft(false);
    setFormData(emptyForm());
    setShowForm(false);
  };

  const handleEdit = (stock) => {
    setFormData({
      ...stock,
      quantity: stock.totalKg // totalKg stores the quantity in KG
    });
    setEditingId(stock.id);
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    localStorage.removeItem(DRAFT_KEY);
    setHasDraft(false);
    setFormData(emptyForm());
    setEditingId(null);
    setShowForm(false);
  };

  const filteredStock = stockSheets.filter(stock =>
    stock.itemName.toLowerCase().includes(searchItem.toLowerCase())
  );

  const totalKg = filteredStock.reduce((sum, stock) => sum + stock.availableKg, 0);
  const totalValue = filteredStock.reduce((sum, stock) => sum + (stock.totalAmount || (stock.totalKg * stock.itemRate)), 0);
  const lowStockItems = filteredStock.filter(stock => stock.availableKg < parseInt(stock.minStockLevel || 50000));

  return (
    <div style={{ padding: '20px', backgroundColor: darkMode ? '#0d1117' : '#f0f4ff', minHeight: '100vh' }}>
      <div className='container'>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h1 className='page-title' style={{ marginBottom: 0 }}>📦 Stock Sheet</h1>
            <button onClick={() => exportStockSheetPDF(stockSheets)} className='btn btn-primary' disabled={stockSheets.length === 0}>📄 Export PDF</button>
          </div>

          {/* Stats */}
          <div className='grid grid-4'>
            <div className='stat-box'>
              <h3>Total Items</h3>
              <div className='value'>{filteredStock.length}</div>
            </div>
            <div className='stat-box green'>
              <h3>Total Quantity</h3>
              <div className='value'>{totalKg.toLocaleString('en-PK')} KG</div>
            </div>
            <div className='stat-box purple'>
              <h3>Stock Value</h3>
              <div className='value'>₨{totalValue.toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box red'>
              <h3>Low Stock</h3>
              <div className='value'>{lowStockItems.length}</div>
            </div>
          </div>

          {/* Low Stock Alert */}
          {lowStockItems.length > 0 && (
            <div className='alert alert-warning'>
              <span>⚠️</span>
              <div>
                <strong>Low Stock Alert!</strong><br/>
                {lowStockItems.map(item => item.itemName).join(', ')} need restocking
              </div>
            </div>
          )}
        </div>

        {/* Form & Search */}
        <div className='card'>
          <div className='flex flex-wrap' style={{ marginBottom: '16px' }}>
            <input
              type="text"
              placeholder="Search item..."
              value={searchItem}
              onChange={(e) => setSearchItem(e.target.value)}
              className='input-field'
              style={{ flex: '1', minWidth: '200px' }}
            />
            <button
              onClick={() => {
                if (showForm) handleCancelEdit();
                else setShowForm(true);
              }}
              className='btn btn-primary'
            >
              {showForm ? '✕ Cancel' : '+ Add Stock'}
            </button>
          </div>

          {/* Draft Banner */}
          {hasDraft && !showForm && !editingId && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', backgroundColor: darkMode ? '#1e3a5f' : '#dbeafe', borderRadius: '10px', marginBottom: '12px', border: '1px solid #3b82f6' }}>
              <span>📝</span>
              <span style={{ flex: 1, fontSize: '14px', color: darkMode ? '#93c5fd' : '#1e40af', fontWeight: '500' }}>You have an unsaved draft</span>
              <button onClick={() => setShowForm(true)} className='btn btn-primary' style={{ padding: '6px 14px', fontSize: '13px' }}>Resume Draft</button>
              <button onClick={handleCancelEdit} className='btn btn-secondary' style={{ padding: '6px 14px', fontSize: '13px' }}>Discard</button>
            </div>
          )}

          {showForm && (
            <form onSubmit={handleAddStock} className='form-section'>
              <h3 style={{ marginBottom: '16px', color: darkMode ? '#f0f4ff' : '#1e293b' }}>
                {editingId ? '✏️ Edit Stock' : '➕ Add New Stock'}
              </h3>

              <div className='form-grid'>
                <div className='input-group'>
                  <label>Item Name *</label>
                  <input
                    type="text"
                    value={formData.itemName}
                    onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                    className='input-field'
                    required
                  />
                </div>
                <div className='input-group'>
                  <label>Item Rate (per KG) *</label>
                  <input
                    type="number"
                    value={formData.itemRate}
                    onChange={(e) => setFormData({ ...formData, itemRate: e.target.value })}
                    className='input-field'
                    required
                  />
                </div>
                <div className='input-group'>
                  <label>Quantity (KG) *</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className='input-field'
                    placeholder="e.g., 50000"
                    required
                  />
                </div>
                <div className='input-group'>
                  <label>Min Stock Level (KG)</label>
                  <input
                    type="number"
                    value={formData.minStockLevel}
                    onChange={(e) => setFormData({ ...formData, minStockLevel: e.target.value })}
                    className='input-field'
                    placeholder="50000"
                  />
                </div>
                <div className='input-group'>
                  <label>Truck Number</label>
                  <input
                    type="text"
                    value={formData.truckNumber}
                    onChange={(e) => setFormData({ ...formData, truckNumber: e.target.value })}
                    className='input-field'
                  />
                </div>
                <div className='input-group'>
                  <label>Truck Kraya (₨)</label>
                  <input
                    type="number"
                    value={formData.truckKraya}
                    onChange={(e) => setFormData({ ...formData, truckKraya: e.target.value })}
                    className='input-field'
                  />
                </div>
                <div className='input-group'>
                  <label>Broker Name</label>
                  <input
                    type="text"
                    value={formData.brokerName}
                    onChange={(e) => setFormData({ ...formData, brokerName: e.target.value })}
                    className='input-field'
                  />
                </div>
                <div className='input-group'>
                  <label>Brokery (₨)</label>
                  <input
                    type="number"
                    value={formData.brokery}
                    onChange={(e) => setFormData({ ...formData, brokery: e.target.value })}
                    className='input-field'
                  />
                </div>
                <div className='input-group'>
                  <label>Expenses (₨) - Use (-) for negative values</label>
                  <input
                    type="number"
                    value={formData.expenses}
                    onChange={(e) => setFormData({ ...formData, expenses: e.target.value })}
                    className='input-field'
                    placeholder="e.g., 500 or -200"
                  />
                </div>
                <div className='input-group'>
                  <label>Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className='input-field'
                  />
                </div>
              </div>

              {/* Value Calculation */}
              {formData.itemRate && formData.quantity && (() => {
                const quantityKg = parseInt(formData.quantity) || 0;
                const ratePerKg = parseInt(formData.itemRate) || 0;
                const baseTotal = quantityKg * ratePerKg;
                const truckKraya = parseInt(formData.truckKraya) || 0;
                const brokery = parseInt(formData.brokery) || 0;
                const expenses = parseInt(formData.expenses) || 0;
                const finalTotal = baseTotal + truckKraya + brokery + expenses;

                return (
                  <div className='alert alert-info'>
                    <span>💰</span>
                    <div>
                      <strong>Stock Value: ₨{finalTotal.toLocaleString('en-PK')}</strong><br/>
                      <small>({quantityKg.toLocaleString('en-PK')} KG × ₨{ratePerKg}/KG) = ₨{baseTotal.toLocaleString('en-PK')}</small><br/>
                      {truckKraya !== 0 && (
                        <small>Truck Kraya: {truckKraya > 0 ? '+' : ''}₨{truckKraya.toLocaleString('en-PK')}</small>
                      )}
                      {brokery !== 0 && (
                        <small> | Brokery: +₨{brokery.toLocaleString('en-PK')}</small>
                      )}
                      {expenses !== 0 && (
                        <small> | Expenses: {expenses > 0 ? '+' : ''}₨{expenses.toLocaleString('en-PK')}</small>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className='flex' style={{ gap: '12px' }}>
                <button type="submit" className='btn btn-primary' style={{ flex: 1 }}>
                  {editingId ? '✓ Update Stock' : '✓ Add Stock'}
                </button>
                {editingId && (
                  <button 
                    type="button" 
                    onClick={handleCancelEdit}
                    className='btn btn-secondary'
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Table */}
        <div className='card'>
          {filteredStock.length === 0 ? (
            <p style={{ textAlign: 'center', color: darkMode ? '#94a3b8' : '#6b7280', padding: '40px' }}>No items found</p>
          ) : (
            <div className='table-wrapper'>
              <table>
                <thead>
                  <tr>
                    <th>Item Name</th>
                    <th>Rate/KG</th>
                    <th>Qty (KG)</th>
                    <th>Min Level (KG)</th>
                    <th>Stock Value</th>
                    <th>Truck Kraya</th>
                    <th>Brokery</th>
                    <th>Expenses</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStock.map(stock => {
                    const isLowStock = stock.availableKg < parseInt(stock.minStockLevel || 50000);
                    return (
                      <tr key={stock.id}>
                        <td><strong>{stock.itemName}</strong></td>
                        <td>₨{parseInt(stock.itemRate).toLocaleString('en-PK')}</td>
                        <td>{stock.totalKg.toLocaleString('en-PK')} KG</td>
                        <td>{parseInt(stock.minStockLevel || 50000).toLocaleString('en-PK')} KG</td>
                        <td><strong>₨{(stock.totalAmount || (stock.totalKg * stock.itemRate)).toLocaleString('en-PK')}</strong></td>
                        <td style={{ color: parseInt(stock.truckKraya) > 0 ? '#059669' : parseInt(stock.truckKraya) < 0 ? '#dc2626' : '#6b7280' }}>
                          {stock.truckKraya ? (parseInt(stock.truckKraya) > 0 ? '+' : '') + parseInt(stock.truckKraya).toLocaleString('en-PK') : '-'}
                        </td>
                        <td style={{ color: parseInt(stock.brokery) ? '#3b82f6' : '#6b7280', fontWeight: parseInt(stock.brokery) ? '600' : 'normal' }}>
                          {stock.brokery ? '₨' + parseInt(stock.brokery).toLocaleString('en-PK') : '-'}
                        </td>
                        <td style={{ color: parseInt(stock.expenses) > 0 ? '#059669' : parseInt(stock.expenses) < 0 ? '#dc2626' : '#6b7280' }}>
                          {stock.expenses ? (parseInt(stock.expenses) > 0 ? '+' : '') + '₨' + parseInt(stock.expenses).toLocaleString('en-PK') : '-'}
                        </td>
                        <td>
                          <span className={`badge ${isLowStock ? 'badge-warning' : 'badge-success'}`}>
                            {isLowStock ? '🔴 Low' : '✓ OK'}
                          </span>
                        </td>
                        <td>
                          <div className='flex'>
                            <button
                              onClick={() => handleEdit(stock)}
                              className='btn btn-secondary btn-small'
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteStock(stock.id)}
                              className='btn btn-danger btn-small'
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockSheet;