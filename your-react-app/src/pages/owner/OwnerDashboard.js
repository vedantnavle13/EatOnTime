import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';
import OwnerNav from '../../components/owner/OwnerNav';

const C = { bg:'#F5F0E8', bgCard:'#FFFFFF', border:'#E8E0D0', amber:'#D4883A', amberSoft:'#FBF0E0', text:'#2C2416', textMid:'#6B5B45', textMuted:'#A0907A', green:'#4A9B6F', red:'#D05A4A', orange:'#E8873A' };

const StatusBadge = ({ status }) => {
    const map = {
        verified:  { label:'Live',    bg:'#EBF5EF', color:'#4A9B6F', dot:'#4A9B6F' },
        pending:   { label:'Pending Verification', bg:'#FBF0E0', color:'#D4883A', dot:'#D4883A' },
        rejected:  { label:'Rejected', bg:'#FFF5F5', color:'#D05A4A', dot:'#D05A4A' },
    };
    const s = map[status] || map.pending;
    return (
        <span style={{ display:'inline-flex', alignItems:'center', gap:5, background:s.bg, padding:'4px 10px', borderRadius:100, fontSize:11, fontWeight:700, color:s.color }}>
            <span style={{ width:6, height:6, borderRadius:'50%', background:s.dot, display:'inline-block' }} />
            {s.label}
        </span>
    );
};

export default function OwnerDashboard() {
    const navigate = useNavigate();
    const { user, isLoggedIn } = useAuth();
    const [restaurants, setRestaurants] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isLoggedIn) { navigate('/owner/login'); return; }
        if (user && !['admin', 'owner'].includes(user.role)) { navigate('/'); return; }
    }, [isLoggedIn, user, navigate]);

    useEffect(() => {
        if (!user) return;
        API.get('/restaurants/my/all')
            .then(res => setRestaurants(res.data.data.restaurants))
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [user]);

    if (loading) return (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:C.bg, fontFamily:'DM Sans,sans-serif', color:C.textMuted }}>
            Loading your restaurants...
        </div>
    );

    return (
        <div style={{ background:C.bg, minHeight:'100vh', fontFamily:"'DM Sans',sans-serif" }}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}"}</style>
            <OwnerNav />

            <div style={{ paddingTop:60 }}>
                {/* Header */}
                <div style={{ background:'#2C2416', padding:'32px 6%' }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', maxWidth:1200, margin:'0 auto' }}>
                        <div>
                            <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:900, color:'#fff', margin:0 }}>
                                My Restaurants
                            </h1>
                            <p style={{ color:'rgba(255,255,255,0.5)', fontSize:13, marginTop:4 }}>
                                Welcome back, {user?.name?.split(' ')[0]} · {restaurants.length} restaurant{restaurants.length !== 1 ? 's' : ''}
                            </p>
                        </div>
                        <button onClick={() => navigate('/owner/restaurant/new')} style={{ padding:'12px 24px', background:C.amber, border:'none', borderRadius:12, color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'DM Sans,sans-serif' }}>
                            + Add Restaurant
                        </button>
                    </div>
                </div>

                <div style={{ maxWidth:1200, margin:'0 auto', padding:'32px 6%' }}>

                    {restaurants.length === 0 ? (
                        /* Empty state */
                        <div style={{ textAlign:'center', padding:'80px 20px', background:'#fff', borderRadius:24, border:`2px dashed ${C.border}` }}>
                            <div style={{ fontSize:56, marginBottom:16 }}>🏪</div>
                            <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:24, fontWeight:700, color:C.text, marginBottom:8 }}>No restaurants yet</h2>
                            <p style={{ color:C.textMuted, fontSize:14, marginBottom:28, maxWidth:340, margin:'0 auto 28px' }}>
                                Add your first restaurant. A TableMint team member will visit to verify and activate it.
                            </p>
                            <button onClick={() => navigate('/owner/restaurant/new')} style={{ padding:'14px 32px', background:C.amber, border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer' }}>
                                🚀 Add Your First Restaurant
                            </button>
                        </div>
                    ) : (
                        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(340px, 1fr))', gap:20 }}>
                            {restaurants.map(r => (
                                <div key={r._id} style={{ background:'#fff', borderRadius:20, border:`1.5px solid ${C.border}`, overflow:'hidden', boxShadow:'0 2px 12px rgba(0,0,0,0.06)', cursor:'pointer', transition:'transform 0.2s, box-shadow 0.2s' }}
                                     onClick={() => navigate(`/owner/restaurant/${r._id}`)}
                                     onMouseEnter={e => { e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 8px 24px rgba(0,0,0,0.12)'; }}
                                     onMouseLeave={e => { e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='0 2px 12px rgba(0,0,0,0.06)'; }}
                                >
                                    {/* Cover image */}
                                    <div style={{ height:140, background:`linear-gradient(135deg, #2C2416, #6B5B45)`, position:'relative', overflow:'hidden' }}>
                                        {r.coverImage && <img src={r.coverImage} alt={r.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />}
                                        <div style={{ position:'absolute', top:12, right:12 }}>
                                            <StatusBadge status={r.verificationStatus} />
                                        </div>
                                    </div>

                                    <div style={{ padding:'20px 20px 16px' }}>
                                        <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:19, fontWeight:700, color:C.text, marginBottom:4 }}>{r.name}</h3>
                                        <p style={{ fontSize:13, color:C.textMuted, marginBottom:12 }}>
                                            {[r.address?.area, r.address?.city].filter(Boolean).join(', ') || 'Address not set'}
                                        </p>

                                        {r.verificationStatus === 'pending' && (
                                            <div style={{ background:C.amberSoft, borderRadius:10, padding:'10px 14px', marginBottom:12, fontSize:12, color:C.amber, fontWeight:600 }}>
                                                ⏳ Awaiting TableMint staff verification
                                            </div>
                                        )}

                                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                                            <div style={{ display:'flex', gap:16 }}>
                                                {r.verificationStatus === 'verified' && (
                                                    <span style={{ fontSize:13, color:C.textMid }}>⭐ {r.avgRating || '—'}</span>
                                                )}
                                            </div>
                                            <span style={{ fontSize:13, color:C.amber, fontWeight:600 }}>Manage →</span>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* Add another card */}
                            <div onClick={() => navigate('/owner/restaurant/new')} style={{ background:'transparent', borderRadius:20, border:`2px dashed ${C.border}`, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:240, cursor:'pointer', transition:'all 0.2s' }}
                                 onMouseEnter={e => { e.currentTarget.style.borderColor=C.amber; e.currentTarget.style.background=C.amberSoft; }}
                                 onMouseLeave={e => { e.currentTarget.style.borderColor=C.border; e.currentTarget.style.background='transparent'; }}
                            >
                                <div style={{ fontSize:32, marginBottom:8 }}>+</div>
                                <span style={{ fontSize:14, fontWeight:600, color:C.textMid }}>Add Restaurant</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}