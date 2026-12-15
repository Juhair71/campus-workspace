import React, { createContext, useContext, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendEmailVerification } from "firebase/auth";
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";

const AuthContext = createContext();
const isValidEmail = (email) => /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)*ac\.bd$/i.test(email.trim());

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); });
    return () => unsub();
  }, []);

  const register = async (email, password) => {
    if (!isValidEmail(email)) throw new Error("Only institutional emails ending in @ac.bd are allowed.");
    const res = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(res.user);
    await signOut(auth);
  };

  const login = async (email, password) => {
    if (!isValidEmail(email)) throw new Error("Only institutional emails ending in @ac.bd are allowed.");
    const res = await signInWithEmailAndPassword(auth, email, password);
    if (!res.user.emailVerified) {
      await signOut(auth);
      throw new Error("Please verify your email from your inbox before signing in.");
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
  if (!user || !user.emailVerified || !isValidEmail(user.email)) return <Navigate to="/login" replace />;
  return children;
}

const s = {
  page: { fontFamily: "system-ui, sans-serif", background: "#f8fafc", minHeight: "100vh", color: "#0f172a", margin: 0 },
  nav: { background: "#fff", borderBottom: "1px solid #e2e8f0", padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" },
  brand: { fontSize: "20px", fontWeight: "700", color: "#0f172a", textDecoration: "none" },
  links: { display: "flex", gap: "16px", alignItems: "center" },
  link: { textDecoration: "none", color: "#475569", fontWeight: "500" },
  active: { textDecoration: "none", color: "#2563eb", fontWeight: "700" },
  box: { maxWidth: "850px", margin: "0 auto", padding: "40px 20px" },
  card: { background: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
  input: { width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "15px", marginBottom: "14px", boxSizing: "border-box" },
  btn: { background: "#0f172a", color: "#fff", border: "none", padding: "12px 20px", borderRadius: "8px", fontSize: "15px", fontWeight: "600", cursor: "pointer", textDecoration: "none", display: "inline-block" },
  btnOut: { background: "#fff", color: "#0f172a", border: "1px solid #cbd5e1", padding: "9px 16px", borderRadius: "8px", fontSize: "14px", fontWeight: "600", cursor: "pointer", textDecoration: "none" },
  btnDel: { background: "#ef4444", color: "#fff", border: "none", padding: "8px 14px", borderRadius: "6px", fontSize: "13px", cursor: "pointer" },
  err: { background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "12px", borderRadius: "8px", marginBottom: "16px", fontSize: "14px" },
  ok: { background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0", padding: "12px", borderRadius: "8px", marginBottom: "16px", fontSize: "14px" },
};
function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <nav style={s.nav}>
      <Link to="/" style={s.brand}>Campus Workspace</Link>
      <div style={s.links}>
        <NavLink to="/" style={({ isActive }) => isActive ? s.active : s.link}>Home</NavLink>
        {user && user.emailVerified ? (
          <>
            <NavLink to="/dashboard" style={({ isActive }) => isActive ? s.active : s.link}>Dashboard</NavLink>
            <NavLink to="/notes" style={({ isActive }) => isActive ? s.active : s.link}>My Notes</NavLink>
            <span style={{ fontSize: "13px", color: "#64748b" }}>{user.email}</span>
            <button onClick={async () => { await logout(); navigate("/login"); }} style={s.btnOut}>Sign Out</button>
          </>
        ) : (
          <>
            <NavLink to="/login" style={({ isActive }) => isActive ? s.active : s.link}>Login</NavLink>
            <NavLink to="/register" style={({ isActive }) => isActive ? s.active : s.link}>Register</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}

function Home() {
  const { user } = useAuth();
  return (
    <div style={{ ...s.box, textAlign: "center", paddingTop: "70px" }}>
      <h1 style={{ fontSize: "34px", marginBottom: "16px" }}>IIUC Campus Workspace & Cloud Notes</h1>
      <p style={{ fontSize: "17px", color: "#475569", maxWidth: "580px", margin: "0 auto 28px" }}>
        Manage personal academic notes securely using your institutional credentials (@ac.bd).
      </p>
      <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
        {user && user.emailVerified ? (
          <Link to="/dashboard" style={s.btn}>Go to Dashboard</Link>
        ) : (
          <>
            <Link to="/login" style={s.btn}>Sign In</Link>
            <Link to="/register" style={s.btnOut}>Create Account</Link>
          </>
        )}
      </div>
    </div>
  );
}

function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const { register } = useAuth();

  const onSubmit = async (e) => {
    e.preventDefault(); setErr(""); setMsg("");
    try {
      await register(email, password);
      setMsg("Registration successful! Verify your email from inbox before signing in.");
      setEmail(""); setPassword("");
    } catch (e) { setErr(e.message); }
  };

  return (
    <div style={{ maxWidth: "420px", margin: "50px auto", padding: "0 16px" }}>
      <div style={s.card}>
        <h2 style={{ marginTop: 0 }}>Institutional Registration</h2>
        {err && <div style={s.err}>{err}</div>}
        {msg && <div style={s.ok}>{msg}</div>}
        <form onSubmit={onSubmit}>
          <input style={s.input} type="email" placeholder="student@ugrad.iiuc.ac.bd" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input style={s.input} type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" style={{ ...s.btn, width: "100%" }}>Register</button>
        </form>
        <p style={{ fontSize: "14px", textAlign: "center", marginTop: "16px", color: "#64748b" }}>Already registered? <Link to="/login">Sign In</Link></p>
      </div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault(); setErr("");
    try { await login(email, password); navigate("/dashboard"); }
    catch (e) { setErr(e.message); }
  };

  return (
    <div style={{ maxWidth: "420px", margin: "50px auto", padding: "0 16px" }}>
      <div style={s.card}>
        <h2 style={{ marginTop: 0 }}>Institutional Sign In</h2>
        {err && <div style={s.err}>{err}</div>}
        <form onSubmit={onSubmit}>
          <input style={s.input} type="email" placeholder="student@ugrad.iiuc.ac.bd" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input style={s.input} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" style={{ ...s.btn, width: "100%" }}>Sign In</button>
        </form>
        <p style={{ fontSize: "14px", textAlign: "center", marginTop: "16px", color: "#64748b" }}>Need an account? <Link to="/register">Register</Link></p>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    getDocs(query(collection(db, "notes"), where("userId", "==", user.uid))).then((snap) => setCount(snap.size));
  }, [user]);

  return (
    <div style={s.box}>
      <h1 style={{ marginBottom: "6px" }}>Student Dashboard</h1>
      <p style={{ color: "#64748b", marginBottom: "28px" }}>Signed in as: <strong>{user?.email}</strong></p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
        <div style={s.card}>
          <h3 style={{ marginTop: 0, color: "#475569" }}>Total Personal Notes</h3>
          <div style={{ fontSize: "38px", fontWeight: "700", color: "#2563eb" }}>{count}</div>
          <p style={{ fontSize: "13px", color: "#64748b" }}>Synced with Cloud Firestore</p>
        </div>
        <div style={s.card}>
          <h3 style={{ marginTop: 0, color: "#475569" }}>Workspace Actions</h3>
          <p style={{ fontSize: "14px", color: "#64748b", marginBottom: "20px" }}>Create, edit, or delete your academic notes.</p>
          <Link to="/notes" style={s.btn}>Open My Notes</Link>
        </div>
      </div>
    </div>
  );
}

function Notes() {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editId, setEditId] = useState(null);

  const loadNotes = async () => {
    if (!user) return;
    const snap = await getDocs(query(collection(db, "notes"), where("userId", "==", user.uid)));
    setNotes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  };

  useEffect(() => { loadNotes(); }, [user]);

  const onSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    if (editId) {
      await updateDoc(doc(db, "notes", editId), { title, content });
      setEditId(null);
    } else {
      await addDoc(collection(db, "notes"), { title, content, userId: user.uid, createdAt: serverTimestamp() });
    }
    setTitle(""); setContent(""); loadNotes();
  };

  return (
    <div style={s.box}>
      <h1 style={{ marginBottom: "20px" }}>My Personal Notes</h1>
      <div style={{ ...s.card, marginBottom: "28px" }}>
        <h3 style={{ marginTop: 0 }}>{editId ? "Edit Note" : "Create New Note"}</h3>
        <form onSubmit={onSave}>
          <input style={s.input} placeholder="Note Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <textarea style={{ ...s.input, minHeight: "90px" }} placeholder="Write your note here..." value={content} onChange={(e) => setContent(e.target.value)} required />
          <div style={{ display: "flex", gap: "10px" }}>
            <button type="submit" style={s.btn}>{editId ? "Update Note" : "Add Note"}</button>
            {editId && <button type="button" style={s.btnOut} onClick={() => { setEditId(null); setTitle(""); setContent(""); }}>Cancel</button>}
          </div>
        </form>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
        {notes.length === 0 ? <p style={{ color: "#64748b" }}>No notes yet. Create your first note above!</p> : notes.map((n) => (
          <div key={n.id} style={s.card}>
            <h3 style={{ marginTop: 0, marginBottom: "8px" }}>{n.title}</h3>
            <p style={{ color: "#334155", fontSize: "14px", whiteSpace: "pre-wrap", marginBottom: "16px" }}>{n.content}</p>
            <div style={{ display: "flex", gap: "8px" }}>
              <button style={s.btnOut} onClick={() => { setEditId(n.id); setTitle(n.title); setContent(n.content); }}>Edit</button>
              <button style={s.btnDel} onClick={async () => { await deleteDoc(doc(db, "notes", n.id)); loadNotes(); }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div style={{ ...s.box, textAlign: "center", paddingTop: "80px" }}>
      <h1>404 - Page Not Found</h1>
      <Link to="/" style={{ ...s.btn, marginTop: "12px" }}>Return Home</Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div style={s.page}>
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/notes" element={<ProtectedRoute><Notes /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
