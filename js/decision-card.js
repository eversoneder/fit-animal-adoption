import { formatDateTime } from "./format.js";

const sadFace = `<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#fff" stroke="#b00020" stroke-width="3"/><circle cx="17" cy="20" r="2.6" fill="#b00020"/><circle cx="31" cy="20" r="2.6" fill="#b00020"/><path d="M15 34c2.5-5 15.5-5 18 0" fill="none" stroke="#b00020" stroke-width="3" stroke-linecap="round"/></svg>`;

export function createDecisionCard(application, photoUrl) {
    const accepted = application.status === "accepted";
    const card = document.createElement("div");
    card.className = `decision-card ${application.status}`;

    const picture = document.createElement("div");
    picture.className = "decision-picture";
    if (photoUrl) {
        const image = document.createElement("img");
        image.src = photoUrl;
        image.alt = application.animal_name;
        picture.append(image);
    }
    if (!accepted) {
        const face = document.createElement("span");
        face.className = photoUrl ? "sad-badge" : "";
        face.innerHTML = sadFace;
        picture.append(face);
    }

    const text = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = accepted ? "Congratulations!" : "Sorry, this one wasn't accepted";

    const summary = document.createElement("p");
    summary.textContent = accepted
        ? `Your application to adopt ${application.animal_name} was accepted on ${formatDateTime(application.updated_at)}.`
        : `Your application for ${application.animal_name} was not accepted. The decision was made on ${formatDateTime(application.updated_at)}.`;
    text.append(heading, summary);

    if (application.staff_note) {
        const label = document.createElement("strong");
        label.textContent = "Message from the charity:";
        const note = document.createElement("p");
        note.textContent = application.staff_note;
        text.append(label, note);
    }

    card.append(picture, text);
    return card;
}
