document.addEventListener("DOMContentLoaded", () => {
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

    // INTRO ANIMATION
    setTimeout(() => {
        introScreen.classList.add("intro-hide");

        setTimeout(() => {
            introScreen.classList.add("hidden");
            dashboard.classList.remove("hidden");
            loadMembers();
        }, 900);
    }, 3500);

    // LOAD MEMBERS
    async function loadMembers() {
        memberList.innerHTML =
            '<p class="loading-members">Loading team members...</p>';

        try {
            const response = await fetch("/api/members");

            if (!response.ok) {
                throw new Error("Server returned " + response.status);
            }

            members = await response.json();

            renderMembers();
            updateStats();

        } catch (error) {
            console.error("Loading error:", error);
            memberList.innerHTML =
                '<p class="empty-message">Unable to load members. Please refresh and try again.</p>';
        }
    }

    // RENDER TEAM MEMBERS
    function renderMembers() {
        memberList.innerHTML = "";

        if (members.length === 0) {
            memberList.innerHTML =
                '<p class="empty-message">No team members yet. Add your first member!</p>';
            return;
        }

        members.forEach((member, index) => {
            const card = document.createElement("article");
            card.className = "member-card";
            card.style.animationDelay = `${index * 0.08}s`;

            const info = document.createElement("div");
            info.className = "member-info";

            const avatar = document.createElement("div");
            avatar.className = "avatar";
            avatar.textContent = member.name.charAt(0).toUpperCase();

            const details = document.createElement("div");

            const name = document.createElement("h3");
            name.textContent = member.name;

            const role = document.createElement("p");
            role.textContent = member.role;

            details.append(name, role);
            info.append(avatar, details);

            const actions = document.createElement("div");
            actions.className = "member-actions";

            const status = document.createElement("span");
            status.className = member.available
                ? "status available"
                : "status unavailable";

            status.textContent = member.available
                ? "Available"
                : "Unavailable";

            const toggle = document.createElement("input");
            toggle.type = "checkbox";
            toggle.className = "availability-toggle";
            toggle.checked = Boolean(member.available);
            toggle.setAttribute("aria-label", "Change availability");

            toggle.addEventListener("change", async () => {
                toggle.disabled = true;
                await updateAvailability(member.id, toggle.checked);
            });

            const editButton = document.createElement("button");
            editButton.className = "action-btn";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => openEditModal(member));

            const deleteButton = document.createElement("button");
            deleteButton.className = "action-btn delete-btn";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => deleteMember(member.id));

            actions.append(status, toggle, editButton, deleteButton);
            card.append(info, actions);
            memberList.appendChild(card);
        });
    }

    // UPDATE STATISTICS
    function updateStats() {
        const available = members.filter(
            member => Boolean(member.available)
        ).length;

        totalMembers.textContent = members.length;
        availableMembers.textContent = available;
        unavailableMembers.textContent = members.length - available;
    }

    // CHANGE AVAILABILITY
    async function updateAvailability(id, available) {
        try {
            const response = await fetch(`/api/members/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ available })
            });

            if (!response.ok) {
                throw new Error("Could not update availability");
            }

            await loadMembers();

        } catch (error) {
            console.error(error);
            alert("Unable to update availability. Please try again.");
            await loadMembers();
        }
    }

    // OPEN ADD MEMBER FORM
    addMemberBtn.addEventListener("click", () => {
        editingMemberId = null;
        memberForm.reset();

        modalTitle.textContent = "Add a team member";
        saveMemberBtn.textContent = "Add Member";

        memberModal.classList.remove("hidden");
        memberName.focus();
    });

    // OPEN EDIT FORM
    function openEditModal(member) {
        editingMemberId = member.id;

        modalTitle.textContent = "Edit team member";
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

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeModal();
        }
    });

    // SAVE MEMBER
    memberForm.addEventListener("submit", async event => {
        event.preventDefault();

        const name = memberName.value.trim();
        const role = memberRole.value.trim();

        if (!name || !role) {
            alert("Please enter the name and role.");
            return;
        }

        const wasEditing = editingMemberId !== null;
        const url = wasEditing
            ? `/api/members/${editingMemberId}`
            : "/api/members";

        saveMemberBtn.disabled = true;

        try {
            const response = await fetch(url, {
                method: wasEditing ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, role })
            });

            if (!response.ok) {
                throw new Error("Unable to save member");
            }

            closeModal();
            await loadMembers();

        } catch (error) {
            console.error(error);
            alert("Unable to save member. Please try again.");
        } finally {
            saveMemberBtn.disabled = false;
        }
    });

    // DELETE MEMBER
    async function deleteMember(id) {
        const confirmed = confirm(
            "Are you sure you want to delete this team member?"
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`/api/members/${id}`, {
                method: "DELETE"
            });

            if (!response.ok) {
                throw new Error("Unable to delete member");
            }

            await loadMembers();

        } catch (error) {
            console.error(error);
            alert("Unable to delete member. Please try again.");
        }
    }
});
