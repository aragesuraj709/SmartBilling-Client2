import { database } from './firebase';

const QUEUE_KEY = 'offline_queue';

export const isOnline = () => navigator.onLine;

export const getQueue = () => {
  return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
};

export const enqueueAction = (path, method, payload) => {
  const q = getQueue();
  // We attach a unique queue ID to each action
  q.push({ _qId: Date.now() + Math.random(), path, method, payload, timestamp: Date.now() });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
};

let syncInterval = null;
let isSyncing = false;

export const startSyncLoop = (onSyncProgress) => {
  if (syncInterval) clearInterval(syncInterval);
  
  syncInterval = setInterval(async () => {
    const q = getQueue();
    onSyncProgress(q.length);
    
    // We only upload if online, not currently syncing, and there's a queue
    if (!isOnline() || isSyncing || q.length === 0) return;
    
    isSyncing = true;
    const task = q[0];
    
    try {
      if (task.method === 'SET') {
        await database.ref(task.path).set(task.payload);
      } else if (task.method === 'REMOVE') {
        await database.ref(task.path).remove();
      }
      
      // Upload successful, remove this specific task from queue
      const updatedQ = getQueue().filter(t => t._qId !== task._qId);
      localStorage.setItem(QUEUE_KEY, JSON.stringify(updatedQ));
      onSyncProgress(updatedQ.length);
      
    } catch (e) {
      console.error("Sync upload failed, will retry slowly...", e);
    }
    
    // Dynamic Speed: Fast if few entries, Moderately slowed if multiple entries
    const waitTime = q.length > 3 ? 800 : 200;
    
    setTimeout(() => {
      isSyncing = false;
    }, waitTime);
    
  }, 500); // Check the queue every 500ms
};

// Data Caching Helpers for Offline Reads
export const cacheData = (key, data) => {
  localStorage.setItem(`cache_${key}`, JSON.stringify(data));
};

export const getCachedData = (key, defaultVal) => {
  const d = localStorage.getItem(`cache_${key}`);
  return d ? JSON.parse(d) : defaultVal;
};
