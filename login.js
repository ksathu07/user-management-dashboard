const API_BASE = "http://localhost:4000";

const form = document.getElementById("login-form");
const errorBox = document.getElementById("error-box");

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.classList.add("hidden");

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email || !password) {
    showError("Please enter both email and password.");
    return;
  }

  try {
    console.log("Calling:", `${API_BASE}/api/auth/login`);   // make sure this is plain string

    const response = await fetch(`http://localhost:4000/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();


    if (!response.ok) {
      showError(data.message || "Login failed. Please try again.");
      return;
    }

    localStorage.setItem("authToken", data.token);
    localStorage.setItem("userEmail", email);
    window.location.href = "users.html";
  } catch (err) {
    console.error(err);
    showError("Unable to reach server. Check if API is running.");
  }
});