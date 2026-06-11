import React, { useState, useContext } from 'react';
import { DataContext } from '../context/DataContext';
import { exportPartyLedgerPDF } from '../utils/pdfUtils';

const PartyLedger = () => {
  const { partyLedgers, addPaymentToParty, editPaymentInParty, deletePaymentFromParty, deleteParty, darkMode } = useContext(DataContext);
  const [selectedParty, setSelectedParty] = useState(null);

  // Payment form state
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentNote, setPaymentNote] = useState('');

  // Edit payment state
  const [editingPaymentId, setEditingPaymentId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNote, setEditNote] = useState('');

  const resetPaymentForm = () => {
    setShowPaymentForm(false);
    setPaymentAmount('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentNote('');
  };

  const handleAddPayment = () => {
    const amount = parseInt(paymentAmount);
    if (!amount || amount <= 0) {
      alert('Enter a valid payment amount');
      return;
    }
    addPaymentToParty(selectedParty, amount, paymentDate, paymentNote);
    resetPaymentForm();
  };

  const handleStartEdit = (payment) => {
    setEditingPaymentId(payment.id);
    setEditAmount(String(payment.amount));
    setEditDate(payment.date);
    setEditNote(payment.note || '');
  };

  const handleSaveEdit = (partyName, paymentId) => {
    const amount = parseInt(editAmount);
    if (!amount || amount <= 0) {
      alert('Enter a valid amount');
      return;
    }
    editPaymentInParty(partyName, paymentId, amount, editDate, editNote);
    setEditingPaymentId(null);
  };

  const handleDeletePayment = (partyName, paymentId) => {
    if (!window.confirm('Delete this payment?')) return;
    deletePaymentFromParty(partyName, paymentId);
  };

  const handleDeleteParty = (partyName) => {
    if (!window.confirm(`Delete "${partyName}" and all their transactions? This cannot be undone.`)) return;
    deleteParty(partyName);
    if (selectedParty === partyName) setSelectedParty(null);
  };

  const totalPendingPayments = Object.values(partyLedgers).reduce((sum, ledger) => sum + Math.max(0, ledger.balance), 0);
  const partyCount = Object.keys(partyLedgers).length;

  return (
    <div style={{ padding: '20px', backgroundColor: darkMode ? '#0d1117' : '#f0f4ff', minHeight: '100vh' }}>
      <div className='container'>
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h1 className='page-title' style={{ marginBottom: 0 }}>👥 Party Ledger</h1>
            <div className='flex'>
              {selectedParty && <button onClick={() => exportPartyLedgerPDF(partyLedgers, selectedParty)} className='btn btn-secondary'>📄 Export Selected</button>}
              <button onClick={() => exportPartyLedgerPDF(partyLedgers, null)} className='btn btn-primary' disabled={partyCount === 0}>📄 Export All</button>
            </div>
          </div>

          {/* Stats */}
          <div className='grid grid-4'>
            <div className='stat-box'>
              <h3>Total Parties</h3>
              <div className='value'>{partyCount}</div>
            </div>
            <div className='stat-box green'>
              <h3>Total Sales</h3>
              <div className='value'>₨{Object.values(partyLedgers).reduce((sum, l) => sum + l.totalSale, 0).toLocaleString('en-PK')}</div>
            </div>
            <div className='stat-box orange'>
              <h3>Total Purchases</h3>
              <div className='value'>₨{Object.values(partyLedgers).reduce((sum, l) => sum + l.totalPurchase, 0).toLocaleString('en-PK')}</div>
            </div>
            <div className={`stat-box ${totalPendingPayments > 0 ? 'red' : 'green'}`}>
              <h3>Pending Payments</h3>
              <div className='value'>₨{totalPendingPayments.toLocaleString('en-PK')}</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '24px' }}>
          {/* Parties List */}
          <div className='card'>
            <h2 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '16px', color: darkMode ? '#f0f4ff' : '#1e293b' }}>Parties</h2>
            <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
              {Object.values(partyLedgers).length === 0 ? (
                <div className='empty-state'><div className='empty-state-icon'>👥</div><div className='empty-state-text'>No parties yet</div></div>
              ) : (
                Object.values(partyLedgers).map(ledger => (
                  <div key={ledger.partyName} style={{ position: 'relative', marginBottom: '6px' }}>
                    <button
                      onClick={() => { setSelectedParty(ledger.partyName); resetPaymentForm(); setEditingPaymentId(null); }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '12px 40px 12px 14px',
                        borderRadius: '10px',
                        border: selectedParty === ledger.partyName ? '2px solid #3b82f6' : `2px solid ${darkMode ? '#1e293b' : '#e2e8f0'}`,
                        cursor: 'pointer',
                        background: selectedParty === ledger.partyName
                          ? 'linear-gradient(135deg, #3b82f6, #2563eb)'
                          : darkMode ? '#1e293b' : 'white',
                        color: selectedParty === ledger.partyName ? 'white' : darkMode ? '#e2e8f0' : '#1e293b',
                        transition: 'all 0.2s',
                        boxShadow: selectedParty === ledger.partyName ? '0 4px 12px rgba(37,99,235,0.25)' : '0 1px 3px rgba(0,0,0,0.05)'
                      }}
                    >
                      <p style={{ fontWeight: 700, marginBottom: '4px', fontSize: '14px' }}>{ledger.partyName}</p>
                      <p style={{ fontSize: '12px', opacity: 0.75 }}>
                        Balance: ₨{ledger.balance.toLocaleString('en-PK')}
                      </p>
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteParty(ledger.partyName); }}
                      title="Delete party"
                      style={{
                        position: 'absolute',
                        top: '50%',
                        right: '10px',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '15px',
                        color: selectedParty === ledger.partyName ? 'rgba(255,255,255,0.7)' : '#ef4444',
                        padding: '4px',
                        lineHeight: 1
                      }}
                    >🗑️</button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Ledger Details */}
          <div>
            {selectedParty && partyLedgers[selectedParty] ? (
              <div>
                {/* Header */}
                <div className='card' style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h2 style={{ fontSize: '22px', fontWeight: 'bold', color: darkMode ? '#f0f4ff' : '#1e293b' }}>{selectedParty}</h2>
                    <div className='flex'>
                      <button
                        onClick={() => { setShowPaymentForm(!showPaymentForm); if (showPaymentForm) resetPaymentForm(); }}
                        className='btn btn-primary'
                      >
                        {showPaymentForm ? '✕ Cancel' : '+ Add Payment'}
                      </button>
                      <button onClick={() => handleDeleteParty(selectedParty)} className='btn btn-danger'>
                        🗑️ Delete Party
                      </button>
                    </div>
                  </div>

                  {/* Add Payment Form */}
                  {showPaymentForm && (
                    <div className='alert alert-info' style={{ marginBottom: '16px' }}>
                      <span>💳</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="number"
                            placeholder="Amount (₨)"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            className='input-field'
                            style={{ flex: '1', minWidth: '120px' }}
                            autoFocus
                            onKeyDown={(e) => e.key === 'Enter' && handleAddPayment()}
                          />
                          <input
                            type="date"
                            value={paymentDate}
                            onChange={(e) => setPaymentDate(e.target.value)}
                            className='input-field'
                            style={{ flex: '1', minWidth: '140px' }}
                          />
                          <input
                            type="text"
                            placeholder="Note (optional)"
                            value={paymentNote}
                            onChange={(e) => setPaymentNote(e.target.value)}
                            className='input-field'
                            style={{ flex: '2', minWidth: '150px' }}
                          />
                          <button onClick={handleAddPayment} className='btn btn-primary'>Confirm</button>
                          <button onClick={resetPaymentForm} className='btn btn-secondary'>Cancel</button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Summary Cards */}
                  <div className='grid grid-4'>
                    <div className='stat-box green'>
                      <h3>Total Sales</h3>
                      <div className='value'>₨{partyLedgers[selectedParty].totalSale.toLocaleString('en-PK')}</div>
                    </div>
                    <div className='stat-box orange'>
                      <h3>Total Purchases</h3>
                      <div className='value'>₨{partyLedgers[selectedParty].totalPurchase.toLocaleString('en-PK')}</div>
                    </div>
                    <div className='stat-box'>
                      <h3>Total Paid</h3>
                      <div className='value'>₨{partyLedgers[selectedParty].totalPaid.toLocaleString('en-PK')}</div>
                    </div>
                    <div className={`stat-box ${partyLedgers[selectedParty].balance > 0 ? 'red' : 'green'}`}>
                      <h3>Balance</h3>
                      <div className='value'>₨{partyLedgers[selectedParty].balance.toLocaleString('en-PK')}</div>
                    </div>
                  </div>
                </div>

                {/* Payments History */}
                <div className='card' style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px', color: darkMode ? '#f0f4ff' : '#1e293b' }}>
                    💳 Payment History ({(partyLedgers[selectedParty].payments || []).length})
                  </h3>
                  {(partyLedgers[selectedParty].payments || []).length === 0 ? (
                    <p style={{ color: darkMode ? '#94a3b8' : '#6b7280', fontSize: '14px' }}>No payments recorded yet.</p>
                  ) : (
                    <div className='table-wrapper'>
                      <table>
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Date</th>
                            <th>Amount</th>
                            <th>Note</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(partyLedgers[selectedParty].payments || []).map((payment, idx) => (
                            <tr key={payment.id}>
                              {editingPaymentId === payment.id ? (
                                <>
                                  <td>{idx + 1}</td>
                                  <td>
                                    <input
                                      type="date"
                                      value={editDate}
                                      onChange={(e) => setEditDate(e.target.value)}
                                      className='input-field'
                                      style={{ padding: '4px 8px', fontSize: '13px' }}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="number"
                                      value={editAmount}
                                      onChange={(e) => setEditAmount(e.target.value)}
                                      className='input-field'
                                      style={{ padding: '4px 8px', fontSize: '13px', width: '120px' }}
                                      autoFocus
                                      onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(selectedParty, payment.id)}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      value={editNote}
                                      onChange={(e) => setEditNote(e.target.value)}
                                      className='input-field'
                                      style={{ padding: '4px 8px', fontSize: '13px' }}
                                      placeholder="Note"
                                    />
                                  </td>
                                  <td>
                                    <div className='flex'>
                                      <button onClick={() => handleSaveEdit(selectedParty, payment.id)} className='btn btn-primary btn-small'>Save</button>
                                      <button onClick={() => setEditingPaymentId(null)} className='btn btn-secondary btn-small'>Cancel</button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td>{idx + 1}</td>
                                  <td>{payment.date}</td>
                                  <td><strong>₨{payment.amount.toLocaleString('en-PK')}</strong></td>
                                  <td style={{ color: darkMode ? '#94a3b8' : '#6b7280', fontSize: '13px' }}>{payment.note || '-'}</td>
                                  <td>
                                    <div className='flex'>
                                      <button onClick={() => handleStartEdit(payment)} className='btn btn-secondary btn-small'>Edit</button>
                                      <button onClick={() => handleDeletePayment(selectedParty, payment.id)} className='btn btn-danger btn-small'>Delete</button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Transaction History */}
                <div className='card'>
                  <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px', color: darkMode ? '#f0f4ff' : '#1e293b' }}>Transaction History</h3>
                  <div className='table-wrapper'>
                    <table>
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Date</th>
                          <th>Item</th>
                          <th>Qty (KG)</th>
                          <th>Rate</th>
                          <th>Amount</th>
                          <th>Truck #</th>
                          <th>Truck Kraya</th>
                          <th>Broker</th>
                          <th>Brokery</th>
                          <th>Expenses</th>
                        </tr>
                      </thead>
                      <tbody>
                        {partyLedgers[selectedParty].entries.map((entry, idx) => (
                          <tr key={idx}>
                            <td><span className={`badge badge-${entry.type}`}>{entry.type === 'sale' ? 'Sale' : 'Purchase'}</span></td>
                            <td>{entry.date}</td>
                            <td>{entry.itemName}</td>
                            <td>{entry.quantity.toLocaleString('en-PK')} KG</td>
                            <td>₨{entry.rate.toLocaleString()}</td>
                            <td><strong>₨{entry.total.toLocaleString()}</strong></td>
                            <td>{entry.truckDetails?.truckNumber || '-'}</td>
                            <td>{entry.truckDetails?.truckKraya ? '₨' + entry.truckDetails.truckKraya.toLocaleString('en-PK') : '-'}</td>
                            <td>{entry.truckDetails?.brokerName || '-'}</td>
                            <td>{entry.truckDetails?.brokery ? '₨' + entry.truckDetails.brokery.toLocaleString('en-PK') : '-'}</td>
                            <td>{entry.truckDetails?.expenses ? '₨' + entry.truckDetails.expenses.toLocaleString('en-PK') : '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className='card'>
                <div className='empty-state'>
                  <div className='empty-state-icon'>👈</div>
                  <div className='empty-state-text'>Select a party to view their ledger</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PartyLedger;
