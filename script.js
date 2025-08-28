/* ========== STORAGE (localStorage for MVP) ========== */
const STORAGE_KEY = "pe_host_listings";

/* Helpers */
const qs  = (sel, root=document) => root.querySelector(sel);
const qsa = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const readListings = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
const saveListings = (arr) => localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
const uid = () => Math.random().toString(36).slice(2,9);

/* ========== LOGOUT ========== */
function logout(){ alert("Logged out."); location.href = "index.html"; }

/* ========== ADD LISTING FORM ========== */
const listingForm = qs("#listingForm");
const photosInput = qs("#photos");
const photoPreview = qs("#photoPreview");
const riskBadge = qs("#riskBadge");
const is247 = qs("#is247");
const hoursRow = qs("#hoursRow");
const chipRow = qs("#vehicleChips");
const recVehicle = qs("#recommendedVehicle");

/* Photo preview (limit 6) */
photosInput?.addEventListener("change", () => {
  photoPreview.innerHTML = "";
  const files = Array.from(photosInput.files || []).slice(0,6);
  files.forEach(file => {
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    photoPreview.appendChild(img);
  });
});

/* Feature “risk” badge (if none selected) */
["#featCCTV","#featLight","#featWide"].forEach(id => {
  qs(id)?.addEventListener("change", updateRiskBadge);
});
function updateRiskBadge(){
  const hasAny = qs("#featCCTV").checked || qs("#featLight").checked || qs("#featWide").checked;
  if (!riskBadge) return;
  riskBadge.style.display = hasAny ? "none" : "inline-block";
}
if (riskBadge) updateRiskBadge();

/* Availability toggle */
is247?.addEventListener("change", () => {
  hoursRow.style.display = is247.checked ? "none" : "grid";
});

/* Recommended vehicle chips */
let selectedVehicle = "";
chipRow?.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if(!btn) return;
  qsa(".chip", chipRow).forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  selectedVehicle = btn.dataset.val;
  recVehicle.value = selectedVehicle;
});

/* Auto-suggest based on dimensions */
["#len","#wid"].forEach(id => qs(id)?.addEventListener("input", autoSuggestVehicle));
function autoSuggestVehicle(){
  // run only on listing form pages
  if (!recVehicle || !chipRow) return;
  const L = parseFloat(qs("#len").value || "0");
  const W = parseFloat(qs("#wid").value || "0");
  // simple heuristic
  let suggestion = "Bike";
  if (L >= 4.2 && W >= 2.0) suggestion = "Car";
  if (L >= 5.0 && W >= 2.3) suggestion = "Van";
  // visual nudge only if none picked
  if(!selectedVehicle){
    qsa(".chip", chipRow).forEach(c => c.classList.toggle("active", c.dataset.val===suggestion));
    recVehicle.value = suggestion;
  }
}
if (qs("#len") && qs("#wid")) autoSuggestVehicle();

/* Serialize photos as data URLs (for demo) */
async function filesToDataURLs(files){
  const arr = [];
  for (const f of files.slice(0,6)) {
    const data = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(f);
    });
    arr.push(data);
  }
  return arr;
}

/* Submit new listing */
listingForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = qs("#name").value.trim();
  const parkingType = qs("#parkingType").value;
  const L = parseFloat(qs("#len").value || "0");
  const W = parseFloat(qs("#wid").value || "0");
  const H = parseFloat(qs("#ht").value || "0");
  const recommended = recVehicle.value || selectedVehicle || "Bike";
  const feat = {
    cctv: qs("#featCCTV").checked,
    lighting: qs("#featLight").checked,
    wide: qs("#featWide").checked,
  };
  const price = parseInt(qs("#price").value || "0", 10);
  const deposit = parseInt(qs("#deposit").value || "0", 10);
  const avail = is247.checked
    ? { type:"24x7" }
    : { type:"hours", openAt: qs("#openAt").value, closeAt: qs("#closeAt").value };

  const photos = await filesToDataURLs(Array.from(photosInput.files || []));

  const obj = {
    id: uid(),
    enabled: true,
    name, parkingType,
    dimensions: { L, W, H },
    recommendedVehicle: recommended,
    features: feat,
    pricePerHour: price,
    deposit,
    availability: avail,
    photos
  };

  const all = readListings();
  all.unshift(obj);
  saveListings(all);
  listingForm.reset();
  photoPreview.innerHTML = "";
  selectedVehicle = ""; recVehicle.value = "";
  qsa(".chip", chipRow).forEach(c => c.classList.remove("active"));
  updateRiskBadge();
  hoursRow.style.display = "grid";
  renderListings();

  alert("Listing saved ✓");
});

/* ========== RENDER LISTINGS ========== */
const listingGrid = qs("#listingGrid");
const listingEmpty = qs("#listingEmpty");

function renderListings(){
  if (!listingGrid || !listingEmpty) return;
  const items = readListings();
  listingGrid.innerHTML = "";
  listingEmpty.style.display = items.length ? "none" : "block";

  items.forEach(item => {
    const el = document.createElement("div");
    el.className = "listing-card";

    const cover = (item.photos && item.photos[0]) ? `style="background-image:url('${item.photos[0]}')"` : "";
    const riskText = (!item.features.cctv && !item.features.lighting) ? `<span class="badge warn">⚠ Park at your own risk</span>` : `<span class="badge ok">✅ Basic safety features</span>`;

    el.innerHTML = `
      <div class="thumb" ${cover}></div>
      <div class="pad">
        <h3>${item.name}</h3>
        <div class="kv">
          <span>${item.parkingType}</span>
          <span>${item.dimensions.L}×${item.dimensions.W}×${item.dimensions.H} m</span>
          <span>Recommended: ${item.recommendedVehicle}</span>
        </div>
        <div class="kv">
          <span>₹${item.pricePerHour}/hr</span>
          <span>Deposit ₹${item.deposit}</span>
          <span>${item.availability.type === "24x7" ? "24x7" : `${item.availability.openAt}–${item.availability.closeAt}`}</span>
        </div>
        <div class="kv">
          ${item.features.cctv ? "<span>🛡 CCTV</span>" : ""}
          ${item.features.lighting ? "<span>💡 Lighting</span>" : ""}
          ${item.features.wide ? "<span>↔ Wide</span>" : ""}
          ${riskText}
        </div>
        <div class="actions mt">
          <button class="btn" onclick="openEdit('${item.id}')">Edit</button>
          <button class="btn" onclick="toggleEnable('${item.id}')">${item.enabled ? "Disable" : "Enable"}</button>
          <button class="btn" onclick="removeListing('${item.id}')">Delete</button>
        </div>
      </div>
    `;
    listingGrid.appendChild(el);
  });
}
if (listingGrid) renderListings();

/* ========== ENABLE / DISABLE / DELETE ========== */
function toggleEnable(id){
  const items = readListings();
  const i = items.findIndex(x => x.id === id);
  if (i >= 0) { items[i].enabled = !items[i].enabled; saveListings(items); renderListings(); }
}
function removeListing(id){
  if (!confirm("Delete this listing?")) return;
  saveListings(readListings().filter(x => x.id !== id));
  renderListings();
}

/* ========== EDIT MODAL ========== */
const editModal = qs("#editModal");
const editForm = qs("#editForm");
let editingId = null;

function openEdit(id){
  editingId = id;
  const it = readListings().find(x => x.id === id);
  if (!it) return;

  editForm.innerHTML = `
    <label class="label">Parking Name</label>
    <input type="text" id="e_name" value="${it.name}" required />

    <label class="label mt">Type</label>
    <select id="e_type" required>
      ${["Covered","Open","Basement","Street-adjacent","Gated"].map(t => `<option ${t===it.parkingType?"selected":""}>${t}</option>`).join("")}
    </select>

    <div class="grid-3 mt">
      <div>
        <label class="label">Length (m)</label>
        <input type="number" id="e_len" value="${it.dimensions.L}" min="1" step="0.1" required />
      </div>
      <div>
        <label class="label">Width (m)</label>
        <input type="number" id="e_wid" value="${it.dimensions.W}" min="1" step="0.1" required />
      </div>
      <div>
        <label class="label">Height (m)</label>
        <input type="number" id="e_ht" value="${it.dimensions.H}" min="1" step="0.1" required />
      </div>
    </div>

    <label class="label mt">Recommended Vehicle</label>
    <select id="e_rec">
      ${["Bike","Car","Van"].map(v => `<option ${v===it.recommendedVehicle?"selected":""}>${v}</option>`).join("")}
    </select>

    <div class="mt">
      <label class="switch"><input type="checkbox" id="e_cctv" ${it.features.cctv?"checked":""}/> <span>CCTV</span></label>
      <label class="switch"><input type="checkbox" id="e_light" ${it.features.lighting?"checked":""}/> <span>Lighting</span></label>
      <label class="switch"><input type="checkbox" id="e_wide" ${it.features.wide?"checked":""}/> <span>Wider area</span></label>
    </div>

    <div class="grid-3 mt">
      <div>
        <label class="label">Price (₹/hr)</label>
        <input type="number" id="e_price" value="${it.pricePerHour}" min="0" step="1" required />
      </div>
      <div>
        <label class="label">Deposit (₹)</label>
        <input type="number" id="e_dep" value="${it.deposit}" min="0" step="1" required />
      </div>
      <div>
        <label class="label">Availability</label>
        <select id="e_avail">
          <option value="24x7" ${it.availability.type==="24x7"?"selected":""}>24x7</option>
          <option value="hours" ${it.availability.type==="hours"?"selected":""}>Specific Hours</option>
        </select>
      </div>
    </div>

    <div id="e_hours" class="grid-2 mt" style="${it.availability.type==="hours"?"display:grid":"display:none"}">
      <div>
        <label class="label">Opens</label>
        <input type="time" id="e_open" value="${it.availability.openAt || "08:00"}"/>
      </div>
      <div>
        <label class="label">Closes</label>
        <input type="time" id="e_close" value="${it.availability.closeAt || "21:00"}"/>
      </div>
    </div>
  `;
  qs("#e_avail", editForm).addEventListener("change", (ev)=>{
    qs("#e_hours", editForm).style.display = ev.target.value==="hours" ? "grid" : "none";
  });

  editModal.style.display = "flex";
}

function closeEdit(){ editingId = null; editModal.style.display = "none"; }

qs("#saveEditBtn")?.addEventListener("click", (e)=>{
  e.preventDefault();
  if (!editingId) return;

  const items = readListings();
  const i = items.findIndex(x => x.id === editingId);
  if (i < 0) return;

  const cur = items[i];
  cur.name = qs("#e_name", editForm).value.trim();
  cur.parkingType = qs("#e_type", editForm).value;
  cur.dimensions = {
    L: parseFloat(qs("#e_len", editForm).value || "0"),
    W: parseFloat(qs("#e_wid", editForm).value || "0"),
    H: parseFloat(qs("#e_ht", editForm).value || "0"),
  };
  cur.recommendedVehicle = qs("#e_rec", editForm).value;
  cur.features = {
    cctv: qs("#e_cctv", editForm).checked,
    lighting: qs("#e_light", editForm).checked,
    wide: qs("#e_wide", editForm).checked,
  };
  const availType = qs("#e_avail", editForm).value;
  cur.availability = availType==="24x7"
    ? { type:"24x7" }
    : { type:"hours", openAt: qs("#e_open", editForm).value, closeAt: qs("#e_close", editForm).value };
  cur.pricePerHour = parseInt(qs("#e_price", editForm).value || "0", 10);
  cur.deposit = parseInt(qs("#e_dep", editForm).value || "0", 10);

  saveListings(items);
  closeEdit();
  renderListings();
});
/* ===========================
   BOOKING MANAGEMENT (MVP)
   Stored in localStorage for now.
   =========================== */

   const BK_KEY = "pe_host_bookings";
   const SETTINGS_KEY = "pe_host_settings";
   
   /* simple helpers */
   const fmtDate = (d) => new Date(d).toLocaleString();
   const genId = () => Math.random().toString(36).slice(2,10);
   const genPIN = () => ("" + Math.floor(100000 + Math.random()*900000));
   
   const getSettings = () => JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"autoAccept":false}');
   const saveSettings = (s) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
   
   const readBookings = () => JSON.parse(localStorage.getItem(BK_KEY) || "[]");
   const saveBookings = (arr) => localStorage.setItem(BK_KEY, JSON.stringify(arr));
   
   /* Seed demo data once */
   (function seedDemoBookings(){
     const seeded = readBookings();
     if (seeded.length) return;
     const now = Date.now();
     const demo = [
       {
         id: genId(),
         status: "incoming",                 // incoming | upcoming | past
         paymentStatus: "pending",           // pending | paid
         guestName: "Alice",
         vehicle: { type: "Car", plate: "TN-09-AB-1234" },
         startTime: now + 60*60*1000,        // +1h
         endTime:   now + 3*60*60*1000,      // +3h
         listingName: "Home Garage - First Floor",
         approxAddress: "Near 2nd Cross, Anna Nagar",
         pin: null,
         amount: 120, deposit: 300,
         bookingCode: "BK-" + Math.floor(Math.random()*999999)
       },
       {
         id: genId(),
         status: "upcoming",
         paymentStatus: "paid",
         guestName: "Rahul",
         vehicle: { type: "Bike", plate: "TN-22-XY-9988" },
         startTime: now + 2*60*60*1000,
         endTime:   now + 4*60*60*1000,
         listingName: "Basement Slot A2",
         approxAddress: "Near Park Street",
         pin: genPIN(),
         amount: 60, deposit: 150,
         bookingCode: "BK-" + Math.floor(Math.random()*999999)
       },
       {
         id: genId(),
         status: "upcoming",
         paymentStatus: "paid",
         guestName: "Meera",
         vehicle: { type: "Car", plate: "TN-10-QW-2211" },
         startTime: now + 5*60*60*1000,
         endTime:   now + 7*60*60*1000,
         listingName: "Street-adjacent Spot B1",
         approxAddress: "Near City Mall",
         pin: genPIN(),
         amount: 90, deposit: 200,
         bookingCode: "BK-" + Math.floor(Math.random()*999999)
       },
       {
         id: genId(),
         status: "upcoming",
         paymentStatus: "pending",
         guestName: "Sanjay",
         vehicle: { type: "Van", plate: "TN-05-LM-7788" },
         startTime: now + 8*60*60*1000,
         endTime:   now + 11*60*60*1000,
         listingName: "Gated Community Slot C3",
         approxAddress: "Near Lake View",
         pin: null,
         amount: 180, deposit: 400,
         bookingCode: "BK-" + Math.floor(Math.random()*999999)
       },
       {
         id: genId(),
         status: "past",
         paymentStatus: "paid",
         guestName: "Divya",
         vehicle: { type: "Car", plate: "TN-07-ZZ-7001", model: "Swift VXi" },
         startTime: now - 8*60*60*1000,
         endTime:   now - 6*60*60*1000,
         listingName: "Covered Parking D4",
         approxAddress: "Near Park Street",
         pin: genPIN(),
         amount: 150, deposit: 300,
         bookingCode: "BK-" + Math.floor(Math.random()*999999),
         verificationStatus: "passed",
         exitPhotos: []
       },
       {
         id: genId(),
         status: "past",
         paymentStatus: "paid",
         guestName: "Kiran",
         vehicle: { type: "Bike", plate: "TN-12-CC-1122", model: "Yamaha FZ" },
         startTime: now - 26*60*60*1000,
         endTime:   now - 24*60*60*1000,
         listingName: "Basement Slot E2",
         approxAddress: "Near Tech Park",
         pin: genPIN(),
         amount: 40, deposit: 100,
         bookingCode: "BK-" + Math.floor(Math.random()*999999),
         verificationStatus: "failed",
         exitPhotos: []
       }
     ];
     saveBookings(demo);
   })();
   
   // Additional seeding to ensure richer data across statuses
   (function seedMoreBookings(){
     const list = readBookings();
     const nowTs = Date.now();
     let changed = false;

     const needIncoming = 3;
     const needUpcoming = 4;
     const needPast     = 3;

     const curIncoming = list.filter(b=>b.status==="incoming").length;
     const curUpcoming = list.filter(b=>b.status==="upcoming").length;
     const curPast     = list.filter(b=>b.status==="past").length;

     function addIncoming(i){
       list.unshift({
         id: genId(), status:"incoming", paymentStatus:"pending",
         guestName: ["Nina","Varun","Pooja","Karthik"][i%4],
         vehicle: { type: ["Car","Bike","Van"][i%3], plate: `TN-${10+i}-AB-${1000+i}` },
         startTime: nowTs + (2+i)*60*60*1000, endTime: nowTs + (4+i)*60*60*1000,
         listingName: ["Home Garage - West","Basement Slot B3","Street Spot C1"][i%3],
         approxAddress: ["Near Market Road","Opp. Tech Park","Beside Metro" ][i%3],
         pin: null, amount: 80 + i*10, deposit: 150 + i*50,
         bookingCode: "BK-" + Math.floor(Math.random()*999999)
       });
     }
     function addUpcoming(i){
       list.unshift({
         id: genId(), status:"upcoming", paymentStatus: i%2?"pending":"paid",
         guestName: ["Isha","Ravi","Mohit","Sara"][i%4],
         vehicle: { type: ["Car","Bike","Car","Van"][i%4], plate: `TN-${20+i}-XY-${2000+i}` },
         startTime: nowTs + (5+i)*60*60*1000, endTime: nowTs + (7+i)*60*60*1000,
         listingName: ["Gated Community E1","Open Lot F2","Covered Bay G5","Street Spot H4"][i%4],
         approxAddress: ["Near River Bank","City Mall","Old Station","Lake View"][i%4],
         pin: i%2?null:genPIN(), amount: 70 + i*20, deposit: 120 + i*60,
         bookingCode: "BK-" + Math.floor(Math.random()*999999)
       });
     }
     function addPast(i){
       list.unshift({
         id: genId(), status:"past", paymentStatus:"paid",
         guestName: ["Teja","Anu","Bhavin","Preeti"][i%4],
         vehicle: { type: ["Car","Bike","Car","Van"][i%4], plate: `TN-${30+i}-ZZ-${3000+i}` },
         startTime: nowTs - (12+i)*60*60*1000, endTime: nowTs - (10+i)*60*60*1000,
         listingName: ["Basement Bay J2","Covered D4","Street Adj K1"][i%3],
         approxAddress: ["Near Park Street","West End","Metro Gate" ][i%3],
         pin: genPIN(), amount: 90 + i*15, deposit: 100 + i*50,
         bookingCode: "BK-" + Math.floor(Math.random()*999999),
         verificationStatus: i%3===0?"passed":(i%3===1?"failed":"pending"),
         exitPhotos: []
       });
     }

     for (let i=curIncoming; i<needIncoming; i++){ addIncoming(i); changed = true; }
     for (let i=curUpcoming; i<needUpcoming; i++){ addUpcoming(i); changed = true; }
     for (let i=curPast; i<needPast; i++){ addPast(i); changed = true; }

     if (changed) saveBookings(list);
   })();
   
   /* Elements */
   const autoAcceptToggle = document.getElementById("autoAcceptToggle");
   const incomingList = document.getElementById("incomingList");
   const upcomingList = document.getElementById("upcomingList");
   const pastList = document.getElementById("pastList");
   const incomingEmpty = document.getElementById("incomingEmpty");
   const upcomingEmpty = document.getElementById("upcomingEmpty");
   const pastEmpty = document.getElementById("pastEmpty");
   
   /* Tabs */
   document.querySelectorAll(".tab")?.forEach(btn=>{
     btn.addEventListener("click", ()=>{
       document.querySelectorAll(".tab").forEach(t=>t.classList.remove("active"));
       btn.classList.add("active");
       const tab = btn.dataset.tab;
       document.querySelectorAll(".tabpanel").forEach(p=>p.classList.add("hidden"));
       document.getElementById(`tab-${tab}`).classList.remove("hidden");
     });
   });
   
   /* Load auto-accept */
   (function initSettings(){
     const s = getSettings();
     if (autoAcceptToggle) autoAcceptToggle.checked = !!s.autoAccept;
   })();
   autoAcceptToggle?.addEventListener("change", (e)=>{
     const s = getSettings();
     s.autoAccept = e.target.checked;
     saveSettings(s);
   });
   
   /* Rendering */
   function renderBookings(){
     const list = readBookings();
     const incoming = list.filter(b=>b.status==="incoming");
     const upcoming = list.filter(b=>b.status==="upcoming");
     const past     = list.filter(b=>b.status==="past");
   
     incomingList.innerHTML = incoming.map(renderCard).join("");
     upcomingList.innerHTML = upcoming.map(renderCard).join("");
     pastList.innerHTML     = past.map(renderCard).join("");
   
     incomingEmpty.style.display = incoming.length? "none":"block";
     upcomingEmpty.style.display = upcoming.length? "none":"block";
     pastEmpty.style.display     = past.length? "none":"block";
   
     attachCardHandlers();
   }
   function renderCard(b){
     const payBadge = b.paymentStatus==="paid"
       ? `<span class="badge status paid">Paid</span>`
       : `<span class="badge status pay-pending">Payment Pending</span>`;
   
     const statusBadge = b.status==="upcoming"
       ? `<span class="badge status confirmed">Confirmed</span>` : "";
   
     const pinView = b.pin ? `<span class="pin-chip">PIN: ${b.pin}</span>` : "";
   
     return `
       <div class="booking-card" data-id="${b.id}">
         <div class="booking-head">
           <strong>${b.listingName}</strong>
           <span>${b.bookingCode}</span>
         </div>
         <div class="booking-meta">
           <span>Guest: <b>${b.guestName}</b></span>
           <span>Vehicle: ${b.vehicle.type} • ${b.vehicle.plate}</span>
           <span>Start: ${fmtDate(b.startTime)}</span>
           <span>End: ${fmtDate(b.endTime)}</span>
           <span>₹${b.amount} + Deposit ₹${b.deposit}</span>
           ${payBadge} ${statusBadge} ${pinView}
         </div>
         <div class="btn-row">
           ${b.status==="incoming" ? `
             <button class="btn primary js-accept">Accept</button>
             <button class="btn js-reject">Reject</button>
           ` : ``}
   
           ${b.status!=="past" && b.paymentStatus==="pending" ? `
             <button class="btn js-mark-paid">Mark Paid & Send PIN</button>
           ` : ``}
   
           ${b.status==="upcoming" ? `
             <button class="btn js-checkin">Mark Check-in</button>
             <button class="btn js-complete">Mark Completed</button>
           ` : ``}
   
           <button class="btn js-details">Details</button>
         </div>
       </div>
     `;
   }
   function attachCardHandlers(){
     document.querySelectorAll(".js-accept").forEach(btn=>{
       btn.addEventListener("click", ()=> transitionBooking(btn, "accept"));
     });
     document.querySelectorAll(".js-reject").forEach(btn=>{
       btn.addEventListener("click", ()=> transitionBooking(btn, "reject"));
     });
     document.querySelectorAll(".js-mark-paid").forEach(btn=>{
       btn.addEventListener("click", ()=> transitionBooking(btn, "paid"));
     });
     document.querySelectorAll(".js-checkin").forEach(btn=>{
       btn.addEventListener("click", ()=> transitionBooking(btn, "checkin"));
     });
     document.querySelectorAll(".js-complete").forEach(btn=>{
       btn.addEventListener("click", ()=> transitionBooking(btn, "complete"));
     });
     document.querySelectorAll(".js-details").forEach(btn=>{
       btn.addEventListener("click", ()=> showDetails(btn));
     });
   }
   
   /* Transitions */
   function transitionBooking(btn, action){
     const card = btn.closest(".booking-card");
     const id = card.dataset.id;
     const list = readBookings();
     const i = list.findIndex(b=>b.id===id);
     if (i<0) return;
     const b = list[i];
   
     if (action==="accept"){
       b.status = "upcoming";           // move to upcoming
       // still payment pending until webhook → simulate later
     }
     if (action==="reject"){
       list.splice(i,1);                 // drop it for MVP
     }
     if (action==="paid"){
       b.paymentStatus = "paid";
       if (!b.pin) b.pin = genPIN();     // send PIN (simulated)
       b.status = "upcoming";
       alert(`Payment confirmed. PIN sent to guest: ${b.pin}`);
     }
     if (action==="checkin"){
       // you can store a flag, for MVP we just notify
       alert("Guest checked-in (recorded).");
     }
     if (action==="complete"){
       b.status = "past";
       alert("Booking marked completed. (Trigger deposit refund in backend)");
     }
   
     saveBookings(list);
     renderBookings();
   }
   
   /* Details Modal */
   const bookingModal = document.getElementById("bookingModal");
   const bookingDetail = document.getElementById("bookingDetail");
   
   function showDetails(btn){
     const id = btn.closest(".booking-card").dataset.id;
     const b = readBookings().find(x=>x.id===id);
     if (!b) return;
     bookingDetail.innerHTML = `
       <p><b>Booking ID:</b> ${b.bookingCode}</p>
       <p><b>Guest:</b> ${b.guestName}</p>
       <p><b>Vehicle:</b> ${b.vehicle.type} • ${b.vehicle.plate}</p>
       <p><b>When:</b> ${fmtDate(b.startTime)} → ${fmtDate(b.endTime)}</p>
       <p><b>Listing:</b> ${b.listingName}</p>
       <p><b>Approx Address:</b> ${b.approxAddress}</p>
       <p><b>Amount:</b> ₹${b.amount} + Deposit ₹${b.deposit}</p>
       <p><b>Payment:</b> ${b.paymentStatus.toUpperCase()}</p>
       ${b.pin ? `<p><b>PIN:</b> <span class="pin-chip">${b.pin}</span></p>` : ``}
     `;
     bookingModal.style.display = "flex";
   }
   function closeBookingModal(){
     bookingModal.style.display = "none";
   }
   
   /* Auto-accept simulation:
      If enabled, any new "incoming" booking inserted later should jump to "upcoming".
      (In real app, this happens server-side when request arrives.)
   */
   function autoAcceptIfEnabled(){
     const s = getSettings();
     if (!s.autoAccept) return;
     const list = readBookings();
     let changed = false;
     list.forEach(b=>{
       if (b.status==="incoming"){
         b.status = "upcoming";
         changed = true;
       }
     });
     if (changed) saveBookings(list);
   }
   
   /* init render */
   if (incomingList && upcomingList && pastList){
     autoAcceptIfEnabled();
     renderBookings();
   }
/* ===========================
   PAYMENT DASHBOARD (MVP)
   =========================== */

/**
 * Data model (localStorage ledger in PAY_KEY):
 *  { id, ts, type: "rental_earning" | "deposit_hold" | "deposit_refund" | "withdrawal",
 *    amount, status: "success" | "processing" | "failed", ref }
 *
 *  - rental_earning (success) adds to earnings and available balance
 *  - deposit_hold (success) adds to "pending deposits" (not spendable)
 *  - deposit_refund (success) subtracts held deposits
 *  - withdrawal (processing/success) subtracts from available balance
 */
const PAY_KEY = "pe_host_ledger";

const now = () => Date.now();
const fmtDT = (t) => new Date(t).toLocaleString();
const inRange = (t, from, to) => (!from || t>=from) && (!to || t<=to);

const readLedger = () => JSON.parse(localStorage.getItem(PAY_KEY) || "[]");
const saveLedger = (rows) => localStorage.setItem(PAY_KEY, JSON.stringify(rows));
const addTxn = (row) => { const R = readLedger(); R.unshift(row); saveLedger(R); };

/* seed demo once */
(function seedLedger(){
  const L = readLedger();
  if (L.length) return;
  const ts = now();
  const day = 24*60*60*1000;

  // Seed so that available balance (sum of earnings - withdrawals) = 1000
  const demo = [
    { id: cryptoRandom(), ts: ts-7*day, type:"rental_earning", amount: 400, status:"success", ref:"BK-100001" },
    { id: cryptoRandom(), ts: ts-6*day, type:"rental_earning", amount: 300, status:"success", ref:"BK-100002" },
    { id: cryptoRandom(), ts: ts-5*day, type:"rental_earning", amount: 500, status:"success", ref:"BK-100003" },
    { id: cryptoRandom(), ts: ts-4*day, type:"withdrawal",     amount: 200, status:"success", ref:"WD-0001" },
    // deposit flows (do not affect available balance)
    { id: cryptoRandom(), ts: ts-6*day, type:"deposit_hold",   amount: 300, status:"success", ref:"BK-100002" },
    { id: cryptoRandom(), ts: ts-5*day, type:"deposit_hold",   amount: 200, status:"success", ref:"BK-100003" },
    { id: cryptoRandom(), ts: ts-3*day, type:"deposit_refund", amount: 200, status:"success", ref:"BK-100003" },
  ];
  saveLedger(demo);
})();

// Ensure demo ledger shows available balance = 1000 for testing
(function ensureDemoAvailable(){
  const L = readLedger();
  const earn = L.filter(r=>r.type==="rental_earning" && r.status==="success").reduce((a,c)=>a+c.amount,0);
  const withdrawals = L.filter(r=>r.type==="withdrawal" && r.status!=="failed").reduce((a,c)=>a+c.amount,0);
  const available = Math.max(0, earn - withdrawals);
  if (!L.length || available !== 1000){
    const ts = now();
    const day = 24*60*60*1000;
    const demo = [
      { id: cryptoRandom(), ts: ts-7*day, type:"rental_earning", amount: 400, status:"success", ref:"BK-100001" },
      { id: cryptoRandom(), ts: ts-6*day, type:"rental_earning", amount: 300, status:"success", ref:"BK-100002" },
      { id: cryptoRandom(), ts: ts-5*day, type:"rental_earning", amount: 500, status:"success", ref:"BK-100003" },
      { id: cryptoRandom(), ts: ts-4*day, type:"withdrawal",     amount: 200, status:"success", ref:"WD-0001" },
      { id: cryptoRandom(), ts: ts-6*day, type:"deposit_hold",   amount: 300, status:"success", ref:"BK-100002" },
      { id: cryptoRandom(), ts: ts-5*day, type:"deposit_hold",   amount: 200, status:"success", ref:"BK-100003" },
      { id: cryptoRandom(), ts: ts-3*day, type:"deposit_refund", amount: 200, status:"success", ref:"BK-100003" },
    ];
    saveLedger(demo);
    if (document.getElementById("availableBalance")) computeSummaries();
    if (document.getElementById("historyBody")) renderHistory();
  }
})();

function cryptoRandom(){
  try { return crypto.getRandomValues(new Uint32Array(1))[0].toString(36); }
  catch { return Math.random().toString(36).slice(2); }
}

/* Compute summaries */
function computeSummaries(){
  const L = readLedger();
  const t = now();
  const dStart = new Date(); dStart.setHours(0,0,0,0);
  const wStart = new Date(); const dayIdx = (wStart.getDay()+6)%7; // Monday as week start
  wStart.setDate(wStart.getDate()-dayIdx); wStart.setHours(0,0,0,0);
  const mStart = new Date(); mStart.setDate(1); mStart.setHours(0,0,0,0);

  const sum = (arr, pred) => arr.filter(pred).reduce((a,c)=>a+c.amount,0);

  // earnings are rental_earning (success)
  const isEarn = r => r.type==="rental_earning" && r.status==="success";
  const today = sum(L, r => isEarn(r) && r.ts>=dStart.getTime());
  const week  = sum(L, r => isEarn(r) && r.ts>=wStart.getTime());
  const month = sum(L, r => isEarn(r) && r.ts>=mStart.getTime());

  // pending deposits = holds - refunds (success)
  const held   = sum(L, r => r.type==="deposit_hold"   && r.status==="success");
  const refund = sum(L, r => r.type==="deposit_refund" && r.status==="success");
  const pendingDeposits = Math.max(0, held - refund);

  // available balance = all earnings - successful withdrawals
  const withdrawals = sum(L, r => r.type==="withdrawal" && r.status!=="failed");
  const allEarn = sum(L, isEarn);
  const available = Math.max(0, allEarn - withdrawals);

  // inject UI
  setText("earnToday", `₹${today}`);
  setText("earnWeek",  `₹${week}`);
  setText("earnMonth", `₹${month}`);
  setText("pendingDeposits", `₹${pendingDeposits}`);
  setText("availableBalance", `₹${available}`);
}

function setText(id, v){ const el = document.getElementById(id); if (el) el.textContent = v; }

/* Withdrawal form */
const wdForm   = document.getElementById("withdrawForm");
const wdMethod = document.getElementById("wdMethod");
const wdUPI    = document.getElementById("wdUPI");
const wdBank   = document.getElementById("wdBank");

wdMethod?.addEventListener("change", (e)=>{
  wdUPI.style.display  = e.target.value==="upi"  ? "block":"none";
  wdBank.style.display = e.target.value==="bank" ? "block":"none";
});

wdForm?.addEventListener("submit", (e)=>{
  e.preventDefault();
  const amt = parseInt(document.getElementById("wdAmount").value || "0", 10);
  if (amt <= 0) return alert("Enter a valid amount.");

  // Check available balance
  const L = readLedger();
  const earn = L.filter(r=>r.type==="rental_earning" && r.status==="success").reduce((a,c)=>a+c.amount,0);
  const withdrawals = L.filter(r=>r.type==="withdrawal" && r.status!=="failed").reduce((a,c)=>a+c.amount,0);
  const available = Math.max(0, earn - withdrawals);
  if (amt > available) return alert("Amount exceeds available balance.");

  const method = wdMethod.value;
  if (!method) return alert("Select a method.");

  if (method==="upi"){
    const upi = (document.getElementById("wdUPIID").value || "").trim();
    if (!upi) return alert("Enter UPI ID.");
  }
  if (method==="bank"){
    const acc = (document.getElementById("wdAcc").value || "").trim();
    const ifsc = (document.getElementById("wdIFSC").value || "").trim();
    if (!acc || !ifsc) return alert("Enter bank account and IFSC.");
  }

  const ref = "WD-" + Math.floor(100000 + Math.random()*900000);
  addTxn({ id: cryptoRandom(), ts: now(), type:"withdrawal", amount: amt, status:"processing", ref });
  computeSummaries();
  renderHistory(); // refresh list

  alert(`Withdrawal requested: ₹${amt}. Reference: ${ref} (processing)`);
  wdForm.reset();
  wdUPI.style.display="none"; wdBank.style.display="none";
});

/* History rendering + filters */
const filterFrom = document.getElementById("filterFrom");
const filterTo   = document.getElementById("filterTo");
const filterStatus = document.getElementById("filterStatus");
const applyFilters = document.getElementById("applyFilters");
const clearFilters = document.getElementById("clearFilters");

applyFilters?.addEventListener("click", renderHistory);
clearFilters?.addEventListener("click", ()=>{
  filterFrom.value = ""; filterTo.value = ""; filterStatus.value = "";
  renderHistory();
});

function renderHistory(){
  const body = document.getElementById("historyBody");
  const empty = document.getElementById("historyEmpty");
  const L = readLedger();

  const from = filterFrom.value ? new Date(filterFrom.value).setHours(0,0,0,0) : null;
  const to   = filterTo.value   ? new Date(filterTo.value).setHours(23,59,59,999) : null;
  const st   = filterStatus.value;

  const rows = L.filter(r => inRange(r.ts, from, to) && (!st || r.status===st));

  body.innerHTML = rows.map(r => `
    <tr>
      <td>${fmtDT(r.ts)}</td>
      <td>${labelType(r.type)}</td>
      <td>${r.ref || "-"}</td>
      <td>₹${r.amount}</td>
      <td>${statusPill(r.status)}</td>
    </tr>
  `).join("");

  empty.style.display = rows.length ? "none" : "block";
}

function labelType(t){
  switch(t){
    case "rental_earning": return "Rental Earning";
    case "deposit_hold":   return "Deposit Hold";
    case "deposit_refund": return "Deposit Refund";
    case "withdrawal":     return "Withdrawal";
    default: return t;
  }
}
function statusPill(s){
  if (s==="success")    return `<span class="badge pill pill-success">Success</span>`;
  if (s==="processing") return `<span class="badge pill pill-proc">Processing</span>`;
  return `<span class="badge pill pill-fail">Failed</span>`;
}

/* Init */
if (document.getElementById("availableBalance")) computeSummaries();
if (document.getElementById("historyBody")) renderHistory();

/* ===== OPTIONAL: Tie into your existing Bookings MVP =====
   When you mark a booking Paid/Completed in your Bookings panel,
   you can record ledger transactions like this:

   addTxn({ id: cryptoRandom(), ts: Date.now(), type:"rental_earning", amount: 240, status:"success", ref:"BK-553301" });
   addTxn({ id: cryptoRandom(), ts: Date.now(), type:"deposit_hold",   amount: 300, status:"success", ref:"BK-553301" });
   addTxn({ id: cryptoRandom(), ts: Date.now(), type:"deposit_refund", amount: 300, status:"success", ref:"BK-553301" });

   Then call computeSummaries(); renderHistory();
*/
/* ===========================
   NOTIFICATIONS (localStorage MVP)
   Types: booking_new, booking_update, payment_success, payment_failed
   =========================== */
   const NT_KEY = "pe_host_notifications";

   const readNotifs = () => JSON.parse(localStorage.getItem(NT_KEY) || "[]");
   const saveNotifs = (arr) => localStorage.setItem(NT_KEY, JSON.stringify(arr));
   const nuid = () => Math.random().toString(36).slice(2,11);
   const nowIso = () => new Date().toISOString();
   const fmtAgo = (ts) => new Date(ts).toLocaleString(); // simple; you can switch to “x mins ago”
   
   function addNotif({type, title, message, meta={}}){
     const arr = readNotifs();
     arr.unshift({ id:nuid(), type, title, message, meta, ts: nowIso(), read:false });
     saveNotifs(arr);
     renderNotifs();
     showToast(title);
   }
   
   function markNotifRead(id){
     const arr = readNotifs();
     const i = arr.findIndex(n => n.id===id);
     if (i>=0){ arr[i].read = true; saveNotifs(arr); renderNotifs(); }
   }
   function markAllRead(){
     const arr = readNotifs().map(n => ({...n, read:true}));
     saveNotifs(arr); renderNotifs();
   }
   function clearAllNotifs(){
     saveNotifs([]); renderNotifs();
   }
   
   function notifIcon(type){
     if (type==="booking_new") return "🆕";
     if (type==="booking_update") return "🔁";
     if (type==="payment_success") return "✅";
     if (type==="payment_failed") return "❌";
     return "🔔";
   }
   
   const notifBell = document.getElementById("notifBell");
   const notifPanel = document.getElementById("notifPanel");
   const notifBadge = document.getElementById("notifBadge");
   const notifList  = document.getElementById("notifList");
   const notifEmpty = document.getElementById("notifEmpty");
   
   // Seed demo notifications once
   (function seedNotifs(){
     const existing = readNotifs();
     if (existing.length) return;
     const demo = [
       { type:"booking_new",     title:"New Booking Request",   message:"Alice requested 'Home Garage - First Floor'.", meta:{}, },
       { type:"booking_update",  title:"Booking Accepted",       message:"You accepted Rahul's booking.",               meta:{}, },
       { type:"payment_success", title:"Payment Confirmed",      message:"Payment received for BK-553301.",              meta:{}, },
       { type:"payment_failed",  title:"Payment Failed",         message:"A payment attempt failed. Check gateway.",     meta:{}, }
     ];
     const withTs = demo.map(d=>({ id:nuid(), ...d, ts: nowIso(), read:false }));
     saveNotifs(withTs);
   })();
   
   document.getElementById("markAllRead")?.addEventListener("click", markAllRead);
   document.getElementById("clearAll")?.addEventListener("click", clearAllNotifs);
   
   notifBell?.addEventListener("click", ()=>{
     const open = notifPanel.style.display==="block";
     notifPanel.style.display = open ? "none" : "block";
   });
   
   /* Close panel when clicking outside */
   document.addEventListener("click", (e)=>{
     const inside = e.target.closest(".notif-panel") || e.target.closest("#notifBell");
     if (!inside) notifPanel.style.display = "none";
   });
   
   function renderNotifs(){
     const arr = readNotifs();
     notifList.innerHTML = arr.map(n => `
       <div class="notif-item ${n.read? "":"unread"}" data-id="${n.id}">
         <div class="notif-icon">${notifIcon(n.type)}</div>
         <div class="notif-body">
           <div class="notif-title">${n.title}</div>
           <div class="notif-text">${n.message || ""}</div>
           <div class="notif-time">${fmtAgo(n.ts)}</div>
         </div>
         <div class="notif-ctl">
           ${!n.read ? `<span class="linklike js-nread">Mark read</span>` : ``}
           ${n.meta?.bookingId ? `<span class="linklike js-gobooking">Open</span>` : ``}
         </div>
       </div>
     `).join("");
   
     notifEmpty.style.display = arr.length ? "none":"block";
   
     // unread badge
     const unread = arr.filter(n => !n.read).length;
     notifBadge.style.display = unread ? "block" : "none";
   
     // attach handlers
     document.querySelectorAll(".js-nread").forEach(b=>{
       b.addEventListener("click", (ev)=>{
         const id = ev.target.closest(".notif-item").dataset.id;
         markNotifRead(id);
       });
     });
     document.querySelectorAll(".js-gobooking").forEach(b=>{
       b.addEventListener("click", (ev)=>{
         const id = ev.target.closest(".notif-item").dataset.id;
         const n = readNotifs().find(x=>x.id===id);
         if (n?.meta?.bookingId){
           // you could focus the booking tab; for MVP just switch tabs
           document.querySelector('.tab[data-tab="upcoming"]')?.click();
           notifPanel.style.display = "none";
         }
       });
     });
   }
   if (notifList) renderNotifs();
   
   /* Toast helper */
   const toastEl = document.getElementById("toast");
   let toastTimer;
   function showToast(text){
     if (!toastEl) return;
     toastEl.textContent = text;
     toastEl.classList.add("show");
     clearTimeout(toastTimer);
     toastTimer = setTimeout(()=> toastEl.classList.remove("show"), 2400);
   }
   
   /* ======= HOOKS INTO YOUR EXISTING BOOKING/PAYMENT LOGIC =======
      Call these addNotif() lines inside your existing functions:
      - transitionBooking(btn, action) from the Bookings MVP
      - When ledger/payment status changes in the Payments MVP
   */
   
   /* Example hook usage inside transitionBooking() after each action:
      if (action==="accept"){
        addNotif({
          type:"booking_update",
          title:"Booking Accepted",
          message:`You accepted ${b.guestName}'s booking (${b.bookingCode}).`,
          meta:{ bookingId: b.id }
        });
      }
      if (action==="reject"){
        addNotif({
          type:"booking_update",
          title:"Booking Rejected",
          message:`You rejected a request (${b.bookingCode}).`,
          meta:{ bookingId: b.id }
        });
      }
      if (action==="paid"){
        addNotif({
          type:"payment_success",
          title:"Payment Confirmed",
          message:`Payment received for ${b.bookingCode}. PIN ${b.pin} sent to guest.`,
          meta:{ bookingId: b.id }
        });
      }
      if (action==="complete"){
        addNotif({
          type:"booking_update",
          title:"Booking Completed",
          message:`Booking ${b.bookingCode} marked completed.`,
          meta:{ bookingId: b.id }
        });
      }
   */
   
   /* You can also simulate a new incoming booking notification elsewhere like:
      addNotif({
        type:"booking_new",
        title:"New Booking Request",
        message:"Alice requested your 'Home Garage - First Floor'.",
        meta:{ bookingId: "abc123" }
      });
   */
/* ===========================
   SECURITY & VERIFICATION (MVP)
   =========================== */

   const ISSUES_KEY = "pe_host_issues";
   const readIssues = () => JSON.parse(localStorage.getItem(ISSUES_KEY) || "[]");
   const saveIssues = (arr) => localStorage.setItem(ISSUES_KEY, JSON.stringify(arr));
   
   /* Extend bookings with fields used here:
      - exitPhotos: [dataURLs]
      - verificationStatus: "pending" | "passed" | "failed"
      - vehicle: { type, plate, model }
   */
   
   /* Seed: ensure bookings have verificationStatus set */
   (function ensureVerificationFields(){
     const list = readBookings();
     let changed = false;
     list.forEach(b=>{
       if (!b.verificationStatus) { b.verificationStatus = "pending"; changed = true; }
       if (!b.exitPhotos) { b.exitPhotos = []; }
       if (!b.vehicle) { b.vehicle = { type:"Car", plate:"", model:"" }; }
     });
     if (changed) saveBookings(list);
   })();
   
   /* Seed: add some verified bookings and issues on first load */
   (function seedSecurityData(){
     const issues = readIssues();
     const bookings = readBookings();
     if (!issues.length) {
       // create two sample issues
       const past = bookings.filter(b=>b.status==="past");
       const ref1 = past[0] || bookings[0];
       const ref2 = past[1] || bookings[1] || bookings[0];
       const nowTs = Date.now();
       const seededIssues = [
         {
           id: cryptoRandom(),
           bookingId: ref1?.id || cryptoRandom(),
           bookingCode: ref1?.bookingCode || "BK-ISS-1",
           ts: nowTs - 2*60*60*1000,
           status: "open",
           reason: "Minor scratch reported on exit.",
           photos: []
         },
         {
           id: cryptoRandom(),
           bookingId: ref2?.id || cryptoRandom(),
           bookingCode: ref2?.bookingCode || "BK-ISS-2",
           ts: nowTs - 1*60*60*1000,
           status: "review",
           reason: "Obstruction at entry captured.",
           photos: []
         }
       ];
       saveIssues(seededIssues);
     }
 
     // Richer seeding: ensure multiple entries across categories
     const up = bookings.filter(b=>b.status==="upcoming");
     const past = bookings.filter(b=>b.status==="past");
     let changed = false;

     // Verified: set at least 3 as passed and 1 as failed
     const makePassed = (b)=>{ b.verificationStatus = "passed"; b.exitPhotos = b.exitPhotos && b.exitPhotos.length ? b.exitPhotos : ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"]; };
     const makeFailed = (b)=>{ b.verificationStatus = "failed"; };
     const makePending = (b)=>{ b.verificationStatus = "pending"; };

     [up[0], past[0], up[1]].forEach(b=>{ if (b) { makePassed(b); changed = true; } });
     if (past[1]) { makeFailed(past[1]); changed = true; }

     // To Verify: ensure at least 3 pending across remaining
     const pool = bookings.filter(b=>b !== up[0] && b !== past[0] && b !== up[1] && b !== past[1]);
     let pendingCount = bookings.filter(b=>b.verificationStatus==="pending").length;
     for (const b of pool){
       if (pendingCount >= 5) break;
       makePending(b); pendingCount++; changed = true;
     }

     if (changed) saveBookings(bookings);

     // Add more issues if fewer than 4
     const curIssues = readIssues();
     if (curIssues.length < 4){
       const targets = [bookings[0], bookings[1], bookings[2]].filter(Boolean);
       while (curIssues.length < 4 && targets.length){
         const t = targets.shift();
         curIssues.push({
           id: cryptoRandom(),
           bookingId: t.id,
           bookingCode: t.bookingCode,
           ts: Date.now() - (curIssues.length+1)*30*60*1000,
           status: curIssues.length % 2 ? "open" : "review",
           reason: curIssues.length % 2 ? "Gate left open after checkout." : "Oil spill reported."
         });
       }
       saveIssues(curIssues);
     }
   })();
   
   /* Tabs wiring — reuse global tab handler but include our local ones too */
   document.querySelectorAll("#security .tab")?.forEach(btn=>{
     btn.addEventListener("click", ()=>{
       document.querySelectorAll("#security .tab").forEach(t=>t.classList.remove("active"));
       btn.classList.add("active");
       const tab = btn.dataset.tab;
       document.querySelectorAll("#security .tabpanel").forEach(p=>p.classList.add("hidden"));
       document.getElementById(`tab-${tab}`).classList.remove("hidden");
     });
   });
   
   /* Render Security panes */
   const verifyList    = document.getElementById("verifyList");
   const verifyEmpty   = document.getElementById("verifyEmpty");
   const verifiedList  = document.getElementById("verifiedList");
   const verifiedEmpty = document.getElementById("verifiedEmpty");
   const issuesList    = document.getElementById("issuesList");
   const issuesEmpty   = document.getElementById("issuesEmpty");
   
   function renderSecurity(){
     const bookings = readBookings();
     const toVerify = bookings.filter(b => b.status==="past" || b.status==="upcoming")
                              .filter(b => b.verificationStatus==="pending");
     const verified = bookings.filter(b => b.verificationStatus==="passed" || b.verificationStatus==="failed");
     const issues   = readIssues();
   
     verifyList.innerHTML   = toVerify.map(renderSVCard).join("");
     verifiedList.innerHTML = verified.map(renderSVCard).join("");
     issuesList.innerHTML   = issues.map(renderIssueCard).join("");
   
     verifyEmpty.style.display   = toVerify.length ? "none":"block";
     verifiedEmpty.style.display = verified.length ? "none":"block";
     issuesEmpty.style.display   = issues.length ? "none":"block";
   
     attachSVHandlers();
   }
   function renderSVCard(b){
     const payBadge = b.paymentStatus==="paid"
       ? `<span class="badge small pill-success">Paid</span>`
       : `<span class="badge small pill-proc">Payment Pending</span>`;
     const verBadge = b.verificationStatus==="passed"
       ? `<span class="badge small pill-success">Verified</span>`
       : (b.verificationStatus==="failed" ? `<span class="badge small pill-fail">Failed</span>` : `<span class="badge small">Pending</span>`);
   
     const photoCount = (b.exitPhotos||[]).length;
     const photosNote = photoCount ? `${photoCount} exit photo(s)` : "No exit photos yet";
   
     return `
       <div class="booking-card" data-id="${b.id}">
         <div class="booking-head">
           <strong>${b.listingName}</strong>
           <span>${b.bookingCode}</span>
         </div>
         <div class="booking-meta">
           <span>Guest: <b>${b.guestName}</b></span>
           <span>Vehicle: ${b.vehicle.type} • ${b.vehicle.plate || "—"} ${b.vehicle.model? "• "+b.vehicle.model : ""}</span>
           <span>End: ${fmtDate(b.endTime)}</span>
           <span>${photosNote}</span>
           ${payBadge} ${verBadge}
         </div>
         <div class="btn-row">
           <button class="btn js-request-vehicle">Request Vehicle Details</button>
           <button class="btn primary js-review">Review & Verify</button>
           <button class="btn js-report">Report Issue</button>
         </div>
       </div>
     `;
   }
   
   function renderIssueCard(issue){
     return `
       <div class="booking-card">
         <div class="booking-head">
           <strong>Dispute: ${issue.bookingCode}</strong>
           <span>${fmtDT(issue.ts)}</span>
         </div>
         <div class="kv-col">
           <div class="kv-line"><span>Status: ${issue.status}</span></div>
           <div class="kv-line"><span>Reason: ${issue.reason || "—"}</span></div>
         </div>
         ${issue.photos && issue.photos.length ? `
           <div class="photo-grid mt">
             ${issue.photos.map(p=>`<img src="${p}" alt="proof" />`).join("")}
           </div>` : ``}
       </div>
     `;
   }
   
   function attachSVHandlers(){
     document.querySelectorAll(".js-request-vehicle").forEach(btn=>{
       btn.addEventListener("click", ()=> openVehicleRequest(btn));
     });
     document.querySelectorAll(".js-review").forEach(btn=>{
       btn.addEventListener("click", ()=> openReview(btn));
     });
     document.querySelectorAll(".js-report").forEach(btn=>{
       btn.addEventListener("click", ()=> openReport(btn));
     });
   }
   
   /* === Vehicle details request === */
   const svModal = document.getElementById("svModal");
   const svTitle = document.getElementById("svTitle");
   const svBody  = document.getElementById("svBody");
   const svActions = document.getElementById("svActions");
   
   function openVehicleRequest(btn){
     const card = btn.closest(".booking-card"); const id = card.dataset.id;
     const b = readBookings().find(x=>x.id===id); if (!b) return;
   
     svTitle.textContent = "Request Vehicle Details";
     svBody.innerHTML = `
       <p>Send a request to the guest to complete or correct vehicle details for:</p>
       <div class="kv-line"><span><b>${b.guestName}</b></span><span>${b.bookingCode}</span></div>
       <div class="kv-col mt">
         <label class="label">Current Plate</label>
         <input type="text" id="v_plate" value="${b.vehicle.plate || ""}" placeholder="TN-00-XX-0000" />
         <label class="label">Current Model</label>
         <input type="text" id="v_model" value="${b.vehicle.model || ""}" placeholder="e.g., Swift VXi" />
       </div>
     `;
     svActions.innerHTML = `
       <button class="btn" onclick="closeSV()">Cancel</button>
       <button class="btn primary" id="sendVehicleReq">Send Request</button>
     `;
     svModal.style.display = "flex";
   
     document.getElementById("sendVehicleReq").addEventListener("click", ()=>{
       // (MVP) just update locally and notify
       const list = readBookings();
       const i = list.findIndex(x=>x.id===id);
       list[i].vehicle.plate = document.getElementById("v_plate").value.trim();
       list[i].vehicle.model = document.getElementById("v_model").value.trim();
       saveBookings(list);
   
       addNotif({
         type:"booking_update",
         title:"Vehicle details requested",
         message:`Request sent for ${b.bookingCode}.`,
         meta:{ bookingId:b.id }
       });
       closeSV();
       renderSecurity();
     });
   }
   
   /* === Review & Verify (exit photo check) === */
   function openReview(btn){
     const card = btn.closest(".booking-card"); const id = card.dataset.id;
     const b = readBookings().find(x=>x.id===id); if (!b) return;
   
     svTitle.textContent = "Review Checkout";
     svBody.innerHTML = `
       <div class="kv-col">
         <div class="kv-line">
           <span>Guest: ${b.guestName}</span>
           <span>Booking: ${b.bookingCode}</span>
         </div>
         <div class="kv-line">
           <span>Vehicle: ${b.vehicle.type}</span>
           <span>${b.vehicle.plate || "—"}</span>
           <span>${b.vehicle.model || ""}</span>
         </div>
       </div>
   
       <h4 class="mt">Exit Photos (uploaded by guest)</h4>
       ${b.exitPhotos && b.exitPhotos.length ? `
         <div class="photo-grid">
           ${b.exitPhotos.map(p=>`<img src="${p}" alt="exit photo" onclick="zoomImg('${p}')" />`).join("")}
         </div>
       ` : `<div class="muted">No exit photos uploaded yet.</div>`}
   
       <h4 class="mt">Host Notes (optional)</h4>
       <textarea id="verNotes" rows="3" placeholder="Add notes if needed..."></textarea>
     `;
     svActions.innerHTML = `
       <button class="btn" onclick="closeSV()">Close</button>
       <button class="btn" id="markFail">Fail</button>
       <button class="btn primary" id="markPass">Verify</button>
     `;
     svModal.style.display = "flex";
   
     document.getElementById("markPass").addEventListener("click", ()=>{
       updateVerification(id, "passed");
     });
     document.getElementById("markFail").addEventListener("click", ()=>{
       updateVerification(id, "failed");
     });
   }
   function updateVerification(id, status){
     const list = readBookings();
     const i = list.findIndex(x=>x.id===id);
     if (i<0) return;
     list[i].verificationStatus = status;
     saveBookings(list);
   
     addNotif({
       type:"booking_update",
       title: status==="passed" ? "Checkout verified" : "Checkout failed",
       message:`Verification ${status} for ${list[i].bookingCode}.`,
       meta:{ bookingId: list[i].id }
     });
   
     closeSV();
     renderSecurity();
   }
   
   /* simple zoom viewer */
   function zoomImg(src){
     const w = window.open("", "_blank");
     w.document.write(`<img src="${src}" style="width:100%;height:auto;"/>`);
   }
   
   /* === Report Issue (dispute with proof) === */
   function openReport(btn){
     const card = btn.closest(".booking-card"); const id = card.dataset.id;
     const b = readBookings().find(x=>x.id===id); if (!b) return;
   
     svTitle.textContent = "Report an Issue";
     svBody.innerHTML = `
       <p>Attach proof photos and describe the issue for <b>${b.bookingCode}</b>.</p>
       <label class="label">Reason / Description</label>
       <textarea id="issueReason" rows="3" placeholder="Describe damage, obstruction, rule violation, etc."></textarea>
   
       <label class="label mt">Proof Photos (up to 6)</label>
       <input type="file" id="issuePhotos" multiple accept="image/*" class="input-file" />
       <div id="issuePreview" class="photo-grid mt"></div>
     `;
     svActions.innerHTML = `
       <button class="btn" onclick="closeSV()">Cancel</button>
       <button class="btn primary" id="submitIssue">Submit Issue</button>
     `;
     svModal.style.display = "flex";
   
     const issuePhotos = document.getElementById("issuePhotos");
     const issuePreview = document.getElementById("issuePreview");
     issuePhotos.addEventListener("change", ()=>{
       issuePreview.innerHTML = "";
       Array.from(issuePhotos.files||[]).slice(0,6).forEach(f=>{
         const url = URL.createObjectURL(f);
         const img = document.createElement("img");
         img.src = url; issuePreview.appendChild(img);
       });
     });
   
     document.getElementById("submitIssue").addEventListener("click", async ()=>{
       const reason = (document.getElementById("issueReason").value || "").trim();
       const files = Array.from(document.getElementById("issuePhotos").files || []).slice(0,6);
       const photos = await filesToDataURLs(files);
   
       const issues = readIssues();
       issues.unshift({
         id: cryptoRandom(),
         bookingId: b.id,
         bookingCode: b.bookingCode,
         ts: Date.now(),
         status: "open",
         reason,
         photos
       });
       saveIssues(issues);
   
       addNotif({
         type:"booking_update",
         title:"Issue reported",
         message:`Dispute opened for ${b.bookingCode}.`,
         meta:{ bookingId:b.id }
       });
   
       closeSV();
       renderSecurity();
     });
   }
   
   function closeSV(){ svModal.style.display="none"; }
   
   /* Render initial */
   if (document.getElementById("security")) renderSecurity();
   
   /* TIP: when a booking is "Completed" in your Bookings panel,
      you can simulate guest exit photos by pushing dataURLs into b.exitPhotos
      and set b.verificationStatus = "pending", then call renderSecurity().
      Example:
   
      const list = readBookings();
      list[0].exitPhotos = [ "data:image/png;base64,...." ];
      list[0].verificationStatus = "pending";
      saveBookings(list);
      renderSecurity();
   */
         
/* ===== Auth: Login, Logout, and Guards (MVP) ===== */
(function initAuth(){
  const loginForm = document.getElementById("loginForm");
  if (loginForm){
    loginForm.addEventListener("submit", (e)=>{
      e.preventDefault();
      const email = (document.getElementById("email")?.value || "").trim();
      const password = (document.getElementById("password")?.value || "");
      if (!email || !password){ alert("Enter email and password"); return; }
      // Minimal local/session auth. In real app, validate via backend.
      const u = JSON.parse(localStorage.getItem("pe_host_user") || "null");
      if (!u){
        // If user never signed up locally, create a lightweight profile
        const nameGuess = email.split("@")[0].replace(/\W+/g, " ").trim() || "Host";
        localStorage.setItem("pe_host_user", JSON.stringify({ name: nameGuess, phone: "", email, createdAt: Date.now() }));
      }
      localStorage.setItem("pe_host_session", JSON.stringify({ loggedIn:true, ts: Date.now() }));
      location.href = "dashboard.html";
    });
  }

  // Guard dashboard access
  const onDashboard = document.getElementById("welcomeBanner");
  if (onDashboard){
    const sess = JSON.parse(localStorage.getItem("pe_host_session") || "null");
    if (!sess || !sess.loggedIn){
      // not logged in → back to login
      location.href = "index.html";
    }
  }
})();

// Override logout to clear session
function logout(){
  localStorage.removeItem("pe_host_session");
  alert("Logged out.");
  location.href = "index.html";
}
         