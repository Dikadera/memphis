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

let vehicles = [];

const formatPrice = (n) =>
  '₦' + new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 }).format(n);

function createVehicleCard(v) {
  const card = document.createElement('article');
  card.className = 'vehicle-card glass-mirror';
  card.innerHTML = `
    <div class="card-media">
      <img src="${v.image}" alt="${v.name}" loading="lazy" />
      <span class="card-badge">${v.badge}</span>
    </div>
    <div class="card-body">
      <span class="card-meta">${v.year} &middot; ${v.body} &middot; ${v.mileage}</span>
      <h3 class="card-title">${v.name}</h3>
      <p class="card-specs">${v.power}</p>
      <div class="card-footer">
        <span class="card-price chrome-text">${formatPrice(v.price)}</span>
        <span class="card-link">Inspect &rarr;</span>
      </div>
    </div>
  `;
  card.addEventListener('click', () => openModal(v));
  return card;
}

function renderFeatured() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  grid.innerHTML = '';
  vehicles.filter((v) => v.featured).slice(0, 6).forEach((v) => grid.appendChild(createVehicleCard(v)));
}

function renderInventory() {
  const model = document.getElementById('filterModel').value;
  const body = document.getElementById('filterBody').value;
  const year = document.getElementById('filterYear').value;
  const maxPrice = document.getElementById('filterPrice').value;

  const filtered = vehicles.filter((v) => {
    if (model !== 'all' && v.model !== model) return false;
    if (body !== 'all' && v.body !== body) return false;
    if (year !== 'all' && String(v.year) !== year) return false;
    if (maxPrice !== 'all' && v.price > Number(maxPrice)) return false;
    return true;
  });

  const grid = document.getElementById('inventoryGrid');
  const count = document.getElementById('inventoryCount');
  grid.innerHTML = '';
  count.textContent = `${filtered.length} ${filtered.length === 1 ? 'Vehicle' : 'Vehicles'} Available`;

  if (filtered.length === 0) {
    grid.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center; padding: 3rem 0;">No vehicles match the selected criteria. Adjust filters to view more.</p>';
    return;
  }

  filtered.forEach((v) => grid.appendChild(createVehicleCard(v)));
}

function openModal(v) {
  const modal = document.getElementById('vehicleModal');
  const body = document.getElementById('modalBody');
  const gallery = Array.isArray(v.images) && v.images.length > 0 ? v.images : [v.image];
  const thumbsHtml = gallery.length > 1
    ? `<div style="display:flex; gap:0.5rem; margin-top:0.75rem; flex-wrap:wrap;">
        ${gallery.map((src, i) => `<img src="${src}" data-idx="${i}" class="modal-thumb" style="width:56px; height:40px; object-fit:cover; border-radius:6px; cursor:pointer; border:1px solid ${i === 0 ? '#fff' : 'rgba(255,255,255,0.18)'}; opacity:${i === 0 ? '1' : '0.65'};" />`).join('')}
      </div>`
    : '';
  body.innerHTML = `
    <div class="modal-grid">
      <div>
        <img class="modal-img" id="modalMainImg" src="${gallery[0]}" alt="${v.name}" />
        ${thumbsHtml}
      </div>
      <div class="modal-info">
        <span class="card-meta">${v.year} &middot; ${v.mileage} &middot; ${v.exterior}</span>
        <h2 id="modalTitle" style="font-size: 1.5rem; font-weight: 400;">${v.name}</h2>
        <div class="chrome-text" style="font-size: 1.4rem; font-weight: 400;">${formatPrice(v.price)}</div>
        <p style="font-size: 0.88rem; color: var(--text-secondary);">${v.power} &middot; ${v.interior}</p>
        <ul class="modal-specs-list">
          ${v.specs.map((s) => `<li>&bull; ${s}</li>`).join('')}
        </ul>
        <a href="#contact" class="btn-mirror btn-full" id="modalInquireBtn">Request Private Viewing</a>
      </div>
    </div>
  `;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');

  body.querySelectorAll('.modal-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      const mainImg = document.getElementById('modalMainImg');
      if (mainImg) mainImg.src = thumb.src;
      body.querySelectorAll('.modal-thumb').forEach((t) => {
        t.style.borderColor = 'rgba(255,255,255,0.18)';
        t.style.opacity = '0.65';
      });
      thumb.style.borderColor = '#fff';
      thumb.style.opacity = '1';
    });
  });

  document.getElementById('modalInquireBtn').addEventListener('click', () => {
    closeModal();
    const select = document.getElementById('clientVehicle');
    if ([...select.options].some((o) => o.value === v.name)) {
      select.value = v.name;
    }
  });
}

function closeModal() {
  const modal = document.getElementById('vehicleModal');
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

document.addEventListener('DOMContentLoaded', () => {
  renderFeatured();
  renderInventory();

  ['filterModel', 'filterBody', 'filterYear', 'filterPrice'].forEach((id) => {
    document.getElementById(id).addEventListener('change', renderInventory);
  });

  document.getElementById('resetFilters').addEventListener('click', () => {
    document.getElementById('filterModel').value = 'all';
    document.getElementById('filterBody').value = 'all';
    document.getElementById('filterYear').value = 'all';
    document.getElementById('filterPrice').value = 'all';
    renderInventory();
  });

  // Navbar scroll effect
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  });

  // Mobile drawer
  const toggle = document.getElementById('mobileToggle');
  const drawer = document.getElementById('mobileDrawer');
  toggle.addEventListener('click', () => drawer.classList.toggle('open'));
  document.querySelectorAll('.mobile-link').forEach((link) => {
    link.addEventListener('click', () => drawer.classList.remove('open'));
  });

  // Modal close
  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('vehicleModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'vehicleModal') closeModal();
  });

  // Contact form
  document.getElementById('contactForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('clientName').value.trim();
    const status = document.getElementById('formStatus');
    status.textContent = `Thank you, ${name}. A Memphis Autos concierge will contact you shortly.`;
    e.target.reset();
  });
});


// --- Firebase Firestore ('memphis') & Admin Control ---
function syncVehicleSelect() {
  const select = document.getElementById('clientVehicle');
  if (!select) return;
  const current = select.value;
  select.innerHTML = '<option value="General Inquiry">General Collection Inquiry</option>';
  vehicles.forEach((v) => {
    const opt = document.createElement('option');
    opt.value = v.name;
    opt.textContent = v.name;
    select.appendChild(opt);
  });
  if (Array.from(select.options).some((o) => o.value === current)) {
    select.value = current;
  }
}

function renderAdminVehicleList() {
  const list = document.getElementById('adminVehicleList');
  if (!list) return;
  list.innerHTML = '';

  const dbVehicles = vehicles.filter((v) => v._fromDb);
  if (dbVehicles.length === 0) {
    list.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;">No vehicles in Firestore (memphis) yet. Upload one above or click "Seed Default Tokunbo".</p>';
    return;
  }

  dbVehicles.forEach((v) => {
    const row = document.createElement('div');
    row.className = 'admin-vehicle-row';
    row.innerHTML = `
      <div class="admin-vehicle-info">
        <strong>${v.name}</strong>
        <span>${v.model} · ${formatPrice(v.price)} · ${v.mileage}</span>
      </div>
      <button type="button" class="admin-delete-btn" data-id="${v.id}">Delete</button>
    `;
    row.querySelector('.admin-delete-btn').addEventListener('click', async () => {
      if (!confirm(`Delete "${v.name}" from Memphis DB?`)) return;
      try {
        await deleteDoc(doc(db, 'cars', v.id));
      } catch (err) {
        alert('Failed to delete vehicle: ' + err.message);
      }
    });
    list.appendChild(row);
  });
}

onSnapshot(
  carsCol,
  (snapshot) => {
    if (!snapshot.empty) {
      vehicles = snapshot.docs.map((d) => ({ id: d.id, _fromDb: true, ...d.data() }));
    } else {
      vehicles = [...DEFAULT_VEHICLES];
    }
    renderFeatured();
    renderInventory();
    syncVehicleSelect();
    renderAdminVehicleList();
  },
  (err) => {
    console.warn('Firestore (memphis) listener fallback to defaults:', err.message);
  }
);

document.addEventListener('DOMContentLoaded', () => {
  const adminModal = document.getElementById('adminModal');
  const openAdminBtn = document.getElementById('openAdminBtn');
  const adminModalClose = document.getElementById('adminModalClose');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminDashboard = document.getElementById('adminDashboard');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');
  const adminAuthStatus = document.getElementById('adminAuthStatus');
  const adminUploadForm = document.getElementById('adminUploadForm');
  const adminUploadStatus = document.getElementById('adminUploadStatus');
  const adminUploadBtn = document.getElementById('adminUploadBtn');
  const seedDefaultBtn = document.getElementById('seedDefaultBtn');

  const openAdmin = () => {
    adminModal.classList.add('open');
    adminModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeAdmin = () => {
    adminModal.classList.remove('open');
    adminModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  openAdminBtn?.addEventListener('click', openAdmin);
  adminModalClose?.addEventListener('click', closeAdmin);
  adminModal?.addEventListener('click', (e) => {
    if (e.target.id === 'adminModal') closeAdmin();
  });

  onAuthStateChanged(auth, (user) => {
    if (user) {
      adminLoginForm.hidden = true;
      adminDashboard.hidden = false;
      adminLogoutBtn.hidden = false;
      adminAuthStatus.textContent = '';
      renderAdminVehicleList();
    } else {
      adminLoginForm.hidden = false;
      adminDashboard.hidden = true;
      adminLogoutBtn.hidden = true;
    }
  });

  adminLoginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;
    adminAuthStatus.textContent = 'Signing in...';
    try {
      await signInWithEmailAndPassword(auth, email, password);
      adminLoginForm.reset();
    } catch (err) {
      adminAuthStatus.textContent = err.message;
    }
  });

  adminLogoutBtn?.addEventListener('click', async () => {
    await signOut(auth);
  });

  adminUploadForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    adminUploadBtn.disabled = true;
    adminUploadStatus.textContent = 'Uploading vehicle to Memphis DB...';

    try {
      const fileInput = document.getElementById('carImageFile');
      let imageUrl = document.getElementById('carImageUrl').value.trim() || 'public/images/gle-63.jpg';

      if (fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        const storageRef = ref(storage, `cars/${Date.now()}-${file.name}`);
        await uploadBytes(storageRef, file);
        imageUrl = await getDownloadURL(storageRef);
      }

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
        specs,
        createdAt: serverTimestamp()
      };

      await addDoc(carsCol, newCar);
      adminUploadStatus.textContent = `Published "${newCar.name}" to Memphis DB.`;
      adminUploadForm.reset();
      document.getElementById('carBadge').value = 'Tokunbo · Clean Title';
    } catch (err) {
      adminUploadStatus.textContent = 'Upload failed: ' + err.message;
    } finally {
      adminUploadBtn.disabled = false;
    }
  });

  seedDefaultBtn?.addEventListener('click', async () => {
    seedDefaultBtn.disabled = true;
    adminUploadStatus.textContent = 'Seeding default Tokunbo inventory...';
    try {
      for (const v of DEFAULT_VEHICLES) {
        const { id, ...rest } = v;
        await addDoc(carsCol, { ...rest, createdAt: serverTimestamp() });
      }
      adminUploadStatus.textContent = 'Default Tokunbo inventory seeded to Memphis DB.';
    } catch (err) {
      adminUploadStatus.textContent = 'Seed failed: ' + err.message;
    } finally {
      seedDefaultBtn.disabled = false;
    }
  });
});
// --- Firebase Firestore ('memphis') Live Sync ---

const DEFAULT_REVIEWS = [
  {
    author: 'Chinedu Okafor',
    vehicle: '2021 Mercedes-AMG GLE 63 S',
    rating: 5,
    comment: 'Cleanest Tokunbo GLE I have inspected in Lagos. Full service history and zero stories.'
  },
  {
    author: 'Amina Bello',
    vehicle: '2021 Lexus RX 350 F Sport',
    rating: 5,
    comment: 'Seamless private viewing and delivery. The RX 350 drove like it just left the factory.'
  },
  {
    author: 'Tunde Adeyemi',
    vehicle: '2021 Mercedes-Benz S 580',
    rating: 5,
    comment: 'Memphis Autos handled everything from inspection to registration with complete discretion.'
  }
];

function renderReviews(list) {
  const grid = document.getElementById('reviewsGrid');
  if (!grid) return;
  grid.innerHTML = '';
  list.forEach((r) => {
    const card = document.createElement('article');
    card.className = 'service-card glass-mirror';
    const stars = '★'.repeat(Math.min(5, Math.max(1, Number(r.rating) || 5)));
    card.innerHTML = `
      <span class="service-num">${stars}</span>
      <h3>${r.author}</h3>
      <p>"${r.comment}"</p>
      <p style="margin-top: 0.75rem; font-size: 0.78rem; color: var(--text-muted);">${r.vehicle || 'Verified Client'}</p>
    `;
    grid.appendChild(card);
  });
}

renderReviews(DEFAULT_REVIEWS);

onSnapshot(
  carsCol,
  (snapshot) => {
    vehicles = snapshot.docs.map((d) => ({ id: d.id, _fromDb: true, ...d.data() }));
    renderFeatured();
    renderInventory();
    syncVehicleSelect();
  },
  (err) => {
    console.warn('Firestore (memphis) cars fallback:', err.message);
  }
);

onSnapshot(
  doc(db, 'settings', 'site'),
  (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    if (data.address) {
      const el = document.getElementById('showroomAddress');
      if (el) el.textContent = data.address;
    }
    if (data.hours) {
      const el = document.getElementById('showroomHours');
      if (el) el.textContent = data.hours;
    }
    if (data.contact) {
      const el = document.getElementById('showroomContact');
      if (el) el.textContent = data.contact;
    }
    if (data.heroSubtitle) {
      const el = document.querySelector('.hero-subtitle');
      if (el) el.textContent = data.heroSubtitle;
    }
  },
  (err) => {
    console.warn('Firestore (memphis) settings fallback:', err.message);
  }
);

onSnapshot(
  collection(db, 'reviews'),
  (snapshot) => {
    if (!snapshot.empty) {
      renderReviews(snapshot.docs.map((d) => d.data()));
    } else {
      renderReviews(DEFAULT_REVIEWS);
    }
  },
  (err) => {
    console.warn('Firestore (memphis) reviews fallback:', err.message);
  }
);

// Ensure initial render runs immediately for deferred module scripts
renderFeatured();
renderInventory();
syncVehicleSelect();

// Ensure modal close works reliably on all pages
document.getElementById('modalClose')?.addEventListener('click', closeModal);
document.getElementById('vehicleModal')?.addEventListener('click', (e) => {
  if (e.target.id === 'vehicleModal') closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});
