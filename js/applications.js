import { collection, doc, getDocs, query, where, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import { ref, uploadBytesResumable } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-storage.js";
import { db, storage } from "./firebase.js";

const openStatuses = ["pending", "documents requested"];
const extensions = { "image/png": "png", "application/pdf": "pdf" };

class ApplicationService {
    async getMine(userId) {
        const mine = query(collection(db, "applications"), where("user_id", "==", userId));
        const snapshot = await getDocs(mine);
        return snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => b.submitted_at.toMillis() - a.submitted_at.toMillis());
    }

    async hasOpenApplication(userId, animalId) {
        const applications = await this.getMine(userId);
        return applications.some((item) => item.animal_id === animalId && openStatuses.includes(item.status));
    }

    uploadFile(path, file, onBytes) {
        return new Promise((resolve, reject) => {
            const task = uploadBytesResumable(ref(storage, path), file);
            task.on("state_changed", (snapshot) => onBytes(snapshot.bytesTransferred), reject, resolve);
        });
    }

    async submit(userId, animal, answers, files, onProgress) {
        const applicationRef = doc(collection(db, "applications"));
        const totalBytes = files.reduce((sum, item) => sum + item.file.size, 0);
        const sentBytes = files.map(() => 0);

        const paths = await Promise.all(files.map(async (item, index) => {
            const extension = extensions[item.file.type] || "jpg";
            const path = `applications/${userId}/${applicationRef.id}/${item.docType}-${Date.now()}.${extension}`;
            await this.uploadFile(path, item.file, (bytes) => {
                sentBytes[index] = bytes;
                onProgress(Math.round(sentBytes.reduce((sum, value) => sum + value, 0) / totalBytes * 100));
            });
            return path;
        }));

        const batch = writeBatch(db);
        batch.set(applicationRef, {
            ...answers,
            user_id: userId,
            animal_id: animal.id,
            animal_name: animal.name,
            status: "pending",
            submitted_at: serverTimestamp(),
            updated_at: serverTimestamp()
        });
        files.forEach((item, index) => {
            batch.set(doc(collection(applicationRef, "documents")), {
                doc_type: item.docType,
                storage_path: paths[index],
                file_name: item.file.name,
                uploaded_at: serverTimestamp()
            });
        });
        await batch.commit();
        return applicationRef.id;
    }
}

export const applicationService = new ApplicationService();
