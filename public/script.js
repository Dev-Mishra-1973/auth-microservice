// ─────────────────────────────────────────
// API Base URL
// ─────────────────────────────────────────
const API_URL = window.location.origin;

// ─────────────────────────────────────────
// Elements
// ─────────────────────────────────────────
const loginForm = document.getElementById("loginForm");
const loginCard = document.getElementById("loginCard");
const dashboardCard = document.getElementById("dashboardCard");
const errorMsg = document.getElementById("errorMsg");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");

// ─────────────────────────────────────────
// Check if already logged in
// ─────────────────────────────────────────
const savedToken = localStorage.getItem("token");
const savedUser = localStorage.getItem("user");

if (savedToken && savedUser) {
  showDashboard(JSON.parse(savedUser), savedToken);
}

// ─────────────────────────────────────────
// Demo User Quick Fill
// ─────────────────────────────────────────
document.querySelectorAll(".user-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.getElementById("email").value = chip.dataset.email;
    document.getElementById("password").value = chip.dataset.pass;
  });
});

// ─────────────────────────────────────────
// Login Handler
// ─────────────────────────────────────────
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  loginBtn.disabled = true;
  loginBtn.textContent = "Signing in...";
  errorMsg.classList.remove("show");

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (data.success) {
      // Save to localStorage
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // Show dashboard
      showDashboard(data.user, data.token);
    } else {
      errorMsg.textContent = data.message || "Login failed";
      errorMsg.classList.add("show");
    }
  } catch (error) {
    errorMsg.textContent = "Network error. Please try again.";
    errorMsg.classList.add("show");
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Sign In";
  }
});

// ─────────────────────────────────────────
// Show Dashboard
// ─────────────────────────────────────────
function showDashboard(user, token) {
  loginCard.classList.add("hidden");
  dashboardCard.classList.remove("hidden");

  // User info
  document.getElementById("userEmail").textContent = user.email;
  document.getElementById("userId").textContent = `User ID: ${user.id}`;
  document.getElementById("userAvatar").textContent = user.email
    .charAt(0)
    .toUpperCase();

  // Privileges
  const privilegesList = document.getElementById("privilegesList");
  privilegesList.innerHTML = "";
  user.privileges.forEach((priv) => {
    const tag = document.createElement("span");
    tag.className = `privilege-tag privilege-${priv}`;
    tag.textContent = priv;
    privilegesList.appendChild(tag);
  });

  // Token
  document.getElementById("tokenBox").textContent = token;
}

// ─────────────────────────────────────────
// Test Protected Routes
// ─────────────────────────────────────────
document.querySelectorAll(".test-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const route = btn.dataset.route;
    const token = localStorage.getItem("token");
    const responseBox = document.getElementById("responseBox");

    responseBox.textContent = "Loading...";

    try {
      const response = await fetch(`${API_URL}${route}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      responseBox.textContent = JSON.stringify(data, null, 2);

      // Color based on response
      if (data.success) {
        responseBox.style.color = "#4caf50";
      } else {
        responseBox.style.color = "#f44336";
      }
    } catch (error) {
      responseBox.textContent = "Error: " + error.message;
      responseBox.style.color = "#f44336";
    }
  });
});

// ─────────────────────────────────────────
// Logout Handler
// ─────────────────────────────────────────
logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  location.reload();
});