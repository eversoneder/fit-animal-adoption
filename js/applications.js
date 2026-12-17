import { collection, doc, getDoc, getDocs, query, where, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import { ref, uploadBytesResumable, getDownloadURL } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-storage.js";
import { db, storage } from "./firebase.js";
import { animalService } from "./animals.js";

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

    async getAll() {
        const snapshot = await getDocs(collection(db, "applications"));
        return snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => b.submitted_at.toMillis() - a.submitted_at.toMillis());
    }

    async getById(applicationId) {
        const snapshot = await getDoc(doc(db, "applications", applicationId));
        return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
    }

    async getDocuments(applicationId) {
        const snapshot = await getDocs(collection(db, "applications", applicationId, "documents"));
        return snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => a.uploaded_at.toMillis() - b.uploaded_at.toMillis());
    }

    getFileUrl(storagePath) {
        return getDownloadURL(ref(storage, storagePath));
    }

    async getRequests(applicationId) {
        const snapshot = await getDocs(collection(db, "applications", applicationId, "requests"));
        return snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => a.requested_at.toMillis() - b.requested_at.toMillis());
    }

    async setStatus(application, status, note) {
        const batch = writeBatch(db);
        batch.update(doc(db, "applications", application.id), {
            status: status,
            staff_note: note,
            updated_at: serverTimestamp()
        });

        if (status === "documents requested") {
            batch.set(doc(collection(db, "applications", application.id, "requests")), {
                note: note,
                status: "open",
                requested_at: serverTimestamp(),
                updated_at: serverTimestamp()
            });
        } else {
            const requests = await this.getRequests(application.id);
            requests.filter((item) => item.status === "open").forEach((item) => {
                batch.update(doc(db, "applications", application.id, "requests", item.id), {
                    status: "cancelled",
                    updated_at: serverTimestamp()
                });
            });
        }

        let released = false;
        if (status === "accepted") {
            const animal = await animalService.getById(application.animal_id);
            if (animal && animal.status === "available") {
                batch.update(doc(db, "animals", animal.id), { status: "reserved" });
            }
        } else if (application.status === "accepted") {
            released = await this.releaseAnimal(application, batch);
        }
        await batch.commit();
        return released;
    }

    async releaseAnimal(application, batch) {
        const animal = await animalService.getById(application.animal_id);
        if (!animal || animal.status !== "reserved") {
            return false;
        }
        const accepted = query(
            collection(db, "applications"),
            where("animal_id", "==", animal.id),
            where("status", "==", "accepted")
        );
        const snapshot = await getDocs(accepted);
        if (snapshot.docs.some((item) => item.id !== application.id)) {
            return false;
        }
        batch.update(doc(db, "animals", animal.id), { status: "available" });
        return true;
    }

    async markSeen(applicationId) {
        const batch = writeBatch(db);
        batch.update(doc(db, "applications", applicationId), { new_documents: false });
        await batch.commit();
    }

    async editRequest(application, request, note) {
        const batch = writeBatch(db);
        batch.update(doc(db, "applications", application.id, "requests", request.id), {
            note: note,
            updated_at: serverTimestamp()
        });
        batch.update(doc(db, "applications", application.id), {
            staff_note: note,
            updated_at: serverTimestamp()
        });
        await batch.commit();
    }

    async cancelRequest(application, request) {
        const batch = writeBatch(db);
        batch.update(doc(db, "applications", application.id, "requests", request.id), {
            status: "cancelled",
            updated_at: serverTimestamp()
        });
        batch.update(doc(db, "applications", application.id), {
            status: "pending",
            staff_note: "",
            updated_at: serverTimestamp()
        });
        await batch.commit();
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

    async addDocuments(userId, applicationId, files, request) {
        const paths = await Promise.all(files.map(async (file, index) => {
            const extension = extensions[file.type] || "jpg";
            const path = `applications/${userId}/${applicationId}/other-${Date.now()}-${index + 1}.${extension}`;
            await this.uploadFile(path, file, () => {});
            return path;
        }));

        const batch = writeBatch(db);
        files.forEach((file, index) => {
            batch.set(doc(collection(db, "applications", applicationId, "documents")), {
                doc_type: "other",
                storage_path: paths[index],
                file_name: file.name,
                uploaded_at: serverTimestamp(),
                ...(request && { request_id: request.id })
            });
        });
        batch.update(doc(db, "applications", applicationId), {
            status: "pending",
            new_documents: true,
            updated_at: serverTimestamp()
        });
        if (request) {
            batch.update(doc(db, "applications", applicationId, "requests", request.id), {
                status: "answered",
                answered_at: serverTimestamp(),
                updated_at: serverTimestamp()
            });
        }
        await batch.commit();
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
