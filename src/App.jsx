import React, { createContext, useContext, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
} from "firebase/auth";
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "./firebase";

const AuthContext = createContext();

const isValidInstitutionalEmail = (email) =>
  /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)*ac\.bd$/i.test(email.trim());

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const register = async (email, password) => {
    if (!isValidInstitutionalEmail(email)) {
      throw new Error("Only institutional emails ending in @ac.bd are allowed.");
    }
    const res = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(res.user);
    await signOut(auth);
  };

  const login = async (email, password) => {
    if (!isValidInstitutionalEmail(email)) {
      throw new Error("Only institutional emails ending in @ac.bd are allowed.");
    }
    const res = await signInWithEmailAndPassword(auth, email, password);
    if (!res.user.emailVerified) {
      await signOut(auth);
      throw new Error("Please verify your email address from your inbox before signing in.");
    }
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

const useAuth = () => useContext(AuthContext);

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user || !user.emailVerified || !isValidInstitutionalEmail(user.email)) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

const styles = {
  page: { fontFamily: "system-ui, -apple-system, sans-serif", backgroundColor: "#f8fafc", minHeight: "100vh", color: "#0f172a", margin: 0 },
  nav: { backgroundColor: "#ffffff", borderBottom: "1px solid #e2e8f0", padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" },
  brand: { fontSize: "20px", fontWeight: "700", color: "#0f172a", textDecoration: "none" },
  navLinks: { display: "flex", gap: "18px", alignItems: "center" },
  link: { textDecoration: "none", color: "#475569", fontWeight: "500" },
  activeLink: { textDecoration: "none", color: "#2563eb", fontWeight: "700" },
  container: { maxWidth: "850px", margin: "0 auto", padding: "40px 20px" },
  card: { backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "28px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
  input: { width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "15px", marginBottom: "14px", boxSizing: "border-box" },
  btn: { backgroundColor: "#0f172a", color: "#ffffff", border: "none", padding: "12px 20px", borderRadius: "8px", fontSize: "15px", fontWeight: "600", cursor: "pointer" },
  btnOutline: { backgroundColor: "#ffffff", color: "#0f172a", border: "1px solid #cbd5e1", padding: "10px 16px", borderRadius: "8px", fontSize: "14px", fontWeight: "600", cursor: "pointer", textDecoration: "none" },
  btnDanger: { backgroundColor: "#ef4444", color: "#ffffff", border: "none", padding: "8px 14px", borderRadius: "6px", fontSize: "13px", cursor: "pointer" },
  alertErr: { backgroundColor: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "12px", borderRadius: "8px", marginBottom: "16px", fontSize: "14px" },
  alertOk: { backgroundColor: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0", padding: "12px", borderRadius: "8px", marginBottom: "16px", fontSize: "14px" },
};

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>Campus Workspace</Link>
      <div style={styles.navLinks}>
        <NavLink to="/" style={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>Home</NavLink>
        {user && user.emailVerified ? (
          <>
            <NavLink to="/dashboard" style={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>Dashboard</NavLink>
            <NavLink to="/notes" style={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>My Notes</NavLink>
            <span style={{ fontSize: "13px", color: "#64748b" }}>{user.email}</span>
            <button onClick={handleLogout} style={styles.btnOutline}>Sign Out</button>
          </>
        ) : (
          <>
            <NavLink to="/login" style={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>Login</NavLink>
            <NavLink to="/register" style={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>Register</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}

function Home() {
  const { user } = useAuth();
  return (
    <div style={{ ...styles.container, textAlign: "center", paddingTop: "70px" }}>
      <h1 style={{ fontSize: "36px", marginBottom: "16px" }}>IIUC Campus Workspace & Cloud Notes</h1>
      <p style={{ fontSize: "18px", color: "#475569", maxWidth: "600px", margin: "0 auto 30px" }}>
        A secure academic workspace for students to manage personal lecture notes using institutional credentials (@ac.bd).
      </p>
      <div style={{ display: "flex", gap: "14px", justifyContent: "center" }}>
        {user && user.emailVerified ? (
          <Link to="/dashboard" style={{ ...styles.btn, textDecoration: "none" }}>Go to Dashboard</Link>
        ) : (
          <>
            <Link to="/login" style={{ ...styles.btn, textDecoration: "none" }}>Sign In</Link>
            <Link to="/register" style={styles.btnOutline}>Create Account</Link>
          </>
        )}
      </div>
    </div>
  );
}

function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const { register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await register(email, password);
      setMsg("Registration successful! Check your institutional inbox to verify your email before signing in.");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ maxWidth: "420px", margin: "50px auto", padding: "0 16px" }}>
      <div style={styles.card}>
        <h2 style={{ marginTop: 0 }}>Institutional Registration</h2>
        {error && <div style={styles.alertErr}>{error}</div>}
        {msg && <div style={styles.alertOk}>{msg}</div>}
        <form onSubmit={handleSubmit}>
          <input style={styles.input} type="email" placeholder="student@ugrad.iiuc.ac.bd" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input style={styles.input} type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" style={{ ...styles.btn, width: "100%" }}>Register</button>
        </form>
        <p style={{ fontSize: "14px", textAlign: "center", marginTop: "16px", color: "#64748b" }}>
          Already registered? <Link to="/login">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ maxWidth: "420px", margin: "50px auto", padding: "0 16px" }}>
      <div style={styles.card}>
        <h2 style={{ marginTop: 0 }}>Institutional Sign In</h2>
        {error && <div style={styles.alertErr}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <input style={styles.input} type="email" placeholder="student@ugrad.iiuc.ac.bd" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input style={styles.input} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" style={{ ...styles.btn, width: "100%" }}>Sign In</button>
        </form>
        <p style={{ fontSize: "14px", textAlign: "center", marginTop: "16px", color: "#64748b" }}>
          Need an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const q = query(collection(db, "notes"), where("userId", "==", user.uid));
      const snap = await getDocs(q);
      setCount(snap.size);
    };
    load();
  }, [user]);

  return (
    <div style={styles.container}>
      <h1 style={{ marginBottom: "6px" }}>Student Dashboard</h1>
      <p style={{ color: "#64748b", marginBottom: "28px" }}>Signed in as: <strong>{user?.email}</strong></p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
        <div style={styles.card}>
