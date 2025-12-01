import React, { createContext, useState, useEffect, useContext } from "react";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider
} from "firebase/auth";
import { auth, googleProvider } from "../firebase-config";
import axios from "axios";

const AuthContext = createContext();
const API_URL = process.env.REACT_APP_BACKEND_URL + "/api";

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fallback timeout to prevent infinite loading
  useEffect(() => {
    const timeout = setTimeout(() => {
      console.warn("Auth loading timeout reached, forcing loading to false");
      setLoading(false);
    }, 10000); // 10 second timeout

    return () => clearTimeout(timeout);
  }, []);

  // Signup
  async function signup(email, password, role, displayName) {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    // Create backend profile
    const token = await result.user.getIdToken();
    await axios.post(
      `${API_URL}/auth/register`,
      { email, role, displayName },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return result;
  }

  // Login
  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // Google Login
  async function googleLogin(role = "student") {
    const result = await signInWithPopup(auth, googleProvider);
    // Check if profile exists, if not create it
    const token = await result.user.getIdToken();
    try {
      await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (e) {
      // Profile doesn't exist, create it
      await axios.post(
        `${API_URL}/auth/register`,
        { email: result.user.email, role, displayName: result.user.displayName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    }
    return result;
  }

  // Logout
  function logout() {
    setUserProfile(null);
    return signOut(auth);
  }

  useEffect(() => {
    let unsubscribe;
    
    try {
      unsubscribe = onAuthStateChanged(auth, async (user) => {
        setCurrentUser(user);
        if (user) {
          try {
            const token = await user.getIdToken();
            const res = await axios.get(`${API_URL}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setUserProfile(res.data);
          } catch (e) {
            console.error("Failed to fetch profile", e);
          }
        } else {
          setUserProfile(null);
        }
        setLoading(false);
      });
    } catch (error) {
      console.error("Firebase auth initialization error:", error);
      // Set loading to false even if Firebase fails
      setLoading(false);
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  const value = {
    currentUser,
    userProfile,
    signup,
    login,
    googleLogin,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
