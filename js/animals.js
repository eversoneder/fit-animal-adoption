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
            const photoPath = `animals/${animalId}/${Date.now()}-${index + 1}.${extension}`;
            await uploadBytes(ref(storage, photoPath), file);
            return photoPath;
        }));
    }

    deletePhotos(photoPaths) {
        return Promise.all(photoPaths.map((photoPath) => deleteObject(ref(storage, photoPath)).catch(() => {})));
    }

    async savePhotos(animalId, photos) {
        const newPaths = await this.uploadPhotos(animalId, photos.filter((photo) => photo.file).map((photo) => photo.file));
        let next = 0;
        return photos.map((photo) => photo.file ? newPaths[next++] : photo.path);
    }

    async add(animal, photos) {
        const animalRef = doc(collection(db, "animals"));
        const photoPaths = await this.savePhotos(animalRef.id, photos);

        await setDoc(animalRef, {
            ...animal,
            photo_paths: photoPaths,
            created_at: serverTimestamp()
        });
    }

    async update(animalId, animal, photos) {
        const current = await this.getById(animalId);
        const photoPaths = await this.savePhotos(animalId, photos);

        await updateDoc(doc(db, "animals", animalId), {
            ...animal,
            photo_paths: photoPaths
        });
        await this.deletePhotos(current.photo_paths.filter((path) => !photoPaths.includes(path)));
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
