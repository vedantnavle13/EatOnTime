import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Nav from "../components/common/Nav";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";

const C = { bg:"#FDFAF6", bgSoft:"#F5F0E8", bgCard:"#FFFFFF", border:"#E8E0D0", amber:"#D4883A", amberSoft:"#FBF0E0", text:"#2C2416", textMid:"#6B5B45", textMuted:"#A0907A", green:"#4A9B6F", red:"#D05A4A" };

export default function ProfilePage() {
    const navigate = useNavigate();
    const { user, logout, updateUser } = useAuth();

    const [editing, setEditing]   = useState(false);
    const [form, setForm]         = useState({ name: user?.name || "", phone: user?.phone || "" });
    const [saving, setSaving]     = useState(false);
    const [saveMsg, setSaveMsg]   = useState("");
    const [saveErr, setSaveErr]   = useState("");

    const [pwForm, setPwForm]     = useState({ currentPassword:"", newPassword:"", confirm:"" });
    const [pwSaving, setPwSaving] = useState(false);
    const [pwMsg, setPwMsg]       = useState("");
    const [pwErr, setPwErr]       = useState("");

    const handleSave = async (e) => {
        e.preventDefault(); setSaving(true); setSaveMsg(""); setSaveErr("");
        try {
            const res = await API.patch('/auth/update-profile', { name:form.name, phone:form.phone });
            updateUser(res.data.data.user);
            setSaveMsg("Profile updated successfully!"); setEditing(false);
        } catch (err) {
            setSaveErr(err.response?.data?.message || "Failed to update profile.");
        } finally { setSaving(false); }
    };

    const handlePassword = async (e) => {
        e.preventDefault();
        if (pwForm.newPassword !== pwForm.confirm) return setPwErr("New passwords don't match.");
        if (pwForm.newPassword.length < 8) return setPwErr("Password must be at least 8 characters.");
        setPwSaving(true); setPwMsg(""); setPwErr("");
        try {
            await API.patch('/auth/change-password', { currentPassword:pwForm.currentPassword, newPassword:pwForm.newPassword });
            setPwMsg("Password changed! Please sign in again.");
            setTimeout(() => { logout(); navigate('/login'); }, 2000);
        } catch (err) {
            setPwErr(err.response?.data?.message || "Failed to change password.");
        } finally { setPwSaving(false); }
    };

    const initials = user?.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) || "U";
    const inp = { width:"100%", padding:"12px 16px", borderRadius:12, border:`1.5px solid ${C.border}`, fontSize:14, color:C.text, fontFamily:"'DM Sans',sans-serif", outline:"none", background:"#fff" };

    return (
        <div style={{ background:C.bg, minHeight:"100vh", fontFamily:"'DM Sans',sans-serif" }}>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,700&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}`}</style>
            <Nav />

            <div style={{ maxWidth:720, margin:"0 auto", padding:"100px 20px 60px" }}>

                {/* Profile header card */}
                <div style={{ background:"linear-gradient(135deg,#2C2416,#6B5B45)", borderRadius:24, padding:"40px 36px", marginBottom:24, position:"relative", overflow:"hidden" }}>
                    <div style={{ position:"absolute", top:-40, right:-40, width:200, height:200, background:C.amber+"20", borderRadius:"50%", filter:"blur(60px)" }} />
                    <div style={{ position:"relative", zIndex:1, display:"flex", alignItems:"center", gap:24 }}>
                        <div style={{ width:80, height:80, borderRadius:"50%", background:C.amber, display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, fontWeight:700, color:"#fff", flexShrink:0, fontFamily:"'Playfair Display',serif", border:"3px solid rgba(255,255,255,.3)" }}>
                            {initials}
                        </div>
                        <div>
                            <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:700, color:"#fff", margin:0 }}>{user?.name}</h1>
                            <p style={{ color:"rgba(255,255,255,.7)", fontSize:14, marginTop:4 }}>{user?.email}</p>
                            <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:C.amber+"30", border:`1px solid ${C.amber}50`, borderRadius:100, padding:"4px 12px", marginTop:10 }}>
                                <span style={{ color:C.amber, fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:.5 }}>{user?.role}</span>
                            </div>
                        </div>
                        <button onClick={() => navigate('/my-reservations')} style={{ marginLeft:"auto", padding:"10px 20px", background:"rgba(255,255,255,.15)", border:"1px solid rgba(255,255,255,.3)", borderRadius:10, color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                            🎫 My Reservations
                        </button>
                    </div>
                </div>

                {/* Edit Profile */}
                <div style={{ background:"#fff", borderRadius:20, border:`1.5px solid ${C.border}`, padding:"28px 32px", marginBottom:20 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
                        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:22, fontWeight:700, color:C.text, margin:0 }}>Profile Details</h2>
                        {!editing && <button onClick={() => setEditing(true)} style={{ background:C.amberSoft, border:`1px solid ${C.amber}40`, color:C.amber, padding:"8px 18px", borderRadius:10, fontSize:13, fontWeight:700, cursor:"pointer" }}>✏️ Edit</button>}
                    </div>

                    {saveMsg && <div style={{ background:"#F0FDF4", border:`1px solid ${C.green}30`, borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:13, color:C.green }}>✅ {saveMsg}</div>}
                    {saveErr && <div style={{ background:"#FFF5F5", border:`1px solid ${C.red}30`, borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:13, color:C.red }}>{saveErr}</div>}

                    {!editing ? (
                        <div style={{ display:"grid", gap:16 }}>
                            {[{label:"Full Name",value:user?.name},{label:"Email",value:user?.email},{label:"Phone",value:user?.phone||"Not set"},{label:"Member Since",value: user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN',{month:'long',year:'numeric'}) : "—"}].map(({ label, value }) => (
                                <div key={label} style={{ padding:"14px 16px", background:C.bgSoft, borderRadius:12, display:"flex", justifyContent:"space-between" }}>
                                    <span style={{ fontSize:13, color:C.textMuted }}>{label}</span>
                                    <span style={{ fontSize:14, fontWeight:600, color:C.text }}>{value}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <form onSubmit={handleSave}>
                            {[{label:"Full Name",name:"name",type:"text"},{label:"Phone",name:"phone",type:"tel",req:false}].map(({ label, name, type, req=true }) => (
                                <div key={name} style={{ marginBottom:16 }}>
                                    <label style={{ fontSize:13, fontWeight:700, color:C.text, display:"block", marginBottom:7 }}>{label}</label>
                                    <input type={type} value={form[name]} onChange={e => setForm({...form,[name]:e.target.value})} required={req} style={inp} onFocus={e => e.target.style.borderColor=C.amber} onBlur={e => e.target.style.borderColor=C.border} />
                                </div>
                            ))}
                            <div style={{ fontSize:13, color:C.textMuted, padding:"10px 14px", background:C.bgSoft, borderRadius:10, marginBottom:20 }}>
                                📧 {user?.email} (email cannot be changed)
                            </div>
                            <div style={{ display:"flex", gap:12 }}>
                                <button type="submit" disabled={saving} style={{ flex:1, padding:"12px", background: saving ? C.border : C.amber, border:"none", borderRadius:12, color:"#fff", fontWeight:700, fontSize:14, cursor: saving ? "not-allowed" : "pointer" }}>
                                    {saving ? "Saving…" : "Save Changes"}
                                </button>
                                <button type="button" onClick={() => { setEditing(false); setForm({name:user?.name||"",phone:user?.phone||""}); }} style={{ flex:1, padding:"12px", background:"transparent", border:`1.5px solid ${C.border}`, borderRadius:12, color:C.textMid, fontWeight:600, fontSize:14, cursor:"pointer" }}>
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                {/* Change Password */}
                <div style={{ background:"#fff", borderRadius:20, border:`1.5px solid ${C.border}`, padding:"28px 32px", marginBottom:20 }}>
                    <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:22, fontWeight:700, color:C.text, marginBottom:20 }}>Change Password</h2>
                    {pwMsg && <div style={{ background:"#F0FDF4", border:`1px solid ${C.green}30`, borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:13, color:C.green }}>✅ {pwMsg}</div>}
                    {pwErr && <div style={{ background:"#FFF5F5", border:`1px solid ${C.red}30`, borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:13, color:C.red }}>{pwErr}</div>}
                    <form onSubmit={handlePassword}>
                        {[{label:"Current Password",name:"currentPassword"},{label:"New Password",name:"newPassword"},{label:"Confirm New Password",name:"confirm"}].map(({ label, name }) => (
                            <div key={name} style={{ marginBottom:16 }}>
                                <label style={{ fontSize:13, fontWeight:700, color:C.text, display:"block", marginBottom:7 }}>{label}</label>
                                <input type="password" value={pwForm[name]} onChange={e => setPwForm({...pwForm,[name]:e.target.value})} required style={inp} onFocus={e => e.target.style.borderColor=C.amber} onBlur={e => e.target.style.borderColor=C.border} />
                            </div>
                        ))}
                        <button type="submit" disabled={pwSaving} style={{ width:"100%", padding:"12px", background: pwSaving ? C.border : C.text, border:"none", borderRadius:12, color:"#fff", fontWeight:700, fontSize:14, cursor: pwSaving ? "not-allowed" : "pointer" }}>
                            {pwSaving ? "Changing…" : "Change Password"}
                        </button>
                    </form>
                </div>

                {/* Danger zone */}
                <div style={{ background:"#fff", borderRadius:20, border:`1.5px solid ${C.red}20`, padding:"24px 32px" }}>
                    <h3 style={{ fontSize:16, fontWeight:700, color:C.red, marginBottom:8 }}>Sign Out</h3>
                    <p style={{ fontSize:13, color:C.textMuted, marginBottom:16 }}>You'll need to sign in again to access your account.</p>
                    <button onClick={() => { logout(); navigate('/'); }} style={{ padding:"10px 24px", background:"transparent", border:`1.5px solid ${C.red}`, borderRadius:10, color:C.red, fontWeight:700, fontSize:14, cursor:"pointer" }}>
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}