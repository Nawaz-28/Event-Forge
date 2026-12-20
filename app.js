const eventForm = document.querySelector("#event-form");
const eventsGrid = document.querySelector("#events-grid");
const createMessage = document.querySelector("#create-message");
const modal = document.querySelector("#modal");
const registerForm = document.querySelector("#register-form");
const registerMessage = document.querySelector("#register-message");
const modalTitle = document.querySelector("#modal-title");
const modalInfo = document.querySelector("#modal-info");
const toast = document.querySelector("#toast");

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function dateText(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString([], { dateStyle:"medium", timeStyle:"short" });
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2800);
}
async function loadEvents() {
  eventsGrid.innerHTML = '<div class="loading">Loading events...</div>';
  try {
    const events = await api("/api/events");
    if (!events.length) {
      eventsGrid.innerHTML = '<div class="empty">No events yet — create the first one above ✳</div>';
      return;
    }
    eventsGrid.innerHTML = events.map(event => {
      const percentage = Math.min(100, Math.round(event.registered / event.capacity * 100));
      return `<article class="event-card">
        <span class="event-number">EVENT / ${String(event.id).padStart(3, "0")}</span>
        <h3>${escapeHtml(event.title)}</h3>
        <p class="event-meta">◷ &nbsp;${escapeHtml(dateText(event.event_date))}</p>
        <p class="event-meta">⌖ &nbsp;${escapeHtml(event.location)}</p>
        <p class="event-description">${escapeHtml(event.description)}</p>
        <div class="capacity"><span style="width:${percentage}%"></span></div>
        <p class="capacity-note">${event.registered} registered · ${event.available} spots available</p>
        <div class="card-actions">
          <button class="register-btn" data-register="${event.id}" data-title="${escapeHtml(event.title)}" data-date="${escapeHtml(dateText(event.event_date))}" ${event.available === 0 ? "disabled" : ""}>${event.available === 0 ? "Fully booked" : "Register ↗"}</button>
          <button class="participants-btn" data-participants="${event.id}">Attendees</button>
        </div>
      </article>`;
    }).join("");
  } catch (error) {
    eventsGrid.innerHTML = `<div class="empty">Couldn't load events: ${escapeHtml(error.message)}<br>Check server/API and refresh.</div>`;
  }
}
eventForm.addEventListener("submit", async event => {
  event.preventDefault();
  createMessage.textContent = "Publishing event...";
  const payload = Object.fromEntries(new FormData(eventForm).entries());
  payload.capacity = Number(payload.capacity);
  try {
    await api("/api/events", { method:"POST", body:JSON.stringify(payload) });
    eventForm.reset();
    createMessage.textContent = "Your event is live!";
    await loadEvents();
  } catch (error) {
    createMessage.textContent = error.message;
  }
});
eventsGrid.addEventListener("click", async event => {
  const registerButton = event.target.closest("[data-register]");
  const attendeesButton = event.target.closest("[data-participants]");
  if (registerButton && !registerButton.disabled) {
    registerForm.elements.eventId.value = registerButton.dataset.register;
    modalTitle.textContent = `Register for ${registerButton.dataset.title}`;
    modalInfo.textContent = registerButton.dataset.date;
    registerMessage.textContent = "";
    modal.classList.remove("hidden");
    registerForm.elements.name.focus();
  }
  if (attendeesButton) {
    try {
      const data = await api(`/api/events/${attendeesButton.dataset.participants}/registrations`);
      if (!data.registrations.length) return showToast("No attendees registered yet.");
      const rows = data.registrations.map(r => `#${r.id} — ${r.name} (${r.email})`).join("\\n");
      if (!confirm(`${data.event.title} attendees:\\n\\n${rows}\\n\\nOK to cancel a registration; Cancel to close.`)) return;
      const id = prompt("Registration ID to cancel:");
      if (!id) return;
      const email = prompt("Email used for this registration:");
      if (!email) return;
      await api(`/api/registrations/${encodeURIComponent(id)}`, {
        method:"DELETE", body:JSON.stringify({ email })
      });
      showToast("Registration cancelled successfully.");
      await loadEvents();
    } catch (error) {
      showToast(error.message);
    }
  }
});
registerForm.addEventListener("submit", async event => {
  event.preventDefault();
  registerMessage.textContent = "Confirming your place...";
  const eventId = registerForm.elements.eventId.value;
  const payload = { name:registerForm.elements.name.value, email:registerForm.elements.email.value };
  try {
    const result = await api(`/api/events/${eventId}/register`, { method:"POST", body:JSON.stringify(payload) });
    registerMessage.textContent = `${result.message} Registration ID: #${result.registrationId}`;
    registerForm.reset();
    await loadEvents();
  } catch (error) {
    registerMessage.textContent = error.message;
  }
});
document.querySelector("#close-modal").addEventListener("click", () => modal.classList.add("hidden"));
modal.addEventListener("click", event => { if (event.target === modal) modal.classList.add("hidden"); });
document.querySelector("#refresh-btn").addEventListener("click", loadEvents);
loadEvents();