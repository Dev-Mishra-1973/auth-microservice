const API_URL = window.location.origin;

const loginCard = document.getElementById("loginCard");
const signupCard = document.getElementById("signupCard");
const dashboardCard = document.getElementById("dashboardCard");

// Safe listener helper
function safeAddListener(id, event, handler) {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener(event, handler);
  } else {
    console.warn(`Element #${id} not found`);
  }
}

// ─── Refresh User Data ───
async function refreshUserData() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();

    if (data.success) {
      localStorage.setItem("user", JSON.stringify(data.user));
      return data.user;
    } else {
      localStorage.clear();
      return null;
    }
  } catch (err) {
    console.error("Refresh error:", err);
    return null;
  }
}

// ─── Form Switching ───
safeAddListener("showSignup", "click", (e) => {
  e.preventDefault();
  loginCard.classList.add("hidden");
  signupCard.classList.remove("hidden");
});

safeAddListener("showLogin", "click", (e) => {
  e.preventDefault();
  signupCard.classList.add("hidden");
  loginCard.classList.remove("hidden");
});

// ─── Auto Login ───
(async () => {
  const savedToken = localStorage.getItem("token");
  if (savedToken) {
    const freshUser = await refreshUserData();
    if (freshUser) {
      showDashboard(freshUser, savedToken);
    }
  }
})();

// ─── LOGIN ───
safeAddListener("loginForm", "submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;
  const errorEl = document.getElementById("loginError");
  const btn = document.getElementById("loginBtn");

  btn.disabled = true;
  btn.textContent = "Signing in...";
  errorEl.classList.remove("show");

  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (data.success) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      showDashboard(data.user, data.token);
    } else {
      errorEl.textContent = data.message;
      errorEl.classList.add("show");
    }
  } catch (err) {
    errorEl.textContent = "Network error. Please try again.";
    errorEl.classList.add("show");
  } finally {
    btn.disabled = false;
    btn.textContent = "Sign In";
  }
});

// ─── SIGNUP ───
safeAddListener("signupForm", "submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("signupEmail").value;
  const password = document.getElementById("signupPassword").value;
  const errorEl = document.getElementById("signupError");
  const successEl = document.getElementById("signupSuccess");
  const btn = document.getElementById("signupBtn");

  btn.disabled = true;
  btn.textContent = "Creating...";
  errorEl.classList.remove("show");
  successEl.classList.remove("show");

  try {
    const res = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (data.success) {
      successEl.textContent = data.message + " Please login.";
      successEl.classList.add("show");
      document.getElementById("signupForm").reset();
      setTimeout(() => {
        signupCard.classList.add("hidden");
        loginCard.classList.remove("hidden");
        document.getElementById("loginEmail").value = email;
      }, 2000);
    } else {
      errorEl.textContent = data.message;
      errorEl.classList.add("show");
    }
  } catch (err) {
    errorEl.textContent = "Network error. Please try again.";
    errorEl.classList.add("show");
  } finally {
    btn.disabled = false;
    btn.textContent = "Create Account";
  }
});

// ─── SHOW DASHBOARD ───
function showDashboard(user, token) {
  loginCard.classList.add("hidden");
  signupCard.classList.add("hidden");
  dashboardCard.classList.remove("hidden");

  document.getElementById("userEmail").textContent = user.email;
  document.getElementById("userId").textContent = `User ID: ${user.id}`;
  document.getElementById("userAvatar").textContent = user.email
    .charAt(0)
    .toUpperCase();

  const privList = document.getElementById("privilegesList");
  privList.innerHTML = "";
  user.privileges.forEach((p) => {
    const tag = document.createElement("span");
    tag.className = `privilege-tag privilege-${p}`;
    tag.textContent = p;
    privList.appendChild(tag);
  });

  const adminPanel = document.getElementById("adminPanel");
  const requestSection = document.getElementById("requestSection");

  if (user.privileges.includes("admin")) {
    if (adminPanel) adminPanel.classList.remove("hidden");
    if (requestSection) requestSection.classList.add("hidden");
  } else {
    if (adminPanel) adminPanel.classList.add("hidden");
    if (requestSection) requestSection.classList.remove("hidden");
  }
}

// ─── REFRESH BUTTON ───
safeAddListener("refreshPrivileges", "click", async () => {
  const btn = document.getElementById("refreshPrivileges");
  btn.textContent = "⏳ Refreshing...";
  btn.disabled = true;

  const freshUser = await refreshUserData();
  const token = localStorage.getItem("token");

  if (freshUser) {
    showDashboard(freshUser, token);
    btn.textContent = "✅ Updated!";
  } else {
    btn.textContent = "❌ Failed";
  }

  setTimeout(() => {
    btn.textContent = "🔄 Refresh";
    btn.disabled = false;
  }, 1500);
});

// ─── REQUEST PRIVILEGE ───
safeAddListener("requestBtn", "click", async () => {
  const privilege = document.getElementById("privilegeSelect").value;
  const reason = document.getElementById("requestReason").value;
  const msgEl = document.getElementById("requestMsg");
  const token = localStorage.getItem("token");

  if (!privilege) {
    msgEl.textContent = "Please select a privilege";
    msgEl.className = "request-msg error-msg";
    return;
  }

  try {
    const res = await fetch(`${API_URL}/auth/request-privilege`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ privilege, reason }),
    });
    const data = await res.json();

    msgEl.textContent = data.message;
    msgEl.className = data.success
      ? "request-msg success-msg"
      : "request-msg error-msg";

    if (data.success) {
      document.getElementById("privilegeSelect").value = "";
      document.getElementById("requestReason").value = "";
    }
  } catch (err) {
    msgEl.textContent = "Error submitting request";
    msgEl.className = "request-msg error-msg";
  }
});

// ─── LOAD MY REQUESTS ───
safeAddListener("loadMyRequests", "click", async () => {
  const token = localStorage.getItem("token");
  const listEl = document.getElementById("myRequestsList");
  listEl.innerHTML = "Loading...";

  try {
    const res = await fetch(`${API_URL}/auth/my-requests`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();

    if (data.requests.length === 0) {
      listEl.innerHTML = "<p class='no-requests'>No requests yet</p>";
      return;
    }

    listEl.innerHTML = data.requests
      .map(
        (r) => `
      <div class="request-item">
        <div>
          <strong>${r.requested_privilege}</strong>
          <span class="status status-${r.status}">${r.status}</span>
        </div>
        ${r.reason ? `<p class="reason">${r.reason}</p>` : ""}
        <small>${new Date(r.created_at).toLocaleString()}</small>
      </div>
    `
      )
      .join("");
  } catch (err) {
    listEl.innerHTML = "Error loading requests";
  }
});

// ─── LOAD ALL REQUESTS (ADMIN) ───
safeAddListener("loadAllRequests", "click", async () => {
  const token = localStorage.getItem("token");
  const listEl = document.getElementById("allRequestsList");
  listEl.innerHTML = "Loading...";

  try {
    const res = await fetch(`${API_URL}/auth/all-requests`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();

    if (data.requests.length === 0) {
      listEl.innerHTML = "<p class='no-requests'>No requests</p>";
      return;
    }

    listEl.innerHTML = data.requests
      .map(
        (r) => `
      <div class="request-item">
        <div>
          <strong>${r.user_email}</strong> wants 
          <span class="privilege-tag privilege-${r.requested_privilege}">${r.requested_privilege}</span>
          <span class="status status-${r.status}">${r.status}</span>
        </div>
        ${r.reason ? `<p class="reason">💬 ${r.reason}</p>` : ""}
        <small>${new Date(r.created_at).toLocaleString()}</small>
        ${
          r.status === "pending"
            ? `<div class="action-buttons">
                <button onclick="reviewRequest(${r.id}, 'approve')" class="approve-btn">✅ Approve</button>
                <button onclick="reviewRequest(${r.id}, 'reject')" class="reject-btn">❌ Reject</button>
              </div>`
            : `<small class="reviewed">Reviewed by ${r.reviewed_by || "N/A"}</small>`
        }
      </div>
    `
      )
      .join("");
  } catch (err) {
    listEl.innerHTML = "Error loading requests";
  }
});

// ─── REVIEW REQUEST ───
async function reviewRequest(id, action) {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_URL}/auth/review-request/${id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();

    alert(data.message);
    document.getElementById("loadAllRequests").click();
  } catch (err) {
    alert("Error reviewing request");
  }
}

// ─── TEST PROTECTED ROUTES ───
document.querySelectorAll(".test-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const route = btn.dataset.route;
    const token = localStorage.getItem("token");
    const responseBox = document.getElementById("responseBox");

    responseBox.textContent = "Loading...";

    try {
      const res = await fetch(`${API_URL}${route}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      responseBox.textContent = JSON.stringify(data, null, 2);
      responseBox.style.color = data.success ? "#4caf50" : "#f44336";
    } catch (err) {
      responseBox.textContent = "Error: " + err.message;
      responseBox.style.color = "#f44336";
    }
  });
});

// ─── LOGOUT ───
safeAddListener("logoutBtn", "click", () => {
  localStorage.clear();
  location.reload();
});

// ─── AUTO REFRESH EVERY 30 SECONDS ───
setInterval(async () => {
  const token = localStorage.getItem("token");
  if (token && !dashboardCard.classList.contains("hidden")) {
    const freshUser = await refreshUserData();
    if (freshUser) {
      const currentUser = JSON.parse(localStorage.getItem("user"));
      if (
        JSON.stringify(currentUser.privileges) !==
        JSON.stringify(freshUser.privileges)
      ) {
        showDashboard(freshUser, token);
        showNotification("✨ Your privileges have been updated!");
      }
    }
  }
}, 30000);

// ─── NOTIFICATION ───
function showNotification(message) {
  const notif = document.createElement("div");
  notif.className = "notification";
  notif.textContent = message;
  document.body.appendChild(notif);

  setTimeout(() => notif.classList.add("show"), 100);
  setTimeout(() => {
    notif.classList.remove("show");
    setTimeout(() => notif.remove(), 300);
  }, 3000);
}