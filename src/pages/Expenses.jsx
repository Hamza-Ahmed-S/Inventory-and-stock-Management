import React, { useState, useContext } from 'react';
import { DataContext } from '../context/DataContext';

const Expenses = () => {
  const { expenses, addExpense, updateExpense, deleteExpense, getTotalExpenses, darkMode } = useContext(DataContext);
  const [showForm, setShowForm] = useState(false);
  const [searchType, setSearchType] = useState('all');
  const [searchDate, setSearchDate] = useState(new Date().toISOString().split('T')[0]);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    expenseType: 'truck',
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const handleAddExpense = (e) => {
    e.preventDefault();
    
    if (!formData.expenseType || !formData.description || !formData.amount) {
      alert('Please fill all required fields');
      return;
    }

    const amount = parseInt(formData.amount || 0);
    if (amount === 0) {
      alert('Please enter a valid amount');
      return;
    }

    if (editingId) {
      updateExpense(editingId, formData);
      setEditingId(null);
    } else {
      addExpense(formData);
    }

    setFormData({
      expenseType: 'truck',
      description: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setShowForm(false);
  };

  const handleEdit = (expense) => {
    setFormData(expense);
    setEditingId(expense.id);
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    setFormData({
      expenseType: 'truck',
      description: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setEditingId(null);
    setShowForm(false);
  };

  const filteredExpenses = expenses.filter(expense => {
    const dateMatch = !searchDate || expense.date === searchDate;
    const typeMatch = searchType === 'all' || expense.expenseType === searchType;
    return dateMatch && typeMatch;
  });

  const totalExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const truckExpenses = filteredExpenses.filter(e => e.expenseType === 'truck').reduce((sum, exp) => sum + exp.amount, 0);
  const brokerageExpenses = filteredExpenses.filter(e => e.expenseType === 'brokery').reduce((sum, exp) => sum + exp.amount, 0);
  const otherExpenses = filteredExpenses.filter(e => e.expenseType === 'other').reduce((sum, exp) => sum + exp.amount, 0);

  const expenseTypeLabel = {
    truck: 'Truck/Transport',
    brokery: 'Brokery',
    other: 'Other'
  };

  const expenseTypeColor = {
    truck: '#f97316',
    brokery: '#8b5cf6',
    other: '#ef4444'
  };

  return (
    <div style={{ padding: '20px', backgroundColor: darkMode ? '#0d1117' : '#f0f4ff', minHeight: '100vh' }}>
      <div className='container'>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 className='page-title'>💸 Expenses</h1>

          {/* Stats */}
          <div className='grid grid-4'>
            <div className='stat-box orange'>
              <h3>Total Expenses</h3>
              <div className='value'>₨{getTotalExpenses().toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box orange'>
              <h3>Truck/Transport</h3>
              <div className='value'>₨{truckExpenses.toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box purple'>
              <h3>Brokery</h3>
              <div className='value'>₨{brokerageExpenses.toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box red'>
              <h3>Other</h3>
              <div className='value'>₨{otherExpenses.toLocaleString('en-PK')}</div>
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
            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              className='input-field'
            >
              <option value="all">All Types</option>
              <option value="truck">Truck/Transport</option>
              <option value="brokery">Brokery</option>
              <option value="other">Other</option>
            </select>
            <button
              onClick={() => {
                if (showForm) handleCancelEdit();
                else setShowForm(true);
              }}
              className='btn btn-primary'
            >
              {showForm ? '✕ Cancel' : '+ Add Expense'}
            </button>
          </div>

          {/* Form */}
          {showForm && (
            <form onSubmit={handleAddExpense} className='form-section'>
              <h3 style={{ marginBottom: '16px', color: darkMode ? '#f0f4ff' : '#1e293b' }}>
                {editingId ? '✏️ Edit Expense' : '➕ Add New Expense'}
              </h3>

              <div className='form-grid'>
                <div className='input-group'>
                  <label>Expense Type *</label>
                  <select
                    value={formData.expenseType}
                    onChange={(e) => setFormData({ ...formData, expenseType: e.target.value })}
                    className='input-field'
                    required
                  >
                    <option value="truck">Truck/Transport</option>
                    <option value="brokery">Brokery</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className='input-group'>
                  <label>Description *</label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className='input-field'
                    placeholder="e.g., Transport to Warehouse"
                    required
                  />
                </div>
                <div className='input-group'>
                  <label>Amount (₨) *</label>
                  <input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className='input-field'
                    placeholder="e.g., 5000"
                    required
                  />
                </div>
                <div className='input-group'>
                  <label>Date *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className='input-field'
                    required
                  />
                </div>
                <div className='input-group' style={{ gridColumn: '1 / -1' }}>
                  <label>Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className='input-field'
                    placeholder="Additional notes..."
                    style={{ resize: 'vertical', minHeight: '80px' }}
                  />
                </div>
              </div>

              <div className='flex' style={{ gap: '12px' }}>
                <button type="submit" className='btn btn-primary' style={{ flex: 1 }}>
                  {editingId ? '✓ Update Expense' : '✓ Add Expense'}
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
          {filteredExpenses.length === 0 ? (
            <p style={{ textAlign: 'center', color: darkMode ? '#94a3b8' : '#6b7280', padding: '40px' }}>No expenses found</p>
          ) : (
            <div className='table-wrapper'>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Notes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map(expense => (
                    <tr key={expense.id}>
                      <td>{expense.date}</td>
                      <td>
                        <span style={{
                          display: 'inline-block',
                          padding: '4px 12px',
                          borderRadius: '6px',
                          backgroundColor: expenseTypeColor[expense.expenseType],
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          {expenseTypeLabel[expense.expenseType]}
                        </span>
                      </td>
                      <td>{expense.description}</td>
                      <td>
                        <strong style={{ fontSize: '15px', color: '#ef4444' }}>
                          ₨{expense.amount.toLocaleString('en-PK')}
                        </strong>
                      </td>
                      <td style={{ fontSize: '12px', color: darkMode ? '#94a3b8' : '#6b7280' }}>{expense.notes || '-'}</td>
                      <td>
                        <button
                          onClick={() => handleEdit(expense)}
                          className='btn btn-secondary btn-small'
                          style={{ marginRight: '8px' }}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this expense?')) {
                              deleteExpense(expense.id);
                            }
                          }}
                          className='btn btn-danger btn-small'
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Summary */}
          {filteredExpenses.length > 0 && (
            <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: `2px solid ${darkMode ? '#4b5563' : '#e5e7eb'}` }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                <div style={{ padding: '12px', backgroundColor: darkMode ? '#1e293b' : '#f0f4ff', borderRadius: '6px' }}>
                  <p style={{ fontSize: '12px', color: darkMode ? '#94a3b8' : '#6b7280', marginBottom: '4px' }}>Filtered Total</p>
                  <p style={{ fontSize: '18px', fontWeight: 'bold', color: darkMode ? '#f0f4ff' : '#1e293b' }}>
                    ₨{totalExpenses.toLocaleString('en-PK')}
                  </p>
                </div>
                <div style={{ padding: '12px', backgroundColor: darkMode ? '#1e293b' : '#f0f4ff', borderRadius: '6px' }}>
                  <p style={{ fontSize: '12px', color: darkMode ? '#94a3b8' : '#6b7280', marginBottom: '4px' }}>Total Expenses (All)</p>
                  <p style={{ fontSize: '18px', fontWeight: 'bold', color: darkMode ? '#f0f4ff' : '#1e293b' }}>
                    ₨{getTotalExpenses().toLocaleString('en-PK')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Expenses;
