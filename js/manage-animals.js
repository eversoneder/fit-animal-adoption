import { authService } from "./auth.js";
import { animalService } from "./animals.js";
import { confirmDialog } from "./confirm.js";
import { addLabels } from "./table.js";

const manage = document.getElementById("manage");
const accessMessage = document.getElementById("access-message");
const listMessage = document.getElementById("list-message");
const rows = document.getElementById("animal-rows");
let loaded = false;

async function deleteAnimal(animal, row) {
    const sure = await confirmDialog(
        `Delete ${animal.name}? The record and its photos can't be brought back.`,
        "Yes, delete",
        "No, keep it"
    );
    if (!sure) {
        return;
    }

    try {
        await animalService.remove(animal.id);
        row.remove();
        listMessage.textContent = rows.children.length === 0 ? "No animals yet." : "";
    } catch (error) {
        listMessage.textContent = "The animal wasn't deleted, check your connection and try again.";
    }
}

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

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "danger small";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteAnimal(animal, row));

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(edit, remove);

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
        addLabels(rows.closest("table"));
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
