import { authService } from "./auth.js";
import { applicationService } from "./applications.js";
import { confirmDialog } from "./confirm.js";
import { clearErrors, showFieldError, showFormMessage } from "./form.js";
import { statusLabel, formatDate } from "./format.js";

const applicationId = new URLSearchParams(window.location.search).get("id");
const review = document.getElementById("review");
const statusForm = document.getElementById("status-form");
const accessMessage = document.getElementById("access-message");
let loaded = false;
let currentApplication = null;
let requests = [];

const sections = [
    ["Contact", [
        ["Name", (a) => `${a.first_name} ${a.last_name}`],
        ["Mobile", "mobile"],
        ["Landline", "landline"],
        ["Email", "email"],
        ["Home address", "home_address"]
    ]],
    ["Where they live", [
        ["Type of home", "residence_type"],
        ["Own or rent", "own_or_rent"],
        ["Landlord allows pets", "landlord_permission"],
        ["Fenced yard or outdoor space", "has_yard"]
    ]],
    ["Pets and lifestyle", [
        ["Has owned pets before", "had_pets_before"],
        ["Previous pets", "previous_pets_details"],
        ["Hours alone a day", "hours_alone"],
        ["Activity level", "activity_level"],
        ["Committed to vet care, grooming and training", "committed_to_care"]
    ]],
    ["About them", [
        ["Reason for adopting", "motivation"],
        ["Anything else", "additional_info"]
    ]]
];

const documentLabels = {
    id: "Photo ID",
    proof_of_address: "Proof of address",
    other: "Extra document"
};

function showAnswers(application) {
    const answers = document.getElementById("answers");
    for (const [title, fields] of sections) {
        const heading = document.createElement("h2");
        heading.textContent = title;

        const list = document.createElement("dl");
        for (const [label, source] of fields) {
            const term = document.createElement("dt");
            term.textContent = label;
            const value = document.createElement("dd");
            const text = typeof source === "function" ? source(application) : application[source];
            value.textContent = text || "Not given";
            list.append(term, value);
        }
        answers.append(heading, list);
    }
}

async function showDocuments(application) {
    const list = document.getElementById("document-list");
    const documents = await applicationService.getDocuments(application.id);
    const urls = await Promise.all(documents.map((item) => applicationService.getFileUrl(item.storage_path)));

    documents.forEach((item, index) => {
        const entry = document.createElement("li");

        const label = document.createElement("strong");
        label.textContent = documentLabels[item.doc_type];

        const fileName = document.createElement("span");
        fileName.textContent = item.file_name;

        const info = document.createElement("div");
        info.className = "document-info";
        info.append(label, fileName);

        const open = document.createElement("a");
        open.className = "button small";
        open.href = urls[index];
        open.target = "_blank";
        open.rel = "noopener";
        open.textContent = "Open";

        entry.append(info, open);
        list.append(entry);
    });
}

const requestLabels = {
    open: "Waiting for documents",
    answered: "Documents sent",
    cancelled: "Cancelled"
};

function createRequestItem(request) {
    const entry = document.createElement("li");

    const heading = document.createElement("strong");
    heading.textContent = `${formatDate(request.requested_at)}: ${requestLabels[request.status]}`;

    const note = document.createElement("p");
    note.textContent = request.note;

    entry.append(heading, note);
    return entry;
}

async function showRequests() {
    const list = document.getElementById("request-history");
    requests = await applicationService.getRequests(currentApplication.id);

    document.getElementById("requests-heading").textContent =
        requests.length === 0 ? "Document requests" : `Document requests (${requests.length})`;
    document.getElementById("requests-empty").hidden = requests.length > 0;
    list.replaceChildren(...requests.map(createRequestItem));
}

function showSummary() {
    const application = currentApplication;
    document.getElementById("review-summary").textContent =
        `Status: ${statusLabel(application.status)}. Sent ${formatDate(application.submitted_at)}. Reference ${application.id}.`;
}

const changes = {
    accepted: {
        question: "Accept this application? The animal will be marked as reserved.",
        yes: "Yes, accept"
    },
    rejected: {
        question: "Reject this application? The adopter will see it as rejected.",
        yes: "Yes, reject"
    }
};

async function changeStatus(status) {
    clearErrors(statusForm);
    document.getElementById("status-result").textContent = "";
    const note = statusForm.elements.staff_note.value.trim();

    if (status === "documents requested" && note === "") {
        showFieldError(statusForm.elements.staff_note, "Add a note for the adopter.");
        return;
    }
    if (status === "documents requested" && requests.some((item) => item.status === "open")) {
        showFormMessage(statusForm, "A request is already open. Edit or cancel it first.");
        return;
    }
    if (changes[status] && !await confirmDialog(changes[status].question, changes[status].yes, "No, go back")) {
        return;
    }

    try {
        await applicationService.setStatus(currentApplication, status, note);
        currentApplication.status = status;
        currentApplication.staff_note = note;
        showSummary();
        await showRequests();
        document.getElementById("status-result").textContent = `Status changed to ${statusLabel(status).toLowerCase()}.`;
    } catch (error) {
        showFormMessage(statusForm, "The status wasn't changed, check your connection and try again.");
    }
}

async function showApplication() {
    try {
        const application = applicationId ? await applicationService.getById(applicationId) : null;
        if (!application) {
            accessMessage.textContent = "This application wasn't found.";
            return;
        }

        currentApplication = application;
        statusForm.elements.staff_note.value = application.staff_note || "";
        document.getElementById("review-title").textContent =
            `${application.first_name} ${application.last_name} applying for ${application.animal_name}`;
        showSummary();
        showAnswers(application);
        await showDocuments(application);
        await showRequests();
        review.hidden = false;
    } catch (error) {
        accessMessage.textContent = "The application couldn't be loaded, please try again.";
    }
}

authService.onChange((user) => {
    const allowed = Boolean(user && user.isStaff);
    if (!allowed) {
        review.hidden = true;
    }
    accessMessage.textContent = allowed ? "" : "You don't have access to this page.";
    if (allowed && !loaded) {
        loaded = true;
        showApplication();
    }
});

document.getElementById("accept-button").addEventListener("click", () => changeStatus("accepted"));
document.getElementById("reject-button").addEventListener("click", () => changeStatus("rejected"));
document.getElementById("request-button").addEventListener("click", () => changeStatus("documents requested"));
