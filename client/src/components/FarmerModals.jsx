import React, { useState } from 'react';

export default function FarmerModals({
  activeModal,
  setActiveModal,
  cropDataDB,
  dateInput,
  currentUserRole,
  saveData,
  farmers,
  deleteEntry,
  editEntry,
  handleFarmerGlobalEdit,
  handleFarmerGlobalDelete
}) {
  const [listMode, setListMode] = useState(false);
  const [showAll, setShowAll] = useState(true);
  const [farmerListMonth, setFarmerListMonth] = useState("");

  // Bill Generation States
  const [billDateMode, setBillDateMode] = useState('month');
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [billMainStartDate, setBillMainStartDate] = useState(dateInput);
  const [billMainEndDate, setBillMainEndDate] = useState(dateInput);
  const [searchName, setSearchName] = useState("");
  const [finalBillData, setFinalBillData] = useState(null);

  // New states for Farmer Detail Modal (खातेवही)
  const [activeFarmerName, setActiveFarmerName] = useState("");
  const [isFarmerHistMode, setIsFarmerHistMode] = useState(false);

  const openDetailModal = (name) => {
    setActiveFarmerName(name);
    setIsFarmerHistMode(false);
    setActiveModal("detailModal");
  };

  const closeModal = () => setActiveModal("");

  // Preview Modal Logic
  const getCommonRateForDate = (d) => {
    let r = {}, m = 0, c = 0;
    cropDataDB.forEach(e => {
      if (e && e.type === 'crop' && e.date === d) {
        r[e.rate] = (r[e.rate] || 0) + 1;
        if (r[e.rate] > m) { m = r[e.rate]; c = e.rate; }
      }
    });
    return c;
  };

  const previewData = cropDataDB
    .filter(e => e && e.date === dateInput)
    .sort((a, b) => (parseInt(a.name) || 999) - (parseInt(b.name) || 999));
  const cR = getCommonRateForDate(dateInput);

  // Farmer Status List Logic
  const getMergedFarmers = () => {
    let s = new Set();
    farmers.forEach(x => { if (x && typeof x === 'string' && x.trim() !== '') s.add(x.trim()) });
    cropDataDB.forEach(e => { if (e && e.name && typeof e.name === 'string' && e.name.trim() !== '') s.add(e.name.trim()) });
    return Array.from(s).sort((a, b) => (parseInt(a) || 99999) - (parseInt(b) || 99999));
  };

  const mergedFarmers = getMergedFarmers();
  let allFarmersGrandTotal = 0;

  const farmerStatusRows = mergedFarmers.map(f => {
    if (!f) return null;
    let cropTotal = 0;
    let payTotal = 0;
    let totalAdv = 0;
    let bhadeTotal = 0;
    let hasDataForMonth = false;

    cropDataDB.forEach(e => {
      if (e && e.name === f) {
        if (e.type === 'advance') totalAdv += (Number(e.amount) || 0);

        if (farmerListMonth && (!e.date || !e.date.startsWith(farmerListMonth))) return;
        if (farmerListMonth && e.date && e.date.startsWith(farmerListMonth)) hasDataForMonth = true;

        if (e.type === 'crop') cropTotal += (Number(e.total) || 0);
        else if (e.type === 'payment') payTotal += (Number(e.amount) || 0);
        else if (e.type === 'bhade') bhadeTotal += (Number(e.amount) || 0);
      }
    });

    let tenPercentDeduction = Math.round((cropTotal * 0.10) / 5) * 5;
    let total = cropTotal - tenPercentDeduction - payTotal - bhadeTotal;

    if (farmerListMonth && !hasDataForMonth && total === 0 && totalAdv === 0) return null;
    if (total > 0) allFarmersGrandTotal += total;

    const isNeg = total < 0;
    const dispTotal = Math.abs(total);

    return (
      <tr className="premium-row" key={f}>
        <td>
          <div style={{ display: 'flex', flexDirection: 'column', marginLeft: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div className="user-avatar" style={{ background: '#eff6ff', color: '#3b82f6', width: '34px', height: '34px', fontWeight: 800, fontSize: '16px' }}>🧑‍🌾</div>
              <span onClick={() => openDetailModal(f)} style={{ cursor: 'pointer', fontWeight: 700, color: '#1e293b', fontSize: '15px', marginLeft: '5px' }}>{f}</span>
            </div>
            {totalAdv > 0 && (
              <span style={{ color: '#d97706', fontSize: '12px', fontWeight: 700, marginTop: '2px' }}>बाकी उचल: ₹ {totalAdv.toLocaleString('en-IN')}</span>
            )}
          </div>
          {listMode && (
            <div style={{ float: 'right' }}>
              <button className="manage-btn" onClick={() => handleFarmerGlobalEdit(f)}>✎</button>
              <button className="manage-btn" style={{ color: '#ef4444' }} onClick={() => handleFarmerGlobalDelete(f)}>🗑</button>
            </div>
          )}
        </td>
        <td style={{ textAlign: 'right' }}>
          <span
            className={isNeg ? "badge-red" : "badge-green"}
            style={{ display: showAll ? '' : 'none', color: isNeg ? 'var(--danger)' : '', borderColor: isNeg ? 'var(--danger)' : '' }}
          >
            {isNeg ? "जास्त दिले: ₹ " : "₹ "}{dispTotal.toLocaleString('en-IN')}
          </span>
          <span style={{ display: showAll ? 'none' : '', color: 'var(--text-muted)', fontWeight: 600 }}>****</span>
        </td>
      </tr>
    );
  }).filter(Boolean);

  const handlePayment = () => {
    if (currentUserRole !== 'admin') { alert("❌ हे फक्त मालक करू शकतात."); return; }
    const fName = prompt("कोणत्या शेतकऱ्याला पैसे दिले? (नाव टाका)");
    if (!fName) return;
    const amount = prompt(`'${fName}' ला किती रुपये दिले?`);
    if (!amount || isNaN(amount)) return;

    const newData = [...cropDataDB, { id: Date.now(), date: dateInput, name: fName, type: 'payment', amount: parseFloat(amount) }];
    saveData(newData);
  };

  const formatDateStr = (dStr) => {
    if (!dStr) return "";
    const p = dStr.split('-');
    if (p.length !== 3) return dStr;
    return `${p[2]}/${p[1]}/${p[0].slice(2)}`;
  };

  const marathiMonths = ["जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर"];

  const generateFinalBill = () => {
    if (!searchName) return;
    let startFilter = "", endFilter = "", displayDate = "";

    if (billDateMode === 'month') {
      startFilter = reportMonth + "-01";
      let year = parseInt(reportMonth.split('-')[0]);
      let month = parseInt(reportMonth.split('-')[1]);
      endFilter = reportMonth + "-" + String(new Date(year, month, 0).getDate()).padStart(2, '0');
      displayDate = `📅 ${marathiMonths[month - 1]} ${year}`;
    } else {
      startFilter = billMainStartDate;
      endFilter = billMainEndDate;
      displayDate = `📅 ${formatDateStr(billMainStartDate)} ते ${formatDateStr(billMainEndDate)}`;
    }

    let d = [...cropDataDB].sort((a, b) => new Date(a.date) - new Date(b.date));



    let allTimeAdv = 0;
    let filteredData = [];
    d.forEach(e => {
      if (e && e.name === searchName) {
        if (e.type === 'advance') allTimeAdv += (Number(e.amount) || 0);
        if (e.date >= startFilter && e.date <= endFilter) {
          filteredData.push(e);
        }
      }
    });

    let runningBal = 0;
    let totalCropAmount = 0;
    let totalPay = 0;
    let dailyRows = [];
    let totalRows = [];

    let totalBhade = 0;

    if (filteredData.length > 0) {
      let currD = new Date(startFilter + "T00:00:00");
      let endD = new Date(endFilter + "T00:00:00");

      while (currD <= endD) {
        let yyyy = currD.getFullYear();
        let mm = String(currD.getMonth() + 1).padStart(2, '0');
        let dd = String(currD.getDate()).padStart(2, '0');
        let dStr = `${yyyy}-${mm}-${dd}`;

        let dailyEntries = filteredData.filter(e => e.date === dStr);
        if (dailyEntries.length > 0) {
          dailyEntries.forEach(e => {
            let fDate = formatDateStr(dStr);
            if (e.type === 'crop') {
              totalCropAmount += e.total;
              let cRate = getCommonRateForDate(dStr);
              let rateDisplay = (e.rate !== cRate && cRate > 0) ? <span style={{ color: '#ef4444', fontWeight: 900 }}>{e.rate}⚠️</span> : e.rate;
              dailyRows.push(<tr key={e.id}><td style={{ padding: '2px 0', borderBottom: '1px solid #e2e8f0', fontWeight: 800 }}>{fDate}</td><td style={{ padding: '2px 0', borderBottom: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>नि {e.weight}x{rateDisplay}</td><td style={{ padding: '2px 0', borderBottom: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800 }}>{e.total}</td></tr>);
            } else if (e.type === 'bhade') {
              totalBhade += (Number(e.amount) || 0);
            } else if (e.type === 'payment') {
              totalPay += e.amount;
            }
          });
        } else {
          dailyRows.push(<tr key={dStr}><td style={{ padding: '2px 0', borderBottom: '1px solid #e2e8f0', color: '#94a3b8', fontWeight: 800 }}>{formatDateStr(dStr)}</td><td style={{ padding: '2px 0', borderBottom: '1px solid #e2e8f0', textAlign: 'center', color: '#94a3b8', fontSize: '11px', fontWeight: 700 }}>माल नाही</td><td style={{ padding: '2px 0', borderBottom: '1px solid #e2e8f0', textAlign: 'right', color: '#94a3b8', fontWeight: 800 }}>-</td></tr>);
        }
        currD.setDate(currD.getDate() + 1);
      }

      runningBal = totalCropAmount;
      totalRows.push(<tr key="crop_tot" style={{ borderTop: '2px solid #000' }}><td colSpan="2" style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 800, fontSize: '14px' }}>एकूण माल :</td><td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 800, fontSize: '15px' }}>{totalCropAmount}</td></tr>);

      let tenPercent = Math.round((totalCropAmount * 0.10) / 5) * 5;
      if (tenPercent > 0) {
        runningBal -= tenPercent;
        let uchalHtml = allTimeAdv > 0 ? <div style={{ textAlign: 'left', fontWeight: 800, fontSize: '14px', color: '#000' }}>उचल : <span style={{ fontSize: '15px' }}>{allTimeAdv}</span></div> : <div></div>;
        
        totalRows.push(<tr key="comm_tot"><td colSpan="2" style={{ padding: '4px 4px', fontWeight: 700, color: '#d97706' }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{uchalHtml}</div></td><td style={{ padding: '4px 0', textAlign: 'right', fontWeight: 800, color: '#d97706', borderBottom: '1px solid #000' }}>- {tenPercent}</td></tr>);
        totalRows.push(<tr key="comm_bal"><td colSpan="2" style={{ padding: '4px 4px', textAlign: 'right', fontWeight: 800, fontSize: '14px', color: '#1e293b' }}>एकूण :</td><td style={{ padding: '4px 0', textAlign: 'right', fontWeight: 800, fontSize: '15px', color: '#1e293b' }}>{runningBal}</td></tr>);
      }
      if (totalBhade > 0) {
        runningBal -= totalBhade;
        totalRows.push(<tr key="bhade_tot"><td colSpan="2" style={{ padding: '4px 4px', textAlign: 'right', fontWeight: 700, color: '#dc2626' }}>गाडी भाडे :</td><td style={{ padding: '4px 0', textAlign: 'right', fontWeight: 800, color: '#dc2626' }}>- {totalBhade}</td></tr>);
      }
      if (totalPay > 0) {
        runningBal -= totalPay;
        totalRows.push(<tr key="pay_tot"><td colSpan="2" style={{ padding: '4px 4px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>पैसे जमा :</td><td style={{ padding: '4px 0', textAlign: 'right', fontWeight: 800, color: '#059669' }}>- {totalPay}</td></tr>);
      }

      if (totalBhade > 0 || totalPay > 0) {
        totalRows.push(<tr key="final_bal"><td colSpan="2" style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 800, fontSize: '15px', color: '#1e293b', borderTop: '1px solid #000' }}>देय रक्कम :</td><td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 800, fontSize: '16px', color: '#1e293b', borderTop: '1px solid #000' }}>{runningBal}</td></tr>);
      }
    } else {
      dailyRows.push(<tr key="no_data"><td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>No Data Found</td></tr>);
    }

    let mid = Math.ceil(dailyRows.length / 2);
    let leftRows = dailyRows.slice(0, mid);
    let rightRows = dailyRows.slice(mid);

    setFinalBillData({
      name: searchName,
      displayDate,
      leftRows,
      rightRows,
      totalRows,
      advMsg: ""
    });

    setActiveModal("finalBillModal");
  };

  const renderFarmerDetailRows = () => {
    if (!activeFarmerName) return null;
    let data = cropDataDB.filter(e => e && e.name === activeFarmerName);
    data.sort((a, b) => new Date(a.date) - new Date(b.date));

    let filteredData = farmerListMonth ? data.filter(e => e.date && e.date.startsWith(farmerListMonth)) : data;

    if (filteredData.length === 0) {
      return <tr><td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>कोणतीही नोंद नाही</td></tr>;
    }

    let monthsData = {};
    filteredData.forEach(e => {
      let m = e.date.slice(0, 7);
      if (!monthsData[m]) monthsData[m] = [];
      monthsData[m].push(e);
    });

    let rows = [];
    for (let m in monthsData) {
      let monthEntries = monthsData[m];
      let mYear = parseInt(m.split('-')[0]);
      let mMonth = parseInt(m.split('-')[1]);

      let delMonthBtn = isFarmerHistMode ? (
        <button
          className="small-btn btn-del"
          style={{ position: 'absolute', right: '10px', top: '4px', padding: '2px 6px' }}
          onClick={() => {
            if (currentUserRole !== 'admin') { alert("❌ हे फक्त मालक करू शकतात."); return; }
            if (window.confirm(`⚠️ सावधान!\nतुम्ही ${activeFarmerName} चा ${m} महिन्याचा संपूर्ण डेटा डिलीट करत आहात.\nही क्रिया कायमस्वरूपी आहे.\n\nनक्की डिलीट करायचे आहे का?`)) {
              let pin = window.prompt("Enter PIN:");
              if (pin === "1504" || pin === "2000") { // Using generic PIN check for admin/staff if needed, but only admin allowed above
                if (pin === "1504") {
                  const newData = cropDataDB.filter(e => !(e && e.name === activeFarmerName && e.date && e.date.startsWith(m)));
                  saveData(newData);
                } else {
                  alert("❌ चुकीचा पिन!");
                }
              }
            }
          }}
          title="Delete whole month data"
        >
          🗑
        </button>
      ) : null;

      rows.push(
        <tr key={`header-${m}`} style={{ background: '#e2e8f0', position: 'relative' }}>
          <td colSpan="4" style={{ textAlign: 'center', fontWeight: 800, fontSize: '13px', padding: '6px' }}>
            📅 {marathiMonths[mMonth - 1]} {mYear} {delMonthBtn}
          </td>
        </tr>
      );

      let mTotalCrop = 0;
      let mTotalPay = 0;
      let mTotalAdv = 0;
      let mTotalBhade = 0;

      monthEntries.forEach(e => {
        let dStr = formatDateStr(e.date);
        let actionBtns = null;
        if (isFarmerHistMode) {
          actionBtns = (
            <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
              <button className="small-btn btn-edit" onClick={() => editEntry(e.id)} style={{ padding: '4px 6px' }}>✏️</button>{' '}
              <button className="small-btn btn-del" onClick={() => deleteEntry(e.id)} style={{ padding: '4px 6px' }}>🗑️</button>
            </td>
          );
        } else {
          actionBtns = <td></td>;
        }

        if (e.type === 'crop') {
          mTotalCrop += e.total;
          rows.push(
            <tr key={e.id}>
              <td style={{ fontWeight: 600, color: '#8e8e93' }}>{dStr}</td>
              <td style={{ fontWeight: 500 }}>{e.weight}x{e.rate}</td>
              <td style={{ fontWeight: 700, textAlign: 'right' }}>{e.total}</td>
              {actionBtns}
            </tr>
          );
        } else if (e.type === 'bhade') {
          mTotalBhade += (Number(e.amount) || 0);
          rows.push(
            <tr key={e.id}>
              <td style={{ fontWeight: 600, color: '#8e8e93' }}>{dStr}</td>
              <td style={{ textAlign: 'center', fontWeight: 600, color: '#db2777' }}>गाडी भाडे:</td>
              <td style={{ fontWeight: 700, color: '#db2777', textAlign: 'right' }}>- {e.amount}</td>
              {actionBtns}
            </tr>
          );

        } else if (e.type === 'advance') {
          mTotalAdv += e.amount;
          let lbl = e.amount > 0 ? "उचल (दिली)" : "उचल (जमा)";
          let col = e.amount > 0 ? "#ea580c" : "#10b981";
          rows.push(
            <tr key={e.id}>
              <td style={{ fontWeight: 600, color: '#8e8e93' }}>{dStr}</td>
              <td style={{ textAlign: 'center', fontWeight: 600, color: col }}>{lbl}:</td>
              <td style={{ fontWeight: 700, color: col, textAlign: 'right' }}>{e.amount > 0 ? "- " : "+ "}{Math.abs(e.amount)}</td>
              {actionBtns}
            </tr>
          );
        } else if (e.type === 'payment') {
          mTotalPay += e.amount;
          rows.push(
            <tr key={e.id}>
              <td style={{ fontWeight: 600, color: '#8e8e93' }}>{dStr}</td>
              <td style={{ textAlign: 'center', fontWeight: 600, color: '#10b981' }}>पैसे जमा:</td>
              <td style={{ fontWeight: 700, color: '#10b981', textAlign: 'right' }}>- {e.amount}</td>
              {actionBtns}
            </tr>
          );
        }
      });

      let mRunningBal = mTotalCrop;
      rows.push(
        <tr key={`crop-tot-${m}`} style={{ borderTop: '1px solid #ddd' }}>
          <td colSpan="2" style={{ textAlign: 'right', fontWeight: 700, fontSize: '12px' }}>एकूण माल:</td>
          <td style={{ fontWeight: 800, textAlign: 'right' }}>{mTotalCrop}</td>
          <td></td>
        </tr>
      );

      let mTenPercent = Math.round((mTotalCrop * 0.10) / 5) * 5;
      if (mTenPercent > 0) {
        mRunningBal -= mTenPercent;
        rows.push(
          <tr key={`comm-deduct-${m}`}>
            <td colSpan="2" style={{ textAlign: 'right', fontWeight: 700, color: '#d97706', fontSize: '12px' }}>कमिशन (10%):</td>
            <td style={{ fontWeight: 800, textAlign: 'right', color: '#d97706', borderBottom: '1px solid #000' }}>- {mTenPercent}</td>
            <td></td>
          </tr>
        );
        rows.push(
          <tr key={`comm-bal-${m}`}>
            <td colSpan="2" style={{ textAlign: 'right', fontWeight: 700, fontSize: '12px', color: '#1e293b' }}>एकूण:</td>
            <td style={{ fontWeight: 800, textAlign: 'right', color: '#1e293b' }}>{mRunningBal}</td>
            <td></td>
          </tr>
        );
      }

      if (mTotalBhade > 0) {
        mRunningBal -= mTotalBhade;
        rows.push(
          <tr key={`bhade-tot-${m}`}>
            <td colSpan="2" style={{ textAlign: 'right', fontWeight: 700, color: '#db2777', fontSize: '12px' }}>गाडी भाडे:</td>
            <td style={{ fontWeight: 800, textAlign: 'right', color: '#db2777' }}>- {mTotalBhade}</td>
            <td></td>
          </tr>
        );
      }

      if (mTotalPay > 0) {
        mRunningBal -= mTotalPay;
        rows.push(
          <tr key={`pay-tot-${m}`}>
            <td colSpan="2" style={{ textAlign: 'right', fontWeight: 700, color: '#10b981', fontSize: '12px' }}>पैसे जमा:</td>
            <td style={{ fontWeight: 800, textAlign: 'right', color: '#10b981' }}>- {mTotalPay}</td>
            <td></td>
          </tr>
        );
      }
      if (mTotalAdv !== 0) {
        rows.push(
          <tr key={`adv-msg-${m}`}>
            <td colSpan="3" style={{ textAlign: 'right', fontWeight: 600, color: 'var(--warning)', fontSize: '11px' }}>
              ⚠️ उचल: ₹ {Math.abs(mTotalAdv)} (बिलातून वजा केलेली नाही)
            </td>
            <td></td>
          </tr>
        );
      }

      rows.push(
        <tr key={`bal-tot-${m}`} style={{ background: '#f1f5f9' }}>
          <td colSpan="2" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary)', fontSize: '13px' }}>बाकी:</td>
          <td style={{ fontWeight: 800, textAlign: 'right', color: 'var(--primary)', fontSize: '14px' }}>₹{mRunningBal}</td>
          <td></td>
        </tr>
      );
    }
    return rows;
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {activeModal === 'previewModal' && (
        <div className="modal show">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3 style={{ color: 'var(--primary)' }}>👁️ Today's Farmers</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px', margin: 0 }}>
                <input type="checkbox" style={{ width: '16px', height: '16px', margin: 0 }} /> सर्व निवडा
              </label>
              <button className="small-btn bg-gradient-red" style={{ padding: '6px 12px', fontSize: '16px' }} title="Delete Selected">🗑️</button>
            </div>
            <div className="table-container">
              <table className="styled-table">
                <thead>
                  <tr>
                    <th><input type="checkbox" disabled style={{ opacity: 0 }} /></th>
                    <th>Name</th>
                    <th>Details</th>
                    <th>Total</th>
                    <th>Act</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>No Data Found</td></tr>
                  ) : (
                    previewData.map((e, idx) => {
                      const rateAlert = (e.type === 'crop' && e.rate !== cR && cR > 0);
                      const details = e.type === 'crop'
                        ? <>{e.weight}x{rateAlert ? <span style={{ color: '#ef4444', fontWeight: 900 }}>{e.rate}⚠️</span> : e.rate}</>
                        : (e.type === 'payment' ? 'Paid' : 'Adv');

                      return (
                        <tr key={e.id || idx}>
                          <td style={{ padding: '4px' }}>
                            <input type="checkbox" className="crop-chk" value={e.id} style={{ width: '16px', height: '16px', margin: 0 }} />
                          </td>
                          <td style={{ fontWeight: 600, fontSize: '12px', padding: '4px' }}>{e.name}</td>
                          <td style={{ fontWeight: 500, fontSize: '12px', padding: '4px' }}>{details}</td>
                          <td style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '13px', padding: '4px' }}>{e.total || Math.abs(e.amount)}</td>
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap', padding: '4px' }}>
                            <button className="small-btn btn-edit" onClick={() => editEntry(e.id)} style={{ padding: '4px 6px' }}>✏️</button>
                            {' '}
                            <button className="small-btn btn-del" onClick={() => deleteEntry(e.id)} style={{ padding: '4px 6px' }}>🗑️</button>
                          </td>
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

      {activeModal === 'listModal' && (
        <div className="modal show">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3>👥 Farmers</h3>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', alignItems: 'center' }}>
              <input type="month" value={farmerListMonth} onChange={(e) => setFarmerListMonth(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '8px' }} />
              <button className="btn-action-small bg-gradient-blue" style={{ padding: '10px 15px', fontSize: '13px' }} onClick={() => setFarmerListMonth("")}>All Time</button>
            </div>
            <div style={{ textAlign: 'center', padding: '15px', background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', color: 'white', borderRadius: '12px', marginBottom: '15px' }}>
              <div style={{ fontSize: '12px' }}>निवडलेल्या महिन्याचे एकूण देणे</div>
              <div style={{ fontSize: '24px', fontWeight: 700 }}>₹ {allFarmersGrandTotal.toLocaleString('en-IN')}</div>
            </div>
            <div className="list-header-bar">
              <button className="small-btn bg-gradient-green" onClick={closeModal}>➕ New</button>
              <button className="small-btn bg-gradient-orange" onClick={() => setShowAll(!showAll)}>👁️ Hide</button>
              <button className="small-btn" style={{ background: '#8e8e93' }} onClick={() => setListMode(!listMode)}>⚙️ Manage</button>
            </div>
            <div style={{ overflowX: 'auto', maxHeight: '45vh' }}>
              <table className="premium-list-table">
                <tbody>
                  {farmerStatusRows.length > 0 ? farmerStatusRows : <tr><td colSpan='2' style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>No Data Found</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'billModal' && (
        <div className="modal show no-print">
          <div className="modal-content">
            <div className="close-icon" onClick={closeModal}>✕</div>
            <h3>📜 Farmer Bill</h3>
            <div className="section-box">
              <div className="segmented-control">
                <input type="radio" id="modeMonth" name="billDateMode" value="month" checked={billDateMode === 'month'} onChange={() => setBillDateMode('month')} />
                <label htmlFor="modeMonth">📅 Monthly</label>
                <input type="radio" id="modeCustom" name="billDateMode" value="custom" checked={billDateMode === 'custom'} onChange={() => setBillDateMode('custom')} />
                <label htmlFor="modeCustom">🗓️ Custom</label>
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
                <label>Search Name:</label>
                <input type="text" list="billNameSuggestions" placeholder="Name..." value={searchName} onChange={e => setSearchName(e.target.value)} />
                {mergedFarmers && (
                  <datalist id="billNameSuggestions">
                    {mergedFarmers.map((f, i) => <option key={i} value={f} />)}
                  </datalist>
                )}
              </div>

            </div>
            <button className="btn-add bg-gradient-blue" onClick={generateFinalBill}>📜 Show Bill</button>
          </div>
        </div>
      )}

      {activeModal === 'finalBillModal' && finalBillData && (
        <div className="modal show" id="finalBillModal">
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
                    else if (c1.includes("जमा") || c1.includes("पैसे दिले") || c1.includes("उचल") || c1.includes("भाडे")) billText += `${dStr}  ${c1} ${c2}/-\n`;
                    else billText += `${dStr}   ${c1} =  ${c2}/-\n`;
                  } else if (cells.length === 2) {
                    let c0 = cells[0].innerText.trim(), c1 = cells[1].innerText.trim();
                    if (c0.includes("बाकी") || c0.includes("ऍडव्हान्स") || c0.includes("जास्त दिले") || c0.includes("एकूण")) billText += `------------------------\n*${c0} ${c1}*\n`; else billText += `*${c0} ${c1}*\n`;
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
                let opt = { margin: [10, 10, 10, 10], filename: `${safeName}_FARMER_Bill.pdf`, image: { type: 'jpeg', quality: 1 }, html2canvas: { scale: 2, useCORS: true, windowWidth: 800 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['avoid-all', 'css', 'legacy'] } };
                if (window.html2pdf) window.html2pdf().set(opt).from(element).save();
                else alert("PDF generation library not loaded yet.");
              }}>📄 PDF</button>
              <button className="small-btn bg-gradient-blue" onClick={handlePrint}>🖨️ Print</button>
              <button className="small-btn" style={{ background: 'var(--secondary)' }} onClick={() => setActiveModal('billModal')}>✕ Close</button>
            </div>
            <div className="bill-area-printable">
              <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>{finalBillData.name}</div>
                <div style={{ color: '#4338ca', background: '#e0e7ff', display: 'inline-block', padding: '4px 12px', borderRadius: '6px', fontWeight: 600, fontSize: '11px', marginTop: '4px' }}>{finalBillData.displayDate}</div>
                <hr style={{ marginTop: '10px', border: 0, borderTop: '2px dashed #cbd5e1' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px', marginBottom: '15px' }}>
                <div style={{ width: '48%', borderRight: '1px dashed #cbd5e1', paddingRight: '15px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'sans-serif', color: '#000' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '2px 0', borderBottom: '2px solid #000', textAlign: 'left', fontSize: '12px' }}>तारीख</th>
                        <th style={{ padding: '2px 0', borderBottom: '2px solid #000', textAlign: 'center', fontSize: '12px' }}>तपशील</th>
                        <th style={{ padding: '2px 0', borderBottom: '2px solid #000', textAlign: 'right', fontSize: '12px' }}>रक्कम (₹)</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '12px' }}>
                      {finalBillData.leftRows}
                    </tbody>
                  </table>
                </div>
                <div style={{ width: '48%', paddingLeft: '10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'sans-serif', color: '#000' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '2px 0', borderBottom: '2px solid #000', textAlign: 'left', fontSize: '12px' }}>तारीख</th>
                        <th style={{ padding: '2px 0', borderBottom: '2px solid #000', textAlign: 'center', fontSize: '12px' }}>तपशील</th>
                        <th style={{ padding: '2px 0', borderBottom: '2px solid #000', textAlign: 'right', fontSize: '12px' }}>रक्कम (₹)</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '12px' }}>
                      {finalBillData.rightRows}
                    </tbody>
                  </table>
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'sans-serif', color: '#000', borderTop: '2px solid #000', margin: '0 auto' }}>
                <tbody style={{ fontSize: '14px' }}>
                  {finalBillData.totalRows}
                </tbody>
              </table>

              {finalBillData.advMsg && (
                <div style={{ color: 'red', fontWeight: 600, marginTop: '10px', textAlign: 'center', fontSize: '11px' }}>
                  {finalBillData.advMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeModal === 'detailModal' && (
        <div className="modal show no-print" id="detailModal">
          <div className="modal-content">
            <div className="close-icon" onClick={() => setActiveModal('listModal')}>✕</div>
            <h3 style={{ color: 'var(--primary)' }}>{activeFarmerName}</h3>
            <div style={{ textAlign: 'right', marginBottom: '10px' }}>
              <button
                className="small-btn bg-gradient-orange"
                onClick={() => {
                  if (currentUserRole !== 'admin') {
                    alert("❌ फक्त मालक सेटिंग्ज बदलू शकतात.");
                    return;
                  }
                  setIsFarmerHistMode(!isFarmerHistMode);
                }}
              >
                {isFarmerHistMode ? "❌ Done" : "✏️ Edit"}
              </button>
            </div>
            <div className="table-container" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <table className="styled-table">
                <thead>
                  <tr>
                    <th>तारीख</th>
                    <th>तपशील</th>
                    <th style={{ textAlign: 'right' }}>रक्कम</th>
                    <th>⚙️</th>
                  </tr>
                </thead>
                <tbody>
                  {renderFarmerDetailRows()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
