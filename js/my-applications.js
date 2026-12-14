import { authService } from "./auth.js";
import { applicationService } from "./applications.js";
import { pageWithReturn } from "./redirect.js";
import { statusLabel } from "./format.js";

const message = document.getElementById("applications-message");
const table = document.getElementById("applications");
const rows = document.getElementById("application-rows");
let loaded = false;

function createRow(application) {
    const row = document.createElement("tr");
    const values = [
        application.animal_name,
        application.submitted_at.toDate().toLocaleDateString("en-IE"),
        statusLabel(application.status),
        application.id
    ];
    for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
    }
    row.lastChild.className = "reference";
    return row;
}

async function showApplications(user) {
    message.textContent = "Loading your applications...";
    try {
        const applications = await applicationService.getMine(user.uid);
        message.textContent = applications.length === 0 ? "You haven't applied for an animal yet." : "";
        table.hidden = applications.length === 0;
        rows.append(...applications.map(createRow));
    } catch (error) {
        message.textContent = "Your applications couldn't be loaded, please try again.";
    }
}

authService.onChange((user) => {
    if (!user) {
        message.innerHTML = `Please <a href="${pageWithReturn("login.html")}">log in</a> to see your applications.`;
        table.hidden = true;
    } else if (user.isStaff) {
        message.textContent = "Staff accounts don't have applications.";
    } else if (!loaded) {
        loaded = true;
        showApplications(user);
    }
});
