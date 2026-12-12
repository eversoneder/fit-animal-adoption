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

    async add(animal, photoFile) {
        const animalRef = doc(collection(db, "animals"));
        let photoPath = "";

        if (photoFile) {
            const extension = photoFile.type === "image/png" ? "png" : "jpg";
            photoPath = `animals/${animalRef.id}/photo.${extension}`;
            await uploadBytes(ref(storage, photoPath), photoFile);
        }

        await setDoc(animalRef, {
            ...animal,
            photo_path: photoPath,
            created_at: serverTimestamp()
        });
    }

    getPhotoUrl(photoPath) {
        return getDownloadURL(ref(storage, photoPath));
    }
}

export const animalService = new AnimalService();
