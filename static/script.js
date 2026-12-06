const introScreen = document.getElementById("introScreen");
const dashboard = document.getElementById("dashboard");

const memberList = document.getElementById("memberList");
const totalMembers = document.getElementById("totalMembers");
const availableMembers = document.getElementById("availableMembers");
const unavailableMembers = document.getElementById("unavailableMembers");

const addMemberBtn = document.getElementById("addMemberBtn");
const memberModal = document.getElementById("memberModal");
const memberForm = document.getElementById("memberForm");
const memberName = document.getElementById("memberName");
const memberRole = document.getElementById("memberRole");
const modalTitle = document.getElementById("modalTitle");
const saveMemberBtn = document.getElementById("saveMemberBtn");
const closeModalBtn = document.getElementById("closeModal");

let editingMemberId = null;
let members = [];

// CINEMATIC INTRO
window.addEventListener("load", () => {
  setTimeout(() => {
    introScreen.classList.add("intro-hide");

    setTimeout(() => {
      introScreen.classList.add("hidden");
      dashboard.classList.remove("hidden");
      loadMembers();
    }, 800);
  }, 3200);
});

// LOAD MEMBERS
async function loadMembers() {
  try {
    const response = await fetch("/api/members");

    if (!response.ok) {
      throw new Error("Unable to load members");
    }

    members = await response.json();
    renderMembers();
    updateStats();

  } catch (error) {
    memberList.innerHTML =
      "<p>Unable to load team members. Please refresh the page.</p>";
    console.error(error);
  }
}

// DISPLAY MEMBERS
function renderMembers() {
  memberList.innerHTML = "";

  if (members.length === 0) {
    memberList.innerHTML = "<p>No team members yet. Add your first member!</p>";
    return;
  }

  members.forEach((member, index) => {
    const card = document.createElement("div");
    card.className = "member-card";
    card.style.animationDelay = `${index * 0.1}s`;

    const info = document.createElement("div");
    info.className = "member-info";

    const name = document.createElement("h3");
    name.textContent = member.name;

    const role = document.createElement("p");
    role.textContent = member.role;

    info.append(name, role);

    const actions = document.createElement("div");
    actions.className = "member-actions";

    const status = document.createElement("span");
    status.className = member.available
      ? "status available"
      : "status unavailable";

    status.textContent = member.available ? "Available" : "Unavailable";

    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "availability-toggle";
    toggle.checked = Boolean(member.available);
    toggle.setAttribute("aria-label", `Availability for ${member.name}`);

    toggle.addEventListener("change", async () => {
      await updateAvailability(member.id, toggle.checked);
    });

    const editButton = document.createElement("button");
    editButton.className = "action-btn";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      openEditModal(member);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "action-btn delete-btn";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      deleteMember(member.id);
    });

    actions.append(status, toggle, editButton, deleteButton);
    card.append(info, actions);
    memberList.appendChild(card);
  });
}

// UPDATE DASHBOARD COUNTS
function updateStats() {
  const available = members.filter(member => Boolean(member.available)).length;

  totalMembers.textContent = members.length;
  availableMembers.textContent = available;
  unavailableMembers.textContent = members.length - available;
}

// UPDATE AVAILABILITY
async function updateAvailability(id, available) {
  try {
    const response = await fetch(`/api/members/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ available })
    });

    if (!response.ok) {
      throw new Error("Could not update availability");
    }

    await loadMembers();

  } catch (error) {
    alert("Unable to update availability. Please try again.");
    console.error(error);
    await loadMembers();
  }
}

// OPEN ADD MEMBER
addMemberBtn.addEventListener("click", () => {
  editingMemberId = null;
  modalTitle.textContent = "Add New Member";
  saveMemberBtn.textContent = "Add Member";
  memberForm.reset();
  memberModal.classList.remove("hidden");
});

// OPEN EDIT MEMBER
function openEditModal(member) {
  editingMemberId = member.id;

  modalTitle.textContent = "Edit Member";
  saveMemberBtn.textContent = "Save Changes";

  memberName.value = member.name;
  memberRole.value = member.role;

  memberModal.classList.remove("hidden");
}

// CLOSE MODAL
function closeModal() {
  memberModal.classList.add("hidden");
  memberForm.reset();
  editingMemberId = null;
}

closeModalBtn.addEventListener("click", closeModal);

memberModal.addEventListener("click", event => {
  if (event.target === memberModal) {
    closeModal();
  }
});

// ADD OR EDIT MEMBER
memberForm.addEventListener("submit", async event => {
  event.preventDefault();

  const name = memberName.value.trim();
  const role = memberRole.value.trim();

  if (!name || !role) {
    alert("Please enter both name and role.");
    return;
  }

  const isEditing = editingMemberId !== null;
  const url = isEditing
    ? `/api/members/${editingMemberId}`
    : "/api/members";

  const method = isEditing ? "PUT" : "POST";

  saveMemberBtn.disabled = true;

  try {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, role })
    });

    if (!response.ok) {
      throw new Error("Unable to save member");
    }

    closeModal();
    await loadMembers();

  } catch (error) {
    alert("Unable to save member. Please try again.");
    console.error(error);
  } finally {
    saveMemberBtn.disabled = false;
  }
});

// DELETE MEMBER
async function deleteMember(id) {
  if (!confirm("Are you sure you want to delete this member?")) {
    return;
  }

  try {
    const response = await fetch(`/api/members/${id}`, {
      method: "DELETE"
    });

    if (!response.ok) {
      throw new Error("Unable to delete member");
    }

    await loadMembers();

  } catch (error) {
    alert("Unable to delete member. Please try again.");
    console.error(error);
  }
}
