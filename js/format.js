export function animalFacts(animal) {
    return [animal.species, animal.breed, animal.age_group, animal.size]
        .filter(Boolean)
        .join(" · ");
}
