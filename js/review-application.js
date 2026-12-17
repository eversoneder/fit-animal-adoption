import { authService } from "./auth.js";
import { applicationService } from "./applications.js";
import { confirmDialog } from "./confirm.js";
import { clearErrors, showFieldError, showFormMessage } from "./form.js";
import { statusLabel, formatDate, formatDateTime } from "./format.js";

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

        const sent = document.createElement("span");
        sent.textContent = `Sent ${formatDateTime(item.uploaded_at)}`;

        const info = document.createElement("div");
        info.className = "document-info";
        info.append(label, fileName, sent);

        const request = requests.find((entry) => entry.id === item.request_id);
        if (request) {
            const reason = document.createElement("span");
            reason.textContent = `Asked for on ${formatDateTime(request.requested_at)}: ${request.note}`;
            info.append(reason);
            label.append(" ", createRequestNumber(requests.indexOf(request) + 1));
            entry.classList.add("answers-request");
        }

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

function createRequestNumber(number) {
    const badge = document.createElement("span");
    badge.className = "request-number";
    badge.textContent = `Request ${number}`;
    return badge;
}

const requestLabels = {
    open: "Waiting for documents",
    answered: "Documents sent",
    cancelled: "Cancelled"
};

function requestDates(request) {
    const dates = [`Requested ${formatDateTime(request.requested_at)}`];
    if (request.status === "answered" && request.answered_at) {
        dates.push(`sent ${formatDateTime(request.answered_at)}`);
    }
    if (request.status === "cancelled") {
        dates.push(`cancelled ${formatDateTime(request.updated_at)}`);
    }
    return dates.join(", ");
}

function createRequestItem(request, index) {
    const entry = document.createElement("li");
    if (request.status === "answered") {
        entry.className = "answered";
    }

    const heading = document.createElement("strong");
    heading.append(createRequestNumber(index + 1), ` ${requestLabels[request.status]}`);

    const dates = document.createElement("div");
    dates.className = "request-dates";
    dates.textContent = requestDates(request);

    const note = document.createElement("p");
    note.textContent = request.note;

    entry.append(heading, dates, note);

    if (request.status === "open") {
        const actions = document.createElement("div");
        actions.className = "actions";

        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "small secondary";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => startEditing(entry, request));

        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "small danger";
        cancel.textContent = "Cancel request";
        cancel.addEventListener("click", () => cancelRequest(request));

        actions.append(edit, cancel);
        entry.append(actions);
    }
    return entry;
}

function startEditing(entry, request) {
    const field = document.createElement("textarea");
    field.rows = 3;
    field.maxLength = 500;
    field.value = request.note;

    const message = document.createElement("p");
    message.className = "form-message";
    message.setAttribute("role", "alert");

    const save = document.createElement("button");
    save.type = "button";
    save.className = "small";
    save.textContent = "Save";
    save.addEventListener("click", () => saveEdit(request, field, message));

    const back = document.createElement("button");
    back.type = "button";
    back.className = "small secondary";
    back.textContent = "Back";
    back.addEventListener("click", showRequests);

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(save, back);

    entry.querySelector("p").replaceWith(field, message);
    entry.querySelector(".actions").replaceWith(actions);
    field.focus();
}

async function saveEdit(request, field, message) {
    const note = field.value.trim();
    if (note === "") {
        message.textContent = "Add a note for the adopter.";
        return;
    }
    try {
        await applicationService.editRequest(currentApplication, request, note);
        currentApplication.staff_note = note;
        await showRequests();
        document.getElementById("status-result").textContent = "The request was updated.";
    } catch (error) {
        message.textContent = "The request wasn't changed, check your connection and try again.";
    }
}

async function cancelRequest(request) {
    const question = "Cancel this request? The adopter won't see it any more and the application goes back to pending.";
    if (!await confirmDialog(question, "Yes, cancel request", "No, keep it")) {
        return;
    }
    try {
        await applicationService.cancelRequest(currentApplication, request);
        currentApplication.status = "pending";
        currentApplication.staff_note = "";
        statusForm.elements.staff_note.value = "";
        showSummary();
        showDecision();
        await showRequests();
        document.getElementById("status-result").textContent = "The request was cancelled.";
    } catch (error) {
        showFormMessage(statusForm, "The request wasn't cancelled, check your connection and try again.");
    }
}

async function showRequests() {
    const list = document.getElementById("request-history");
    requests = await applicationService.getRequests(currentApplication.id);

    document.getElementById("requests-heading").textContent =
        requests.length === 0 ? "Document requests" : `Document requests (${requests.length})`;
    document.getElementById("requests-empty").hidden = requests.length > 0;
    list.replaceChildren(...requests.map(createRequestItem));
}

function showDecision() {
    const status = currentApplication.status;
    const decided = status === "accepted" || status === "rejected";
    document.getElementById("status-fields").hidden = status === "rejected";
    document.getElementById("status-buttons").hidden = decided;
    document.getElementById("decision-buttons").hidden = !decided;
    document.getElementById("free-button").hidden = status !== "accepted";

    const text = document.getElementById("decision-text");
    text.hidden = !decided;
    text.textContent = `This application was ${status} on ${formatDateTime(currentApplication.updated_at)}.`;

    const note = document.getElementById("decision-note");
    note.hidden = !decided || !currentApplication.staff_note;
    note.textContent = `Message to the adopter: ${currentApplication.staff_note}`;
    statusForm.elements.staff_note.value = "";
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
        question: "Reject this application? The adopter will see it as rejected, with your message.",
        yes: "Yes, reject"
    }
};

async function changeStatus(status) {
    clearErrors(statusForm);
    document.getElementById("status-result").textContent = "";
    const note = statusForm.elements.staff_note.value.trim();

    if ((status === "documents requested" || status === "rejected") && note === "") {
        showFieldError(statusForm.elements.staff_note, "Add a message for the adopter.");
        return;
    }
    if (status === "documents requested" && requests.some((item) => item.status === "open")) {
        showFormMessage(statusForm, "A request is already open. Edit or cancel it first.");
        return;
    }
    await applyStatus(status, note, changes[status]);
}

async function applyStatus(status, note, confirmation) {
    if (confirmation && !await confirmDialog(confirmation.question, confirmation.yes, "No, go back")) {
        return;
    }

    const wasAccepted = currentApplication.status === "accepted";
    try {
        const released = await applicationService.setStatus(currentApplication, status, note);
        currentApplication = await applicationService.getById(currentApplication.id);
        statusForm.elements.staff_note.value = "";
        showSummary();
        showDecision();
        await showRequests();

        let result = `Status changed to ${statusLabel(status).toLowerCase()}.`;
        if (wasAccepted) {
            result += released ? " The animal is available on the website again." : " The animal's status wasn't changed.";
        }
        document.getElementById("status-result").textContent = result;
    } catch (error) {
        showFormMessage(statusForm, "The status wasn't changed, check your connection and try again.");
    }
}

async function reopen() {
    clearErrors(statusForm);
    document.getElementById("status-result").textContent = "";
    const question = currentApplication.status === "accepted"
        ? "Reopen this application? It goes back to pending and the animal is available on the website again."
        : "Reopen this application? It goes back to pending.";
    await applyStatus("pending", "", { question: question, yes: "Yes, reopen" });
}

async function rejectAndFree() {
    clearErrors(statusForm);
    document.getElementById("status-result").textContent = "";
    const note = statusForm.elements.staff_note.value.trim();
    if (note === "") {
        showFieldError(statusForm.elements.staff_note, "Add a message for the adopter.");
        return;
    }
    await applyStatus("rejected", note, {
        question: "Reject this application? The adopter will see it as rejected with your message, and the animal is available on the website again.",
        yes: "Yes, reject"
    });
}

async function showApplication() {
    try {
        const application = applicationId ? await applicationService.getById(applicationId) : null;
        if (!application) {
            accessMessage.textContent = "This application wasn't found.";
            return;
        }

        currentApplication = application;
        document.getElementById("review-title").textContent =
            `${application.first_name} ${application.last_name} applying for ${application.animal_name}`;
        showSummary();
        showDecision();
        showAnswers(application);
        await showRequests();
        await showDocuments(application);
        review.hidden = false;
        if (application.new_documents) {
            applicationService.markSeen(application.id).catch(() => {});
        }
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
document.getElementById("reopen-button").addEventListener("click", reopen);
document.getElementById("free-button").addEventListener("click", rejectAndFree);
