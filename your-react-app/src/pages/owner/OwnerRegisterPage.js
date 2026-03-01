import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const C = { bg:'#FDFAF6', border:'#E8E0D0', amber:'#D4883A', text:'#2C2416', textMuted:'#A0907A', red:'#D05A4A' };
const inp = { width:'100%', padding:'12px 16px', borderRadius:12, border:`1.5px solid ${C.border}`, fontSize:14, color:C.text, fontFamily:"'DM Sans',sans-serif", outline:'none', background:'#fff' };

export default function OwnerRegisterPage() {
    const navigate = useNavigate();
    const { register } = useAuth();
    const [form, setForm] = useState({ name:'', email:'', phone:'', password:'', confirm:'' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async e => {
        e.preventDefault();
        if (form.password !== form.confirm) return setError("Passwords don't match.");
        if (form.password.length < 8) return setError("Password must be at least 8 characters.");
        setLoading(true); setError('');
        try {
            await register({ name:form.name, email:form.email, phone:form.phone, password:form.password, role:'owner' });
            navigate('/owner/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed.');
        } finally { setLoading(false); }
    };

    return (
        <div style={{ minHeight:'100vh', background:C.bg, display:'flex', fontFamily:"'DM Sans',sans-serif" }}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}"}</style>

            {/* Left form */}
            <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'60px 40px' }}>
                <div style={{ width:'100%', maxWidth:460 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer', marginBottom:40 }} onClick={() => navigate('/for-restaurants')}>
                        <span style={{ fontSize:20 }}>←</span>
                        <span style={{ fontFamily:"'Playfair Display',serif", fontSize:18, fontWeight:700, color:C.text }}>Table<span style={{ color:C.amber }}>Mint</span></span>
                        <span style={{ fontSize:12, color:C.textMuted }}>· Owner Portal</span>
                    </div>

                    <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:30, fontWeight:700, color:C.text, marginBottom:6 }}>Create Owner Account</h1>
                    <p style={{ color:C.textMuted, fontSize:14, marginBottom:28 }}>Start your free trial — no payment needed now</p>

                    {error && <div style={{ background:'#FFF5F5', border:`1px solid ${C.red}30`, borderRadius:10, padding:'12px 16px', marginBottom:20, fontSize:13, color:C.red }}>{error}</div>}

                    <form onSubmit={handleSubmit}>
                        {[
                            { label:'Full Name',        name:'name',     type:'text',     placeholder:'Rajesh Kumar' },
                            { label:'Email',            name:'email',    type:'email',    placeholder:'you@restaurant.com' },
                            { label:'Phone',            name:'phone',    type:'tel',      placeholder:'+91 98765 43210', req:false },
                            { label:'Password',         name:'password', type:'password', placeholder:'Min. 8 characters' },
                            { label:'Confirm Password', name:'confirm',  type:'password', placeholder:'Repeat password' },
                        ].map(({ label, name, type, placeholder, req=true }) => (
                            <div key={name} style={{ marginBottom:16 }}>
                                <label style={{ fontSize:13, fontWeight:700, color:C.text, display:'block', marginBottom:7 }}>{label}</label>
                                <input name={name} type={type} value={form[name]} onChange={handle} placeholder={placeholder} required={req} style={inp}
                                       onFocus={e => e.target.style.borderColor=C.amber} onBlur={e => e.target.style.borderColor=C.border} />
                            </div>
                        ))}
                        <button type="submit" disabled={loading} style={{ width:'100%', padding:'14px', background:loading?C.border:C.amber, border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:loading?'not-allowed':'pointer', marginTop:8 }}>
                            {loading ? 'Creating account…' : 'Create Owner Account'}
                        </button>
                    </form>

                    <p style={{ textAlign:'center', marginTop:20, fontSize:14, color:C.textMuted }}>
                        Already have an account? <Link to="/owner/login" style={{ color:C.amber, fontWeight:700, textDecoration:'none' }}>Sign in</Link>
                    </p>
                </div>
            </div>

            {/* Right panel */}
            <div style={{ flex:1, background:`linear-gradient(135deg, #2C2416, #4A3728)`, display:'flex', alignItems:'center', justifyContent:'center', padding:60 }}>
                <div style={{ textAlign:'center', color:'#fff' }}>
                    <div style={{ fontSize:64, marginBottom:24 }}>🏪</div>
                    <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:32, fontWeight:900, marginBottom:16, lineHeight:1.2 }}>
                        Your restaurant,<br/><span style={{ color:C.amber, fontStyle:'italic' }}>fully managed.</span>
                    </h2>
                    <p style={{ color:'rgba(255,255,255,0.6)', fontSize:15, lineHeight:1.7, maxWidth:300, margin:'0 auto 32px' }}>
                        After registering, a TableMint team member will visit to verify your restaurant within 48 hours.
                    </p>
                    <div style={{ background:'rgba(255,255,255,0.08)', borderRadius:16, padding:'20px 24px', textAlign:'left' }}>
                        {['Create account','Add restaurant details','Staff visits & verifies','Go live & get bookings!'].map((s, i) => (
                            <div key={s} style={{ display:'flex', alignItems:'center', gap:12, marginBottom: i < 3 ? 12 : 0 }}>
                                <div style={{ width:24, height:24, borderRadius:'50%', background:C.amber, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, flexShrink:0 }}>{i+1}</div>
                                <span style={{ fontSize:13, color:'rgba(255,255,255,0.8)' }}>{s}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}