const teamList = document.getElementById("teamList");
const totalCount = document.getElementById("totalCount");
const availableCount = document.getElementById("availableCount");
const unavailableCount = document.getElementById("unavailableCount");
const message = document.getElementById("message");

async function loadMembers() {
    try {
        const response = await fetch("/api/members");

        if (!response.ok) {
            throw new Error("Unable to load team members.");
        }

        const members = await response.json();

        displayMembers(members);
        updateDashboard(members);

    } catch (error) {
        teamList.innerHTML = '<p class="loading">Could not load team members. Please refresh the page.</p>';
        message.textContent = error.message;
        message.className = "message error";
    }
}

function displayMembers(members) {
    teamList.innerHTML = "";

    members.forEach(member => {
        const isAvailable = Boolean(member.available);

        const row = document.createElement("div");
        row.className = "member-row";

        row.innerHTML = `
            <div class="member-info">
                <div class="avatar member-avatar">${escapeHTML(member.name.charAt(0).toUpperCase())}</div>
                <div>
                    <div class="member-name">${escapeHTML(member.name)}</div>
                </div>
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
                        data-id="${member.id}"
                        ${isAvailable ? "checked" : ""}
                    >
                    <span class="slider"></span>
                </label>
            </div>
        `;

        const toggle = row.querySelector(".availability-toggle");

        toggle.addEventListener("change", () => {
            updateAvailability(member.id, toggle.checked, toggle);
        });

        teamList.appendChild(row);
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function updateDashboard(members) {
    const total = members.length;
    const available = members.filter(member => Boolean(member.available)).length;
    const unavailable = total - available;

    totalCount.textContent = total;
    availableCount.textContent = available;
    unavailableCount.textContent = unavailable;
}

async function updateAvailability(id, available, toggle) {
    toggle.disabled = true;
    message.textContent = "Saving availability...";
    message.className = "message";

    try {
        const response = await fetch(`/api/members/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ available })
        });

        if (!response.ok) {
            throw new Error("Could not save the change.");
        }

        message.textContent = "Availability updated successfully!";
        message.className = "message";

        await loadMembers();

    } catch (error) {
        toggle.checked = !available;
        message.textContent = "Update failed. Please try again.";
        message.className = "message error";

    } finally {
        toggle.disabled = false;
    }
}

loadMembers();