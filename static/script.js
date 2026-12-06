const teamList = document.getElementById("teamList");
const totalCount = document.getElementById("totalCount");
const availableCount = document.getElementById("availableCount");
const unavailableCount = document.getElementById("unavailableCount");
const message = document.getElementById("message");

const modal = document.getElementById("memberModal");
const memberForm = document.getElementById("memberForm");
const memberName = document.getElementById("memberName");
const memberRole = document.getElementById("memberRole");
const modalTitle = document.getElementById("modalTitle");
const saveMemberBtn = document.getElementById("saveMemberBtn");

let editingMemberId = null;
let membersData = [];

// INTRO ANIMATION
window.addEventListener("load", () => {
    setTimeout(() => {
        document.getElementById("introScreen").classList.add("intro-hide");
        document.getElementById("dashboard").classList.remove("hidden");
        document.getElementById("dashboard").classList.add("dashboard-show");
        loadMembers();
    }, 3200);
});

// LOAD MEMBERS
async function loadMembers() {
    try {
        const response = await fetch("/api/members");

        if (!response.ok) {
            throw new Error("Unable to load team members.");
        }

        membersData = await response.json();

        displayMembers(membersData);
        updateDashboard(membersData);

    } catch (error) {
        teamList.innerHTML =
            '<p class="loading">Could not load team members. Please refresh.</p>';

        showMessage(error.message, true);
    }
}

// DISPLAY MEMBERS
function displayMembers(members) {
    teamList.innerHTML = "";

    if (members.length === 0) {
        teamList.innerHTML =
            '<p class="loading">No team members yet. Add your first member!</p>';
        return;
    }

    members.forEach((member, index) => {
        const isAvailable = Boolean(member.available);

        const row = document.createElement("div");
        row.className = "member-row";
        row.style.animationDelay = `${index * 0.08}s`;

        row.innerHTML = `
            <div class="member-info">
                <div class="avatar member-avatar">
                    ${escapeHTML(member.name.charAt(0).toUpperCase())}
                </div>
                <div class="member-name">${escapeHTML(member.name)}</div>
            </div>

            <div class="member-role">${escapeHTML(member.role)}</div>

            <div>
                <span class="status-label ${isAvailable ? "available" : "unavailable"}">
                    <span class="status-dot"></span>
                    ${isAvailable ? "Available" : "Unavailable"}
                </span>
            </div>

            <div>
                <label class="toggle" aria-label="Change availability for ${escapeHTML(member.name)}">
                    <input
                        type="checkbox"
                        class="availability-toggle"
                        ${isAvailable ? "checked" : ""}
                    >
                    <span class="slider"></span>
                </label>
            </div>

            <div class="action-buttons">
                <button class="edit-button" type="button">Edit</button>
                <button class="delete-button" type="button">Delete</button>
            </div>
        `;

        const toggle = row.querySelector(".availability-toggle");

        toggle.addEventListener("change", () => {
            updateAvailability(member.id, toggle.checked, toggle);
        });

        row.querySelector(".edit-button").addEventListener("click", () => {
            openEditModal(member);
        });

        row.querySelector(".delete-button").addEventListener("click", () => {
            deleteMember(member.id);
        });

        teamList.appendChild(row);
    });
}

// PREVENT HTML INJECTION
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// DASHBOARD COUNTS
function updateDashboard(members) {
    const total = members.length;
    const available = members.filter(
        member => Boolean(member.available)
    ).length;

    totalCount.textContent = total;
    availableCount.textContent = available;
    unavailableCount.textContent = total - available;
}

// STATUS MESSAGE
function showMessage(text, isError = false) {
    message.textContent = text;
    message.className = isError ? "message error" : "message";
}

// AVAILABILITY UPDATE
async function updateAvailability(id, available, toggle) {
    toggle.disabled = true;
    showMessage("Saving availability...");

    try {
        const response = await fetch(`/api/members/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ available })
        });

        if (!response.ok) {
            throw new Error("Could not save availability.");
        }

        showMessage("Availability updated successfully!");
        await loadMembers();

    } catch (error) {
        toggle.checked = !available;
        showMessage(error.message, true);
    } finally {
        toggle.disabled = false;
    }
}

// OPEN ADD MODAL
document.getElementById("addMemberBtn").addEventListener("click", () => {
    editingMemberId = null;
    memberForm.reset();
    modalTitle.textContent = "Add Team Member";
    saveMemberBtn.textContent = "Add Member";
    modal.classList.remove("hidden");
});

// OPEN EDIT MODAL
function openEditModal(member) {
    editingMemberId = member.id;
    memberName.value = member.name;
    memberRole.value = member.role;

    modalTitle.textContent = "Edit Team Member";
    saveMemberBtn.textContent = "Save Changes";
    modal.classList.remove("hidden");
}

// CLOSE MODAL
function closeModal() {
    modal.classList.add("hidden");
    memberForm.reset();
    editingMemberId = null;
}

document.getElementById("closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeModal();
    }
});

// ADD OR EDIT MEMBER
memberForm.addEventListener("submit", async event => {
    event.preventDefault();

    const name = memberName.value.trim();
    const role = memberRole.value.trim();

    if (!name || !role) {
        showMessage("Please enter both name and role.", true);
        return;
    }

    saveMemberBtn.disabled = true;
    saveMemberBtn.textContent = "Saving...";

    try {
        const editing = editingMemberId !== null;

        const url = editing
            ? `/api/members/${editingMemberId}`
            : "/api/members";

        const response = await fetch(url, {
            method: editing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, role })
        });

        if (!response.ok) {
            throw new Error("Unable to save team member.");
        }

        closeModal();
        showMessage(editing
            ? "Team member updated successfully!"
            : "New team member added successfully!"
        );

        await loadMembers();

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        saveMemberBtn.disabled = false;
        saveMemberBtn.textContent =
            editingMemberId === null ? "Add Member" : "Save Changes";
    }
});

// DELETE MEMBER
async function deleteMember(id) {
    const member = membersData.find(item => item.id === id);

    if (!member) return;

    const confirmed = confirm(
        `Are you sure you want to delete ${member.name}?`
    );

    if (!confirmed) return;

    try {
        const response = await fetch(`/api/members/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete team member.");
        }

        showMessage("Team member deleted successfully!");
        await loadMembers();

    } catch (error) {
        showMessage(error.message, true);
    }
}

// INITIAL LOAD HAPPENS AFTER INTRO
