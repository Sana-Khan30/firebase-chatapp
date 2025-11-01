import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  push,
  set,
  remove,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-database.js";

/* -------------------------------------------------------
   🔧 Firebase Config
--------------------------------------------------------*/
const firebaseConfig = {
  apiKey: "AIzaSyChmpE3HhV2CvIpgx62cuqvE7Qr2XILVvE",
  authDomain: "real-time-data-app-5fc18.firebaseapp.com",
  projectId: "real-time-data-app-5fc18",
  storageBucket: "real-time-data-app-5fc18.appspot.com",
  messagingSenderId: "369622502085",
  appId: "1:369622502085:web:b9822ebecf0e2dc8983eac",
  measurementId: "G-Q20F0B0PY8",
};

const app = initializeApp(firebaseConfig);
getAnalytics(app);

const auth = getAuth(app);
const db = getDatabase(app);
const provider = new GoogleAuthProvider();

/* -------------------------------------------------------
   🟢 AUTHENTICATION
--------------------------------------------------------*/

// Sign Up
document.getElementById("signup")?.addEventListener("click", () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  if (!email || !password) return alert("Please fill in all fields!");

  createUserWithEmailAndPassword(auth, email, password)
    .then(() => {
      alert("Sign Up Successful!");
      window.location.href = "user.html";
    })
    .catch((err) => alert("Error: " + err.message));
});

// Login
document.getElementById("login")?.addEventListener("click", () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  if (!email || !password) return alert("Please fill in all fields!");

  signInWithEmailAndPassword(auth, email, password)
    .then(() => {
      alert("Login Successful!");
      window.location.href = "user.html";
    })
    .catch((err) => alert("Error: " + err.message));
});

// Google Login
document.getElementById("google-btn")?.addEventListener("click", () => {
  signInWithPopup(auth, provider)
    .then(() => {
      alert("Google Login Successful!");
      window.location.href = "user.html";
    })
    .catch((err) => alert("Error: " + err.message));
});

// Logout
document.getElementById("Logout-btn")?.addEventListener("click", () => {
  signOut(auth)
    .then(() => {
      alert("Logout Successful!");
      window.location.href = "index.html";
    })
    .catch((err) => alert("Error: " + err.message));
});

/* -------------------------------------------------------
   🟢 USERNAME SETUP
--------------------------------------------------------*/
document.getElementById("user-btn")?.addEventListener("click", () => {
  const username = document.getElementById("username").value.trim();
  if (!username) return alert("Please enter a username!");
  localStorage.setItem("username", username);
  window.location.href = "chat.html";
});

/* -------------------------------------------------------
   💬 CHAT SYSTEM (Add / Edit / Delete)
--------------------------------------------------------*/
const username = localStorage.getItem("username");
const msgContainer = document.getElementById("messages");
const msgRef = ref(db, "messages");

// Send Message
document.getElementById("sendMessage")?.addEventListener("click", () => {
  const msgInput = document.getElementById("message");
  const text = msgInput.value.trim();
  if (!username) return alert("Username not found! Please set it first.");
  if (!text) return;

  const newMsgRef = push(msgRef);
  set(newMsgRef, {
    name: username,
    text: text,
    time: Date.now(),
  });

  msgInput.value = "";
});

// Listen for new messages
onChildAdded(msgRef, (snapshot) => {
  showMessage(snapshot.key, snapshot.val());
});

// Update edited messages
onChildChanged(msgRef, (snapshot) => {
  updateMessage(snapshot.key, snapshot.val());
});

// Remove deleted messages
onChildRemoved(msgRef, (snapshot) => {
  document.querySelector(`[data-id="${snapshot.key}"]`)?.remove();
});

// Display message in chat box
function showMessage(id, data) {
  const isMyMsg = data.name === username; // check if it's user's own message
  const safeText = data.text.replace(/[<>]/g, ""); // sanitize user input

  // Create wrapper div for each message
  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", isMyMsg ? "own" : "other");
  messageDiv.dataset.id = id;

  // Create message bubble
  const bubble = document.createElement("div");
  bubble.classList.add("bubble");
  bubble.textContent = safeText;

  // If it's user's message → add edit/delete buttons
  if (isMyMsg) {
    const actions = document.createElement("div");
    actions.classList.add("actions");

    const editBtn = document.createElement("button");
    editBtn.textContent = "✏️";
    editBtn.onclick = () => editMessage(id, safeText);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "🗑️";
    deleteBtn.onclick = () => deleteMessage(id);

    actions.append(editBtn, deleteBtn);
    bubble.appendChild(actions);
  }

  // Add name and time under the bubble
  const timestamp = document.createElement("div");
  timestamp.classList.add("timestamp");
  timestamp.textContent = `${data.name} • ${new Date(data.time).toLocaleTimeString()}`;

  // Combine and show message
  messageDiv.append(bubble, timestamp);
  msgContainer.appendChild(messageDiv);

  // Auto scroll to bottom
  msgContainer.scrollTop = msgContainer.scrollHeight;
}

// Edit Message
window.editMessage = (id, oldText) => {
  const newText = prompt("Edit your message:", oldText);
  if (newText?.trim()) {
    set(ref(db, "messages/" + id), {
      name: username,
      text: newText.trim(),
      time: Date.now(),
    });
  }
};

// Delete Message
window.deleteMessage = (id) => {
  if (confirm("Delete this message?")) remove(ref(db, "messages/" + id));
};

// Update message DOM after edit
function updateMessage(id, data) {
  const msgDiv = document.querySelector(`[data-id="${id}"] .bubble`);
  if (msgDiv) {
    const safeText = data.text.replace(/[<>]/g, "");
    msgDiv.innerHTML = `
      ${safeText}
      ${
        data.name === username
          ? `
        <div class="actions">
          <button onclick="editMessage('${id}', '${safeText.replace(/'/g, "\\'")}')">✏️</button>
          <button onclick="deleteMessage('${id}')">🗑️</button>
        </div>` : ""
      }
    `;
  }
}

// 🔹 Trigger button click when pressing Enter anywhere
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault(); // prevent accidental form submit or reload

    // Check if there's a focused button → click it directly
    const focused = document.activeElement;
    if (focused && focused.tagName === "BUTTON") {
      focused.click();
      return;
    }

    // Otherwise, find the most relevant button to click
    // (like "sendMessage", "login", "signup", "user-btn" etc.)
    const possibleButtons = [
      "sendMessage",
      "login",
      "signup",
      "user-btn",
      "google-btn",
    ];

    for (const id of possibleButtons) {
      const btn = document.getElementById(id);
      if (btn && btn.offsetParent !== null) {
        btn.click();
        break;
      }
    }
  }
});
