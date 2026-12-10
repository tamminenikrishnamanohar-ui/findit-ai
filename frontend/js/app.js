
/* ========================================
   FINDIT AI — FRONTEND APPLICATION
======================================== */

// Supabase configuration
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

const SUPABASE_URL = "https://ezbzplkujtceqechvuxn.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_QneGuL8rcT2fliTatxRJew_TWG9wbGN";
const API_BASE_URL = "https://findit-ai-azure.vercel.app";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// DOM elements
const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const reportLostBtn = document.getElementById("reportLostBtn");
const reportFoundBtn = document.getElementById("reportFoundBtn");
const itemsContainer = document.getElementById("itemsContainer");
const matchResultsContainer = document.createElement("div");
matchResultsContainer.id = "matchResultsContainer";
matchResultsContainer.setAttribute("aria-live", "polite");
itemsContainer.parentElement.append(matchResultsContainer);
const reportSection = document.getElementById("reportSection");
const reportForm = document.getElementById("reportForm");
const reportTitle = document.getElementById("reportTitle");
const itemTypeInput = document.getElementById("itemType");
const reportMessage = document.getElementById("reportMessage");
const cancelReportBtn = document.getElementById("cancelReportBtn");
const submitReportBtn = reportForm.querySelector('button[type="submit"]');
const itemImageInput = document.getElementById("itemImage");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Application state
let currentUser = null;

// Check whether a user is already logged in
async function checkUserSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error("Session error:", error.message);
    return;
  }

  currentUser = data.session?.user ?? null;
  updateAuthButtons();
}

// Update navigation based on login status
function updateAuthButtons() {
  if (currentUser) {
    loginBtn.textContent = "Log out";
    signupBtn.textContent = "My account";
  } else {
    loginBtn.textContent = "Log in";
    signupBtn.textContent = "Get started";
  }
}

// Login / logout button
loginBtn.addEventListener("click", async () => {
  if (currentUser) {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    currentUser = null;
    updateAuthButtons();
    alert("You have been logged out.");
    return;
  }

  const email = prompt("Enter your email address:");
  if (!email) return;

  const password = prompt("Enter your password:");
  if (!password) return;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    alert(error.message);
    return;
  }

  currentUser = data.user;
  updateAuthButtons();
  alert("Welcome back!");
});

// Signup button
signupBtn.addEventListener("click", async () => {
  if (currentUser) {
    alert(`Logged in as: ${currentUser.email}`);
    return;
  }

  const email = prompt("Enter your email address:");
  if (!email) return;

  const password = prompt("Create a password (minimum 8 characters):");
  if (!password) return;

  if (password.length < 8) {
    alert("Your password must contain at least 8 characters.");
    return;
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    alert(error.message);
    return;
  }

  alert(
    data.session
      ? "Your account has been created!"
      : "Check your email to confirm your account."
  );
});

// Open the reporting form
reportLostBtn.addEventListener("click", () => {
  if (!currentUser) {
    alert("Please log in before reporting a lost item.");
    return;
  }

  openReportForm("lost");
});

reportFoundBtn.addEventListener("click", () => {
  if (!currentUser) {
    alert("Please log in before reporting a found item.");
    return;
  }

  openReportForm("found");
});

// Display the reporting form
function openReportForm(itemType) {
  reportForm.reset();

  itemTypeInput.value = itemType;

  reportTitle.textContent =
    itemType === "lost" ? "Report a Lost Item" : "Report a Found Item";

  reportMessage.textContent = "";

  reportSection.hidden = false;
  reportSection.scrollIntoView({ behavior: "smooth" });
}

// Close the reporting form
cancelReportBtn.addEventListener("click", () => {
  reportSection.hidden = true;
  reportForm.reset();
  reportMessage.textContent = "";
});


// Submit the reporting form
reportForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    reportMessage.textContent = "Please log in before submitting a report.";
    return;
  }

  const item = {
    name: document.getElementById("itemName").value.trim(),
    category: document.getElementById("itemCategory").value,
    location: document.getElementById("itemLocation").value.trim(),
    description: document.getElementById("itemDescription").value.trim(),
    item_type: itemTypeInput.value,
  };

  if (!item.name || !item.category || !item.location || !item.description) {
    reportMessage.textContent = "Please complete all required fields.";
    return;
  }

  submitReportBtn.disabled = true;
  submitReportBtn.textContent = "Submitting...";
  reportMessage.textContent = "Saving your report...";

  await saveItem(item);

  submitReportBtn.disabled = false;
  submitReportBtn.textContent = "Submit report";
});

// Upload an item photograph to Supabase Storage
async function uploadItemImage(file) {
  if (!file) return null;

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Please upload a JPG, PNG, or WebP image.");
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Image size must not exceed 5 MB.");
  }

  const fileExtension = file.name.split(".").pop().toLowerCase();
  const fileName = `${crypto.randomUUID()}.${fileExtension}`;
  const filePath = `${currentUser.id}/${fileName}`;

  const { error } = await supabase.storage
    .from("item-images")
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error("Image upload failed: " + error.message);
  }

  return filePath;
}

// Save an item to Supabase

async function saveItem(item) {
  try {
    // Get the selected photograph
    const imageFile = itemImageInput.files[0];

    // Upload photograph (if provided)
    const imagePath = await uploadItemImage(imageFile);

    // Save item details and photograph path
    const { error } = await supabase
      .from("items")
      .insert({
        ...item,
        user_id: currentUser.id,
        image_url: imagePath,
      });

    if (error) {
      throw new Error(error.message);
    }

    reportMessage.textContent =
      "Your report was submitted successfully!";

    reportForm.reset();
    reportSection.hidden = true;

    await loadItems();

  } catch (error) {
    console.error("Could not save report:", error.message);
    reportMessage.textContent = error.message;
  }
}

// Find potential matches for an item
async function findMatches(itemId) {
  matchResultsContainer.textContent = "Searching for matches...";

  try {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
      throw new Error("Please log in again to find matches.");
    }

    const accessToken = sessionData.session.access_token;

    const response = await fetch(
      `${API_BASE_URL}/api/matches/${encodeURIComponent(itemId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Unable to find matches.");
    }

    displayMatches(result);
  } catch (error) {
    console.error("Matching request failed:", error.message);
    matchResultsContainer.textContent = error.message;
  }
}
// Display matching results
function displayMatches(result) {
  matchResultsContainer.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = "Potential Matches";
  matchResultsContainer.append(heading);

  if (!result.matches || result.matches.length === 0) {
    const message = document.createElement("p");
    message.textContent = "No potential matches found yet.";
    matchResultsContainer.append(message);
    return;
  }

  for (const match of result.matches) {
    const card = document.createElement("article");
    card.className = "step-card";

    const name = document.createElement("h3");
    name.textContent = match.item.name;

    const score = document.createElement("p");
    score.textContent = `Match Score: ${match.score}%`;

    const confidence = document.createElement("p");
    confidence.textContent = `Confidence: ${match.confidence.toUpperCase()}`;

    const category = document.createElement("p");
    category.textContent = `Category: ${match.item.category}`;

    const location = document.createElement("p");
    location.textContent = `Location: ${match.item.location}`;

    const reasonsHeading = document.createElement("h4");
    reasonsHeading.textContent = "Why this might match:";

    const reasonsList = document.createElement("ul");

    for (const reason of match.reasons || []) {
      const listItem = document.createElement("li");
      listItem.textContent = reason;
      reasonsList.append(listItem);
    }

    const reviewNote = document.createElement("p");
    reviewNote.textContent =
      "Human verification required. This is only a suggested match.";

    card.append(
      name,
      score,
      confidence,
      category,
      location,
      reasonsHeading,
      reasonsList,
      reviewNote
    );

    matchResultsContainer.append(card);
  }
}
// Load active items from Supabase
async function loadItems() {
  const { data, error } = await supabase
    .from("items")
    .select("id, user_id, name, description, category, item_type, location, image_url, created_at")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Could not load items:", error.message);
    itemsContainer.textContent = "Unable to load items right now.";
    return;
  }

  if (!data || data.length === 0) {
    itemsContainer.textContent =
      "No items to display yet. Be the first to report one!";
    return;
  }

  itemsContainer.replaceChildren();

  for (const item of data) {
    const card = document.createElement("article");
    card.className = "step-card";

    const heading = document.createElement("h3");
    heading.textContent = item.name;

    const type = document.createElement("p");
    type.textContent = `Type: ${item.item_type}`;

    const category = document.createElement("p");
    category.textContent = `Category: ${item.category}`;

    const description = document.createElement("p");
    description.textContent = item.description;

    const location = document.createElement("p");
    location.textContent = `Location: ${item.location}`;

    card.append(heading, type, category, description, location);
    // Show matching button only on the user's own reports
if (currentUser && item.user_id === currentUser.id) {
  const matchButton = document.createElement("button");

  matchButton.textContent = "Find Matches";

  matchButton.addEventListener("click", () => {
    findMatches(item.id);
  });

  card.append(matchButton);
}

    // Display photograph when available
    if (item.image_url && currentUser) {
      const { data: imageData, error: imageError } =
        await supabase.storage
          .from("item-images")
          .createSignedUrl(item.image_url, 3600);

      if (!imageError && imageData?.signedUrl) {
        const image = document.createElement("img");
        image.src = imageData.signedUrl;
        image.alt = `Photograph of ${item.name}`;
        image.loading = "lazy";
        image.style.width = "100%";
        image.style.maxWidth = "300px";
        image.style.height = "200px";
        image.style.objectFit = "contain";
        image.style.borderRadius = "12px";

        card.append(image);
      }
    }

    itemsContainer.append(card);
  }
}

// Listen for authentication changes
supabase.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user ?? null;
  updateAuthButtons();
});

// Initialize the application
async function initializeApp() {
  await checkUserSession();
  await loadItems();
}

initializeApp();
