const API_BASE = "http://localhost:4000";

// helper for password reset
async function resetPassword(userId, newTempPassword) {
  if (!userId) {
    alert("Please enter a user ID.");
    return;
  }
  if (!newTempPassword) {
    alert("Please enter a temp password first.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/api/users/${userId}/password`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`          // <-- add this line
      },
      body: JSON.stringify({ tempPassword: newTempPassword })
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to reset password.");
      return;
    }

    alert(data.message || "Password reset done");
  } catch (err) {
    alert("Server error while resetting password.");
  }
}

// redirect to login if no token
const token = localStorage.getItem("authToken");
if (!token) {
  window.location.href = "login.html";
}

const userEmailSpan = document.getElementById("user-email");
const statusBox = document.getElementById("status");
const tbody = document.querySelector("#users-table tbody");
const logoutBtn = document.getElementById("logout-btn");

const createBtn = document.getElementById("create-btn");
const nameInput = document.getElementById("new-name");
const emailInput = document.getElementById("new-email");
const roleInput = document.getElementById("new-role");
const pwdInput = document.getElementById("new-password");

const resetUserIdInput = document.getElementById("reset-user-id");
const resetTempPwdInput = document.getElementById("reset-temp-password");
const resetBtn = document.getElementById("reset-btn");

// show logged-in email
userEmailSpan.textContent = localStorage.getItem("userEmail") || "";

// logout
logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userEmail");
  window.location.href = "login.html";
});

// load users
async function loadUsers() {
  statusBox.textContent = "Loading users...";
  try {
    const res = await fetch(`${API_BASE}/api/users`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!res.ok) {
      statusBox.textContent = "Failed to load users. Please login again.";
      if (res.status === 401 || res.status === 403) {
        setTimeout(() => {
          localStorage.clear();
          window.location.href = "login.html";
        }, 1500);
      }
      return;
    }

    const users = await res.json();
    statusBox.textContent = `Showing ${users.length} user(s).`;

    tbody.innerHTML = "";
    users.forEach((u) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${u.id}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td>${u.role}</td>
        <td>${new Date(u.created_at).toLocaleString()}</td>
        <td><button data-id="${u.id}" class="danger-btn">Delete</button></td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    statusBox.textContent = "Server unreachable. Is the API running?";
  }
}

// create user
createBtn.addEventListener("click", async () => {
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const role = roleInput.value.trim();
  const password = pwdInput.value;

  if (!name || !email || !role || !password) {
    statusBox.textContent = "Please fill all fields to create a user.";
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ name, email, role, password })
    });

    const data = await res.json();

    if (!res.ok) {
      statusBox.textContent = data.message || "Failed to create user.";
      return;
    }

    statusBox.textContent = "User created successfully.";
    nameInput.value = "";
    emailInput.value = "";
    roleInput.value = "";
    pwdInput.value = "";

    await loadUsers();
  } catch (err) {
    statusBox.textContent = "Server error while creating user.";
  }
});

// delete user (event delegation)
tbody.addEventListener("click", async (e) => {
  if (!e.target.matches(".danger-btn")) return;

  const id = e.target.getAttribute("data-id");
  if (!confirm(`Delete user #${id}?`)) return;

  try {
    const res = await fetch(`${API_BASE}/api/users/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await res.json();

    if (!res.ok) {
      statusBox.textContent = data.message || "Failed to delete user.";
      return;
    }

    statusBox.textContent = "User deleted.";
    await loadUsers();
  } catch (err) {
    statusBox.textContent = "Server error while deleting user.";
  }
});

// reset password button
resetBtn.addEventListener("click", () => {
  const id = resetUserIdInput.value.trim();
  const temp = resetTempPwdInput.value.trim();
  resetPassword(id, temp);
});

// initial load
loadUsers();