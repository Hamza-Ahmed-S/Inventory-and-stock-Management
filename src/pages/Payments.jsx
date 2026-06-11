import React, { useState, useContext, useMemo } from 'react';
import { DataContext } from '../context/DataContext';
import { exportPaymentsPDF, exportPartyPaymentsPDF } from '../utils/pdfUtils';

const emptyForm = (partyName = '') => ({
  name: partyName,
  amount: '',
  type: 'received',
  note: '',
  date: new Date().toISOString().split('T')[0]
});

const pk = (n) => Number(n || 0).toLocaleString('en-PK');

// Group payments by normalised party name; preserve display casing from first entry
function groupByParty(payments) {
  const map = {}; // key: normalised name → { displayName, entries[] }
  payments.forEach(p => {
    const key = (p.name || '').trim().toLowerCase();
    if (!key) return;
    if (!map[key]) map[key] = { displayName: (p.name || '').trim(), entries: [] };
    map[key].entries.push(p);
  });
  return map;
}

function partyStats(entries) {
  const received = entries.filter(e => e.type === 'received').reduce((s, e) => s + parseInt(e.amount || 0), 0);
  const paid     = entries.filter(e => e.type === 'paid').reduce((s, e) => s + parseInt(e.amount || 0), 0);
  return { received, paid, balance: received - paid };
}

const Payments = () => {
  const { payments, addStandalonePayment, deletePayment, darkMode } = useContext(DataContext);

  const [selectedKey, setSelectedKey]   = useState(null); // normalised party key
  const [showForm, setShowForm]         = useState(false);
  const [editingId, setEditingId]       = useState(null);
  const [formData, setFormData]         = useState(emptyForm());
  const [partySearch, setPartySearch]   = useState('');

  // ── derived data ────────────────────────────────────────────────────────────
  const grouped = useMemo(() => groupByParty(payments), [payments]);

  const sortedParties = useMemo(() =>
    Object.entries(grouped)
      .filter(([key]) => key.includes(partySearch.toLowerCase()))
      .sort((a, b) => a[1].displayName.localeCompare(b[1].displayName)),
    [grouped, partySearch]
  );

  const selectedParty = selectedKey ? grouped[selectedKey] : null;
  const selectedEntries = selectedParty
    ? [...selectedParty.entries].sort((a, b) => new Date(b.date) - new Date(a.date))
    : [];
  const selStats = selectedParty ? partyStats(selectedParty.entries) : null;

  // overall stats
  const totalReceived = payments.filter(p => p.type === 'received').reduce((s, p) => s + parseInt(p.amount || 0), 0);
  const totalPaid     = payments.filter(p => p.type === 'paid').reduce((s, p) => s + parseInt(p.amount || 0), 0);
  const netBalance    = totalReceived - totalPaid;

  // ── helpers ─────────────────────────────────────────────────────────────────
  const card = {
    backgroundColor: darkMode ? '#161b22' : '#ffffff',
    borderRadius: '14px',
    padding: '20px',
    boxShadow: darkMode ? '0 2px 12px rgba(0,0,0,0.4)' : '0 2px 12px rgba(0,0,0,0.07)',
    border: `1px solid ${darkMode ? '#21262d' : '#e2e8f0'}`
  };

  const openForm = (prefilledName = '', payment = null) => {
    if (payment) {
      setFormData(payment);
      setEditingId(payment.id);
    } else {
      setFormData(emptyForm(prefilledName));
      setEditingId(null);
    }
    setShowForm(true);
  };

  const handleCancel = () => {
    setFormData(emptyForm());
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.amount) {
      alert('Please fill required fields');
      return;
    }

    if (editingId) {
      const updated = payments.map(p =>
        p.id === editingId ? { ...formData, id: editingId, amount: parseInt(formData.amount) } : p
      );
      localStorage.setItem('trading_payments', JSON.stringify(updated));
      window.location.reload();
      return;
    }

    addStandalonePayment({ ...formData, amount: parseInt(formData.amount) });
    // keep selected party in sync after add
    const newKey = formData.name.trim().toLowerCase();
    setSelectedKey(newKey);
    handleCancel();
  };

  const handleDelete = (id) => {
    deletePayment(id);
    // if that was the last entry for the selected party, deselect
    if (selectedParty && selectedParty.entries.length === 1) setSelectedKey(null);
  };

  // ── render ──────────────────────────────────────────────────────────────────
  return (
    <div style={{ padding: '20px', backgroundColor: darkMode ? '#0d1117' : '#f0f4ff', minHeight: '100vh' }}>
      <div className='container'>

        {/* Page header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 className='page-title' style={{ marginBottom: 0 }}>💳 Payments</h1>
          <div className='flex'>
            <button
              onClick={() => exportPaymentsPDF(payments)}
              className='btn btn-secondary'
              disabled={payments.length === 0}
            >
              📄 Export All PDF
            </button>
            <button
              onClick={() => {
                if (showForm && !selectedKey) { handleCancel(); }
                else { setSelectedKey(null); setShowForm(true); setEditingId(null); setFormData(emptyForm('')); }
              }}
              className='btn btn-primary'
            >
              {showForm && !selectedKey ? '✕ Cancel' : '+ Add Payment'}
            </button>
          </div>
        </div>

        {/* Overall stats */}
        <div className='grid grid-4' style={{ marginBottom: '24px' }}>
          <div className='stat-box'>
            <h3>Total Payments</h3>
            <div className='value'>{payments.length}</div>
          </div>
          <div className='stat-box green'>
            <h3>Total Received</h3>
            <div className='value'>₨{pk(totalReceived)}</div>
          </div>
          <div className='stat-box red'>
            <h3>Total Paid</h3>
            <div className='value'>₨{pk(totalPaid)}</div>
          </div>
          <div className={`stat-box ${netBalance >= 0 ? 'green' : 'red'}`}>
            <h3>Net Balance</h3>
            <div className='value'>₨{pk(Math.abs(netBalance))}</div>
            <div style={{ fontSize: '11px', opacity: 0.7, marginTop: '2px' }}>
              {netBalance >= 0 ? '▲ In your favour' : '▼ You owe'}
            </div>
          </div>
        </div>

        {/* Global add form (no party context) */}
        {showForm && !selectedKey && (
          <PaymentForm
            formData={formData}
            setFormData={setFormData}
            editingId={editingId}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            nameEditable={true}
            darkMode={darkMode}
            card={card}
          />
        )}

        {/* Two-panel layout */}
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>

          {/* ── Left panel — party list ── */}
          <div style={{ ...card, width: '280px', flexShrink: 0 }}>
            <div style={{ marginBottom: '14px' }}>
              <input
                type='text'
                placeholder='Search parties...'
                value={partySearch}
                onChange={e => setPartySearch(e.target.value)}
                className='input-field'
                style={{ width: '100%', boxSizing: 'border-box' }}
              />
            </div>

            {sortedParties.length === 0 ? (
              <div className='empty-state' style={{ padding: '24px 0' }}>
                <div className='empty-state-icon'>💳</div>
                <div className='empty-state-text'>No parties yet</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {sortedParties.map(([key, party]) => {
                  const stats = partyStats(party.entries);
                  const isSelected = key === selectedKey;
                  return (
                    <button
                      key={key}
                      onClick={() => { setSelectedKey(key); setShowForm(false); }}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        backgroundColor: isSelected
                          ? (darkMode ? '#1f2937' : '#eff6ff')
                          : 'transparent',
                        borderLeft: isSelected ? '3px solid #2563eb' : '3px solid transparent',
                        transition: 'all 0.15s'
                      }}
                    >
                      <span style={{ fontWeight: 600, color: darkMode ? '#f1f5f9' : '#1e293b', fontSize: '14px' }}>
                        {party.displayName}
                      </span>
                      <span style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        color: stats.balance >= 0 ? '#10b981' : '#ef4444'
                      }}>
                        {stats.balance >= 0 ? '+' : '-'}₨{pk(Math.abs(stats.balance))}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Right panel — party detail ── */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {!selectedParty ? (
              <div style={{ ...card, textAlign: 'center', padding: '60px 20px' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>💳</div>
                <div style={{ fontSize: '16px', color: darkMode ? '#64748b' : '#94a3b8', fontWeight: 500 }}>
                  Select a party to view their payment details
                </div>
              </div>
            ) : (
              <>
                {/* Party header */}
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: darkMode ? '#f1f5f9' : '#1e293b' }}>
                      {selectedParty.displayName}
                    </h2>
                    <div className='flex'>
                      <button
                        onClick={() => exportPartyPaymentsPDF(selectedParty.displayName, selectedEntries)}
                        className='btn btn-secondary'
                        disabled={selectedEntries.length === 0}
                      >
                        📄 Export PDF
                      </button>
                      <button
                        onClick={() => { showForm ? handleCancel() : openForm(selectedParty.displayName); }}
                        className='btn btn-primary'
                      >
                        {showForm ? '✕ Cancel' : '+ Add Payment'}
                      </button>
                      <button
                        onClick={() => { handleCancel(); setSelectedKey(null); }}
                        className='btn btn-secondary'
                        title='Close party view'
                      >
                        ✕ Close
                      </button>
                    </div>
                  </div>

                  {/* Party stats */}
                  <div className='grid grid-3'>
                    <div className='stat-box green' style={{ padding: '14px' }}>
                      <h3>Received</h3>
                      <div className='value' style={{ fontSize: '18px' }}>₨{pk(selStats.received)}</div>
                    </div>
                    <div className='stat-box red' style={{ padding: '14px' }}>
                      <h3>Paid</h3>
                      <div className='value' style={{ fontSize: '18px' }}>₨{pk(selStats.paid)}</div>
                    </div>
                    <div className={`stat-box ${selStats.balance >= 0 ? 'green' : 'red'}`} style={{ padding: '14px' }}>
                      <h3>Balance</h3>
                      <div className='value' style={{ fontSize: '18px' }}>₨{pk(Math.abs(selStats.balance))}</div>
                      <div style={{ fontSize: '11px', opacity: 0.7, marginTop: '2px' }}>
                        {selStats.balance >= 0 ? '▲ In your favour' : '▼ You owe'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Add/edit form scoped to party */}
                {showForm && (
                  <PaymentForm
                    formData={formData}
                    setFormData={setFormData}
                    editingId={editingId}
                    onSubmit={handleSubmit}
                    onCancel={handleCancel}
                    nameEditable={false}
                    darkMode={darkMode}
                    card={card}
                  />
                )}

                {/* Entry table */}
                <div style={card}>
                  {selectedEntries.length === 0 ? (
                    <div className='empty-state'>
                      <div className='empty-state-icon'>💳</div>
                      <div className='empty-state-text'>No payments for this party</div>
                    </div>
                  ) : (
                    <div className='table-wrapper'>
                      <table>
                        <thead>
                          <tr>
                            <th>Type</th>
                            <th>Date</th>
                            <th>Amount</th>
                            <th>Note</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedEntries.map(payment => (
                            <tr key={payment.id}>
                              <td>
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '4px 10px',
                                  borderRadius: '20px',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  backgroundColor: payment.type === 'received' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.10)',
                                  color: payment.type === 'received' ? '#10b981' : '#ef4444'
                                }}>
                                  {payment.type === 'received' ? '📥 Received' : '📤 Paid'}
                                </span>
                              </td>
                              <td>{payment.date}</td>
                              <td>
                                <strong style={{ color: payment.type === 'received' ? '#10b981' : '#ef4444' }}>
                                  {payment.type === 'received' ? '+' : '-'}₨{pk(payment.amount)}
                                </strong>
                              </td>
                              <td style={{ color: darkMode ? '#64748b' : '#94a3b8', fontSize: '13px' }}>
                                {payment.note || '-'}
                              </td>
                              <td>
                                <div className='flex'>
                                  <button
                                    onClick={() => openForm(selectedParty.displayName, payment)}
                                    className='btn btn-secondary btn-small'
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDelete(payment.id)}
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
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

// ── Extracted form component ─────────────────────────────────────────────────
function PaymentForm({ formData, setFormData, editingId, onSubmit, onCancel, nameEditable, darkMode, card }) {
  return (
    <div style={{ ...card, marginBottom: '16px' }}>
      <h3 style={{ marginBottom: '16px', color: darkMode ? '#f0f4ff' : '#1e293b' }}>
        {editingId ? '✏️ Edit Payment' : '➕ Add Payment'}
      </h3>
      <form onSubmit={onSubmit}>
        {/* Type toggle */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          {['received', 'paid'].map(t => (
            <label
              key={t}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '15px',
                border: `2px solid ${formData.type === t ? (t === 'received' ? '#10b981' : '#ef4444') : (darkMode ? '#30363d' : '#e2e8f0')}`,
                backgroundColor: formData.type === t
                  ? (t === 'received' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.10)')
                  : (darkMode ? '#161b22' : '#f8fafc'),
                color: formData.type === t
                  ? (t === 'received' ? '#10b981' : '#ef4444')
                  : (darkMode ? '#64748b' : '#94a3b8'),
                transition: 'all 0.2s'
              }}
            >
              <input
                type='radio'
                name='type'
                value={t}
                checked={formData.type === t}
                onChange={() => setFormData({ ...formData, type: t })}
                style={{ display: 'none' }}
              />
              {t === 'received' ? '📥 Payment Received' : '📤 Payment Paid'}
            </label>
          ))}
        </div>

        <div className='form-grid'>
          <div className='input-group'>
            <label>Name *</label>
            <input
              type='text'
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className='input-field'
              placeholder='Person or company name'
              required
              disabled={!nameEditable}
              style={!nameEditable ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
              autoFocus={nameEditable}
            />
          </div>
          <div className='input-group'>
            <label>Amount (₨) *</label>
            <input
              type='number'
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className='input-field'
              placeholder='e.g. 50000'
              required
              autoFocus={!nameEditable}
            />
          </div>
          <div className='input-group'>
            <label>Note</label>
            <input
              type='text'
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              className='input-field'
              placeholder='Optional note'
            />
          </div>
          <div className='input-group'>
            <label>Date</label>
            <input
              type='date'
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className='input-field'
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
          <button type='submit' className='btn btn-primary' style={{ flex: 1 }}>
            {editingId ? '✓ Update Payment' : '✓ Add Payment'}
          </button>
          <button type='button' onClick={onCancel} className='btn btn-secondary'>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default Payments;
