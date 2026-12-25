const categories = [
  "Power transformers",
  "Circuit breakers",
  "Bushings",
  "Current transformers",
  "Tap changers",
  "Insulation materials"
];

const suppliers = [
  { name:"Atlas Grid Systems", category:"Power transformers", lead:38, reliability:94 },
  { name:"Nile Components", category:"Circuit breakers", lead:24, reliability:91 },
  { name:"Cedar Electric", category:"Bushings", lead:18, reliability:96 },
  { name:"Vector Instruments", category:"Current transformers", lead:21, reliability:89 },
  { name:"Delta Switchworks", category:"Tap changers", lead:31, reliability:93 },
  { name:"Shield Insulation Co.", category:"Insulation materials", lead:15, reliability:97 },
  { name:"Northstar Energies", category:"Power transformers", lead:44, reliability:87 },
  { name:"Meridian Breakers", category:"Circuit breakers", lead:28, reliability:90 },
  { name:"Precision Bushings", category:"Bushings", lead:22, reliability:92 }
];

const seedOrders = [
  { id:"PO-1048", project:"TX-204", category:"Power transformers", supplier:"Atlas Grid Systems", quantity:2, lead:41, risk:"High", status:"In production", requiredDate:"2027-02-18", notes:"Factory approved specification" },
  { id:"PO-1047", project:"TX-198", category:"Bushings", supplier:"Cedar Electric", quantity:18, lead:19, risk:"Low", status:"Shipped", requiredDate:"2027-01-22", notes:"Expedited packaging" },
  { id:"PO-1046", project:"TX-203", category:"Circuit breakers", supplier:"Nile Components", quantity:6, lead:27, risk:"Medium", status:"Confirmed", requiredDate:"2027-02-05", notes:"Type-test certificates required" },
  { id:"PO-1045", project:"TX-195", category:"Insulation materials", supplier:"Shield Insulation Co.", quantity:40, lead:16, risk:"Low", status:"Delivered", requiredDate:"2026-12-20", notes:"Lot traceability" }
];

let orders = JSON.parse(localStorage.getItem("procurevision-orders") || "null") || seedOrders;

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[c]));
const riskClass = (risk) => `risk-${risk.toLowerCase()}`;

function save() { localStorage.setItem("procurevision-orders", JSON.stringify(orders)); }

function populateFilters() {
  $("#category-select").innerHTML = categories.map(c => `<option>${c}</option>`).join("");
  $("#category-filter").insertAdjacentHTML("beforeend", categories.map(c => `<option>${c}</option>`).join(""));
  updateSuppliers();
}

function updateSuppliers() {
  const category = $("#category-select").value;
  $("#supplier-select").innerHTML = suppliers
    .filter(s => s.category === category)
    .map(s => `<option>${s.name}</option>`).join("");
  updatePrediction();
}

function updatePrediction() {
  const supplier = suppliers.find(s => s.name === $("#supplier-select").value);
  if (!supplier) return;
  const risk = supplier.reliability >= 94 ? "Low" : supplier.reliability >= 90 ? "Medium" : "High";
  $("#prediction").innerHTML = `<strong>Estimated lead time: ${supplier.lead} days</strong><br><span class="muted">Delivery risk: ${risk} · Supplier on-time record: ${supplier.reliability}%</span>`;
}

function render() {
  const high = orders.filter(o => o.risk === "High").length;
  const average = Math.round(orders.reduce((sum,o) => sum + o.lead,0) / Math.max(1,orders.length));
  $("#metrics").innerHTML = `
    <div class="metric"><span>Active orders</span><strong>${orders.filter(o=>o.status !== "Delivered").length}</strong></div>
    <div class="metric"><span>Average lead time</span><strong>${average} days</strong></div>
    <div class="metric"><span>High-risk orders</span><strong>${high}</strong></div>
    <div class="metric"><span>Delivered</span><strong>${orders.filter(o=>o.status === "Delivered").length}</strong></div>`;

  const rows = orders.slice().reverse().map(orderRow).join("");
  $("#recent-orders").innerHTML = rows;
  $("#orders-table").innerHTML = rows.replaceAll("<td></td>", "") || `<tr><td colspan="8" class="muted">No orders found</td></tr>`;
  $("#risk-watch").innerHTML = orders.filter(o => o.risk !== "Low").slice(0,4).map(o =>
    `<div class="risk-item"><strong>${esc(o.id)} · ${esc(o.project)}</strong><span>${esc(o.category)} · ${esc(o.risk)} risk · ${o.lead} days</span></div>`
  ).join("") || `<span class="muted">No orders need attention.</span>`;
  renderSuppliers();
}

function orderRow(o) {
  return `<tr><td><button class="link-btn" data-detail="${esc(o.id)}">${esc(o.id)}</button></td><td>${esc(o.category)}</td><td>${esc(o.supplier)}</td><td>${o.lead} days</td><td><span class="pill ${riskClass(o.risk)}">${esc(o.risk)}</span></td><td class="status">${esc(o.status)}</td></tr>`;
}

function renderSuppliers() {
  const selected = $("#category-filter").value;
  const list = suppliers.filter(s => selected === "All" || s.category === selected);
  $("#supplier-grid").innerHTML = list.map(s => `
    <div class="supplier">
      <h3>${esc(s.name)}</h3><div class="category">${esc(s.category)}</div>
      <div class="supplier-stats"><div><strong>${s.lead}d</strong><span>Avg. lead</span></div><div><strong>${s.reliability}%</strong><span>On time</span></div></div>
    </div>`).join("");
}

function openOrderDetail(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;
  const qrData = encodeURIComponent(`${location.origin}${location.pathname}#order=${o.id}`);
  $("#order-detail").innerHTML = `
    <div class="detail-top"><div><p class="eyebrow">Order traceability</p><h2>${esc(o.id)} · ${esc(o.project)}</h2></div><button class="icon-btn" id="close-detail">×</button></div>
    <div class="qr-row">
      <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${qrData}" alt="QR code for ${esc(o.id)}">
      <div><strong>${esc(o.category)}</strong><p class="muted">${esc(o.supplier)} · Quantity ${o.quantity}</p><p>Required at factory: ${esc(o.requiredDate)}</p><p>${esc(o.notes || "No notes")}</p></div>
    </div>
    <h3>Milestones</h3><div class="milestones">
      ${["Purchase request","Supplier confirmed","In production","Shipped","Delivered"].map((m,i) => `<div class="milestone"><span>${m}</span><strong>${i < ["Confirmed","In production","Shipped","Delivered"].indexOf(o.status)+1 ? "Complete" : "Pending"}</strong></div>`).join("")}
    </div>`;
  $("#detail-dialog").showModal();
  $("#close-detail").onclick = () => $("#detail-dialog").close();
}

document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".nav-link").forEach(b => b.classList.remove("active"));
  button.classList.add("active");
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  $(`#${button.dataset.view}-view`).classList.add("active");
  $("#page-title").textContent = button.textContent;
}));

$("#new-order-btn").onclick = () => {
  const date = new Date(Date.now()+1000*60*60*24*45).toISOString().slice(0,10);
  $("#order-form").elements.requiredDate.value = date;
  $("#order-dialog").showModal();
};
$("#close-dialog").onclick = $("#cancel-dialog").onclick = () => $("#order-dialog").close();
$("#category-select").onchange = updateSuppliers;
$("#supplier-select").onchange = updatePrediction;
$("#category-filter").onchange = renderSuppliers;
$("#order-search").oninput = (e) => {
  const term = e.target.value.toLowerCase();
  $("#orders-table").innerHTML = orders.filter(o => Object.values(o).join(" ").toLowerCase().includes(term)).reverse().map(orderRow).join("");
};

$("#order-form").addEventListener("submit", (e) => {
  e.preventEvent?.();
  e.preventDefault();
  const data = new FormData(e.target);
  const supplier = suppliers.find(s => s.name === data.get("supplier"));
  const risk = supplier.reliability >= 94 ? "Low" : supplier.reliability >= 90 ? "Medium" : "High";
  const next = Math.max(...orders.map(o => Number(o.id.split("-")[1]))) + 1;
  orders.push({
    id:`PO-${next}`, project:data.get("project"), category:data.get("category"), supplier:data.get("supplier"),
    quantity:Number(data.get("quantity")), lead:supplier.lead, risk, status:"Confirmed",
    requiredDate:data.get("requiredDate"), notes:data.get("notes")
  });
  save(); render(); $("#order-dialog").close(); e.target.reset();
});

document.addEventListener("click", (e) => {
  if (e.target.dataset.detail) openOrderDetail(e.target.dataset.detail);
});

populateFilters();
render();
