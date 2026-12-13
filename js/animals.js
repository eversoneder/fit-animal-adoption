import { collection, doc, getDocs, query, where, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-storage.js";
import { db, storage } from "./firebase.js";

class AnimalService {
    async getAvailable() {
        const available = query(collection(db, "animals"), where("status", "==", "available"));
        const snapshot = await getDocs(available);
        return snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => b.created_at.toMillis() - a.created_at.toMillis());
    }

    async add(animal, photoFiles) {
        const animalRef = doc(collection(db, "animals"));

        const photoPaths = await Promise.all(photoFiles.map(async (file, index) => {
            const extension = file.type === "image/png" ? "png" : "jpg";
            const photoPath = `animals/${animalRef.id}/photo-${index + 1}.${extension}`;
            await uploadBytes(ref(storage, photoPath), file);
            return photoPath;
        }));

        await setDoc(animalRef, {
            ...animal,
            photo_paths: photoPaths,
            created_at: serverTimestamp()
        });
    }

    getPhotoUrls(photoPaths) {
        return Promise.all(photoPaths.map((photoPath) => getDownloadURL(ref(storage, photoPath))));
    }
}

export const animalService = new AnimalService();
