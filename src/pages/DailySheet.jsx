import React, { useState, useContext, useEffect } from 'react';
import { DataContext } from '../context/DataContext';
import { exportDailySheetPDF } from '../utils/pdfUtils';

const DRAFT_KEY = 'dailySheet_draft';

const emptyForm = () => ({
  type: 'sale',
  partyName: '',
  itemName: '',
  itemRate: '',
  quantity: '',
  truckNumber: '',
  truckKraya: '',
  brokerName: '',
  brokery: '',
  expenses: '',
  date: new Date().toISOString().split('T')[0]
});

const DailySheet = () => {
  const { dailySheets, addDailyEntry, deleteDailyEntry, updateDailyEntry, darkMode } = useContext(DataContext);
  const [showForm, setShowForm] = useState(false);
  const [searchDate, setSearchDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchParty, setSearchParty] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [hasDraft, setHasDraft] = useState(() => !!localStorage.getItem(DRAFT_KEY));

  const [formData, setFormData] = useState(() => {
    const draft = localStorage.getItem(DRAFT_KEY);
    return draft ? JSON.parse(draft) : emptyForm();
  });

  useEffect(() => {
    if (!editingId) {
      const isEmpty = !formData.partyName && !formData.itemName && !formData.itemRate && !formData.quantity;
      if (isEmpty) {
        localStorage.removeItem(DRAFT_KEY);
        setHasDraft(false);
      } else {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(formData));
        setHasDraft(true);
      }
    }
  }, [formData, editingId]);

  const handleAddEntry = (e) => {
    e.preventDefault();
    
    if (!formData.partyName || !formData.itemName || !formData.itemRate || !formData.quantity) {
      alert('Please fill all required fields');
      return;
    }

    const quantityKg = parseInt(formData.quantity || 0);
    if (quantityKg === 0) {
      alert('Please enter quantity');
      return;
    }

    // Create entry with quantity in KG
    const entryData = {
      ...formData,
      quantity: quantityKg
    };

    if (editingId) {
      updateDailyEntry(editingId, entryData);
      setEditingId(null);
    } else {
      addDailyEntry(entryData);
    }

    localStorage.removeItem(DRAFT_KEY);
    setHasDraft(false);
    setFormData(emptyForm());
    setShowForm(false);
  };

  const handleEdit = (entry) => {
    setFormData({
      ...entry,
      quantity: entry.totalKg
    });
    setEditingId(entry.id);
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    localStorage.removeItem(DRAFT_KEY);
    setHasDraft(false);
    setFormData(emptyForm());
    setEditingId(null);
    setShowForm(false);
  };

  const filteredSheets = dailySheets.filter(entry => {
    const dateMatch = !searchDate || entry.date === searchDate;
    const partyMatch = !searchParty || entry.partyName.toLowerCase().includes(searchParty.toLowerCase());
    const typeMatch = filterType === 'all' || entry.type === filterType;
    return dateMatch && partyMatch && typeMatch;
  });

  const totalAmount = filteredSheets.reduce((sum, entry) => sum + entry.totalAmount, 0);
  const saleAmount = dailySheets.filter(e => e.type === 'sale').reduce((sum, entry) => sum + entry.totalAmount, 0);
  const purchaseAmount = dailySheets.filter(e => e.type === 'purchase').reduce((sum, entry) => sum + entry.totalAmount, 0);

  const exportToPDF = () => {
    exportDailySheetPDF(filteredSheets, saleAmount, purchaseAmount, totalAmount, searchDate);
  };

  return (
    <div style={{ padding: '20px', backgroundColor: darkMode ? '#0d1117' : '#f0f4ff', minHeight: '100vh' }}>
      <div className='container'>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 className='page-title'>📊 Daily Sheet</h1>

          {/* Stats */}
          <div className='grid grid-4'>
            <div className='stat-box green'>
              <h3>Total Entries</h3>
              <div className='value'>{dailySheets.length}</div>
            </div>
            <div className='stat-box'>
              <h3>Total Sales</h3>
              <div className='value'>₨{saleAmount.toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box orange'>
              <h3>Total Purchases</h3>
              <div className='value'>₨{purchaseAmount.toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box purple'>
              <h3>Net Total</h3>
              <div className='value'>₨{(saleAmount + purchaseAmount).toLocaleString('en-PK')}</div>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className='card'>
          <div className='flex flex-wrap' style={{ marginBottom: '16px' }}>
            <input
              type="date"
              value={searchDate}
              onChange={(e) => setSearchDate(e.target.value)}
              className='input-field'
              style={{ flex: '1', minWidth: '150px' }}
            />
            <input
              type="text"
              placeholder="Search party..."
              value={searchParty}
              onChange={(e) => setSearchParty(e.target.value)}
              className='input-field'
              style={{ flex: '1', minWidth: '200px' }}
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className='input-field'
            >
              <option value="all">All Types</option>
              <option value="sale">Sales Only</option>
              <option value="purchase">Purchases Only</option>
            </select>
            <button
              onClick={() => {
                if (showForm) handleCancelEdit();
                else setShowForm(true);
              }}
              className='btn btn-primary'
            >
              {showForm ? '✕ Cancel' : '+ Add Entry'}
            </button>
            <button
              onClick={exportToPDF}
              className='btn btn-secondary'
              disabled={filteredSheets.length === 0}
            >
              📥 Export PDF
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

          {/* Form */}
          {showForm && (
            <form onSubmit={handleAddEntry} className='form-section'>
              <h3 style={{ marginBottom: '16px', color: darkMode ? '#f3f4f6' : '#1f2937' }}>
                {editingId ? '✏️ Edit Entry' : '➕ Add New Entry'}
              </h3>

              {/* Type Selection */}
              <div style={{ marginBottom: '16px', display: 'flex', gap: '24px' }}>
                <label className='flex'>
                  <input
                    type="radio"
                    name="type"
                    value="sale"
                    checked={formData.type === 'sale'}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  />
                  <span style={{ marginLeft: '8px', fontWeight: '600' }}>🛒 Sale</span>
                </label>
                <label className='flex'>
                  <input
                    type="radio"
                    name="type"
                    value="purchase"
                    checked={formData.type === 'purchase'}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  />
                  <span style={{ marginLeft: '8px', fontWeight: '600' }}>📦 Purchase</span>
                </label>
              </div>

              {/* Form Grid */}
              <div className='form-grid'>
                <div className='input-group'>
                  <label>Party Name *</label>
                  <input
                    type="text"
                    value={formData.partyName}
                    onChange={(e) => setFormData({ ...formData, partyName: e.target.value })}
                    className='input-field'
                    required
                  />
                </div>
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
                  <label>Rate per KG *</label>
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
                    placeholder="e.g., 30210"
                    required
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
                  <label>Truck Kraya (₨) - Use (-) for negative values</label>
                  <input
                    type="number"
                    value={formData.truckKraya}
                    onChange={(e) => setFormData({ ...formData, truckKraya: e.target.value })}
                    className='input-field'
                    placeholder="e.g., 5000 or -2000"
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
                    placeholder="e.g., 1000 or -500"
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

              {/* Value Calculation - SIMPLE & CORRECT */}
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
                      <strong>Total Value: ₨{finalTotal.toLocaleString('en-PK')}</strong><br/>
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
                  {editingId ? '✓ Update Entry' : '✓ Add Entry'}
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
          {filteredSheets.length === 0 ? (
            <div className='empty-state'><div className='empty-state-icon'>📋</div><div className='empty-state-text'>No entries found for this filter</div></div>
          ) : (
            <div className='table-wrapper'>
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Party</th>
                    <th>Item</th>
                    <th>Qty (KG)</th>
                    <th>Rate/KG</th>
                    <th>Total Value</th>
                    <th>Truck Kraya</th>
                    <th>Brokery</th>
                    <th>Expenses</th>
                    <th>Truck</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSheets.map(entry => (
                    <tr key={entry.id}>
                      <td>
                        <span className={`badge badge-${entry.type}`}>
                          {entry.type === 'sale' ? '🛒 Sale' : '📦 Purchase'}
                        </span>
                      </td>
                      <td>{entry.date}</td>
                      <td><strong>{entry.partyName}</strong></td>
                      <td>{entry.itemName}</td>
                      <td>{entry.totalKg.toLocaleString('en-PK')} KG</td>
                      <td>₨{parseInt(entry.itemRate).toLocaleString('en-PK')}</td>
                      <td><strong>₨{Math.round(entry.totalAmount).toLocaleString('en-PK')}</strong></td>
                      <td style={{ color: entry.truckDetails?.truckKraya > 0 ? '#059669' : entry.truckDetails?.truckKraya < 0 ? '#dc2626' : '#6b7280' }}>
                        {entry.truckDetails?.truckKraya ? (entry.truckDetails.truckKraya > 0 ? '+' : '')+ entry.truckDetails.truckKraya.toLocaleString('en-PK') : '-'}
                      </td>
                      <td style={{ color: entry.truckDetails?.brokery ? '#3b82f6' : '#6b7280', fontWeight: entry.truckDetails?.brokery ? '600' : 'normal' }}>
                        {entry.truckDetails?.brokery ? '₨' + entry.truckDetails.brokery.toLocaleString('en-PK') : '-'}
                      </td>
                      <td style={{ color: entry.truckDetails?.expenses > 0 ? '#059669' : entry.truckDetails?.expenses < 0 ? '#dc2626' : '#6b7280' }}>
                        {entry.truckDetails?.expenses ? (entry.truckDetails.expenses > 0 ? '+' : '') + '₨' + entry.truckDetails.expenses.toLocaleString('en-PK') : '-'}
                      </td>
                      <td>{entry.truckDetails?.truckNumber || '-'}</td>
                      <td>
                        <div className='flex'>
                          <button
                            onClick={() => handleEdit(entry)}
                            className='btn btn-secondary btn-small'
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteDailyEntry(entry.id)}
                            className='btn btn-danger btn-small'
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DailySheet;