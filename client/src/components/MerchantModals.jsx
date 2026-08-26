import React, { useState } from 'react';

export default function MerchantModals({
  activeModal,
  setActiveModal,
  merchantDB,
  dateInput,
  currentUserRole,
  ADMIN_PIN,
  merchants,
  saveMerchantDB,
  deleteMerchantEntry,
  editMerchantEntry,
  handleMerchantGlobalDelete
}) {
  const [listMode, setListMode] = useState(false);
  
  // Hub States
  const [merDate, setMerDate] = useState(dateInput);
  const [merName, setMerName] = useState("");
  const [merWt, setMerWt] = useState("");
  const [merRate, setMerRate] = useState("");
  const [merType, setMerType] = useState("नि");
  
  // Jama States
  const [jamaDate, setJamaDate] = useState(dateInput);
  const [jamaName, setJamaName] = useState("");
  const [jamaAmount, setJamaAmount] = useState("");
  const [jamaHint, setJamaHint] = useState("");
  
  // Bill States
  const [billDateMode, setBillDateMode] = useState('month');
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [billMainStartDate, setBillMainStartDate] = useState(dateInput);
  const [billMainEndDate, setBillMainEndDate] = useState(dateInput);
  const [searchName, setSearchName] = useState("");
  const [finalBillData, setFinalBillData] = useState(null);

  const closeModal = () => setActiveModal("");

  const getMergedMerchants = () => {
    let s = new Set();
    merchants.forEach(x => { if(x && typeof x === 'string' && x.trim() !== '') s.add(x.trim()) });
    merchantDB.forEach(e => { if(e && e.name && typeof e.name === 'string' && e.name.trim() !== '') s.add(e.name.trim()) });
    if(s.size === 0) s.add("Traders A");
    return Array.from(s).sort();
  };

  const mergedMerchants = getMergedMerchants();
  let allMerchantsGrandTotal = 0;

  const merchantListRows = mergedMerchants.map(m => {
    if(!m) return null;
    let total = 0;
    merchantDB.forEach(e => {
      if(e && e.name === m) {
        if(e.type === 'payment') total -= (Number(e.amount)||0);
        else total += (Number(e.total)||0);
      }
    });
    if(total > 0) allMerchantsGrandTotal += total;

    const isAlert = total > 0;
    const badgeClass = isAlert ? "badge-red" : "badge-green";
    const alertIcon = isAlert ? " ⚠️" : "";
    const styleStr = isAlert ? {} : { color: 'var(--merchant-color)', background: '#fffbeb' };

    return (
      <tr className="premium-row" key={m}>
        <td>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div className="user-avatar" style={{ color: 'var(--merchant-color)', background: '#fffbeb' }}>🏢</div>
            <span style={{ cursor: 'pointer', fontWeight: 600 }}>{m}</span>
          </div>
          {listMode && (
            <div style={{ float: 'right' }}>
              <button className="manage-btn" style={{ color: '#ef4444' }} onClick={() => handleMerchantGlobalDelete(m)}>🗑</button>
            </div>
          )}
        </td>
        <td style={{ textAlign: 'right' }}>
          <span className={badgeClass} style={styleStr}>₹ {total.toLocaleString('en-IN')}{alertIcon}</span>
        </td>
      </tr>
    );
  }).filter(Boolean);

  const saveMerchantEntry = () => {
    if (!merName || !merWt || !merRate) {
        alert("Please fill all details");
        return;
    }
    
    // 🛑 --- डबल एंट्री अलर्ट कोड --- 🛑
    let existingEntry = merchantDB.find(e => e && e.date === merDate && e.name === merName && e.merType === merType && (!e.type || e.type === 'bill'));
    if (existingEntry) {
        let yesSave = window.confirm(`⚠️ सावधान!\nमागील नोंद: ${existingEntry.merType} ${existingEntry.weight} x ${existingEntry.rate}\n\nतुम्हाला ही नवीन नोंद खरोखर करायची आहे का?`);
        if (!yesSave) {
            return; // Cancel केल्यास सेव्ह होणार नाही
        }
    }

    const t = parseFloat(merWt) * parseFloat(merRate);
    const newEntry = {
        id: Date.now(),
        date: merDate,
        name: merName.trim(),
        weight: parseFloat(merWt),
        rate: parseFloat(merRate),
        total: Math.round(t),
        merType: merType,
        type: 'bill'
    };
    saveMerchantDB([...merchantDB, newEntry]);
    setMerWt("");
    setMerRate("");
    alert("✅ Entry Saved!");
  };

  const saveJama = () => {
    if (!jamaDate || !jamaName || !jamaAmount) return;
    let entry = { id: Date.now(), date: jamaDate, name: jamaName, type: 'payment', amount: parseFloat(jamaAmount), merType: jamaHint || "" };
    saveMerchantDB([...merchantDB, entry]);
    setJamaAmount("");
    setJamaHint("");
    alert("✅ जमा नोंदवली!");
    setActiveModal("");
  };

  const formatDateStr = (dStr) => {
    if(!dStr) return "";
    const p = dStr.split('-');
    if(p.length !== 3) return dStr;
    return `${p[2]}/${p[1]}/${p[0].slice(2)}`;
  };
  const marathiMonths = ["जानेवारी","फेब्रुवारी","मार्च","एप्रिल","मे","जून","जुलै","ऑगस्ट","सप्टेंबर","ऑक्टोबर","नोव्हेंबर","डिसेंबर"];

  const generateMerchantBill = () => {
    if (!searchName) return;
    let startFilter = "", endFilter = "", displayDate = "", openingBalDateFilter = "";

    if (billDateMode === 'month') {
        let m = reportMonth;
        startFilter = m + "-01";
        let year = parseInt(m.split('-')[0]);
        let month = parseInt(m.split('-')[1]);
        endFilter = m + "-" + String(new Date(year, month, 0).getDate()).padStart(2, '0');
        displayDate = `📅 ${marathiMonths[month - 1]} ${year}`;
        openingBalDateFilter = startFilter;
    } else {
        startFilter = billMainStartDate;
        endFilter = billMainEndDate;
        displayDate = `📅 ${formatDateStr(billMainStartDate)} ते ${formatDateStr(billMainEndDate)}`;
        openingBalDateFilter = startFilter;
    }

    let d = [...merchantDB].sort((a, b) => new Date(a.date) - new Date(b.date));
    let openingBal = 0;
    let filteredData = [];

    d.forEach(e => {
        if (e && e.name === searchName) {
            if (e.date < openingBalDateFilter) {
                if (e.type !== 'payment') openingBal += (Number(e.total) || 0);
                else openingBal -= (Number(e.amount) || 0);
            } else if (e.date >= startFilter && e.date <= endFilter) {
                filteredData.push(e);
            }
        }
    });

    let rows = [];
    let billTotalSoFar = 0;
    let runningTotal = 0;
    let hasAddedPrevBal = false;
    let lastBillDate = "";

    if (openingBal === 0 && filteredData.length === 0) {
        rows.push(<tr key="no_data"><td colSpan="3" style={{textAlign:'center', padding: '30px', color: '#8e8e93', fontWeight:500}}>No Data Found</td></tr>);
    } else {
        filteredData.forEach((e, idx) => {
            let dDate = (e.date !== lastBillDate) ? formatDateStr(e.date) : "";
            lastBillDate = e.date;

            if (e.type === 'payment') {
                if (!hasAddedPrevBal) {
                    if (billTotalSoFar > 0) {
                        rows.push(<tr key={`tot_${idx}`} style={{background:'#f8fafc'}}><td colSpan="2" style={{padding:'12px 10px', textAlign:'right', fontWeight:600, fontSize:'15px', color:'#1e293b'}}>एकूण :</td><td style={{padding:'12px 10px', textAlign:'right', fontWeight:700, fontSize:'17px', color:'#1e293b', whiteSpace:'nowrap'}}>{billTotalSoFar}</td></tr>);
                    }
                    runningTotal = billTotalSoFar;

                    if (openingBal !== 0) {
                        let obPrefix = openingBal < 0 ? "मागील जास्त जमा (-):" : "मागील बाकी (+):";
                        let obColor = openingBal < 0 ? "#059669" : "#d97706";
                        rows.push(<tr key={`ob_${idx}`} style={{background:'#fffbeb'}}><td colSpan="2" style={{padding:'12px 10px', textAlign:'right', fontWeight:700, color:obColor, fontSize:'15px'}}>{obPrefix}</td><td style={{padding:'12px 10px', textAlign:'right', fontWeight:800, color:obColor, fontSize:'17px', whiteSpace:'nowrap'}}>{Math.abs(openingBal)}</td></tr>);
                        runningTotal += openingBal;
                        rows.push(<tr key={`yt_${idx}`} style={{background:'#e2e8f0'}}><td colSpan="2" style={{padding:'12px 10px', textAlign:'right', fontWeight:700, fontSize:'15px', color:'#0f172a'}}>एकूण येणे :</td><td style={{padding:'12px 10px', textAlign:'right', fontWeight:800, fontSize:'17px', color:'#0f172a', whiteSpace:'nowrap'}}>{runningTotal}</td></tr>);
                    }
                    hasAddedPrevBal = true;
                } else {
                    rows.push(<tr key={`sub_${idx}`} style={{background:'#f8fafc'}}><td colSpan="2" style={{padding:'12px 10px', textAlign:'right', fontWeight:600, fontSize:'15px', color:'#1e293b'}}>एकूण :</td><td style={{padding:'12px 10px', textAlign:'right', fontWeight:700, fontSize:'17px', color:'#1e293b', whiteSpace:'nowrap'}}>{runningTotal}</td></tr>);
                }

                let jamaText = e.merType ? `जमा (${e.merType})` : "जमा :";
                runningTotal -= e.amount;
                rows.push(<tr key={`pay_${idx}`} style={{background:'#ecfdf5'}}><td style={{padding:'12px 10px', color:'#059669', fontWeight:600, fontSize:'14px', whiteSpace:'nowrap', borderBottom:'1px dashed #cbd5e1'}}>{dDate ? dDate : formatDateStr(e.date)}</td><td style={{padding:'12px 10px', textAlign:'center', fontWeight:600, color:'#059669', whiteSpace:'nowrap', borderBottom:'1px dashed #cbd5e1'}}>{jamaText}</td><td style={{padding:'12px 10px', textAlign:'right', fontWeight:700, fontSize:'17px', color:'#059669', whiteSpace:'nowrap', borderBottom:'1px dashed #cbd5e1'}}>- {e.amount}</td></tr>);
                rows.push(<tr key={`bal_${idx}`}><td colSpan="3" style={{textAlign:'right', padding:'4px 10px', borderBottom:'2px solid #cbd5e1'}}><span style={{fontWeight:700, fontSize:'12px', color:'#1d4ed8'}}>बाकी: {runningTotal} /-</span></td></tr>);
                lastBillDate = "";
            } else {
                if (!hasAddedPrevBal) {
                    billTotalSoFar += e.total;
                } else {
                    runningTotal += e.total;
                }
                
                let tPrefix = e.merType ? <span style={{background:'#e2e8f0', color:'#1e293b', padding:'3px 8px', borderRadius:'6px', fontSize:'11px', marginRight:'8px', fontWeight:700}}>{e.merType}</span> : "";
                rows.push(<tr key={`bill_${idx}`}><td style={{padding:'12px 10px', borderBottom:'1px dashed #cbd5e1', fontWeight:600, fontSize:'14px', whiteSpace:'nowrap'}}>{dDate ? dDate : formatDateStr(e.date)}</td><td style={{padding:'12px 10px', borderBottom:'1px dashed #cbd5e1', textAlign:'center', fontWeight:600, whiteSpace:'nowrap'}}>{tPrefix}{e.weight}x{e.rate}</td><td style={{padding:'12px 10px', borderBottom:'1px dashed #cbd5e1', textAlign:'right', fontWeight:700, fontSize:'16px', color:'#1e3a8a'}}>{e.total}</td></tr>);
            }
        });

        if (!hasAddedPrevBal) {
            if (billTotalSoFar > 0) {
                rows.push(<tr key="tf_tot" style={{background:'#f8fafc'}}><td colSpan="2" style={{padding:'12px 10px', textAlign:'right', fontWeight:600, fontSize:'15px', color:'#1e293b'}}>एकूण :</td><td style={{padding:'12px 10px', textAlign:'right', fontWeight:700, fontSize:'17px', color:'#1e293b', whiteSpace:'nowrap'}}>{billTotalSoFar}</td></tr>);
            }
            runningTotal = billTotalSoFar;
            if (openingBal !== 0) {
                let obPrefix = openingBal < 0 ? "मागील जास्त जमा (-):" : "मागील बाकी (+):";
                let obColor = openingBal < 0 ? "#059669" : "#d97706";
                rows.push(<tr key="tf_ob" style={{background:'#fffbeb'}}><td colSpan="2" style={{padding:'12px 10px', textAlign:'right', fontWeight:700, color:obColor, fontSize:'15px'}}>{obPrefix}</td><td style={{padding:'12px 10px', textAlign:'right', fontWeight:800, color:obColor, fontSize:'17px', whiteSpace:'nowrap'}}>{Math.abs(openingBal)}</td></tr>);
                runningTotal += openingBal;
            }
        }

        let fBg = runningTotal < 0 ? "#fef2f2" : "#eff6ff";
        let fCol = runningTotal < 0 ? "#ef4444" : "#1e3a8a";
        let fPrefix = runningTotal < 0 ? "जास्त जमा :" : "सध्याची बाकी :";
        rows.push(<tr key="tf_final" style={{background:fBg, border:`2px solid ${fCol}`}}><td colSpan="2" style={{padding:'15px 10px', textAlign:'right', fontWeight:800, color:fCol, fontSize:'16px'}}>{fPrefix}</td><td style={{padding:'15px 10px', textAlign:'right'}}><span style={{color:'#fff', background:fCol, padding:'6px 12px', borderRadius:'8px', fontWeight:800, fontSize:'20px'}}>₹ {Math.abs(runningTotal)} /-</span></td></tr>);
    }

    setFinalBillData({
       name: searchName,
       displayDate,
       rows
    });

    setActiveModal("finalMerchantBillModal");
  };

  const previewData = merchantDB.filter(e => e.date === dateInput).sort((a,b) => b.id - a.id);

  return (
    <>
      {activeModal === 'merchantHubModal' && (
        <div className="modal show no-print">
            <div className="modal-content" style={{ background: '#fff', borderRadius: '16px', padding: '24px', maxWidth: '400px' }}>
                <div className="close-icon" onClick={closeModal} style={{ top: '15px', right: '15px' }}>✕</div>
                <h3 style={{ color: '#ea580c', textAlign: 'center', marginBottom: '24px', fontSize: '20px', fontWeight: '800' }}>🏢 Vyapari</h3>
                
                <div style={{ display: 'flex', gap: '15px', marginBottom: '15px' }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Date:</label>
                        <input type="date" value={merDate} onChange={e => setMerDate(e.target.value)} style={{ width: '100%', padding: '10px 4px', border: 'none', borderBottom: '1px solid #e2e8f0', background: 'transparent', outline: 'none', fontSize: '14px', fontWeight: 500 }} />
                    </div>
                    <div style={{ flex: 1.5 }}>
                        <label style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Trader Name:</label>
                        <input type="text" list="merList" placeholder="Select Trader..." value={merName} onChange={e => setMerName(e.target.value)} style={{ width: '100%', padding: '10px 4px', border: 'none', borderBottom: '1px solid #e2e8f0', background: 'transparent', outline: 'none', fontSize: '14px', fontWeight: 500 }} />
                        <datalist id="merList">
                            {mergedMerchants.map((m, i) => <option key={i} value={m} />)}
                        </datalist>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Weight:</label>
                        <input type="number" placeholder="0.00" value={merWt} onChange={e => setMerWt(e.target.value)} style={{ width: '100%', padding: '10px 4px', border: 'none', borderBottom: '1px solid #e2e8f0', background: 'transparent', outline: 'none', fontSize: '14px', fontWeight: 500 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Rate:</label>
                        <input type="number" placeholder="0.00" value={merRate} onChange={e => setMerRate(e.target.value)} style={{ width: '100%', padding: '10px 4px', border: 'none', borderBottom: '1px solid #e2e8f0', background: 'transparent', outline: 'none', fontSize: '14px', fontWeight: 500 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Type:</label>
                        <select style={{ width: '100%', padding: '8px 4px', border: '1px solid #8b5cf6', borderRadius: '8px', outline: 'none', fontSize: '14px', fontWeight: 600 }} value={merType} onChange={e => setMerType(e.target.value)}>
                            <option value="नि">नि</option>
                            <option value="पि">पि</option>
                            <option value="के">के</option>
                            <option value="शे">शे</option>
                            <option value="रु">रु</option>
                            <option value="पा">पा</option>
                        </select>
                    </div>
                </div>

                <button style={{ width: '100%', background: '#ea580c', color: 'white', padding: '14px', borderRadius: '12px', fontWeight: 'bold', border: 'none', fontSize: '14px', textTransform: 'uppercase', boxShadow: '0 4px 6px -1px rgba(234, 88, 12, 0.3)' }} onClick={saveMerchantEntry}>
                    Save Entry
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '24px' }}>
                    <button style={{ flex: 1, padding: '8px', borderRadius: '20px', border: 'none', background: '#a855f7', color: '#fff', fontSize: '12px', fontWeight: 600 }} onClick={() => setActiveModal('merPreviewModal')}>👁️ Preview</button>
                    <button style={{ flex: 1, padding: '8px', borderRadius: '20px', border: 'none', background: '#10b981', color: '#fff', fontSize: '12px', fontWeight: 600 }} onClick={() => setActiveModal('merJamaModal')}>💸 जमा</button>
                    <button style={{ flex: 1, padding: '8px', borderRadius: '20px', border: 'none', background: '#f59e0b', color: '#fff', fontSize: '12px', fontWeight: 600 }} onClick={() => setActiveModal('merchantListModal')}>👥 List</button>
                    <button style={{ flex: 1, padding: '8px', borderRadius: '20px', border: 'none', background: '#3b82f6', color: '#fff', fontSize: '12px', fontWeight: 600 }} onClick={() => setActiveModal('merchantBillModal')}>🧾 Bill</button>
                </div>
            </div>
        </div>
      )}

      {activeModal === 'merJamaModal' && (
        <div className="modal show no-print">
            <div className="modal-content">
                <div className="close-icon" onClick={closeModal}>✕</div>
                <h3 style={{ color: 'var(--success)' }}>💸 व्यापारी जमा</h3>
                <div className="section-box" style={{ border: 'none', background: '#ecfdf5' }}>
                    <div className="input-group" style={{ marginBottom: '15px' }}>
                        <label>तारीख (Date):</label>
                        <input type="date" value={jamaDate} onChange={(e) => setJamaDate(e.target.value)} />
                    </div>
                    <div className="input-group" style={{ marginBottom: '15px' }}>
                        <label>व्यापाऱ्याचे नाव:</label>
                        <input type="text" list="merJamaList" placeholder="नाव निवडा..." value={jamaName} onChange={(e) => setJamaName(e.target.value)} />
                        <datalist id="merJamaList">
                            {getMergedMerchants().map((m, i) => <option key={i} value={m} />)}
                        </datalist>
                    </div>
                    <div className="input-group" style={{ marginBottom: '15px' }}>
                        <label>जमा रक्कम (₹):</label>
                        <input type="number" placeholder="0" value={jamaAmount} onChange={(e) => setJamaAmount(e.target.value)} style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--success)' }} />
                    </div>
                    <div className="input-group" style={{ marginBottom: '20px' }}>
                        <label>टीप (Hint):</label>
                        <input type="text" placeholder="उदा. रोख, PhonePe" value={jamaHint} onChange={(e) => setJamaHint(e.target.value)} />
                    </div>
                    <button className="btn-add bg-gradient-green" onClick={saveJama}>✅ जमा करा</button>
                </div>
            </div>
        </div>
      )}

      {activeModal === 'merPreviewModal' && (
        <div className="modal show no-print">
            <div className="modal-content">
                <div className="close-icon" onClick={closeModal}>✕</div>
                <h3 style={{ color: 'var(--purple)' }}>👁️ Traders Preview</h3>
                <div className="table-container" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
                    <table className="styled-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Details</th>
                                <th>Total</th>
                                <th>⚙️</th>
                            </tr>
                        </thead>
                        <tbody>
                            {previewData.length === 0 ? (
                                <tr><td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>No Data Found</td></tr>
                            ) : (
                                previewData.map(e => (
                                    <tr key={e.id}>
                                        <td style={{ fontWeight: 600, fontSize: '12px', padding: '4px' }}>{e.name}</td>
                                        <td style={{ fontWeight: 500, fontSize: '12px', padding: '4px', textAlign: 'center' }}>
                                            {e.type === 'payment' ? 'जमा' : <>{e.merType && <span style={{ background: '#e2e8f0', padding: '2px 4px', borderRadius: '4px', fontSize: '10px', marginRight: '4px' }}>{e.merType}</span>}{e.weight}x{e.rate}</>}
                                        </td>
                                        <td style={{ fontWeight: 700, color: 'var(--merchant-color)', fontSize: '13px', padding: '4px', textAlign: 'right' }}>
                                            {e.total || e.amount}
                                        </td>
                                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap', padding: '4px' }}>
                                            <button className="small-btn btn-edit" onClick={() => editMerchantEntry && editMerchantEntry(e.id)} style={{ padding: '4px 6px' }}>✏️</button>{' '}
                                            <button className="small-btn btn-del" onClick={() => deleteMerchantEntry && deleteMerchantEntry(e.id)} style={{ padding: '4px 6px' }}>🗑️</button>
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

      {activeModal === 'merchantListModal' && (
        <div className="modal show">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: 'var(--merchant-color)' }}>👥 Traders List</h3>
            <div style={{ textAlign: 'center', padding: '15px', background: 'linear-gradient(135deg, #ea580c, #c2410c)', color: 'white', borderRadius: '12px', marginBottom: '15px' }}>
              <div style={{ fontSize: '12px' }}>एकूण येणे बाकी</div>
              <div style={{ fontSize: '24px', fontWeight: 700 }}>₹ {allMerchantsGrandTotal.toLocaleString('en-IN')}</div>
            </div>
            <div className="list-header-bar">
              <button className="btn-action-small bg-gradient-merchant" onClick={() => setActiveModal('merchantHubModal')}>➕ Add New</button>
              <button className="btn-action-small" style={{ background: '#8e8e93' }} onClick={() => setListMode(!listMode)}>⚙️ Manage</button>
            </div>
            <div style={{ overflowX: 'auto', maxHeight: '50vh' }}>
              <table className="premium-list-table">
                <tbody>
                  {merchantListRows.length > 0 ? merchantListRows : <tr><td colSpan="2" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>व्यापारी नावे नाहीत.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'merchantBillModal' && (
        <div className="modal show no-print">
            <div className="modal-content">
                <div className="close-icon" onClick={closeModal}>✕</div>
                <h3 style={{ color: 'var(--merchant-color)' }}>📜 Merchant Bill</h3>
                <div className="section-box">
                    <div className="segmented-control">
                        <input type="radio" id="mModeMonth" name="billDateMode" value="month" checked={billDateMode === 'month'} onChange={() => setBillDateMode('month')} />
                        <label htmlFor="mModeMonth">📅 Monthly</label>
                        <input type="radio" id="mModeCustom" name="billDateMode" value="custom" checked={billDateMode === 'custom'} onChange={() => setBillDateMode('custom')} />
                        <label htmlFor="mModeCustom">🗓️ Custom</label>
                    </div>
                    {billDateMode === 'month' ? (
                        <div className="input-group" style={{ marginBottom: '15px' }}>
                            <label>Month:</label>
                            <input type="month" value={reportMonth} onChange={e => setReportMonth(e.target.value)} />
                        </div>
                    ) : (
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                            <div className="input-group">
                                <label>From:</label>
                                <input type="date" value={billMainStartDate} onChange={e => setBillMainStartDate(e.target.value)} />
                            </div>
                            <div className="input-group">
                                <label>To:</label>
                                <input type="date" value={billMainEndDate} onChange={e => setBillMainEndDate(e.target.value)} />
                            </div>
                        </div>
                    )}
                    <div className="input-group">
                        <label>Merchant Name:</label>
                        <input type="text" list="mbillNameSuggestions" placeholder="Name..." value={searchName} onChange={e => setSearchName(e.target.value)} />
                        {mergedMerchants && (
                            <datalist id="mbillNameSuggestions">
                                {mergedMerchants.map((f, i) => <option key={i} value={f} />)}
                            </datalist>
                        )}
                    </div>
                </div>
                <button className="btn-add bg-gradient-merchant" onClick={generateMerchantBill}>📜 Show Bill</button>
            </div>
        </div>
      )}

      {activeModal === 'finalMerchantBillModal' && finalBillData && (
        <div className="modal show" id="finalMerchantBillModal">
            <div className="modal-content" style={{ maxWidth: '750px', background: '#fff', padding: '15px' }}>
                <div className="no-print-in-bill" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginBottom: '15px' }}>
                    <button className="small-btn bg-gradient-whatsapp" onClick={() => {
                        let name = finalBillData.name.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDE4F\uDE80-\uDEFF]|[\u2600-\u2B55]/g, '').trim();
                        let date = finalBillData.displayDate.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDE4F\uDE80-\uDEFF]|[\u2600-\u2B55]/g, '').trim();
                        let billText = `*हिशोब पत्रक*\n------------------------\n*नाव:* ${name}\n*कालावधी:* ${date}\n------------------------\n`;
                        let printArea = document.querySelector('.bill-area-printable');
                        if (!printArea) return;
                        printArea.querySelectorAll("tbody tr").forEach(row => {
                            let cells = row.querySelectorAll("td");
                            if (cells.length === 3) {
                                let c0 = cells[0].innerText.trim(), c1 = cells[1].innerText.replace(/⚠️/g, '').trim(), c2 = cells[2].innerText.trim(); 
                                let dStr = c0 ? c0 : '        ';
                                if (c1.includes("माल नाही")) billText += `${dStr}   ${c1}\n`;
                                else if (c1.includes("जमा") || c1.includes("पैसे दिले") || c1.includes("उचल") || c1.includes("जमा :")) billText += `${dStr}  ${c1} ${c2}/-\n`; 
                                else billText += `${dStr}   ${c1} =  ${c2}/-\n`;
                            } else if (cells.length === 2) {
                                let c0 = cells[0].innerText.trim(), c1 = cells[1].innerText.trim();
                                if (c0.includes("बाकी") || c0.includes("ऍडव्हान्स") || c0.includes("जास्त जमा") || c0.includes("एकूण")) billText += `------------------------\n*${c0} ${c1}*\n`; else billText += `*${c0} ${c1}*\n`;
                            } else if (cells.length === 1) { 
                                let c0 = cells[0].innerText.trim(); 
                                if (c0 !== "No Data Found" && c0 !== "No Data" && c0 !== "") billText += `*${c0}*\n`; 
                            }
                        });
                        billText += `------------------------\n*धन्यवाद*`; 
                        window.open(`https://wa.me/?text=${encodeURIComponent(billText)}`, '_blank');
                    }}>📲 WhatsApp</button>
                    <button className="small-btn bg-gradient-orange" onClick={() => {
                        let safeName = finalBillData.name.trim(); 
                        let element = document.querySelector('.bill-area-printable');
                        if (!element) return;
                        let opt = { margin: [10, 10, 10, 10], filename: `${safeName}_MERCHANT_Bill.pdf`, image: { type: 'jpeg', quality: 1 }, html2canvas: { scale: 2, useCORS: true, windowWidth: 800 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['avoid-all', 'css', 'legacy'] } }; 
                        if (window.html2pdf) window.html2pdf().set(opt).from(element).save();
                        else alert("PDF generation library not loaded yet.");
                    }}>📄 PDF</button>
                    <button className="small-btn bg-gradient-blue" onClick={() => window.print()}>🖨️ Print</button>
                    <button className="small-btn" style={{ background: 'var(--secondary)' }} onClick={() => setActiveModal('merchantBillModal')}>✕ Close</button>
                </div>
                <div className="bill-area-printable">
                    <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                        <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>{finalBillData.name}</div>
                        <div style={{ color: '#4338ca', background: '#e0e7ff', display: 'inline-block', padding: '4px 12px', borderRadius: '6px', fontWeight: 600, fontSize: '11px', marginTop: '4px' }}>{finalBillData.displayDate}</div>
                        <hr style={{ marginTop: '10px', border: 0, borderTop: '2px dashed #cbd5e1' }} />
                    </div>
                    <div style={{ overflow: 'visible', width: '100%' }}>
                        <table style={{ width: '100%', maxWidth: '700px', margin: '0 auto', borderCollapse: 'collapse', fontFamily: "'Poppins',sans-serif", color: '#0f172a' }}>
                            <thead>
                                <tr>
                                    <th style={{ padding: '15px 10px', borderBottom: '2px solid #cbd5e1', textAlign: 'left', width: '25%', fontSize: '13px', color: '#64748b', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>तारीख</th>
                                    <th style={{ padding: '15px 10px', borderBottom: '2px solid #cbd5e1', textAlign: 'center', width: '50%', fontSize: '13px', color: '#64748b', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>तपशील</th>
                                    <th style={{ padding: '15px 10px', borderBottom: '2px solid #cbd5e1', textAlign: 'right', width: '25%', fontSize: '13px', color: '#64748b', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>रक्कम (₹)</th>
                                </tr>
                            </thead>
                            <tbody style={{ fontSize: '15px' }}>
                                {finalBillData.rows}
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
