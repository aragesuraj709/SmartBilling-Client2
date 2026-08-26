import React, { useState, useEffect } from 'react';
import { database } from './firebase';
import { enqueueAction, startSyncLoop, cacheData, getCachedData, isOnline } from './syncManager';
import FarmerModals from './components/FarmerModals';
import MerchantModals from './components/MerchantModals';
import OtherModals from './components/OtherModals';

const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN; 
const STAFF_PIN = import.meta.env.VITE_STAFF_PIN;

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState("staff");
  const [loginPin, setLoginPin] = useState("");
  const [syncStatus, setSyncStatus] = useState(isOnline() ? "🟢 Online" : "🔴 Offline");
  const [queueCount, setQueueCount] = useState(0);

  // Main Inputs
  const [dateInput, setDateInput] = useState(new Date().toISOString().slice(0, 10));
  const [farmerName, setFarmerName] = useState("");
  const [weight, setWeight] = useState("");
  const [rate, setRate] = useState("");

  // Data State - Initialize from offline cache first!
  const [cropDataDB, setCropDataDB] = useState(() => getCachedData('cropData', []));
  const [merchantDB, setMerchantDB] = useState(() => getCachedData('merchantData', []));
  const [notesDB, setNotesDB] = useState(() => getCachedData('notesData', []));

  // Dynamically compute unique names to avoid fake/hardcoded data
  const farmers = Array.from(new Set(cropDataDB.filter(e => e && e.name && typeof e.name === 'string' && e.name.trim() !== '').map(e => e.name.trim()))).sort();
  const merchants = Array.from(new Set(merchantDB.filter(e => e && e.name && typeof e.name === 'string' && e.name.trim() !== '').map(e => e.name.trim()))).sort();

  // Modals State
  const [activeModal, setActiveModal] = useState("");

  useEffect(() => {
    const loggedIn = sessionStorage.getItem("isLoggedIn") === "true";
    if (loggedIn) {
      setIsLoggedIn(true);
      setUserRole(sessionStorage.getItem("userRole") || "staff");
    }

    const savedKey = localStorage.getItem("geminiApiKey");
    if (savedKey) {
      // document.getElementById("geminiApiKey").value = savedKey;
    }

    // Start Background Sync Worker
    startSyncLoop((count) => setQueueCount(count));

    // Firebase listeners
    const connectedRef = database.ref(".info/connected");
    const connectedCallback = (s) => {
      if (s.val() === true) {
        setSyncStatus("🟢 Online");
      } else {
        setSyncStatus("🔴 Offline");
      }
    };
    connectedRef.on("value", connectedCallback);

    const cropDataRef = database.ref('cropData');
    const cropDataCallback = s => {
      const val = s.val() ? Object.values(s.val()).filter(Boolean) : [];
      setCropDataDB(val);
      cacheData('cropData', val);
    };
    cropDataRef.on('value', cropDataCallback);

    const merchantDataRef = database.ref('merchantData');
    const merchantDataCallback = s => {
      const val = s.val() ? Object.values(s.val()).filter(Boolean) : [];
      setMerchantDB(val);
      cacheData('merchantData', val);
    };
    merchantDataRef.on('value', merchantDataCallback);

    const notesDataRef = database.ref('notesData');
    const notesDataCallback = s => {
      const val = s.val() ? Object.values(s.val()).filter(Boolean) : [];
      setNotesDB(val);
      cacheData('notesData', val);
    };
    notesDataRef.on('value', notesDataCallback);

    return () => {
      connectedRef.off("value", connectedCallback);
      cropDataRef.off('value', cropDataCallback);
      merchantDataRef.off('value', merchantDataCallback);
      notesDataRef.off('value', notesDataCallback);
    };
  }, []);

  const verifyPin = () => {
    if (loginPin === ADMIN_PIN) {
      sessionStorage.setItem("isLoggedIn", "true");
      sessionStorage.setItem("userRole", "admin");
      setUserRole("admin");
      setIsLoggedIn(true);
    } else if (loginPin === STAFF_PIN) {
      sessionStorage.setItem("isLoggedIn", "true");
      sessionStorage.setItem("userRole", "staff");
      setUserRole("staff");
      setIsLoggedIn(true);
    } else {
      alert("❌ चुकीचा पिन!");
      setLoginPin("");
    }
  };

  // --- Marathi to English & Auto-cleaner ---
  const marathiToEnglish = (t) => {
    if (!t) return "";
    const m = { 'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'tr', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'ळ': 'l', 'क्ष': 'ksh', 'ज्ञ': 'dny', 'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'm', 'ः': 'h', 'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', '्': '' };
    let e = ""; for (let c of t) { e += m[c] || c; } return e;
  };

  const handleFarmerNameChange = (e) => {
    let val = e.target.value;
    if (val.includes(' | ')) {
      val = val.split(' | ')[0].trim();
    }
    setFarmerName(val);
  };

  // --- Auto-fill Rate based on Date ---
  useEffect(() => {
    if (!dateInput) return;
    let fM = cropDataDB.find(e => e && e.type === 'crop' && e.date === dateInput && e.rate > 0);
    if (fM) { setRate(fM.rate.toString()); return; }
    let mM = merchantDB.find(e => e && e.type === 'bill' && (!e.merType || e.merType === 'नि') && e.date === dateInput && e.rate > 0);
    if (mM) setRate(mM.rate.toString());
  }, [dateInput, cropDataDB, merchantDB]);

  const saveCrop = () => {
    if (!dateInput || !farmerName || !weight || !rate) return;

    const existing = cropDataDB.find(e => e && e.type === 'crop' && e.date === dateInput && e.name === farmerName);
    if (existing) {
      alert(`❌ '${farmerName}' ची आजची नोंद आधीच झालेली आहे! कृपया Preview मध्ये जाऊन Edit (✏️) करा.`);
      return;
    }

    const total = Math.round(parseFloat(weight) * parseFloat(rate));
    const newData = [...cropDataDB, { id: Date.now(), date: dateInput, name: farmerName, type: 'crop', weight: parseFloat(weight), rate: parseFloat(rate), total, isRateOk: false }];
    
    setCropDataDB(newData);
    cacheData('cropData', newData);
    enqueueAction('cropData', 'SET', newData);
    
    setDateInput(dateInput);
    setFarmerName('');
    setWeight('');
  };

  useEffect(() => {
    let changed = false;
    let newCrop = cropDataDB.map(e => {
      if (e && e.name && e.name.includes(' | ')) {
        changed = true;
        return { ...e, name: e.name.split(' | ')[0].trim() };
      }
      return e;
    });
    if (changed) {
      setCropDataDB(newCrop);
      cacheData('cropData', newCrop);
      enqueueAction('cropData', 'SET', newCrop);
    }
  }, [cropDataDB]);

  const deleteEntry = (id) => {
    if (userRole !== 'admin') { alert("❌ प्रवेश नाकारला!"); return; }
    if (prompt("Enter PIN:") === ADMIN_PIN) {
      const newData = cropDataDB.filter(e => e && e.id !== id);
      setCropDataDB(newData);
      cacheData('cropData', newData);
      enqueueAction('cropData', 'SET', newData);
    }
  };

  const deleteMerchantEntry = (id) => {
    if (userRole !== 'admin') { alert("❌ प्रवेश नाकारला!"); return; }
    if (window.confirm("Delete this merchant entry?")) {
      const newData = merchantDB.filter(e => e && e.id !== id);
      setMerchantDB(newData);
      cacheData('merchantData', newData);
      enqueueAction('merchantData', 'SET', newData);
    }
  };

  const editEntry = (id) => {
    if (userRole !== 'admin') { alert("❌ हे फक्त मालक करू शकतात."); return; }
    let idx = cropDataDB.findIndex(e => e && e.id === id);
    if (idx === -1) return;
    let e = cropDataDB[idx];
    let newData = [...cropDataDB];
    
    if (e.type === 'crop') {
      let w = prompt("Weight:", e.weight);
      let r = prompt("Rate:", e.rate);
      if (w && r) {
        newData[idx] = { ...e, weight: parseFloat(w), rate: parseFloat(r), total: Math.round(parseFloat(w) * parseFloat(r)) };
        setCropDataDB(newData);
        cacheData('cropData', newData);
        enqueueAction('cropData', 'SET', newData);
      }
    } else {
      let a = prompt("Amount:", Math.abs(e.amount));
      if (a) {
        newData[idx] = { ...e, amount: parseFloat(a) * (e.amount < 0 ? -1 : 1) };
        setCropDataDB(newData);
        cacheData('cropData', newData);
        enqueueAction('cropData', 'SET', newData);
      }
    }
  };

  const editMerchantEntry = (id) => {
    if (userRole !== 'admin') { alert("❌ हे फक्त मालक करू शकतात."); return; }
    let idx = merchantDB.findIndex(e => e && e.id === id);
    if (idx === -1) return;
    let e = merchantDB[idx];
    let newData = [...merchantDB];
    
    if (e.type === 'bill') {
      let w = prompt("Weight:", e.weight);
      let r = prompt("Rate:", e.rate);
      if (w && r) {
        newData[idx] = { ...e, weight: parseFloat(w), rate: parseFloat(r), total: Math.round(parseFloat(w) * parseFloat(r)) };
        setMerchantDB(newData);
        cacheData('merchantData', newData);
        enqueueAction('merchantData', 'SET', newData);
      }
    } else {
      let a = prompt("Amount:", Math.abs(e.amount));
      if (a) {
        newData[idx] = { ...e, amount: parseFloat(a) };
        setMerchantDB(newData);
        cacheData('merchantData', newData);
        enqueueAction('merchantData', 'SET', newData);
      }
    }
  };

  // 🌟 Global Delete/Edit for ALL records by Name 🌟
  const handleFarmerGlobalDelete = (n) => {
    if (prompt("नाव आणि सर्व डेटा कायमचा डिलीट करण्यासाठी PIN टाका:") === ADMIN_PIN) {
        const newData = cropDataDB.filter(e => e.name !== n);
        setCropDataDB(newData);
        cacheData('cropData', newData);
        enqueueAction('cropData', 'SET', newData);
        alert(`✅ ${n} चे नाव आणि सर्व हिशोब कायमचा डिलीट झाला!`);
    } else { alert("❌ चुकीचा पिन!"); }
  };

  const handleFarmerGlobalEdit = (oldName) => {
    let n = prompt("Edit Name:", oldName);
    if (n && n !== oldName) {
        const newData = cropDataDB.map(e => e.name === oldName ? { ...e, name: n } : e);
        setCropDataDB(newData);
        cacheData('cropData', newData);
        enqueueAction('cropData', 'SET', newData);
    }
  };

  const handleMerchantGlobalDelete = (n) => {
    if (prompt("नाव आणि सर्व डेटा कायमचा डिलीट करण्यासाठी PIN टाका:") === ADMIN_PIN) {
        const newData = merchantDB.filter(e => e.name !== n);
        setMerchantDB(newData);
        cacheData('merchantData', newData);
        enqueueAction('merchantData', 'SET', newData);
        alert(`✅ ${n} चे नाव आणि सर्व हिशोब कायमचा डिलीट झाला!`);
    } else { alert("❌ चुकीचा पिन!"); }
  };

  if (!isLoggedIn) {
    return (
      <div id="loginScreen" style={{ display: 'flex', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: '#0f172a', zIndex: 99999, alignItems: 'center', justifyContent: 'center' }}>
        <div className="login-box">
          <div style={{ fontSize: '50px', marginBottom: '10px' }}>🔒</div>
          <h2 style={{ fontWeight: 600, marginBottom: '5px', color: '#fff' }}>Secure Login</h2>
          <p style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '20px' }}>मालक किंवा कामगार पिन टाका.</p>
          <input 
            type="password" 
            inputMode="numeric" 
            placeholder="••••" 
            maxLength="4" 
            value={loginPin}
            onChange={(e) => setLoginPin(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') verifyPin() }}
          />
          <button className="btn-add bg-gradient-blue" onClick={verifyPin}>Unlock System</button>
        </div>
      </div>
    );
  }

  let cacheCommonRate = {};
  const getCommonRateForDate = (d) => {
    let rMap = {}, maxC = 0, cR = 0;
    cropDataDB.forEach(e => {
      if (e && e.type === 'crop' && e.date === d) {
        rMap[e.rate] = (rMap[e.rate] || 0) + 1;
        if (rMap[e.rate] > maxC) { maxC = rMap[e.rate]; cR = e.rate; }
      }
    });
    return cR;
  };

  let anomaliesCount = 0;
  cropDataDB.forEach(e => {
    if (e && e.type === 'crop' && !e.isRateOk) {
      if (!cacheCommonRate[e.date]) cacheCommonRate[e.date] = getCommonRateForDate(e.date);
      let cR = cacheCommonRate[e.date];
      if (cR > 0 && e.rate !== cR) anomaliesCount++;
    }
  });

  return (
    <>
      <div id="syncStatus" style={{
        position: 'fixed', top: '10px', left: '10px', padding: '6px 12px', 
        borderRadius: '20px', fontSize: '11px', fontWeight: 600, color: '#fff', 
        background: queueCount > 0 ? '#ea580c' : (syncStatus === "🟢 Online" ? '#10b981' : '#ef4444'), 
        zIndex: 9999, display: 'block', boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        {queueCount > 0 ? `⏳ Syncing (${queueCount})` : syncStatus}
      </div>

      <div id="appContent" style={{ display: 'block' }}>
        <div className="container">
          <div className="no-print">
            <h3 className="app-title">{userRole === "staff" ? "✨ Smart Billings (Staff)" : "✨ Smart Billings"}</h3>
            
            <div className="section-box">
              <div className="input-row">
                <div className="input-group" style={{ flex: 1, minWidth: '120px' }}>
                  <label>📅 Date:</label>
                  <input type="date" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
                </div>
                <div className="input-group" style={{ flex: 2 }}>
                  <label>👤 Farmer Name:</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input type="text" list="farmerList" placeholder="Name..." value={farmerName} onChange={handleFarmerNameChange} onBlur={(e) => {
                    let v = e.target.value.toLowerCase().trim();
                    if (v && !v.includes(' | ')) {
                      if (!isNaN(v)) {
                        let matched = farmers.find(n => n.startsWith(v + "."));
                        if (matched) setFarmerName(matched);
                      } else if (/[a-z]/i.test(v)) {
                        let matched = farmers.find(n => marathiToEnglish(n).toLowerCase().includes(v));
                        if (matched) setFarmerName(matched);
                      }
                    }
                  }} style={{ paddingRight: '45px' }} />
                  <button 
                    className="mic-btn" 
                    onClick={() => {
                        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                        if (!SpeechRecognition) {
                            alert("तुमचा ब्राउझर व्हॉइस रेकग्निशनला सपोर्ट करत नाही.");
                            return;
                        }
                        const recognition = new SpeechRecognition();
                        recognition.lang = 'mr-IN';
                        recognition.start();
                        recognition.onresult = (event) => {
                            const transcript = event.results[0][0].transcript;
                            setFarmerName(transcript);
                        };
                        recognition.onerror = (e) => {
                            console.error("Voice Error:", e);
                        };
                    }} 
                    style={{ position: 'absolute', right: '5px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', fontSize: '18px', cursor: 'pointer' }}
                  >
                    🎙️
                  </button>
                </div>
                <datalist id="farmerList">
                  {farmers.map((f, i) => {
                     let eng = marathiToEnglish(f);
                     return <option key={i} value={f} label={eng !== f ? eng : undefined} />
                  })}
                </datalist>
                </div>
              </div>
              <div className="input-row">
                <div className="input-group">
                  <label>⚖️ Weight (Kg):</label>
                  <input type="number" step="0.01" placeholder="0.00" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </div>
                <div className="input-group">
                  <label>💵 Rate (₹):</label>
                  <input type="number" step="0.01" placeholder="0.00" value={rate} onChange={(e) => setRate(e.target.value)} />
                </div>
              </div>
              <button className="btn-add" style={{ marginTop: '5px' }} onClick={saveCrop}>✅ Save Entry</button>
            </div>

            <div className="action-buttons">
                <button className="action-btn bg-gradient-red" onClick={() => setActiveModal('alertModal')}>
                    <i>⚠️</i> भाव चुका
                    <span id="alertBadge" style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#fff', color: 'red', borderRadius: '50%', width: '22px', height: '22px', fontSize: '12px', fontWeight: 900, display: anomaliesCount > 0 ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.3)', border: '2px solid red' }}>
                        {anomaliesCount}
                    </span>
                </button>
                <button className="action-btn bg-gradient-purple" onClick={() => setActiveModal('previewModal')}><i>👁️</i> Preview</button>
                <button className="action-btn bg-gradient-blue" onClick={() => setActiveModal('billModal')}><i>📜</i> Farmer Bill</button>
                <button className="action-btn bg-gradient-green" onClick={() => setActiveModal('listModal')}><i>👥</i> Farmers</button>
                <button className="action-btn bg-gradient-merchant" onClick={() => setActiveModal('merchantHubModal')}><i>🏢</i> Traders</button>
                <button className="action-btn bg-gradient-blue" onClick={() => setActiveModal('monthlyReportModal')}><i>📊</i> मासिक रिपोर्ट</button>
                <button className="action-btn" style={{ background: 'linear-gradient(135deg,#0ea5e9,#0369a1)' }} onClick={() => setActiveModal('notesModal')}><i>📝</i> रोजच्या नोंदी</button>
                <button className="action-btn" style={{ background: 'linear-gradient(135deg,#14b8a6,#0d9488)' }} onClick={() => setActiveModal('profitModal')}><i>💸</i> Profit</button>
                <button className="action-btn" style={{ background: 'linear-gradient(135deg,#6366f1,#4338ca)' }} onClick={() => setActiveModal('todaySummaryModal')}><i>📈</i> आजचा अहवाल</button>
                <button className="action-btn bg-gradient-red" onClick={() => setActiveModal('advModal')}><i>💰</i> Advance</button>
                <button className="action-btn" style={{ background: 'linear-gradient(135deg, #db2777, #be185d)' }} onClick={() => setActiveModal('bhadeListModal')}><i>🚚</i> गाडी भाडे</button>
                <button className="action-btn" style={{ background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' }} onClick={() => setActiveModal('recentJamaModal')}><i>🕒</i> Recent Jama</button>
            </div>
          </div>
          
          {/* Modals will be rendered conditionally based on activeModal */}
          {activeModal === 'alertModal' && (() => {
            let anomalies = [];
            cropDataDB.forEach(e => {
              if (e && e.type === 'crop' && !e.isRateOk) {
                let cR = cacheCommonRate[e.date];
                if (cR > 0 && e.rate !== cR) {
                  anomalies.push({ ...e, commonRate: cR });
                }
              }
            });
            anomalies.sort((a, b) => new Date(b.date) - new Date(a.date));

            const fixRate = (id, correctRate) => {
               if (userRole !== 'admin') {
                   alert("❌ हे फक्त मालक करू शकतात.");
                   return;
               }
               let newData = [...cropDataDB];
               let idx = newData.findIndex(e => e && e.id === id);
               if (idx !== -1) {
                  newData[idx] = { 
                     ...newData[idx], 
                     rate: correctRate, 
                     total: Math.floor((parseFloat(newData[idx].weight) * parseFloat(correctRate)) / 5) * 5,
                     isRateOk: true
                  };
                  setCropDataDB(newData);
                  cacheData('cropData', newData);
                  enqueueAction('cropData', 'SET', newData);
                  alert("✅ भाव दुरुस्त झाला!");
               }
            };

            const ignoreRateError = (id) => {
               if (userRole !== 'admin') {
                   alert("❌ हे फक्त मालक करू शकतात.");
                   return;
               }
               let newData = [...cropDataDB];
               let idx = newData.findIndex(e => e && e.id === id);
               if (idx !== -1) {
                  newData[idx] = { ...newData[idx], isRateOk: true };
                  setCropDataDB(newData);
                  cacheData('cropData', newData);
                  enqueueAction('cropData', 'SET', newData);
               }
            };

            const fixAllRates = () => {
               if (userRole !== 'admin') {
                   alert("❌ हे फक्त मालक करू शकतात.");
                   return;
               }
               if (anomalies.length === 0) return;
               if (!window.confirm(`सर्व ${anomalies.length} नोंदी दुरुस्त करायच्या आहेत का?`)) return;
               
               let newData = [...cropDataDB];
               anomalies.forEach(anomaly => {
                  let idx = newData.findIndex(e => e && e.id === anomaly.id);
                  if (idx !== -1) {
                     newData[idx] = { 
                        ...newData[idx], 
                        rate: anomaly.commonRate, 
                        total: Math.round(parseFloat(newData[idx].weight) * parseFloat(anomaly.commonRate)),
                        isRateOk: true
                     };
                  }
               });
               setCropDataDB(newData);
               cacheData('cropData', newData);
               enqueueAction('cropData', 'SET', newData);
               alert("✅ सर्व भाव दुरुस्त झाले!");
            };

            return (
              <div className="modal show">
                <div className="modal-content">
                  <div className="close-icon" onClick={() => setActiveModal('')}>✕</div>
                  <h3 style={{ color: 'var(--danger)' }}>⚠️ चुकीचे भाव (Rate Alerts)</h3>
                  <p style={{ fontSize: '12px', color: '#64748b', textAlign: 'center', marginBottom: '15px' }}>
                    इतर शेतकऱ्यांपेक्षा वेगळा भाव लागलेल्या नोंदी खालीलप्रमाणे आहेत.
                  </p>
                  
                  <div className="table-container" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
                    <table className="styled-table">
                      <thead>
                        <tr>
                          <th>तारीख</th>
                          <th>नाव</th>
                          <th>चुकीचा भाव</th>
                          <th>बरोबर भाव</th>
                          <th style={{ textAlign: 'center' }}>
                            {anomalies.length > 0 ? (
                              <button className="small-btn bg-gradient-green" onClick={fixAllRates} style={{ padding: '4px 8px', margin: 0, fontSize: '10px' }}>Fix All</button>
                            ) : '⚙️'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {anomalies.length === 0 ? (
                          <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', fontWeight: 600 }}>कोणतीही चूक सापडली नाही. सर्व भाव बरोबर आहेत! 🎉</td></tr>
                        ) : (
                          anomalies.map(e => (
                            <tr key={e.id}>
                              <td style={{ fontWeight: 600, fontSize: '12px' }}>{e.date}</td>
                              <td style={{ fontWeight: 600, fontSize: '12px' }}>{e.name}</td>
                              <td style={{ color: 'var(--danger)', fontWeight: 700 }}>{e.rate}</td>
                              <td style={{ color: 'var(--success)', fontWeight: 700 }}>{e.commonRate}</td>
                              <td style={{ textAlign: 'center', display: 'flex', gap: '4px', justifyContent: 'center' }}>
                                <button className="small-btn btn-edit" onClick={() => fixRate(e.id, e.commonRate)} style={{ padding: '4px 8px' }}>Fix</button>
                                <button className="small-btn" onClick={() => ignoreRateError(e.id)} style={{ padding: '4px 8px', background: 'var(--secondary)' }}>Ignore</button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          <FarmerModals 
            activeModal={activeModal} 
            setActiveModal={setActiveModal} 
            cropDataDB={cropDataDB} 
            dateInput={dateInput} 
            currentUserRole={userRole} 
            ADMIN_PIN={ADMIN_PIN} 
            saveData={(d) => {
              setCropDataDB(d);
              cacheData('cropData', d);
              enqueueAction('cropData', 'SET', d);
            }}
            farmers={farmers}
            deleteEntry={deleteEntry}
            editEntry={editEntry}
            handleFarmerGlobalEdit={handleFarmerGlobalEdit}
            handleFarmerGlobalDelete={handleFarmerGlobalDelete}
          />

          <MerchantModals
            activeModal={activeModal}
            setActiveModal={setActiveModal}
            merchantDB={merchantDB}
            dateInput={dateInput}
            currentUserRole={userRole}
            ADMIN_PIN={ADMIN_PIN}
            merchants={merchants}
            saveMerchantDB={(d) => {
              setMerchantDB(d);
              cacheData('merchantData', d);
              enqueueAction('merchantData', 'SET', d);
            }}
            deleteMerchantEntry={deleteMerchantEntry}
            editMerchantEntry={editMerchantEntry}
            handleMerchantGlobalDelete={handleMerchantGlobalDelete}
          />



          <OtherModals
            activeModal={activeModal}
            setActiveModal={setActiveModal}
            cropDataDB={cropDataDB}
            dateInput={dateInput}
            merchantDB={merchantDB}
            currentUserRole={userRole}
            ADMIN_PIN={ADMIN_PIN}
            saveData={(d) => {
              setCropDataDB(d);
              cacheData('cropData', d);
              enqueueAction('cropData', 'SET', d);
            }}
            deleteEntry={deleteEntry}
            editEntry={editEntry}
            farmers={farmers}
            notesDB={notesDB}
            saveNotesData={(d) => {
              setNotesDB(d);
              cacheData('notesData', d);
              enqueueAction('notesData', 'SET', d);
            }}
          />

        </div>
      </div>
    </>
  );
}
