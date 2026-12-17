import { authService } from "./auth.js";
import { applicationService } from "./applications.js";
import { animalService } from "./animals.js";
import { createDecisionCard } from "./decision-card.js";
import { showConfetti } from "./confetti.js";
import { pageWithReturn } from "./redirect.js";
import { clearErrors, showFieldError, showFormMessage } from "./form.js";
import { statusLabel, formatDate } from "./format.js";
import { addLabels } from "./table.js";

const message = document.getElementById("applications-message");
const table = document.getElementById("applications");
const rows = document.getElementById("application-rows");
const requests = document.getElementById("requests");
const requestList = document.getElementById("request-list");
const decisions = document.getElementById("decisions");
const decisionList = document.getElementById("decision-list");
const celebrated = new Set();
const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
const maxFiles = 5;
const maxFileSize = 5 * 1024 * 1024;
let loaded = false;
let currentUser = null;

function createRow(application) {
    const row = document.createElement("tr");
    const values = [
        application.animal_name,
        formatDate(application.submitted_at),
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

function createRequest(application, request, coverUrl) {
    const card = document.createElement("div");
    card.className = "request-card";

    const note = document.createElement("p");
    const animal = document.createElement("strong");
    animal.textContent = application.animal_name;
    note.append(animal, `: ${request ? request.note : application.staff_note}`);

    const head = document.createElement("div");
    head.className = "request-head";
    if (coverUrl) {
        const image = document.createElement("img");
        image.src = coverUrl;
        image.alt = application.animal_name;
        head.append(image);
    }
    head.append(note);

    const label = document.createElement("label");
    label.textContent = "Upload the extra documents (JPG, PNG or PDF, up to 5 MB each)";

    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = "image/jpeg,image/png,application/pdf";

    const message = document.createElement("p");
    message.className = "form-message";
    message.setAttribute("role", "alert");

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Send documents";
    button.addEventListener("click", () => sendDocuments(application, request, card, input, button));

    card.append(head, label, input, message, button);
    return card;
}

async function getCoverUrl(application) {
    try {
        const animal = await animalService.getById(application.animal_id);
        if (animal && animal.photo_paths.length > 0) {
            const urls = await animalService.getPhotoUrls([animal.photo_paths[0]]);
            return urls[0];
        }
    } catch (error) {
        return null;
    }
    return null;
}

async function showDecisions(applications) {
    const decided = applications.filter((item) => item.status === "accepted" || item.status === "rejected");
    const covers = await Promise.all(decided.map(getCoverUrl));
    const cards = decided.map((item, index) => createDecisionCard(item, covers[index]));

    decisions.hidden = decided.length === 0;
    decisionList.replaceChildren(...cards);
    decided.forEach((item, index) => {
        if (item.status === "accepted" && !celebrated.has(item.id)) {
            celebrated.add(item.id);
            showConfetti(cards[index]);
        }
    });
}

async function sendDocuments(application, request, card, input, button) {
    clearErrors(card);
    const files = [...input.files];

    if (files.length === 0) {
        showFieldError(input, "Choose at least one file.");
    } else if (files.length > maxFiles) {
        showFieldError(input, "Choose up to 5 files.");
    } else if (files.some((file) => !allowedTypes.includes(file.type) || file.size > maxFileSize)) {
        showFieldError(input, "Each file must be a JPG, PNG or PDF under 5 MB.");
    } else {
        button.disabled = true;
        try {
            await applicationService.addDocuments(currentUser.uid, application.id, files, request);
            await showApplications();
            message.textContent = "Thank you, your documents were sent.";
        } catch (error) {
            showFormMessage(card, "The upload didn't finish. Check your connection and try again.");
            button.disabled = false;
        }
    }
}

async function showApplications() {
    message.textContent = "Loading your applications...";
    try {
        const applications = await applicationService.getMine(currentUser.uid);
        const needDocuments = applications.filter((item) => item.status === "documents requested");

        message.textContent = applications.length === 0 ? "You haven't applied for an animal yet." : "";
        table.hidden = applications.length === 0;
        requests.hidden = needDocuments.length === 0;
        rows.replaceChildren(...applications.map(createRow));
        addLabels(rows.closest("table"));
        await showDecisions(applications);

        const openRequests = await Promise.all(needDocuments.map(async (item) => {
            const history = await applicationService.getRequests(item.id);
            return history.find((entry) => entry.status === "open");
        }));
        const requestCovers = await Promise.all(needDocuments.map(getCoverUrl));
        requestList.replaceChildren(...needDocuments.map((item, index) => createRequest(item, openRequests[index], requestCovers[index])));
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
        currentUser = user;
        showApplications();
    }
});
