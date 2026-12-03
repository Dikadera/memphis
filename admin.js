import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  setDoc,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL
} from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAk2epUFGW2PWvW3aq0EJWGlRepTxWKkzU',
  authDomain: 'degree-ce3ad.firebaseapp.com',
  projectId: 'degree-ce3ad',
  storageBucket: 'degree-ce3ad.firebasestorage.app',
  messagingSenderId: '277688141959',
  appId: '1:277688141959:web:9d83731750e791cb0c9022',
  measurementId: 'G-FS3WW721NR'
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp, 'memphis');
const storage = getStorage(firebaseApp);

const carsCol = collection(db, 'cars');
const reviewsCol = collection(db, 'reviews');
const settingsDoc = doc(db, 'settings', 'site');

const formatPrice = (n) =>
  '₦' + new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 }).format(n);

const DEFAULT_VEHICLES = [
  {
    model: 'GLE',
    name: '2021 Mercedes-AMG GLE 63 S (Tokunbo)',
    body: 'SUV',
    year: 2021,
    price: 138000000,
    mileage: '31,400 mi',
    power: '603 hp · 4.0L V8 Biturbo',
    exterior: 'Obsidian Black Metallic',
    interior: 'Exclusive Nappa Black',
    badge: 'Tokunbo · Flagship SUV',
    featured: true,
    image: 'public/images/gle-63.jpg',
    specs: [
      'AMG SPEEDSHIFT TCT 9G Transmission',
      'AMG ACTIVE RIDE CONTROL Air Suspension',
      'Burmester® High-End 3D Surround Sound',
      '22" AMG Cross-Spoke Forged Matte Black Wheels'
    ]
  },
  {
    model: 'Lexus',
    name: '2021 Lexus RX 350 F Sport (Tokunbo)',
    body: 'SUV',
    year: 2021,
    price: 68500000,
    mileage: '34,500 mi',
    power: '295 hp · 3.5L V6',
    exterior: 'Caviar Obsidian Black',
    interior: 'Circuit Red Semi-Aniline Leather',
    badge: 'Tokunbo · RX 350',
    featured: false,
    image: 'public/images/lexus-lx600.jpg',
    specs: [
      'F Sport Adaptive Variable Suspension',
      'Mark Levinson® 15-Speaker Premium Audio',
      'Panoramic View Monitor & Head-Up Display',
      '20" F Sport Dark-Graphite Alloy Wheels'
    ]
  }
];

const loginSection = document.getElementById('adminLoginSection');
const dashboard = document.getElementById('adminDashboard');
const logoutBtn = document.getElementById('adminLogoutBtn');
const authStatus = document.getElementById('adminAuthStatus');

const ADMIN_PASS = 'memphis2026';

function setUnlocked(unlocked) {
  if (unlocked) {
    sessionStorage.setItem('memphis_admin_unlocked', '1');
    loginSection.hidden = true;
    dashboard.hidden = false;
    authStatus.textContent = '';
  } else {
    sessionStorage.removeItem('memphis_admin_unlocked');
    loginSection.hidden = false;
    dashboard.hidden = true;
  }
}

setUnlocked(sessionStorage.getItem('memphis_admin_unlocked') === '1');

// Sidebar navigation
const navItems = document.querySelectorAll('.nav-item[data-target]');
const panels = document.querySelectorAll('.panel');
const topbarTitle = document.getElementById('topbarTitle');

navItems.forEach((btn) => {
  btn.addEventListener('click', () => {
    navItems.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.target;
    panels.forEach((p) => {
      p.hidden = p.id !== target;
    });
    topbarTitle.textContent = btn.textContent.trim();
  });
});

document.getElementById('adminLoginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const password = document.getElementById('adminPassword').value;
  if (password === ADMIN_PASS) {
    setUnlocked(true);
    e.target.reset();
  } else {
    authStatus.textContent = 'Incorrect password.';
  }
});

logoutBtn.addEventListener('click', () => setUnlocked(false));

// 1. Vehicles
const uploadForm = document.getElementById('adminUploadForm');
const uploadStatus = document.getElementById('adminUploadStatus');
const uploadBtn = document.getElementById('adminUploadBtn');
const vehicleList = document.getElementById('adminVehicleList');

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  uploadBtn.disabled = true;
  uploadStatus.textContent = 'Uploading vehicle to Memphis DB...';

  try {
    const fileInput = document.getElementById('carImageFile');
    const fallbackUrl = document.getElementById('carImageUrl').value.trim() || 'public/images/gle-63.jpg';
    let images = [fallbackUrl];

    if (fileInput.files && fileInput.files.length > 0) {
      const files = Array.from(fileInput.files).slice(0, 5);
      images = [];
      for (const file of files) {
        try {
          const storageRef = ref(storage, `cars/${Date.now()}-${file.name}`);
          await Promise.race([
            uploadBytes(storageRef, file),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Storage timeout')), 6000))
          ]);
          images.push(await getDownloadURL(storageRef));
        } catch {
          images.push(await fileToDataUrl(file));
        }
      }
    }
    const imageUrl = images[0];

    const specsRaw = document.getElementById('carSpecs').value.trim();
    const specs = specsRaw
      ? specsRaw.split('\n').map((s) => s.trim()).filter(Boolean)
      : ['Tokunbo · Clean Title', 'Inspected by Memphis Autos'];

    const newCar = {
      model: document.getElementById('carModel').value,
      body: document.getElementById('carBody').value,
      name: document.getElementById('carName').value.trim(),
      year: Number(document.getElementById('carYear').value),
      price: Number(document.getElementById('carPrice').value),
      mileage: document.getElementById('carMileage').value.trim(),
      power: document.getElementById('carPower').value.trim(),
      exterior: document.getElementById('carExterior').value.trim(),
      interior: document.getElementById('carInterior').value.trim(),
      badge: document.getElementById('carBadge').value.trim(),
      featured: document.getElementById('carFeatured').checked,
      image: imageUrl,
      images,
      specs,
      createdAt: serverTimestamp()
    };

    await addDoc(carsCol, newCar);
    uploadStatus.textContent = `Published "${newCar.name}" to Memphis DB.`;
    uploadForm.reset();
    document.getElementById('carBadge').value = 'Tokunbo · Clean Title';
  } catch (err) {
    uploadStatus.textContent = 'Upload failed: ' + err.message;
  } finally {
    uploadBtn.disabled = false;
  }
});

document.getElementById('seedDefaultBtn').addEventListener('click', async () => {
  uploadStatus.textContent = 'Seeding default Tokunbo vehicles...';
  try {
    for (const v of DEFAULT_VEHICLES) {
      await addDoc(carsCol, { ...v, createdAt: serverTimestamp() });
    }
    uploadStatus.textContent = 'Seeded default Tokunbo vehicles to Memphis DB.';
  } catch (err) {
    uploadStatus.textContent = 'Seed failed: ' + err.message;
  }
});

onSnapshot(carsCol, (snapshot) => {
  vehicleList.innerHTML = '';
  document.getElementById('kpiVehicles').textContent = snapshot.size;
  document.getElementById('kpiFeatured').textContent = snapshot.docs.filter((d) => d.data().featured).length;
  if (snapshot.empty) {
    vehicleList.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;">No vehicles in Memphis DB yet.</p>';
    return;
  }
  snapshot.docs.forEach((d) => {
    const v = d.data();
    const row = document.createElement('div');
    row.className = 'data-row';
    row.innerHTML = `
      <div class="data-row-info">
        <strong>${v.name}</strong>
        <span>${v.model} · ${formatPrice(v.price)} · ${v.mileage}</span>
      </div>
      <button type="button" class="btn btn-danger">Delete</button>
    `;
    row.querySelector('.btn-danger').addEventListener('click', async () => {
      if (!confirm(`Delete "${v.name}"?`)) return;
      await deleteDoc(doc(db, 'cars', d.id));
    });
    vehicleList.appendChild(row);
  });
});

// 2. Site Settings (Contact, Address, Hero)
const settingsForm = document.getElementById('siteSettingsForm');
const settingsStatus = document.getElementById('settingsStatus');

onSnapshot(settingsDoc, (snap) => {
  if (!snap.exists()) return;
  const data = snap.data();
  if (data.address) document.getElementById('siteAddress').value = data.address;
  if (data.hours) document.getElementById('siteHours').value = data.hours;
  if (data.contact) document.getElementById('siteContact').value = data.contact;
  if (data.heroSubtitle) document.getElementById('siteHeroSubtitle').value = data.heroSubtitle;
});

settingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  settingsStatus.textContent = 'Saving showroom settings...';
  try {
    await setDoc(
      settingsDoc,
      {
        address: document.getElementById('siteAddress').value.trim(),
        hours: document.getElementById('siteHours').value.trim(),
        contact: document.getElementById('siteContact').value.trim(),
        heroSubtitle: document.getElementById('siteHeroSubtitle').value.trim(),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    settingsStatus.textContent = 'Showroom settings saved to Memphis DB.';
  } catch (err) {
    settingsStatus.textContent = 'Save failed: ' + err.message;
  }
});

// 3. Reviews
const reviewForm = document.getElementById('reviewForm');
const reviewStatus = document.getElementById('reviewStatus');
const reviewList = document.getElementById('adminReviewList');

reviewForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  reviewStatus.textContent = 'Publishing review...';
  try {
    await addDoc(reviewsCol, {
      author: document.getElementById('reviewAuthor').value.trim(),
      vehicle: document.getElementById('reviewVehicle').value.trim(),
      rating: Number(document.getElementById('reviewRating').value),
      comment: document.getElementById('reviewComment').value.trim(),
      createdAt: serverTimestamp()
    });
    reviewStatus.textContent = 'Review published.';
    reviewForm.reset();
    document.getElementById('reviewRating').value = 5;
  } catch (err) {
    reviewStatus.textContent = 'Failed: ' + err.message;
  }
});

onSnapshot(reviewsCol, (snapshot) => {
  reviewList.innerHTML = '';
  document.getElementById('kpiReviews').textContent = snapshot.size;
  if (snapshot.empty) {
    reviewList.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;">No custom reviews in Memphis DB yet.</p>';
    return;
  }
  snapshot.docs.forEach((d) => {
    const r = d.data();
    const row = document.createElement('div');
    row.className = 'data-row';
    row.innerHTML = `
      <div class="data-row-info">
        <strong>${r.author} (${r.rating}★)</strong>
        <span>${r.vehicle} — "${r.comment}"</span>
      </div>
      <button type="button" class="btn btn-danger">Delete</button>
    `;
    row.querySelector('.btn-danger').addEventListener('click', async () => {
      if (!confirm(`Delete review by "${r.author}"?`)) return;
      await deleteDoc(doc(db, 'reviews', d.id));
    });
    reviewList.appendChild(row);
  });
});

