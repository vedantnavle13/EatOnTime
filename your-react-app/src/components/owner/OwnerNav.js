import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const C = { border:'#E8E0D0', amber:'#D4883A', text:'#2C2416', textMuted:'#A0907A', bg:'#FDFAF6' };

// restaurantId: current restaurant (if any)
// activeTab: 0=Details, 1=Menu, 2=Tables, 3=Reservations
// onTabChange: callback
export default function OwnerNav({ restaurantId, activeTab, onTabChange }) {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [dropOpen, setDropOpen] = useState(false);

    const tabs = restaurantId ? [
        { label:'📋 Details',       idx:0 },
        { label:'🍽️ Menu',          idx:1 },
        { label:'🪑 Tables',        idx:2 },
        { label:'📅 Reservations',  idx:3 },
    ] : [];

    const handleLogout = () => {
        logout();
        navigate('/for-restaurants');
    };

    return (
        <nav style={{ position:'fixed', top:0, left:0, right:0, zIndex:200, height:60, padding:'0 4%', display:'flex', alignItems:'center', justifyContent:'space-between', background:'#2C2416', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ display:'flex', alignItems:'center', gap:20 }}>
                {/* Logo — goes to dashboard */}
                <div style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer' }} onClick={() => navigate('/owner/dashboard')}>
                    <span style={{ fontSize:19 }}>🍽️</span>
                    <span style={{ fontFamily:"'Playfair Display',serif", fontSize:17, fontWeight:700, color:'#fff' }}>
                        Table<span style={{ color:C.amber }}>Mint</span>
                    </span>
                    <span style={{ fontSize:11, color:'rgba(255,255,255,0.35)', fontFamily:'DM Sans,sans-serif', marginLeft:2 }}>Owner Portal</span>
                </div>

                {/* Restaurant tabs — only when inside a specific restaurant */}
                {tabs.length > 0 && (
                    <div style={{ display:'flex', gap:2, marginLeft:8 }}>
                        {tabs.map(tab => (
                            <button key={tab.idx} onClick={() => onTabChange && onTabChange(tab.idx)} style={{ padding:'5px 14px', background: activeTab === tab.idx ? 'rgba(212,136,58,0.2)' : 'transparent', border: activeTab === tab.idx ? '1px solid rgba(212,136,58,0.35)' : '1px solid transparent', borderRadius:8, color: activeTab === tab.idx ? C.amber : 'rgba(255,255,255,0.55)', fontSize:12, fontWeight: activeTab === tab.idx ? 700 : 500, cursor:'pointer', fontFamily:'DM Sans,sans-serif', transition:'all 0.15s' }}
                                    onMouseEnter={e => { if (activeTab !== tab.idx) e.currentTarget.style.color='rgba(255,255,255,0.9)'; }}
                                    onMouseLeave={e => { if (activeTab !== tab.idx) e.currentTarget.style.color='rgba(255,255,255,0.55)'; }}
                            >{tab.label}</button>
                        ))}
                    </div>
                )}
            </div>

            {/* User menu */}
            <div style={{ position:'relative' }}>
                <button onClick={() => setDropOpen(o => !o)} style={{ display:'flex', alignItems:'center', gap:8, background:'rgba(212,136,58,0.12)', border:'1px solid rgba(212,136,58,0.25)', borderRadius:100, padding:'5px 14px 5px 7px', cursor:'pointer', fontFamily:'DM Sans,sans-serif' }}>
                    <div style={{ width:26, height:26, borderRadius:'50%', background:C.amber, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:12, fontWeight:700 }}>
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontSize:13, fontWeight:600, color:'#fff' }}>{user?.name?.split(' ')[0]}</span>
                    <span style={{ fontSize:9, color:'rgba(255,255,255,0.35)' }}>▼</span>
                </button>

                {dropOpen && (
                    <>
                        <div onClick={() => setDropOpen(false)} style={{ position:'fixed', inset:0, zIndex:198 }} />
                        <div style={{ position:'absolute', top:'calc(100% + 8px)', right:0, zIndex:199, background:'#fff', border:`1.5px solid ${C.border}`, borderRadius:14, boxShadow:'0 8px 32px rgba(0,0,0,0.12)', minWidth:210, overflow:'hidden' }}>
                            <div style={{ padding:'14px 18px', borderBottom:`1px solid ${C.border}`, background:'#FDFAF6' }}>
                                <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{user?.name}</div>
                                <div style={{ fontSize:11, color:C.textMuted, marginTop:2 }}>{user?.email}</div>
                                <div style={{ fontSize:10, color:C.amber, fontWeight:700, marginTop:4, textTransform:'uppercase', letterSpacing:0.5 }}>{user?.role}</div>
                            </div>
                            <div onClick={() => { navigate('/owner/dashboard'); setDropOpen(false); }} style={{ padding:'11px 18px', fontSize:13, color:C.text, cursor:'pointer', borderBottom:`1px solid ${C.border}` }} onMouseEnter={e => e.currentTarget.style.background='#FDFAF6'} onMouseLeave={e => e.currentTarget.style.background='#fff'}>
                                🏪 My Restaurants
                            </div>
                            <div onClick={() => { navigate('/owner/profile'); setDropOpen(false); }} style={{ padding:'11px 18px', fontSize:13, color:C.text, cursor:'pointer', borderBottom:`1px solid ${C.border}` }} onMouseEnter={e => e.currentTarget.style.background='#FDFAF6'} onMouseLeave={e => e.currentTarget.style.background='#fff'}>
                                👤 My Profile
                            </div>
                            <div onClick={handleLogout} style={{ padding:'11px 18px', fontSize:13, color:'#D05A4A', cursor:'pointer' }} onMouseEnter={e => e.currentTarget.style.background='#FFF5F5'} onMouseLeave={e => e.currentTarget.style.background='#fff'}>
                                🚪 Sign Out
                            </div>
                        </div>
                    </>
                )}
            </div>
        </nav>
    );
}