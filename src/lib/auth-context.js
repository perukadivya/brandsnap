'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    signOut,
    updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';

const AuthContext = createContext({});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchUserProfile = async (uid) => {
        try {
            const docRef = doc(db, 'users', uid);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                setUserProfile(docSnap.data());
                return docSnap.data();
            }
            return null;
        } catch (error) {
            console.error('Error fetching user profile:', error);
            return null;
        }
    };

    const createUserProfile = async (user, extras = {}) => {
        try {
            const docRef = doc(db, 'users', user.uid);
            const existing = await getDoc(docRef);
            if (!existing.exists()) {
                const profile = {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName || extras.displayName || '',
                    photoURL: user.photoURL || '',
                    credits: 3,
                    totalCreditsUsed: 0,
                    totalCreditsPurchased: 0,
                    createdAt: serverTimestamp(),
                    lastLoginAt: serverTimestamp(),
                };
                await setDoc(docRef, profile);
                setUserProfile(profile);
                return profile;
            } else {
                await setDoc(docRef, { lastLoginAt: serverTimestamp() }, { merge: true });
                const data = existing.data();
                setUserProfile(data);
                return data;
            }
        } catch (error) {
            console.error('Error creating user profile:', error);
        }
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setUser(user);
                await fetchUserProfile(user.uid);
            } else {
                setUser(null);
                setUserProfile(null);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const signup = async (email, password, displayName) => {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        if (displayName) {
            await updateProfile(result.user, { displayName });
        }
        await createUserProfile(result.user, { displayName });
        return result;
    };

    const login = async (email, password) => {
        const result = await signInWithEmailAndPassword(auth, email, password);
        await createUserProfile(result.user);
        return result;
    };

    const loginWithGoogle = async () => {
        const result = await signInWithPopup(auth, googleProvider);
        await createUserProfile(result.user);
        return result;
    };

    const logout = async () => {
        await signOut(auth);
    };

    const refreshProfile = async () => {
        if (user) {
            return await fetchUserProfile(user.uid);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                userProfile,
                loading,
                signup,
                login,
                loginWithGoogle,
                logout,
                refreshProfile,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
