import { collection, doc, getDoc, getDocs, query, where, setDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-storage.js";
import { db, storage } from "./firebase.js";

class AnimalService {
    async getAvailable() {
        const available = query(collection(db, "animals"), where("status", "==", "available"));
        const snapshot = await getDocs(available);
        return snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => b.created_at.toMillis() - a.created_at.toMillis());
    }

    async getAll() {
        const snapshot = await getDocs(collection(db, "animals"));
        return snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => b.created_at.toMillis() - a.created_at.toMillis());
    }

    async getById(animalId) {
        const snapshot = await getDoc(doc(db, "animals", animalId));
        return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
    }

    uploadPhotos(animalId, photoFiles) {
        return Promise.all(photoFiles.map(async (file, index) => {
            const extension = file.type === "image/png" ? "png" : "jpg";
            const photoPath = `animals/${animalId}/photo-${index + 1}.${extension}`;
            await uploadBytes(ref(storage, photoPath), file);
            return photoPath;
        }));
    }

    deletePhotos(photoPaths) {
        return Promise.all(photoPaths.map((photoPath) => deleteObject(ref(storage, photoPath)).catch(() => {})));
    }

    async add(animal, photoFiles) {
        const animalRef = doc(collection(db, "animals"));
        const photoPaths = await this.uploadPhotos(animalRef.id, photoFiles);

        await setDoc(animalRef, {
            ...animal,
            photo_paths: photoPaths,
            created_at: serverTimestamp()
        });
    }

    async update(animalId, animal, photoFiles) {
        const changes = { ...animal };
        let oldPaths = [];

        if (photoFiles.length > 0) {
            const current = await this.getById(animalId);
            oldPaths = current.photo_paths;
            changes.photo_paths = await this.uploadPhotos(animalId, photoFiles);
        }

        await updateDoc(doc(db, "animals", animalId), changes);
        await this.deletePhotos(oldPaths.filter((path) => !changes.photo_paths.includes(path)));
    }

    async remove(animalId) {
        const animal = await this.getById(animalId);
        await this.deletePhotos(animal.photo_paths);
        await deleteDoc(doc(db, "animals", animalId));
    }

    getPhotoUrls(photoPaths) {
        return Promise.all(photoPaths.map((photoPath) => getDownloadURL(ref(storage, photoPath))));
    }
}

export const animalService = new AnimalService();
