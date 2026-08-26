import React, { useState } from 'react';

export default function OtherModals({
  activeModal,
  setActiveModal,
  cropDataDB,
  dateInput,
  merchantDB,
  currentUserRole,
  saveData,
  deleteEntry,
  editEntry,
  farmers,
  notesDB,
  saveNotesData
}) {
  const [listMode, setListMode] = useState(false);
  const closeModal = () => setActiveModal("");

  // ================= Advance Logic =================
  const [advDate, setAdvDate] = useState(dateInput);
  const [advFarmerName, setAdvFarmerName] = useState('');
  const [advAmount, setAdvAmount] = useState('');

  const saveAdvance = (mode) => {
    if (!advDate || !advFarmerName || !advAmount) return;
    const a = parseFloat(advAmount);
    const finalAmt = mode === 'GIVE' ? a : -a;
    const newData = [...cropDataDB, { id: Date.now(), date: advDate, name: advFarmerName.trim(), type: 'advance', amount: finalAmt }];
    saveData(newData);
    setAdvAmount('');
    setAdvFarmerName('');
    alert("✅ उचल नोंदवली!");
  };

  const advanceList = cropDataDB
    .filter(e => e && e.type === 'advance')
    .sort((a,b) => new Date(b.date) - new Date(a.date));

  let totalAdv = 0;
  const advRows = advanceList.map(e => {
    const isGive = e.amount > 0;
    const col = isGive ? "#ea580c" : "#10b981";
    const lbl = isGive ? "दिली" : "जमा";
    const sign = isGive ? "" : "+ ";
    totalAdv += e.amount;

    return (
      <tr key={e.id}>
        <td style={{ fontWeight: 600, color: '#8e8e93' }}>{e.date}</td>
        <td style={{ fontWeight: 600 }}>{e.name}</td>
        <td style={{ color: col, fontWeight: 600 }}>{lbl}</td>
        <td style={{ fontWeight: 700, color: col }}>{sign}{Math.abs(e.amount)}</td>
        <td style={{ textAlign: 'center' }}>
          {listMode && (
            <>
              <button className="small-btn btn-edit" onClick={() => editEntry(e.id)}>✏️</button>
              <button className="small-btn btn-del" onClick={() => deleteEntry(e.id)}>🗑</button>
            </>
          )}
        </td>
      </tr>
    );
  });

  // ================= Notes Logic =================
  const [noteDate, setNoteDate] = useState(dateInput);
  const [noteText, setNoteText] = useState("");

  const saveNote = () => {
    if (!noteDate || !noteText.trim()) {
      alert("कृपया तारीख आणि नोंद टाका!");
      return;
    }
    const newData = [...(notesDB || []), { id: Date.now(), date: noteDate, text: noteText.trim() }];
    if (saveNotesData) saveNotesData(newData);
    setNoteText("");
    alert("✅ नोंद सेव्ह झाली!");
  };

  const deleteNote = (id) => {
    if (currentUserRole !== 'admin') { alert("❌ प्रवेश नाकारला!"); return; }
    if (prompt("ही नोंद डिलीट करण्यासाठी PIN टाका:") === ADMIN_PIN) {
      const newData = (notesDB || []).filter(e => e && e.id !== id);
      if (saveNotesData) saveNotesData(newData);
    }
  };

  const sortedNotes = [...(notesDB || [])].sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id);
  let lastNoteDate = "";
  const noteRows = sortedNotes.map(e => {
    const displayDate = (e.date !== lastNoteDate) ? (e.date.split('-').reverse().join('/')) : "";
    lastNoteDate = e.date;
    const btns = (currentUserRole === 'admin') ? <button className="small-btn btn-del" style={{ margin: '0 auto' }} onClick={() => deleteNote(e.id)}>🗑</button> : null;
    
    return (
      <tr key={e.id}>
        <td style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '12px', verticalAlign: 'top', paddingTop: '12px' }}>{displayDate}</td>
        <td style={{ fontWeight: 500, fontSize: '13px', whiteSpace: 'pre-wrap', verticalAlign: 'top', paddingTop: '12px', color: '#1e293b' }}>{e.text}</td>
        <td style={{ textAlign: 'center', verticalAlign: 'top', paddingTop: '12px' }}>{btns}</td>
      </tr>
    );
  });

  // ================= Bhade Logic =================
  const [bhadeMonth, setBhadeMonth] = useState(dateInput.slice(0, 7));
  const [bhadeInputs, setBhadeInputs] = useState({});

  let monthTotalBhade = 0;
  cropDataDB.forEach(e => {
      if (e && e.type === 'bhade' && e.date && e.date.startsWith(bhadeMonth)) {
          monthTotalBhade += (Number(e.amount) || 0);
      }
  });

  const deductBhadeInline = (fName) => {
      let amt = bhadeInputs[fName];
      if (amt && amt.trim() !== "") {
          let a = parseFloat(amt);
          if (isNaN(a) || a <= 0) { alert("❌ चुकीची रक्कम!"); return; }
          
          let bm = bhadeMonth;
          let d = new Date().toISOString().split('T')[0];
          if (bm) {
              let y = parseInt(bm.split('-')[0]); 
              let mo = parseInt(bm.split('-')[1]);
              let lastDay = new Date(y, mo, 0).getDate();
              d = `${y}-${String(mo).padStart(2,'0')}-${String(lastDay).padStart(2,'0')}`;
          }
          
          const newData = [...cropDataDB, {id: Date.now(), date: d, name: fName, type: 'bhade', amount: a}];
          saveData(newData);
          setBhadeInputs({...bhadeInputs, [fName]: ""});
      }
  };

  const deleteBhadePrompt = (fName, entryId) => {
      if(window.confirm(`⚠️ तुम्ही ${fName} ची गाडी भाड्याची नोंद खरोखर डिलीट करू इच्छिता का?`)) {
          const newData = cropDataDB.filter(e => e.id !== entryId);
          saveData(newData);
      }
  };

  const editBhadePrompt = (fName, entryId, currentAmount) => {
      let amt = prompt(`🚚 ${fName} चे गाडी भाडे बदला:`, currentAmount);
      if (amt !== null && amt.trim() !== "") {
          let a = parseFloat(amt);
          if(isNaN(a) || a <= 0) { alert("❌ चुकीची रक्कम!"); return; }
          let newData = [...cropDataDB];
          let idx = newData.findIndex(e => e.id === entryId);
          if(idx > -1) {
              newData[idx].amount = a;
              saveData(newData);
          }
      }
  };

  const [expandedBhade, setExpandedBhade] = useState({});
  const toggleBhadeExpand = (fName) => {
      setExpandedBhade({...expandedBhade, [fName]: !expandedBhade[fName]});
  };

  const bhadeRows = farmers.map(f => {
      if (!f) return null;
      let cropTotal = 0; let bhadeTotal = 0; let payTotal = 0; let hasDataForMonth = false;
      let bhadeEntryId = null; let bhadeEntryAmount = 0;
      
      cropDataDB.forEach(e => {
          if (e && e.name === f) {
              if (bhadeMonth && (!e.date || !e.date.startsWith(bhadeMonth))) return;
              if (bhadeMonth && e.date && e.date.startsWith(bhadeMonth)) hasDataForMonth = true;
              
              if (e.type === 'crop') cropTotal += (Number(e.total) || 0);
              else if (e.type === 'bhade') {
                  bhadeTotal += (Number(e.amount) || 0);
                  bhadeEntryId = e.id;
                  bhadeEntryAmount = e.amount;
              } else if (e.type === 'payment') {
                  payTotal += (Number(e.amount) || 0);
              }
          }
      });
      
      let tenPercentDeduction = Math.round((cropTotal * 0.10) / 5) * 5;
      let afterCommission = cropTotal - tenPercentDeduction;
      let total = afterCommission - payTotal - bhadeTotal;
      
      if (bhadeMonth && !hasDataForMonth) return null;
      
      return (
          <React.Fragment key={f}>
              <tr style={{ cursor: 'pointer' }} onClick={() => toggleBhadeExpand(f)}>
                  <td style={{ fontWeight: 700, color: '#1e293b', padding: '10px', display: 'flex', alignItems: 'center' }}>
                      {f} {bhadeEntryId && <span style={{ color: '#2563eb', marginLeft: '5px', fontSize: '16px' }} title="गाडी भाडे वजा झाले आहे">✔</span>}
                      <span style={{ fontSize: '10px', color: '#db2777', marginLeft: 'auto' }}>▼</span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 800, color: '#db2777', padding: '10px' }}>
                      ₹ {total.toLocaleString('en-IN')}
                  </td>
              </tr>
              {expandedBhade[f] && (
                  <tr style={{ background: '#fdf2f8' }}>
                      <td colSpan="2" style={{ padding: '10px', fontSize: '13px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#1e293b' }}>
                              <span>एकूण रक्कम (कमिशन वजा करून):</span><span style={{ fontWeight: 700 }}>₹ {afterCommission.toLocaleString('en-IN')}</span>
                          </div>
                          {payTotal > 0 && (
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#059669' }}>
                                  <span>पैसे जमा:</span><span style={{ fontWeight: 700 }}>- ₹ {payTotal.toLocaleString('en-IN')}</span>
                              </div>
                          )}
                          {bhadeEntryId ? (
                              <>
                                  <hr style={{ border: 0, borderTop: '1px solid #fbcfe8', margin: '5px 0' }} />
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', alignItems: 'center' }}>
                                      <span style={{ color: '#8e8e93' }}>वजा केलेले गाडी भाडे:</span>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                          <span style={{ fontWeight: 800, color: '#db2777', fontSize: '16px' }}>- ₹{bhadeEntryAmount}</span>
                                          <span onClick={() => editBhadePrompt(f, bhadeEntryId, bhadeEntryAmount)} style={{ cursor: 'pointer', fontSize: '16px' }} title="बदला">✏️</span>
                                          <span onClick={() => deleteBhadePrompt(f, bhadeEntryId)} style={{ cursor: 'pointer', fontSize: '16px' }} title="डिलीट करा">🗑️</span>
                                      </div>
                                  </div>
                              </>
                          ) : (
                              <div style={{ display: 'flex', marginTop: '10px' }}>
                                  <input type="number" placeholder="भाडे रक्कम टाका" value={bhadeInputs[f] || ""} onChange={(e) => setBhadeInputs({...bhadeInputs, [f]: e.target.value})} style={{ flex: 1, padding: '8px', border: '1px solid #fbcfe8', borderRadius: '8px 0 0 8px', fontWeight: 700, fontSize: '14px', outline: 'none', textAlign: 'center' }} />
                                  <button onClick={() => deductBhadeInline(f)} style={{ background: '#db2777', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '0 8px 8px 0', fontWeight: 700, cursor: 'pointer' }}>➕ वजा करा</button>
                              </div>
                          )}
                      </td>
                  </tr>
              )}
          </React.Fragment>
      );
  });

  // ================= Monthly Report Logic =================
  const [reportMonth, setReportMonth] = useState("");
  let monthFarmerTotal = 0;
  let monthMerchantTotal = 0;
  if (reportMonth) {
     cropDataDB.forEach(e => {
        if (e && e.type === 'crop' && e.date && e.date.startsWith(reportMonth)) {
           monthFarmerTotal += (Number(e.total) || 0);
        }
     });
     merchantDB.forEach(e => {
        if (e && e.type === 'bill' && e.date && e.date.startsWith(reportMonth)) {
           monthMerchantTotal += (Number(e.total) || 0);
        }
     });
  }

  // ================= Today Summary Logic =================
  let tP = 0, tA = 0, tFw = 0;
  cropDataDB.forEach(e => {
      if (!e) return;
      if (e.type === 'advance') tA += (Number(e.amount) || 0);
      else if (e.type === 'crop' && e.date === dateInput) {
          tP += (Number(e.total) || 0);
          tFw += (Number(e.weight) || 0);
      }
  });

  let tS = 0, pV = 0, tMw = 0;
  merchantDB.forEach(e => {
      if (!e) return;
      if (e.type === 'payment') pV -= (Number(e.amount) || 0);
      else {
          if (e.date === dateInput) {
              tS += (Number(e.total) || 0);
              if (!e.merType || e.merType === 'नि') tMw += (Number(e.weight) || 0);
          }
          pV += (Number(e.total) || 0);
      }
  });

  // ================= Profit / Commission Logic =================
  const marathiMonths = ["जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर"];
  let profitData = [];
  let totalCommission = 0;
  if (activeModal === 'profitModal') {
      let monthTotals = {};
      cropDataDB.forEach(e => {
          if (e && e.type === 'crop' && e.date) {
              let yyyy_mm = e.date.substring(0, 7);
              if (!monthTotals[yyyy_mm]) monthTotals[yyyy_mm] = 0;
              monthTotals[yyyy_mm] += (Number(e.total) || 0);
          }
      });
      let sortedMonths = Object.keys(monthTotals).sort((a, b) => b.localeCompare(a));
      profitData = sortedMonths.map(m => {
          let mTotal = monthTotals[m];
          let comm = Math.round((mTotal * 0.10) / 5) * 5;
          totalCommission += comm;
          let mParts = m.split('-');
          let mName = marathiMonths[parseInt(mParts[1]) - 1] + " " + mParts[0];
          return { name: mName, comm };
      });
  }

  // ================= Recent Jama Logic =================
  let recentJamaList = [];
  if (activeModal === 'recentJamaModal') {
      recentJamaList = merchantDB
          .filter(e => e && e.type === 'payment' && e.amount)
          .sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id)
          .slice(0, 30);
  }

  // ================= Advance List Logic =================
  let advGrouped = {};
  let advGrandTot = 0;
  let advNames = [];
  if (activeModal === 'advListModal') {
      cropDataDB.filter(e => e && e.type === 'advance').forEach(e => {
          if (!advGrouped[e.name]) advGrouped[e.name] = 0;
          advGrouped[e.name] += (Number(e.amount) || 0);
          advGrandTot += (Number(e.amount) || 0);
      });
      advNames = Object.keys(advGrouped).sort((a, b) => advGrouped[b] - advGrouped[a]);
  }

  const [activeAdvHistoryName, setActiveAdvHistoryName] = useState("");
  const [isAdvHistMode, setIsAdvHistMode] = useState(false);

  let advHistoryData = [];
  if (activeModal === 'advHistoryModal') {
      advHistoryData = cropDataDB.filter(e => e && e.type === 'advance' && e.name === activeAdvHistoryName)
                                 .sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  return (
    <>
      {activeModal === 'advModal' && (
        <div className="modal show no-print">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: 'var(--danger)' }}>💰 Advance (उचल)</h3>
            <div className="section-box" style={{ background: '#fef2f2' }}>
              <div className="input-group" style={{ marginBottom: '10px' }}>
                <label>Date:</label>
                <input type="date" value={advDate} onChange={e => setAdvDate(e.target.value)} />
              </div>
              <div className="input-group" style={{ marginBottom: '10px' }}>
                <label>Name:</label>
                <input type="text" list="farmerList" value={advFarmerName} onChange={e => setAdvFarmerName(e.target.value)} />
                {farmers && (
                  <datalist id="farmerList">
                    {farmers.map((f, i) => <option key={i} value={f} />)}
                  </datalist>
                )}
              </div>
              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label>Amount (₹):</label>
                <input type="number" value={advAmount} onChange={e => setAdvAmount(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn-add bg-gradient-red" style={{ flex: 1 }} onClick={() => saveAdvance('GIVE')}>दिली (+)</button>
                <button className="btn-add bg-gradient-green" style={{ flex: 1 }} onClick={() => saveAdvance('TAKE')}>जमा (-)</button>
              </div>
            </div>
            <button className="btn-add" style={{ background: '#1c1c1e' }} onClick={() => setActiveModal('advListModal')}>📜 List</button>
          </div>
        </div>
      )}

      {activeModal === 'advListModal' && (
        <div className="modal show no-print">
            <div className="modal-content" style={{ maxWidth: '450px', padding: '0', overflow: 'hidden', border: 'none' }}>
                <div style={{ background: '#fff7ed', borderBottom: '2px solid #fdba74', padding: '25px 20px', color: '#ea580c', textAlign: 'center', position: 'relative' }}>
                    <div className="close-icon" onClick={closeModal} style={{ background: 'rgba(234,88,12,0.1)', color: '#ea580c', top: '12px', right: '12px' }}>✕</div>
                    <h3 style={{ margin: '0', fontSize: '22px', fontWeight: 800 }}>📜 Advance</h3>
                    <div style={{ marginTop: '8px', fontSize: '15px', fontWeight: 700, opacity: 0.95, background: 'rgba(234,88,12,0.1)', display: 'inline-block', padding: '4px 12px', borderRadius: '20px', color: '#c2410c' }}>
                        एकूण बाकी: ₹ {advGrandTot.toLocaleString('en-IN')}
                    </div>
                </div>
                <div className="table-container" style={{ maxHeight: '55vh', overflowY: 'auto', padding: '15px 10px', background: '#f8fafc', border: 'none', boxShadow: 'none' }}>
                    <table className="styled-table" style={{ margin: '0', boxShadow: 'none', border: 'none' }}>
                        <tbody>
                            {advNames.length === 0 ? (
                                <tr><td colSpan="2" style={{ textAlign: 'center', color: '#8e8e93', fontWeight: 600, padding: '20px' }}>नोंद नाही (No records)</td></tr>
                            ) : (
                                advNames.map(name => {
                                    let tot = advGrouped[name];
                                    if (tot === 0) return null;
                                    let col = tot > 0 ? "#ea580c" : "#10b981";
                                    let text = tot < 0 ? "(जमा) " : "";
                                    let absTot = Math.abs(tot).toLocaleString('en-IN');
                                    return (
                                        <tr key={name} className='premium-row' onClick={() => { setActiveAdvHistoryName(name); setActiveModal('advHistoryModal'); }} style={{ cursor: 'pointer' }}>
                                            <td style={{ fontWeight: 700, color: '#1e293b' }}>
                                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                                    <div className="user-avatar" style={{ background: '#fff7ed', color: '#ea580c', width: '34px', height: '34px', fontWeight: 800, fontSize: '16px' }}>👤</div>
                                                    <span style={{ marginLeft: '10px', fontSize: '15px' }}>{name}</span>
                                                </div>
                                            </td>
                                            <td style={{ fontWeight: 800, color: col, textAlign: 'right', verticalAlign: 'middle', fontSize: '15px' }}>{text}₹ {absTot}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}

      {activeModal === 'advHistoryModal' && (
        <div className="modal show no-print">
            <div className="modal-content" style={{ maxWidth: '400px', padding: '15px' }}>
                <div className="close-icon" onClick={() => setActiveModal('advListModal')}>✕</div>
                <h3 style={{ color: 'var(--danger)', marginBottom: '15px', textAlign: 'center' }}>{activeAdvHistoryName} (उचल)</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <span style={{ fontWeight: 800, fontSize: '16px', color: '#1e293b' }}>History</span>
                    <button className="small-btn bg-gradient-orange" onClick={() => setIsAdvHistMode(!isAdvHistMode)}>
                        {isAdvHistMode ? "❌ Done" : "✏️ Edit"}
                    </button>
                </div>
                {(() => {
                    const formatDateStr = (dStr) => {
                        if (!dStr) return "";
                        const p = dStr.split('-');
                        if (p.length !== 3) return dStr;
                        return `${p[2]}/${p[1]}/${p[0].slice(2)}`;
                    };

                    let runningTotal = 0;
                    let cards = [];
                    
                    let sortedAdvHistory = [...advHistoryData].sort((a,b) => new Date(a.date) - new Date(b.date));

                    if (sortedAdvHistory.length === 0) {
                        cards.push(<div key="nodata" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>No Data Found</div>);
                    } else {
                        sortedAdvHistory.forEach(e => {
                            let isGive = e.amount > 0;
                            let runningBalanceBefore = runningTotal;
                            runningTotal += e.amount;
                            let runningBalanceAfter = runningTotal;
                            
                            let amountColor = isGive ? '#ea580c' : '#059669';
                            
                            cards.push(
                                <div key={e.id} style={{ background: '#f8fafc', padding: '12px', marginBottom: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <span style={{ fontWeight: 700, color: '#64748b', fontSize: '14px' }}>{formatDateStr(e.date)}</span>
                                        <span style={{ fontWeight: 800, color: amountColor, fontSize: '14px', background: isGive ? '#fffbeb' : '#ecfdf5', padding: '2px 8px', borderRadius: '4px' }}>
                                            {isGive ? 'उचल' : 'जमा'}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#475569', marginBottom: '4px' }}>
                                        <span>मागील बाकी :</span>
                                        <span style={{ fontWeight: 600 }}>{runningBalanceBefore}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: 700, color: amountColor, marginBottom: '6px' }}>
                                        <span>{isGive ? 'नवीन उचल (+):' : 'नवीन जमा (-):'}</span>
                                        <span>{Math.abs(e.amount)}</span>
                                    </div>
                                    <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '6px', display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '16px', color: '#1e293b' }}>
                                        <span>एकूण बाकी :</span>
                                        <span style={{ color: '#1d4ed8' }}>{runningBalanceAfter}</span>
                                    </div>
                                    {isAdvHistMode && (
                                        <div style={{ textAlign: 'right', marginTop: '10px', borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
                                            <button className="small-btn btn-del" onClick={() => deleteEntry(e.id)} style={{ padding: '4px 10px', fontSize: '13px' }}>🗑 Delete</button>
                                        </div>
                                    )}
                                </div>
                            );
                        });
                    }
                    
                    let totPrefix = runningTotal < 0 ? "जास्त जमा :" : "सध्याची अंतिम बाकी :";
                    
                    return (
                        <>
                            <div style={{ maxHeight: '55vh', overflowY: 'auto', paddingRight: '5px' }}>
                                {cards}
                            </div>
                            <div style={{ marginTop: '15px', background: '#e0f2fe', border: '2px solid #3b82f6', borderRadius: '10px', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 6px rgba(59,130,246,0.2)' }}>
                                <span style={{ fontWeight: 700, fontSize: '15px', color: '#1d4ed8' }}>{totPrefix}</span>
                                <span style={{ color: '#fff', background: '#2563eb', padding: '6px 14px', borderRadius: '8px', fontWeight: 800, fontSize: '20px' }}>
                                    ₹ {Math.abs(runningTotal)}
                                </span>
                            </div>
                        </>
                    );
                })()}
            </div>
        </div>
      )}



      {activeModal === 'monthlyReportModal' && (
        <div className="modal show no-print">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: 'var(--primary)' }}>📊 मासिक रिपोर्ट</h3>
            <div className="section-box" style={{ background: '#eff6ff' }}>
              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label>महिना निवडा:</label>
                <input type="month" value={reportMonth} onChange={e => setReportMonth(e.target.value)} />
              </div>
              <div className="dashboard-grid" style={{ marginBottom: 0 }}>
                <div className="dash-card" style={{ border: '1px solid #3b82f6' }}>
                  <span className="dash-title" style={{ color: '#3b82f6' }}>शेतकरी खरेदी (रक्कम)</span>
                  <span className="dash-value text-blue">₹ {monthFarmerTotal}</span>
                </div>
                <div className="dash-card" style={{ border: '1px solid #f59e0b' }}>
                  <span className="dash-title" style={{ color: '#f59e0b' }}>व्यापारी विक्री (रक्कम)</span>
                  <span className="dash-value text-orange">₹ {monthMerchantTotal}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}



      {activeModal === 'todaySummaryModal' && (
        <div className="modal show no-print">
            <div className="modal-content">
                <div className="close-icon" onClick={closeModal}>✕</div>
                <h3 style={{ color: 'var(--primary)' }}>📈 आजचा अहवाल</h3>
                <p style={{ textAlign: 'center', fontSize: '12px', color: '#64748b', marginBottom: '15px' }}>आजचे तुमचे सर्व मुख्य व्यवहार खालीलप्रमाणे आहेत.</p>
                
                <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: 0 }}>
                    <div className="dash-card" style={{ border: '1px solid #3b82f6' }}><span className="dash-title" style={{ color: '#3b82f6' }}>आजची खरेदी</span><span className="dash-value text-blue">₹ {tP.toLocaleString('en-IN')}</span></div>
                    <div className="dash-card" style={{ border: '1px solid #f59e0b' }}><span className="dash-title" style={{ color: '#f59e0b' }}>आजची विक्री</span><span className="dash-value text-orange">₹ {tS.toLocaleString('en-IN')}</span></div>
                    <div className="dash-card"><span className="dash-title">वजन (शेतकरी)</span><span className="dash-value text-blue">{tFw} Kg</span></div>
                    <div className="dash-card"><span className="dash-title">वजन (व्यापारी)</span><span className="dash-value text-orange">{tMw} Kg</span></div>
                    <div className="dash-card" style={{ border: '1px solid #10b981' }}><span className="dash-title" style={{ color: '#10b981' }}>एकूण उचल</span><span className="dash-value text-green">₹ {tA.toLocaleString('en-IN')}</span></div>
                    <div className="dash-card" style={{ border: '1px solid #ef4444', background: '#fef2f2' }}><span className="dash-title" style={{ color: '#ef4444' }}>एकूण येणे बाकी ⚠️</span><span className="dash-value text-red">₹ {pV.toLocaleString('en-IN')}</span></div>
                </div>
            </div>
        </div>
      )}

      {activeModal === 'profitModal' && (
        <div className="modal show no-print">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: '#0f766e' }}>💸 Profit (कमिशन)</h3>
            <div style={{ background: '#ccfbf1', padding: '15px', borderRadius: '12px', textAlign: 'center', marginBottom: '15px' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#115e59', marginBottom: '5px' }}>एकूण कमिशन (Total)</div>
                <div style={{ fontSize: '28px', fontWeight: 800, color: '#0f766e', marginBottom: '10px' }}>
                    ₹ {totalCommission.toLocaleString('en-IN')}
                </div>
            </div>
            <div className="table-container" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
              <table className="styled-table">
                <thead>
                  <tr>
                    <th>महिना</th>
                    <th style={{ textAlign: 'right' }}>कमिशन (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {profitData.length === 0 ? (
                    <tr>
                      <td colSpan="2" style={{ textAlign: 'center', padding: '15px', color: '#94a3b8' }}>
                        कोणतीही नोंद नाही
                      </td>
                    </tr>
                  ) : (
                    profitData.map((p, i) => (
                      <tr key={i}>
                        <td>{p.name}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success)' }}>
                          ₹ {p.comm.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'recentJamaModal' && (
        <div className="modal show no-print">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: '#8b5cf6' }}>🕒 Recent Jama</h3>
            <p style={{ textAlign: 'center', fontSize: '12px', color: '#64748b' }}>Last 30 Trader Payments</p>
            <div className="table-container" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
              <table className="styled-table">
                <tbody>
                  {recentJamaList.length === 0 ? (
                    <tr><td style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>कोणतीही अलीकडील जमा नोंद नाही</td></tr>
                  ) : (
                    recentJamaList.map((p, index) => {
                      let currentTotal = 0;
                      merchantDB.forEach(e => {
                          if(e && e.name === p.name) {
                              if(e.type === 'payment') currentTotal -= Number(e.amount);
                              else currentTotal += (Number(e.total) || 0);
                          }
                      });
                      
                      let col = currentTotal > 0 ? "#ea580c" : (currentTotal < 0 ? "#10b981" : "#1e293b");
                      let beforeTotal = currentTotal + Number(p.amount);
                      
                      return (
                        <React.Fragment key={p.id}>
                          <tr className='premium-row' onClick={() => setExpandedJama(expandedJama === p.id ? null : p.id)} style={{ cursor: 'pointer' }}>
                              <td style={{ fontWeight: 700, color: '#1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center' }}>
                                      <div className="user-avatar" style={{ background: '#f3e8ff', color: '#8b5cf6', width: '34px', height: '34px', fontWeight: 800, fontSize: '16px' }}>🏢</div>
                                      <span style={{ marginLeft: '10px', fontSize: '15px' }}>{p.name}</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center' }}>
                                      <span style={{ color: '#059669', fontWeight: 800, fontSize: '15px', marginRight: '8px' }}>₹ {Number(p.amount).toLocaleString('en-IN')}</span>
                                      <span style={{ fontSize: '10px', color: '#8b5cf6' }}>▼</span>
                                  </div>
                              </td>
                          </tr>
                          {expandedJama === p.id && (
                            <tr style={{ background: '#faf5ff' }}>
                                <td style={{ padding: '15px', fontSize: '14px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#475569' }}><span>तारीख:</span><span style={{ fontWeight: 600 }}>{formatDateStr(p.date)}</span></div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#1e293b' }}><span>एकूण रक्कम:</span><span style={{ fontWeight: 700 }}>₹ {beforeTotal.toLocaleString('en-IN')}</span></div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#059669' }}><span>जमा रक्कम:</span><span style={{ fontWeight: 800, fontSize: '16px' }}>- ₹ {Number(p.amount).toLocaleString('en-IN')}</span></div>
                                    <hr style={{ border: 0, borderTop: '1px dashed #d8b4fe', margin: '8px 0' }} />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: col }}><span>उर्वरित बाकी:</span><span style={{ fontWeight: 800, fontSize: '15px' }}>₹ {Math.abs(currentTotal).toLocaleString('en-IN')}</span></div>
                                    <div style={{ textAlign: 'right', marginTop: '10px' }}>
                                        <button className="small-btn btn-del" onClick={() => deleteMerchantEntry(p.id)}>🗑 Delete</button>
                                    </div>
                                </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'notesModal' && (
        <div className="modal show no-print">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: '#0ea5e9' }}>📝 महत्त्वाच्या नोंदी</h3>
            <div className="section-box" style={{ background: '#f0f9ff', borderColor: '#bae6fd' }}>
              <div className="input-row">
                <div className="input-group">
                  <label>तारीख (Date):</label>
                  <input type="date" value={noteDate} onChange={e => setNoteDate(e.target.value)} />
                </div>
              </div>
              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label>नोंद (Note):</label>
                <textarea 
                  placeholder="येथे महत्त्वाची माहिती लिहा..." 
                  value={noteText} 
                  onChange={e => setNoteText(e.target.value)}
                  style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', fontFamily: 'inherit', fontSize: '14px', minHeight: '80px', resize: 'vertical' }}
                />
              </div>
              <button className="btn-add" style={{ background: 'linear-gradient(135deg,#0ea5e9,#0369a1)', marginBottom: '10px' }} onClick={saveNote}>
                ✅ नोंद सेव्ह करा
              </button>
            </div>
            <button className="btn-add" style={{ background: '#1c1c1e' }} onClick={() => setActiveModal('notesListModal')}>
              📜 List
            </button>
          </div>
        </div>
      )}

      {activeModal === 'notesListModal' && (
        <div className="modal show no-print">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: '#0ea5e9' }}>📜 नोंदींची यादी</h3>
            <div className="table-container" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
              <table className="styled-table">
                <thead>
                  <tr>
                    <th style={{ width: '25%' }}>तारीख</th>
                    <th>तपशील</th>
                    <th style={{ width: '15%', textAlign: 'center' }}>⚙️</th>
                  </tr>
                </thead>
                <tbody>{noteRows.length > 0 ? noteRows : <tr><td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>कोणतीही नोंद उपलब्ध नाही.</td></tr>}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'bhadeListModal' && (
        <div className="modal show no-print">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: '#db2777', marginBottom: '5px' }}>🚚 गाडी भाडे (Vehicle Rent)</h3>
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', marginBottom: '15px' }}>या महिन्याचे गाडी भाडे. कोणाच्या नावावर क्लिक करून वजा करा.</p>
            
            <div className="list-header-bar" style={{ background: '#fce7f3', border: 'none', padding: '10px', marginBottom: '15px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <input type="month" value={bhadeMonth} onChange={e => setBhadeMonth(e.target.value)} style={{ fontWeight: 700, width: 'auto', border: 'none', background: 'transparent', fontSize: '16px', color: '#db2777', outline: 'none' }} />
              <div style={{ fontWeight: 800, fontSize: '16px', color: '#db2777' }}>एकूण: <span>₹ {monthTotalBhade.toLocaleString('en-IN')}</span></div>
            </div>
            
            <div className="table-container" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
              <table className="styled-table">
                <thead>
                  <tr>
                    <th style={{ width: '60%' }}>शेतकऱ्याचे नाव</th>
                    <th style={{ textAlign: 'right', width: '40%' }}>रक्कम</th>
                  </tr>
                </thead>
                <tbody>{bhadeRows.length > 0 ? bhadeRows : <tr><td colSpan="2" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>या महिन्यात कोणतीही नोंद नाही</td></tr>}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/*
export function BagModals({
  activeModal,
  setActiveModal,
  bagDB,
  bagPersons,
  dateInput,
  currentUserRole,
  ADMIN_PIN,
  saveBagDB
}) {
*/
export function BagModals() { return null; } /*
  const closeModal = () => setActiveModal("");


  const [bagDate, setBagDate] = useState(dateInput);
  const [bagName, setBagName] = useState("");
  const [bagQty, setBagQty] = useState("");
  const [bagType, setBagType] = useState("Poti");
  const [bagRate, setBagRate] = useState("");

  const saveBagEntry = () => {
      let date = bagDate; let name = bagName.trim(); let qty = parseInt(bagQty); let type = bagType; let rate = parseFloat(bagRate) || 0; 
      if (!date || !name || !qty) return; 
      let data = bagDB || []; 
      if (data.some(e => e && e.date === date && e.name === name)) return; 
      data.push({ id: Date.now(), date, name, qty, type, rate, total: qty * rate }); 
      saveBagDB(data); 
      setBagQty(""); setBagName(""); 
  };

  const [bagJamaDate, setBagJamaDate] = useState(dateInput);
  const [bagJamaName, setBagJamaName] = useState("");
  const [bagJamaAmount, setBagJamaAmount] = useState("");
  const [bagBillName, setBagBillName] = useState("");
  const [bagStartDate, setBagStartDate] = useState("");
  const [bagEndDate, setBagEndDate] = useState("");
  const [finalBagBillData, setFinalBagBillData] = useState(null);
  const [expandedJama, setExpandedJama] = useState(null);

  const generateBagBill = () => {
      let n = bagBillName.trim(); let s = bagStartDate; let e = bagEndDate;
      if (!n || !s || !e) { alert("Please fill all details"); return; }
      
      let displayDate = `📅 ${s.split('-').reverse().join('-')} ते ${e.split('-').reverse().join('-')}`;
      let d = [...(bagDB || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
      let bQ = 0, bA = 0, fD = [];
      
      d.forEach(x => {
          if (x && x.name === n) {
              if (x.date < s) {
                  if (x.type === 'payment') bA -= (Number(x.amount) || 0);
                  else { bQ += (Number(x.qty) || 0); bA += (Number(x.total) || 0); }
              } else if (x.date >= s && x.date <= e) {
                  fD.push(x);
              }
          }
      });
      
      let htmlRows = [];
      let rQ = bQ, rA = bA, lD = "";
      if (bA !== 0 || fD.length > 0) {
          if (bA !== 0) htmlRows.push(<tr key="old_bal" style={{background:'#fffbeb'}}><td colSpan="2" style={{padding:'4px 8px', textAlign:'right', fontWeight:600, color:'#d97706', fontSize:'13px'}}>मागील बाकी :</td><td style={{padding:'4px 0', textAlign:'right', fontWeight:700, color:'#d97706', fontSize:'15px'}}>{bA}</td></tr>);
          fD.forEach(x => {
              if (x.type !== 'payment') {
                  let dD = (x.date !== lD) ? x.date.split('-').reverse().join('-') : "";
                  lD = x.date; rQ += x.qty; rA += x.total;
                  htmlRows.push(<tr key={x.id}><td style={{padding:'3px 0', borderBottom:'1px dashed #cbd5e1', color:'#000', fontWeight:700, fontSize:'12px'}}>{dD}</td><td style={{padding:'3px 0', borderBottom:'1px dashed #cbd5e1', textAlign:'center', fontWeight:600, fontSize:'13px'}}>{x.qty} {x.type === 'Poti' ? 'पोती' : 'बॅग'} x {x.rate}</td><td style={{padding:'3px 0', borderBottom:'1px dashed #cbd5e1', textAlign:'right', fontWeight:700, fontSize:'15px', color:'#000'}}>{x.total}</td></tr>);
              } else {
                  htmlRows.push(<tr key={"tot_" + x.id} style={{background:'#f8fafc'}}><td colSpan="2" style={{padding:'4px 8px', textAlign:'right', fontWeight:600, fontSize:'13px'}}>एकूण :</td><td style={{padding:'4px 0', textAlign:'right', fontWeight:700, fontSize:'15px', color:'#000'}}>{rA}</td></tr>);
                  rA -= x.amount;
                  let payDate = x.date.split('-').reverse().join('-');
                  htmlRows.push(<tr key={"pay_" + x.id} style={{background:'#ecfdf5'}}><td style={{padding:'3px 8px', color:'#000', fontWeight:700, fontSize:'12px'}}>{payDate}</td><td style={{padding:'3px 8px', textAlign:'center', fontWeight:600, color:'#059669', fontSize:'13px'}}>जमा :</td><td style={{padding:'3px 0', textAlign:'right', fontWeight:700, fontSize:'15px', color:'#059669'}}>- {x.amount}</td></tr>);
                  htmlRows.push(<tr key={"bal_" + x.id}><td colSpan="3" style={{padding:'3px 0', textAlign:'right', borderBottom:'2px solid #cbd5e1'}}><span style={{fontWeight:700, fontSize:'12px', color:'#1d4ed8'}}>बाकी: {rA} /-</span></td></tr>);
                  lD = "";
              }
          });
          if (fD.length > 0 && fD[fD.length - 1].type !== 'payment') {
              htmlRows.push(<tr key="curr_bal" style={{background:'#fce7f3', border:'2px solid #af52de'}}><td colSpan="2" style={{padding:'8px 4px', textAlign:'right', fontWeight:700, fontSize:'14px', color:'#af52de'}}>सध्याची बाकी :</td><td style={{padding:'8px 0', textAlign:'right'}}><span style={{color:'#af52de', fontWeight:800, fontSize:'18px'}}>₹ {rA} /-</span></td></tr>);
          }
      } else {
          htmlRows.push(<tr key="no_data"><td colSpan="3" style={{textAlign:'center', padding:'30px', color:'#8e8e93', fontWeight:500}}>No Data</td></tr>);
      }
      
      setFinalBagBillData({
          name: n,
          displayDate,
          htmlRows
      });
      setActiveModal("finalBagBillModal");
  };

  const saveBagJama = () => {
      let date = bagJamaDate; let name = bagJamaName.trim(); let amt = parseFloat(bagJamaAmount); 
      if (!date || !name || !amt) return; 
      let data = bagDB || []; 
      data.push({ id: Date.now(), date: date, name: name, type: 'payment', amount: amt }); 
      saveBagDB(data); 
      setBagJamaAmount(""); closeModal(); 
  };

  const deleteBagEntry = (id) => {
      if (currentUserRole !== 'admin') { alert("❌ प्रवेश नाकारला!"); return; }
      if (prompt("Enter PIN:") === ADMIN_PIN) {
          saveBagDB(bagDB.filter(e => e && e.id !== id));
      }
  };

  const editBagEntry = (id) => {
      if (currentUserRole !== 'admin') { alert("❌ हे फक्त मालक करू शकतात."); return; }
      let data = [...bagDB]; let idx = data.findIndex(e => e && e.id === id); if (idx === -1) return; let e = data[idx];
      if (e.type === 'payment') {
          let a = prompt("जमा रक्कम:", Math.abs(e.amount));
          if (a) { data[idx].amount = parseFloat(a); saveBagDB(data); }
      } else {
          let q = prompt("Qty:", e.qty);
          if (!q) return;
          data[idx].qty = parseInt(q); data[idx].total = data[idx].qty * (data[idx].rate || 0);
          saveBagDB(data);
      }
  };

  const deleteBagPersonName = (n) => {
      if (prompt("नाव आणि सर्व डेटा कायमचा डिलीट करण्यासाठी PIN टाका:") === ADMIN_PIN) {
          let d = bagDB.filter(e => e.name !== n);
          saveBagDB(d);
          alert("✅ " + n + " चे नाव आणि सर्व हिशोब कायमचा डिलीट झाला!");
      } else { alert("❌ चुकीचा पिन!"); }
  };

  const bagPreviewData = bagDB.filter(e => e && e.date === bagDate).sort((a, b) => b.id - a.id);
  const bagPreviewRows = bagPreviewData.map(e => {
      let details = e.type === 'payment' ? 'जमा' : `${e.qty} ${e.type === 'Poti' ? 'पोती' : 'बॅग'} x ${e.rate || 0}`;
      let total = e.type === 'payment' ? `- ₹${e.amount}` : `₹${e.total || 0}`;
      let tColor = e.type === 'payment' ? '#10b981' : 'var(--text-main)';
      return (
          <tr key={e.id}>
              <td style={{ fontWeight: 600, fontSize: '12px', padding: '4px' }}>{e.name}</td>
              <td style={{ color: tColor, fontWeight: 500, fontSize: '12px', padding: '4px' }}>{details}</td>
              <td style={{ fontWeight: 700, color: tColor, fontSize: '13px', padding: '4px' }}>{total}</td>
              <td style={{ textAlign: 'center', whiteSpace: 'nowrap', padding: '4px' }}>
                  <button className="small-btn btn-edit" onClick={() => editBagEntry(e.id)} style={{ padding: '4px 6px' }}>✏️</button>
                  <button className="small-btn btn-del" onClick={() => deleteBagEntry(e.id)} style={{ padding: '4px 6px' }}>🗑</button>
              </td>
          </tr>
      );
  });

  const [bagListMode, setBagListMode] = useState(false);
  const [activeBagPerson, setActiveBagPerson] = useState("");
  const [bagHistMode, setBagHistMode] = useState(false);

  let allBagsGrandTotal = 0;
  const bagPersonRows = bagPersons.map(p => {
      if (!p) return null;
      let totalQty = 0; let totalAmt = 0;
      bagDB.forEach(e => {
          if (e && e.name === p) {
              if (e.type === 'payment') { totalAmt -= (Number(e.amount) || 0); }
              else { totalQty += (Number(e.qty) || 0); totalAmt += (Number(e.total) || 0); }
          }
      });
      if (totalAmt > 0) allBagsGrandTotal += totalAmt;
      let btns = bagListMode ? <div style={{ float: 'right' }}><button className="manage-btn" style={{ color: '#ef4444' }} onClick={() => deleteBagPersonName(p)}>🗑</button></div> : null;
      return (
          <tr key={p} className="premium-row">
              <td onClick={() => { if(!bagListMode) { setActiveBagPerson(p); setActiveModal('bagPersonDetailModal'); }}}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className="user-avatar" style={{ color: 'var(--bag-color)', background: '#fce7f3', borderColor: '#fbcfe8' }}>🎒</div>
                      <span style={{ cursor: 'pointer', fontWeight: 600 }}>{p}</span>
                  </div>
                  {btns}
              </td>
              <td style={{ textAlign: 'right' }}>
                  <span className="badge-green" style={{ background: '#fce7f3', color: 'var(--bag-color)', border: '1px solid #fbcfe8' }}>
                      {totalQty} नग | ₹ {totalAmt.toLocaleString('en-IN')}
                  </span>
              </td>
          </tr>
      );
  });

  let runningBagTotal = 0;
  const formatDateStr = (dStr) => {
      if(!dStr) return "";
      let [y,m,d] = dStr.split('-');
      return `${d}/${m}/${y}`;
  };
  const bagPersonDetailRows = bagDB.filter(e => e && e.name === activeBagPerson).sort((a, b) => new Date(a.date) - new Date(b.date) || a.id - b.id).map(e => {
      let isJama = e.type === 'payment';
      let amt = isJama ? Number(e.amount) : Number(e.total);
      if (isJama) runningBagTotal -= amt; else runningBagTotal += amt;
      let details = isJama ? 'जमा' : `${e.qty} ${e.type === 'Poti' ? 'पोती' : 'बॅग'} x ${e.rate || 0}`;
      let tColor = isJama ? '#10b981' : 'var(--text-main)';
      return (
          <tr key={e.id}>
              <td style={{ fontSize: '13px', fontWeight: 600 }}>{formatDateStr(e.date)}</td>
              <td style={{ color: tColor, fontSize: '13px', fontWeight: 500 }}>{details}</td>
              <td style={{ textAlign: 'right', fontWeight: 700, color: runningBagTotal > 0 ? '#e11d48' : '#10b981' }}>{runningBagTotal}</td>
              {bagHistMode && (
                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button className="small-btn btn-edit" onClick={() => editBagEntry(e.id)} style={{ padding: '4px' }}>✏️</button>
                      <button className="small-btn btn-del" onClick={() => deleteBagEntry(e.id)} style={{ padding: '4px' }}>🗑</button>
                  </td>
              )}
          </tr>
      );
  });

  return (
      <>
          {activeModal === 'bagModal' && (
              <div className="modal show no-print">
                  <div className="modal-content">
                      <div className="close-icon" onClick={closeModal}>✕</div>
                      <h3 style={{ color: 'var(--bag-color)' }}>🎒 Bags Tracker</h3>
                      <div className="section-box" style={{ background: '#fce7f3' }}>
                          <div className="input-row">
                              <div className="input-group"><label>Date:</label><input type="date" value={bagDate} onChange={e => setBagDate(e.target.value)} /></div>
                              <div className="input-group" style={{ flex: 2 }}><label>Name:</label><input type="text" list="bagPersonList" placeholder="Search..." value={bagName} onChange={e => setBagName(e.target.value)} /><datalist id="bagPersonList">{bagPersons.map((p,i)=><option key={i} value={p}/>)}</datalist></div>
                          </div>
                          <div className="input-row">
                              <div className="input-group"><label>Qty:</label><input type="number" placeholder="0" value={bagQty} onChange={e => setBagQty(e.target.value)} /></div>
                              <div className="input-group"><label>Type:</label><select value={bagType} onChange={e => setBagType(e.target.value)}>
                                      <option value="Poti">पोती</option>
                                      <option value="Bag">बॅग</option>
                                  </select></div>
                              <div className="input-group"><label>Rate:</label><input type="number" placeholder="0.00" value={bagRate} onChange={e => setBagRate(e.target.value)} /></div>
                          </div>
                          <button className="btn-add bg-gradient-bag" style={{ marginTop: '10px' }} onClick={saveBagEntry}>✅ Save</button>
                      </div>
                      <div className="list-header-bar" style={{ background: 'transparent', padding: 0 }}>
                          <button className="btn-action-small" style={{ background: 'var(--secondary)' }} onClick={() => setActiveModal('bagPreviewModal')}>👁️ Preview</button>
                          <button className="btn-action-small bg-gradient-bag" onClick={() => setActiveModal('bagPersonListModal')}>👥 List</button>
                          <button className="btn-action-small bg-gradient-green" onClick={() => setActiveModal('bagJamaModal')}>💸 जमा</button>
                          <button className="btn-action-small bg-gradient-orange" onClick={() => setActiveModal('bagBillModal')}>📜 Bill</button>
                      </div>
                  </div>
              </div>
          )}

          {activeModal === 'bagPreviewModal' && (
              <div className="modal show no-print">
                  <div className="modal-content">
                      <div className="close-icon" onClick={closeModal}>✕</div>
                      <h3 style={{ color: 'var(--bag-color)' }}>👁️ Today Bags</h3>
                      <div className="table-container">
                          <table className="styled-table">
                              <thead><tr><th>Name</th><th>Details</th><th>Total</th><th>Act</th></tr></thead>
                              <tbody>{bagPreviewRows}</tbody>
                          </table>
                      </div>
                  </div>
              </div>
          )}

          {activeModal === 'bagJamaModal' && (
              <div className="modal show no-print">
                  <div className="modal-content">
                      <div className="close-icon" onClick={closeModal}>✕</div>
                      <h3 style={{ color: 'var(--success)' }}>💸 पोती जमा</h3>
                      <div className="section-box" style={{ background: '#ecfdf5' }}>
                          <div className="input-group" style={{ marginBottom: '15px' }}><label>तारीख:</label><input type="date" value={bagJamaDate} onChange={e => setBagJamaDate(e.target.value)} /></div>
                          <div className="input-group" style={{ marginBottom: '15px' }}><label>नाव:</label><input type="text" list="bagPersonList" value={bagJamaName} onChange={e => setBagJamaName(e.target.value)} /></div>
                          <div className="input-group" style={{ marginBottom: '20px' }}><label>जमा (₹):</label><input type="number" placeholder="0" value={bagJamaAmount} onChange={e => setBagJamaAmount(e.target.value)} /></div>
                          <button className="btn-add bg-gradient-green" onClick={saveBagJama}>✅ जमा करा</button>
                      </div>
                  </div>
              </div>
          )}

          {activeModal === 'bagPersonListModal' && (
              <div className="modal show no-print">
                  <div className="modal-content">
                      <div className="close-icon" onClick={closeModal}>✕</div>
                      <h3 style={{ color: 'var(--bag-color)' }}>👥 Bag List</h3>
                      <div style={{ textAlign: 'center', padding: '15px', background: 'linear-gradient(135deg, #db2777, #9d174d)', color: 'white', borderRadius: '12px', marginBottom: '15px' }}>
                          <div style={{ fontSize: '12px' }}>एकूण पोत्यांचे देणे</div>
                          <div style={{ fontSize: '24px', fontWeight: 700 }}>₹ {allBagsGrandTotal.toLocaleString('en-IN')}</div>
                      </div>
                      <div className="list-header-bar">
                          <button className="small-btn" style={{ background: '#8e8e93' }} onClick={() => setBagListMode(!bagListMode)}>⚙️ Manage</button>
                      </div>
                      <div style={{ overflowX: 'auto', maxHeight: '45vh' }}>
                          <table className="premium-list-table">
                              <tbody>{bagPersonRows}</tbody>
                          </table>
                      </div>
                  </div>
              </div>
          )}

          {activeModal === 'bagPersonDetailModal' && (
              <div className="modal show no-print">
                  <div className="modal-content">
                      <div className="close-icon" onClick={closeModal}>✕</div>
                      <h3 style={{ color: 'var(--bag-color)' }}>{activeBagPerson} (History)</h3>
                      <div style={{ textAlign: 'right', marginBottom: '10px' }}>
                          <button className="small-btn bg-gradient-orange" onClick={() => setBagHistMode(!bagHistMode)}>{bagHistMode ? "❌ Done" : "✏️ Edit"}</button>
                      </div>
                      <div className="table-container" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
                          <table className="styled-table">
                              <thead>
                                  <tr>
                                      <th>Date</th>
                                      <th>Details</th>
                                      <th style={{ textAlign: 'right' }}>Total</th>
                                      {bagHistMode && <th>⚙️</th>}
                                  </tr>
                              </thead>
                              <tbody>{bagPersonDetailRows}</tbody>
                          </table>
                      </div>
                  </div>
              </div>
          )}

          {activeModal === 'bagBillModal' && (
              <div className="modal show no-print">
                  <div className="modal-content">
                      <div className="close-icon" onClick={closeModal}>✕</div>
                      <h3 style={{ color: 'var(--bag-color)' }}>📜 Bag Bill</h3>
                      <div className="section-box">
                          <div className="input-group" style={{ marginBottom: '15px' }}>
                              <label>Name:</label>
                              <input type="text" list="bagBillPersonList" value={bagBillName} onChange={e => setBagBillName(e.target.value)} />
                          </div>
                          <div className="input-row">
                              <div className="input-group"><label>From:</label><input type="date" value={bagStartDate} onChange={e => setBagStartDate(e.target.value)} /></div>
                              <div className="input-group"><label>To:</label><input type="date" value={bagEndDate} onChange={e => setBagEndDate(e.target.value)} /></div>
                          </div>
                      </div>
                      <button className="btn-add bg-gradient-purple" onClick={generateBagBill}>Show Bill</button>
                  </div>
              </div>
          )}

          {activeModal === 'finalBagBillModal' && finalBagBillData && (
              <div className="modal show" id="finalBagBillModal">
                  <div className="modal-content" style={{ maxWidth: '650px', background: '#fff', padding: '15px' }}>
                      <div className="no-print-in-bill" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginBottom: '15px' }}>
                          <button className="small-btn bg-gradient-whatsapp" onClick={() => {
                              let billText = `*पोती/बॅग हिशोब*\n------------------------\n*नाव:* ${finalBagBillData.name}\n*कालावधी:* ${finalBagBillData.displayDate.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDE4F\uDE80-\uDEFF]|[\u2600-\u2B55]/g, '').trim()}\n------------------------\n`;
                              let printArea = document.getElementById('bagBillPrintableArea');
                              if (printArea) {
                                  printArea.querySelectorAll("tbody tr").forEach(row => {
                                      let cells = row.querySelectorAll("td");
                                      if (cells.length === 3) {
                                          let c0 = cells[0].innerText.trim(), c1 = cells[1].innerText.trim(), c2 = cells[2].innerText.trim();
                                          if (c1.includes("जमा")) billText += `${c0}  ${c1} ${c2}/-\n`;
                                          else billText += `${c0}  ${c1} = ${c2}/-\n`;
                                      } else if (cells.length === 2) {
                                          let c0 = cells[0].innerText.trim(), c1 = cells[1].innerText.trim();
                                          billText += `------------------------\n*${c0} ${c1}*\n`;
                                      } else if (cells.length === 1) {
                                          let c0 = cells[0].innerText.trim();
                                          if (c0 && c0 !== "No Data") billText += `*${c0}*\n`;
                                      }
                                  });
                              }
                              billText += `------------------------\n*धन्यवाद*`;
                              window.open(`https://wa.me/?text=${encodeURIComponent(billText)}`, '_blank');
                          }}>📲 WhatsApp</button>
                          <button className="small-btn bg-gradient-orange" onClick={() => {
                              let element = document.getElementById('bagBillPrintableArea');
                              if (!element) return;
                              let opt = { margin: [10, 10, 10, 10], filename: `${finalBagBillData.name.trim()}_BAG_Bill.pdf`, image: { type: 'jpeg', quality: 1 }, html2canvas: { scale: 2, useCORS: true, windowWidth: 800 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }; 
                              if (window.html2pdf) window.html2pdf().set(opt).from(element).save();
                              else alert("PDF generation library not loaded.");
                          }}>📄 PDF</button>
                          <button className="small-btn bg-gradient-blue" onClick={() => window.print()}>🖨️ Print</button>
                          <button className="small-btn" style={{ background: 'var(--secondary)' }} onClick={() => setActiveModal('bagBillModal')}>✕ Close</button>
                      </div>
                      <div id="bagBillPrintableArea" className="bill-area-printable">
                          <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                              <div style={{ fontSize: '20px', fontWeight: 700 }}>{finalBagBillData.name}</div>
                              <div style={{ color: '#db2777', background: '#fce7f3', display: 'inline-block', padding: '4px 12px', borderRadius: '6px', fontWeight: 600, fontSize: '11px', marginTop: '4px' }}>
                                  {finalBagBillData.displayDate}
                              </div>
                              <hr style={{ marginTop: '10px', border: 0, borderTop: '2px dashed #cbd5e1' }} />
                          </div>
                          <div style={{ overflow: 'visible', width: '100%' }}>
                              <table style={{ width: '100%', maxWidth: '100%', margin: '0 auto', borderCollapse: 'collapse', color: '#000' }}>
                                  <thead>
                                      <tr>
                                          <th style={{ padding: '6px 4px', borderBottom: '2px solid #000', textAlign: 'left', width: '25%', fontSize: '14px' }}>तारीख</th>
                                          <th style={{ padding: '6px 4px', borderBottom: '2px solid #000', textAlign: 'center', width: '50%', fontSize: '14px' }}>तपशील</th>
                                          <th style={{ padding: '6px 4px', borderBottom: '2px solid #000', textAlign: 'right', width: '25%', fontSize: '14px' }}>रक्कम (₹)</th>
                                      </tr>
                                  </thead>
                                  <tbody style={{ fontSize: '14px' }}>
                                      {finalBagBillData.htmlRows}
                                  </tbody>
                              </table>
                          </div>
                      </div>
                  </div>
              </div>
          )}
      </>
  );
}
*/
