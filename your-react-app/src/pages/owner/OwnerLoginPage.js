import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const C = { bg:'#FDFAF6', border:'#E8E0D0', amber:'#D4883A', text:'#2C2416', textMid:'#6B5B45', textMuted:'#A0907A', red:'#D05A4A' };

export default function OwnerLoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async e => {
        e.preventDefault();
        setLoading(true); setError('');
        try {
            const user = await login(email, password);
            if (!['admin', 'owner'].includes(user.role)) {
                setError('This portal is for restaurant owners only. Please use the customer login.');
                return;
            }
            navigate('/owner/dashboard', { replace: true });
        } catch (err) {
            setError(err.response?.data?.message || 'Invalid email or password.');
        } finally { setLoading(false); }
    };

    const inp = { width:'100%', padding:'13px 16px', borderRadius:12, border:`1.5px solid ${C.border}`, fontSize:14, color:C.text, fontFamily:"'DM Sans',sans-serif", outline:'none', background:'#fff' };

    return (
        <div style={{ minHeight:'100vh', background:'#2C2416', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'DM Sans',sans-serif", padding:20 }}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}"}</style>

            <div style={{ width:'100%', maxWidth:440, background:'#fff', borderRadius:24, padding:'48px 40px', boxShadow:'0 24px 80px rgba(0,0,0,0.3)' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer', marginBottom:36 }} onClick={() => navigate('/for-restaurants')}>
                    <span style={{ fontSize:20 }}>←</span>
                    <span style={{ fontFamily:"'Playfair Display',serif", fontSize:18, fontWeight:700, color:C.text }}>Table<span style={{ color:C.amber }}>Mint</span></span>
                    <span style={{ fontSize:12, color:C.textMuted }}>· Owner Portal</span>
                </div>

                <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:700, color:C.text, marginBottom:6 }}>Welcome back</h1>
                <p style={{ color:C.textMuted, fontSize:14, marginBottom:28 }}>Sign in to manage your restaurants</p>

                {error && <div style={{ background:'#FFF5F5', border:`1px solid ${C.red}30`, borderRadius:10, padding:'12px 16px', marginBottom:20, fontSize:13, color:C.red }}>{error}</div>}

                <form onSubmit={handleSubmit}>
                    {[{ label:'Email', type:'email', value:email, set:setEmail, placeholder:'you@restaurant.com' },
                        { label:'Password', type:'password', value:password, set:setPassword, placeholder:'••••••••' }
                    ].map(({ label, type, value, set, placeholder }) => (
                        <div key={label} style={{ marginBottom:18 }}>
                            <label style={{ fontSize:13, fontWeight:700, color:C.text, display:'block', marginBottom:7 }}>{label}</label>
                            <input type={type} value={value} onChange={e => set(e.target.value)} placeholder={placeholder} required style={inp}
                                   onFocus={e => e.target.style.borderColor=C.amber} onBlur={e => e.target.style.borderColor=C.border} />
                        </div>
                    ))}
                    <button type="submit" disabled={loading} style={{ width:'100%', padding:'14px', background:loading?C.border:C.amber, border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:loading?'not-allowed':'pointer', marginTop:8 }}>
                        {loading ? 'Signing in…' : 'Sign In to Portal →'}
                    </button>
                </form>

                <p style={{ textAlign:'center', marginTop:20, fontSize:14, color:C.textMuted }}>
                    New restaurant? <Link to="/owner/register" style={{ color:C.amber, fontWeight:700, textDecoration:'none' }}>Register here</Link>
                </p>

                <div style={{ marginTop:24, paddingTop:20, borderTop:`1px solid ${C.border}`, textAlign:'center' }}>
                    <span style={{ fontSize:12, color:C.textMuted }}>Looking to book a table? </span>
                    <span onClick={() => navigate('/login')} style={{ fontSize:12, color:C.amber, cursor:'pointer', fontWeight:600 }}>Customer Login →</span>
                </div>
            </div>
        </div>
    );
}