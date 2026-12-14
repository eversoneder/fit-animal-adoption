import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import { auth, db } from "./firebase.js";

const messages = {
    "auth/email-already-in-use": "An account with this email address already exists.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Use at least 6 characters.",
    "auth/invalid-credential": "The email or password is wrong.",
    "auth/too-many-requests": "Too many tries, please wait a few minutes and try again.",
    "auth/network-request-failed": "No connection, check your internet and try again."
};

class AuthService {
    async register(firstName, lastName, email, password) {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "users", result.user.uid), {
            first_name: firstName,
            last_name: lastName,
            email: email,
            role: "adopter",
            created_at: serverTimestamp()
        });
        await signOut(auth);
    }

    login(email, password) {
        return signInWithEmailAndPassword(auth, email, password);
    }

    logout() {
        return signOut(auth);
    }

    async getProfile(uid) {
        const snapshot = await getDoc(doc(db, "users", uid));
        return snapshot.exists() ? snapshot.data() : null;
    }

    onChange(callback) {
        onAuthStateChanged(auth, async (user) => {
            if (!user) {
                callback(null);
                return;
            }
            const profile = await this.getProfile(user.uid);
            callback({
                uid: user.uid,
                email: user.email,
                name: profile ? profile.first_name : user.email,
                isStaff: profile ? profile.role === "staff" : false
            });
        });
    }

    errorMessage(error) {
        return messages[error.code] || "Something went wrong, please try again.";
    }
}

export const authService = new AuthService();
