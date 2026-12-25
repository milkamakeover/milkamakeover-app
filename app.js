const CDN_BASE = "https://www.gstatic." + "com/firebasejs/10.13.2/";
const { initializeApp } = await import(CDN_BASE + "firebase-app.js");
const { getFirestore, doc, setDoc, onSnapshot, getDoc } = await import(CDN_BASE + "firebase-firestore.js");

const firebaseConfig = {
  apiKey: "AIzaSyBeqfL0egPyTmbxN4p_xq7Qhj8LNb-Qx3k",
  authDomain: "milka-makeover" + ".firebaseapp.com",
  projectId: "milka-makeover",
  storageBucket: "milka-makeover.firebasestorage.app",
  messagingSenderId: "594495486205",
  appId: "1:594495486205:web:2688da620f2c17f3ed6694",
  measurementId: "G-1MN11RNKXK"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const salonKeys = [
  'appointments', 'clients', 'products', 'sales',
  'expenses', 'purchases', 'staff', 'services',
  'settings', 'attendance', 'advances', 'memberships'
];

let isSyncingFromCloud = false;

function forceUIRefresh(isSuccess) {
  const syncBtn = document.getElementById('sync-btn') || document.querySelector('[onclick*="sync"]');
  if (syncBtn) {
    if (isSuccess) {
      syncBtn.style.backgroundColor = "#25d366";
      syncBtn.innerHTML = `🟢 Synced`;
    } else {
      syncBtn.style.backgroundColor = "#e53935";
      syncBtn.innerHTML = `🔴 Sync failed`;
    }
  }
}

function triggerAppRender() {
  window.dispatchEvent(new Event('storage'));
  const functionsToCall = [
    'renderAll', 'loadData', 'renderAppointments', 'renderClients',
    'initApp', 'checkPinlock', 'updateDashboard', 'showData',
    'renderInventory', 'renderExpenses', 'renderStaff', 'renderServices'
  ];

  functionsToCall.forEach(funcName => {
    if (typeof window[funcName] === "function") {
      try {
        window[funcName]();
      } catch (e) {}
    }
  });
}

// 1. Local data ko Firebase server par upload karna
async function syncLocalToCloud() {
  if (isSyncingFromCloud) return;
  let successCount = 0;

  for (const key of salonKeys) {
    const localData = localStorage.getItem(key);
    if (localData !== null) {
      try {
        let parsedData;
        try {
          parsedData = JSON.parse(localData);
        } catch (err) {
          parsedData = localData;
        }
        await setDoc(doc(db, "milka_salon_data", key), {
          data: parsedData,
          lastUpdated: new Date().toISOString()
        });
        successCount++;
      } catch (e) {
        console.error("Upload error for " + key, e);
      }
    } else {
      successCount++;
    }
  }
  forceUIRefresh(successCount === salonKeys.length);
}

// 2. App khulte hi server se data load karna
async function loadFromCloudOnStartup() {
  let loadedAny = false;
  isSyncingFromCloud = true;

  for (const key of salonKeys) {
    try {
      const docSnap = await getDoc(doc(db, "milka_salon_data", key));
      if (docSnap.exists()) {
        const cloudContent = docSnap.data().data;
        const stringified = typeof cloudContent === 'string' ? cloudContent : JSON.stringify(cloudContent);
        localStorage.setItem(key, stringified);
        loadedAny = true;
      }
    } catch (e) {
      console.error("Load error for " + key, e);
    }
  }

  isSyncingFromCloud = false;
  triggerAppRender();
  if (loadedAny) {
    forceUIRefresh(true);
  } else {
    syncLocalToCloud();
  }
}

// 3. Mobile aur Laptop par live changes sync karna
function listenToCloudChanges() {
  salonKeys.forEach((key) => {
    onSnapshot(doc(db, "milka_salon_data", key), (docSnap) => {
      if (docSnap.exists()) {
        const cloudContent = docSnap.data().data;
        const stringified = typeof cloudContent === 'string' ? cloudContent : JSON.stringify(cloudContent);
        const localContent = localStorage.getItem(key);

        if (stringified !== localContent) {
          isSyncingFromCloud = true;
          localStorage.setItem(key, stringified);
          triggerAppRender();
          forceUIRefresh(true);
          setTimeout(() => { isSyncingFromCloud = false; }, 300);
        }
      }
    }, (error) => {
      console.error("Snapshot error:", error);
      forceUIRefresh(false);
    });
  });
}

window.syncNow = syncLocalToCloud;
window.addEventListener('click', () => { setTimeout(syncLocalToCloud, 700); });
window.addEventListener('keyup', () => { setTimeout(syncLocalToCloud, 700); });

loadFromCloudOnStartup().then(() => {
  listenToCloudChanges();
}).catch(() => {
  forceUIRefresh(false);
});
