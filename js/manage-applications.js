import { authService } from "./auth.js";
import { applicationService } from "./applications.js";
import { statusLabel, formatDate } from "./format.js";
import { addLabels } from "./table.js";

const manage = document.getElementById("manage");
const accessMessage = document.getElementById("access-message");
const listMessage = document.getElementById("list-message");
const rows = document.getElementById("application-rows");
const filter = document.getElementById("status-filter");
let applications = [];
let loaded = false;

function createRow(application) {
    const row = document.createElement("tr");

    const values = [
        `${application.first_name} ${application.last_name}`,
        application.animal_name,
        formatDate(application.submitted_at),
        statusLabel(application.status)
    ];
    for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
    }

    if (application.new_documents) {
        const badge = document.createElement("span");
        badge.className = "new-badge";
        badge.textContent = "New documents";
        row.lastChild.append(" ", badge);
    }

    const view = document.createElement("a");
    view.className = "button secondary small";
    view.href = `review-application.html?id=${application.id}`;
    view.textContent = "View";

    const cell = document.createElement("td");
    cell.append(view);
    row.append(cell);
    return row;
}

function showRows() {
    const shown = applications.filter((item) => filter.value === "" || item.status === filter.value);
    listMessage.textContent = shown.length === 0 ? "No applications to show." : "";
    rows.replaceChildren(...shown.map(createRow));
    addLabels(rows.closest("table"));
}

async function loadApplications() {
    listMessage.textContent = "Loading applications...";
    try {
        applications = await applicationService.getAll();
        showRows();
    } catch (error) {
        listMessage.textContent = "The applications couldn't be loaded, please try again.";
    }
}

filter.addEventListener("change", showRows);

authService.onChange((user) => {
    const allowed = Boolean(user && user.isStaff);
    manage.hidden = !allowed;
    accessMessage.textContent = allowed ? "" : "You don't have access to this page.";
    if (allowed && !loaded) {
        loaded = true;
        loadApplications();
    }
});
