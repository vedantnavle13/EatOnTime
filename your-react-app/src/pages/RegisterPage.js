import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const C = { bg:"#FDFAF6", border:"#E8E0D0", amber:"#D4883A", amberSoft:"#FBF0E0", text:"#2C2416", textMid:"#6B5B45", textMuted:"#A0907A", red:"#D05A4A" };

export default function RegisterPage() {
  const navigate    = useNavigate();
  const location    = useLocation();
  const { register} = useAuth();

  // Detect if registering as restaurant owner
  const isOwner = new URLSearchParams(location.search).get('role') === 'owner';

  const [form, setForm] = useState({ name:"", email:"", phone:"", password:"", confirm:"" });
  const [error,  setError]   = useState("");
  const [loading,setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError("Passwords don't match.");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    setLoading(true); setError("");
    try {
      const user = await register({ name:form.name, email:form.email, phone:form.phone, password:form.password, role: isOwner ? 'owner' : 'customer' });
      if (isOwner || user?.role === 'owner') {
        navigate('/admin/restaurant/new');
      } else {
        navigate('/explore');
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally { setLoading(false); }
  };

  const inp = { width:"100%", padding:"13px 16px", borderRadius:12, border:`1.5px solid ${C.border}`, fontSize:14, color:C.text, fontFamily:"'DM Sans',sans-serif", outline:"none", background:"#fff" };

  return (
      <div style={{ minHeight:"100vh", background:C.bg, display:"flex", alignItems:"center", justifyContent:"center", padding:20, fontFamily:"'DM Sans',sans-serif" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,700&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}`}</style>
        <div style={{ width:"100%", maxWidth:480, background:"#fff", borderRadius:24, padding:"44px 40px", boxShadow:"0 8px 40px rgba(0,0,0,.08)", border:`1.5px solid ${C.border}` }}>
          <div onClick={() => navigate('/')} style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer", marginBottom:36 }}>
            <span style={{ fontSize:21 }}>🍽️</span>
            <span style={{ fontFamily:"'Playfair Display',serif", fontSize:20, fontWeight:700, color:C.text }}>Table<span style={{ color:C.amber }}>Mint</span></span>
          </div>

          <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:700, color:C.text, marginBottom:6 }}>
            {isOwner ? 'Create your restaurant account' : 'Create your account'}
          </h1>
          <p style={{ color:C.textMuted, fontSize:14, marginBottom:28 }}>
            {isOwner ? 'Start your free trial — no payment needed now' : 'Start booking in under 60 seconds'}
          </p>

          {error && <div style={{ background:"#FFF5F5", border:`1px solid ${C.red}30`, borderRadius:10, padding:"12px 16px", marginBottom:20, fontSize:13, color:C.red }}>{error}</div>}

          <form onSubmit={handleSubmit}>
            {[
              { label:"Full Name",         name:"name",    type:"text",     placeholder:"Priya Sharma" },
              { label:"Email",             name:"email",   type:"email",    placeholder:"you@example.com" },
              { label:"Phone (optional)",  name:"phone",   type:"tel",      placeholder:"+91 98765 43210", req:false },
              { label:"Password",          name:"password",type:"password", placeholder:"Min. 8 characters" },
              { label:"Confirm Password",  name:"confirm", type:"password", placeholder:"Repeat password" },
            ].map(({ label, name, type, placeholder, req=true }) => (
                <div key={name} style={{ marginBottom:16 }}>
                  <label style={{ fontSize:13, fontWeight:700, color:C.text, display:"block", marginBottom:7 }}>{label}</label>
                  <input name={name} type={type} value={form[name]} onChange={handle} placeholder={placeholder} required={req} style={inp} onFocus={e => e.target.style.borderColor=C.amber} onBlur={e => e.target.style.borderColor=C.border} />
                </div>
            ))}

            <button type="submit" disabled={loading} style={{ width:"100%", padding:"14px", background: loading ? C.border : C.amber, border:"none", borderRadius:12, color:"#fff", fontSize:15, fontWeight:700, cursor: loading ? "not-allowed" : "pointer", marginTop:8, boxShadow:`0 4px 16px ${C.amber}40` }}>
              {loading ? "Creating account…" : "Get Started"}
            </button>
          </form>

          <p style={{ textAlign:"center", marginTop:20, fontSize:14, color:C.textMuted }}>
            Already have an account? <Link to="/login" style={{ color:C.amber, fontWeight:700, textDecoration:"none" }}>Sign in</Link>
          </p>
        </div>
      </div>
  );
}
