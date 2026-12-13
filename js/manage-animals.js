import { authService } from "./auth.js";
import { animalService } from "./animals.js";

const manage = document.getElementById("manage");
const accessMessage = document.getElementById("access-message");
const listMessage = document.getElementById("list-message");
const rows = document.getElementById("animal-rows");
let loaded = false;

function createRow(animal) {
    const row = document.createElement("tr");

    for (const value of [animal.name, animal.species, animal.status]) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
    }
    row.lastChild.className = "status";

    const edit = document.createElement("a");
    edit.className = "button secondary small";
    edit.href = `animal-form.html?id=${animal.id}`;
    edit.textContent = "Edit";

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(edit);

    const cell = document.createElement("td");
    cell.append(actions);
    row.append(cell);
    return row;
}

async function showAnimals() {
    listMessage.textContent = "Loading animals...";
    try {
        const animals = await animalService.getAll();
        listMessage.textContent = animals.length === 0 ? "No animals yet." : "";
        rows.append(...animals.map(createRow));
    } catch (error) {
        listMessage.textContent = "The animals couldn't be loaded, please try again.";
    }
}

authService.onChange((user) => {
    const allowed = Boolean(user && user.isStaff);
    manage.hidden = !allowed;
    accessMessage.textContent = allowed ? "" : "You don't have access to this page.";
    if (allowed && !loaded) {
        loaded = true;
        showAnimals();
    }
});
