import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';

const C = { bg:'#FDFAF6', bgSoft:'#F5F0E8', border:'#E8E0D0', amber:'#D4883A', amberSoft:'#FBF0E0', text:'#2C2416', textMid:'#6B5B45', textMuted:'#A0907A' };

export default function ForRestaurants() {
    const navigate = useNavigate();
    const { user, isLoggedIn } = useAuth();

    // If already logged in as owner/admin, redirect to their area
    useEffect(() => {
        if (!isLoggedIn) return;
        if (user?.role === 'owner') navigate('/owner/dashboard', { replace: true });
        if (user?.role === 'admin') navigate('/admin/dashboard', { replace: true });
    }, [isLoggedIn, user, navigate]);

    return (
        <div style={{ minHeight:'100vh', background:C.bg, fontFamily:"'DM Sans',sans-serif" }}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}"}</style>

            {/* Minimal nav */}
            <nav style={{ height:60, padding:'0 6%', display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:`1px solid ${C.border}`, background:C.bg }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer' }} onClick={() => navigate('/')}>
                    <span style={{ fontSize:20 }}>🍽️</span>
                    <span style={{ fontFamily:"'Playfair Display',serif", fontSize:19, fontWeight:700, color:C.text }}>
                        Table<span style={{ color:C.amber }}>Mint</span>
                    </span>
                </div>
                <button onClick={() => navigate('/explore')} style={{ background:'transparent', border:`1.5px solid ${C.border}`, padding:'7px 18px', borderRadius:10, color:C.textMid, fontSize:13, fontWeight:600, cursor:'pointer' }}>
                    Browse as Customer ↗
                </button>
            </nav>

            {/* Hero */}
            <div style={{ textAlign:'center', padding:'72px 24px 48px' }}>
                <div style={{ display:'inline-flex', alignItems:'center', gap:8, background:C.amberSoft, border:`1.5px solid ${C.amber}30`, borderRadius:100, padding:'6px 18px', marginBottom:24 }}>
                    <span style={{ fontSize:14 }}>🚀</span>
                    <span style={{ fontSize:12, fontWeight:700, color:C.amber, textTransform:'uppercase', letterSpacing:1 }}>Partner with TableMint</span>
                </div>
                <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:52, fontWeight:900, color:C.text, lineHeight:1.1, marginBottom:16 }}>
                    Grow Your Restaurant<br/>
                    <span style={{ color:C.amber, fontStyle:'italic' }}>Business with TableMint</span>
                </h1>
                <p style={{ color:C.textMuted, fontSize:17, maxWidth:520, margin:'0 auto 56px', lineHeight:1.7 }}>
                    Join 500+ restaurants maximizing bookings, reducing no-shows, and delighting customers.
                </p>

                {/* TWO PORTAL CARDS */}
                <div style={{ display:'flex', gap:24, justifyContent:'center', flexWrap:'wrap', maxWidth:900, margin:'0 auto' }}>

                    {/* Register new restaurant */}
                    <div style={{ flex:'1', minWidth:320, maxWidth:400, background:'#fff', border:`2px solid ${C.amber}`, borderRadius:24, padding:'40px 36px', textAlign:'left', boxShadow:`0 8px 32px rgba(212,136,58,0.12)` }}>
                        <div style={{ fontSize:40, marginBottom:16 }}>🏪</div>
                        <div style={{ display:'inline-block', background:C.amber, color:'#fff', fontSize:10, fontWeight:700, padding:'3px 10px', borderRadius:100, letterSpacing:1, textTransform:'uppercase', marginBottom:12 }}>NEW</div>
                        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:26, fontWeight:700, color:C.text, marginBottom:10 }}>Register Your Restaurant</h2>
                        <p style={{ color:C.textMuted, fontSize:14, lineHeight:1.6, marginBottom:28 }}>
                            Create your owner account and add your restaurant. A TableMint team member will visit to verify and activate your listing.
                        </p>
                        <div style={{ marginBottom:28 }}>
                            {['Free to list', 'Physical verification for trust', 'Go live within 48hrs', 'Manage menu, tables & reservations'].map(f => (
                                <div key={f} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                                    <span style={{ color:C.amber, fontSize:14 }}>✓</span>
                                    <span style={{ fontSize:13, color:C.textMid }}>{f}</span>
                                </div>
                            ))}
                        </div>
                        <button onClick={() => navigate('/owner/register')} style={{ width:'100%', padding:'14px', background:C.amber, border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', boxShadow:`0 4px 16px rgba(212,136,58,0.3)` }}>
                            🚀 Register Restaurant
                        </button>
                    </div>

                    {/* Owner login */}
                    <div style={{ flex:'1', minWidth:320, maxWidth:400, background:'#fff', border:`2px solid ${C.border}`, borderRadius:24, padding:'40px 36px', textAlign:'left' }}>
                        <div style={{ fontSize:40, marginBottom:16 }}>🔑</div>
                        <div style={{ display:'inline-block', background:C.bgSoft, color:C.textMid, fontSize:10, fontWeight:700, padding:'3px 10px', borderRadius:100, letterSpacing:1, textTransform:'uppercase', marginBottom:12 }}>EXISTING</div>
                        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:26, fontWeight:700, color:C.text, marginBottom:10 }}>Owner Login</h2>
                        <p style={{ color:C.textMuted, fontSize:14, lineHeight:1.6, marginBottom:28 }}>
                            Already a TableMint partner? Sign in to manage your restaurants, menus, tables and reservations.
                        </p>
                        <div style={{ marginBottom:28 }}>
                            {['Manage multiple restaurants', 'View all reservations', 'Update menu & tables', 'Create admin accounts per restaurant'].map(f => (
                                <div key={f} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                                    <span style={{ color:C.textMid, fontSize:14 }}>→</span>
                                    <span style={{ fontSize:13, color:C.textMid }}>{f}</span>
                                </div>
                            ))}
                        </div>
                        <button onClick={() => navigate('/owner/login')} style={{ width:'100%', padding:'14px', background:C.text, border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer' }}>
                            Sign In to Portal
                        </button>
                    </div>

                </div>
            </div>

            {/* Stats bar */}
            <div style={{ background:C.text, margin:'48px 0 0', padding:'32px 6%', display:'flex', justifyContent:'center', gap:64, flexWrap:'wrap' }}>
                {[{v:'500+',l:'Partner Restaurants'},{v:'50K+',l:'Monthly Bookings'},{v:'4.8★',l:'Avg Restaurant Rating'},{v:'48hrs',l:'To Go Live'}].map(s => (
                    <div key={s.l} style={{ textAlign:'center' }}>
                        <div style={{ fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:700, color:C.amber }}>{s.v}</div>
                        <div style={{ color:'rgba(255,255,255,0.6)', fontSize:12, marginTop:4 }}>{s.l}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}