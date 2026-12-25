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

const statusStages = ["Purchase request","Confirmed","In production","Shipped","Delivered"];
const orderStatuses = ["Purchase request","Confirmed","In production","Shipped","Delivered"];

let orders = loadOrders();

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[c]));
const riskClass = (risk) => `risk-${String(risk).toLowerCase()}`;

function loadOrders() {
  try {
    const stored = JSON.parse(localStorage.getItem("procurevision-orders"));
    return Array.isArray(stored) ? stored : JSON.parse(JSON.stringify(seedOrders));
  } catch {
    return JSON.parse(JSON.stringify(seedOrders));
  }
}

function save() {
  localStorage.setItem("procurevision-orders", JSON.stringify(orders));
}

function populateFilters() {
  $("#category-select").innerHTML = categories.map(c => `<option>${esc(c)}</option>`).join("");
  $("#category-filter").innerHTML = `<option value="All">All categories</option>` + categories.map(c => `<option>${esc(c)}</option>`).join("");
  updateSuppliers();
}

function updateSuppliers() {
  const category = $("#category-select").value;
  const available = suppliers.filter(s => s.category === category);
  $("#supplier-select").innerHTML = available.map(s => `<option>${esc(s.name)}</option>`).join("");
  updatePrediction();
}

function supplierRisk(supplier) {
  return supplier.reliability >= 94 ? "Low" : supplier.reliability >= 90 ? "Medium" : "High";
}

function updatePrediction() {
  const supplier = suppliers.find(s => s.name === $("#supplier-select").value);
  if (!supplier) {
    $("#prediction").innerHTML = "<span class=\"muted\">Select a supplier to calculate an estimate.</span>";
    return;
  }
  const risk = supplierRisk(supplier);
  $("#prediction").innerHTML = `<strong>Estimated lead time: ${supplier.lead} days</strong><br><span class="muted">Delivery risk: ${risk} · Supplier on-time record: ${supplier.reliability}%</span>`;
}

function orderRow(o) {
  return `<tr><td><button class="link-btn" data-detail="${esc(o.id)}">${esc(o.id)}</button></td><td>${esc(o.category)}</td><td>${esc(o.supplier)}</td><td>${Number(o.lead)} days</td><td><span class="pill ${riskClass(o.risk)}">${esc(o.risk)}</span></td><td class="status">${esc(o.status)}</td></tr>`;
}

function renderOrdersTable(term = "") {
  const needle = term.trim().toLowerCase();
  const filtered = orders.filter(o => Object.values(o).join(" ").toLowerCase().includes(needle)).slice().reverse();
  $("#orders-table").innerHTML = filtered.length
    ? filtered.map(orderRow).join("")
    : `<tr><td colspan="6" class="muted">No orders found</td></tr>`;
}

function renderSuppliers() {
  const selected = $("#category-filter").value;
  const list = suppliers.filter(s => selected === "All" || s.category === selected);
  $("#supplier-grid").innerHTML = list.length ? list.map(s => `
    <div class="supplier">
      <h3>${esc(s.name)}</h3><div class="category">${esc(s.category)}</div>
      <div class="supplier-stats"><div><strong>${s.lead}d</strong><span>Average lead</span></div><div><strong>${s.reliability}%</strong><span>On time</span></div></div>
    </div>`).join("") : `<p class="muted">No suppliers found.</p>`;
}

function render() {
  const high = orders.filter(o => o.risk === "High").length;
  const average = orders.length ? Math.round(orders.reduce((sum,o) => sum + Number(o.lead),0) / orders.length) : 0;
  $("#metrics").innerHTML = `
    <div class="metric"><span>Active orders</span><strong>${orders.filter(o=>o.status !== "Delivered").length}</strong></div>
    <div class="metric"><span>Average lead time</span><strong>${average} days</strong></div>
    <div class="metric"><span>High-risk orders</span><strong>${high}</strong></div>
    <div class="metric"><span>Delivered</span><strong>${orders.filter(o=>o.status === "Delivered").length}</strong></div>`;
  $("#recent-orders").innerHTML = orders.slice().reverse().slice(0,6).map(orderRow).join("");
  $("#risk-watch").innerHTML = orders.filter(o => o.risk !== "Low").slice(0,4).map(o =>
    `<button class="risk-item risk-watch-button" data-detail="${esc(o.id)}"><strong>${esc(o.id)} · ${esc(o.project)}</strong><span>${esc(o.category)} · ${esc(o.risk)} risk · ${o.lead} days</span></button>`
  ).join("") || `<span class="muted">No orders need attention.</span>`;
  renderOrdersTable($("#order-search").value);
  renderSuppliers();
}

function qrUrl(identifier) {
  const target = `${location.origin}${location.pathname}#order=${encodeURIComponent(identifier)}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(target)}`;
}

function openOrderDetail(id) {
  const order = orders.find(x => x.id === id);
  if (!order) return;
  const stageIndex = orderStatuses.indexOf(order.status);
  $("#order-detail").innerHTML = `
    <div class="detail-top">
      <div><p class="eyebrow">Order traceability</p><h2>${esc(order.id)} · ${esc(order.project)}</h2></div>
      <button type="button" class="icon-btn" id="close-detail" aria-label="Close">×</button>
    </div>
    <div class="qr-row">
      <img src="${qrUrl(order.id)}" alt="QR code for ${esc(order.id)}" referrerpolicy="no-referrer">
      <div>
        <strong>${esc(order.category)}</strong>
        <p class="muted">${esc(order.supplier)} · Quantity ${esc(order.quantity)}</p>
        <p>Required at factory: ${esc(order.requiredDate)}</p>
        <p>${esc(order.notes || "No notes")}</p>
        <button type="button" class="secondary" id="copy-order">Copy order identifier</button>
      </div>
    </div>
    <h3>Milestones</h3>
    <div class="milestones">
      ${statusStages.map((stage,i) => `
        <div class="milestone ${i <= stageIndex ? "complete" : ""}">
          <span>${stage}</span><strong>${i <= stageIndex ? "Complete" : "Pending"}</strong>
        </div>`).join("")}
    </div>
    <label class="status-update">Update order status
      <select id="status-select">${orderStatuses.map(status => `<option ${status === order.status ? "selected" : ""}>${status}</option>`).join("")}</select>
    </label>
    <div class="dialog-actions">
      <button type="button" class="secondary" id="delete-order">Delete order</button>
      <button type="button" class="primary" id="save-status">Save status</button>
    </div>`;
  if (!$("#detail-dialog").open) $("#detail-dialog").showModal();
  $("#close-detail").onclick = () => $("#detail-dialog").close();
  $("#copy-order").onclick = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      showToast(`${order.id} copied`);
    } catch {
      showToast(order.id);
    }
  };
  $("#save-status").onclick = () => {
    order.status = $("#status-select").value;
    save();
    render();
    openOrderDetail(order.id);
    showToast("Order status updated");
  };
  $("#delete-order").onclick = () => {
    if (!confirm(`Delete ${order.id}?`)) return;
    orders = orders.filter(o => o.id !== order.id);
    save();
    render();
    $("#detail-dialog").close();
    showToast("Order deleted");
  };
}

function showToast(message) {
  let toast = $("#toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".nav-link").forEach(b => b.classList.remove("active"));
  button.classList.add("active");
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  $(`#${button.dataset.view}-view`).classList.add("active");
  $("#page-title").textContent = button.textContent;
}));

$("#new-order-btn").onclick = () => {
  $("#order-form").elements.requiredDate.value = new Date(Date.now()+1000*60*60*24*45).toISOString().slice(0,10);
  $("#order-dialog").showModal();
};
$("#close-dialog").onclick = () => $("#order-dialog").close();
$("#cancel-dialog").onclick = () => $("#order-dialog").close();
$("#category-select").onchange = updateSuppliers;
$("#supplier-select").onchange = updatePrediction;
$("#category-filter").onchange = renderSuppliers;
$("#order-search").oninput = (e) => renderOrdersTable(e.target.value);

$("#order-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const supplier = suppliers.find(s => s.name === data.get("supplier"));
  if (!supplier) return;
  const numericIds = orders.map(o => Number(String(o.id).match(/\d+$/)?.[0]) || 0);
  const next = Math.max(1048, ...numericIds) + 1;
  const newOrder = {
    id:`PO-${next}`,
    project:String(data.get("project")).trim(),
    category:String(data.get("category")),
    supplier:supplier.name,
    quantity:Number(data.get("quantity")),
    lead:supplier.lead,
    risk:supplierRisk(supplier),
    status:"Purchase request",
    requiredDate:String(data.get("requiredDate")),
    notes:String(data.get("notes")).trim()
  };
  orders.push(newOrder);
  save();
  render();
  e.target.reset();
  $("#order-dialog").close();
  showToast(`${newOrder.id} created`);
});

document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-detail]");
  if (target) openOrderDetail(target.dataset.detail);
});

window.addEventListener("hashchange", () => {
  const match = location.hash.match(/^#order=(.+)$/);
  if (match) openOrderDetail(decodeURIComponent(match[1]));
});

populateFilters();
render();
const initialOrder = location.hash.match(/^#order=(.+)$/);
if (initialOrder) openOrderDetail(decodeURIComponent(initialOrder[1]));
