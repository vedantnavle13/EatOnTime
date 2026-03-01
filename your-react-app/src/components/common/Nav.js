import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const C = {
    border:'#E8E0D0', amber:'#D4883A', amberSoft:'#FBF0E0',
    text:'#2C2416', textMid:'#6B5B45', textMuted:'#A0907A',
};

export default function Nav({ transparent = false, scrolled = false }) {
    const navigate = useNavigate();
    const { user, isLoggedIn, logout } = useAuth();
    const [dropOpen, setDropOpen] = useState(false);

    const navBg = transparent && !scrolled
        ? 'transparent'
        : 'rgba(253,250,246,0.96)';
    const navBorder = transparent && !scrolled ? 'none' : `1px solid ${C.border}`;

    const handleLogout = () => {
        logout();
        setDropOpen(false);
        navigate('/');
    };

    return (
        <nav style={{
            position:'fixed', top:0, left:0, right:0, zIndex:200,
            height:60, padding:'0 6%',
            display:'flex', alignItems:'center', justifyContent:'space-between',
            background: navBg, backdropFilter:'blur(12px)',
            borderBottom: navBorder, transition:'all 0.3s ease',
        }}>
            {/* Logo */}
            <div style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer' }} onClick={() => navigate('/')}>
                <span style={{ fontSize:21 }}>🍽️</span>
                <span style={{ fontFamily:"'Playfair Display',serif", fontSize:20, fontWeight:700, color: transparent && !scrolled ? '#fff' : C.text }}>
          Table<span style={{ color:C.amber }}>Mint</span>
        </span>
            </div>

            {/* Links */}
            <div style={{ display:'flex', gap:28 }}>
                {[
                    { label:'Explore',         path:'/explore' },
                    { label:'How It Works',    path:'/#how' },
                    // Show "For Restaurants" only to guests or owners, not to customers/captains
                    ...(!isLoggedIn || user?.role === 'owner' ? [{ label:'For Restaurants', path:'/for-restaurants' }] : []),
                ].map(item => (
                    <span key={item.label}
                          style={{ color: transparent && !scrolled ? 'rgba(255,255,255,0.85)' : C.textMuted, fontSize:14, fontWeight:500, cursor:'pointer', transition:'color 0.2s' }}
                          onClick={() => navigate(item.path)}
                          onMouseEnter={e => e.target.style.color = transparent && !scrolled ? '#fff' : C.text}
                          onMouseLeave={e => e.target.style.color = transparent && !scrolled ? 'rgba(255,255,255,0.85)' : C.textMuted}
                    >{item.label}</span>
                ))}
            </div>

            {/* Auth buttons */}
            <div style={{ display:'flex', gap:10, alignItems:'center', position:'relative' }}>
                {!isLoggedIn ? (
                    <>
                        <button onClick={() => navigate('/login')} style={{
                            background:'transparent', border:'none', color: transparent && !scrolled ? 'rgba(255,255,255,0.85)' : C.textMid,
                            fontSize:14, fontWeight:500, cursor:'pointer', padding:'7px 14px', fontFamily:"'DM Sans',sans-serif",
                        }}>Sign In</button>
                        <button onClick={() => navigate('/register')} style={{
                            background:C.amber, border:'none', color:'#fff', fontSize:14, fontWeight:600,
                            cursor:'pointer', padding:'8px 20px', borderRadius:10, fontFamily:"'DM Sans',sans-serif",
                        }}>Get Started</button>
                    </>
                ) : (
                    <div style={{ position:'relative' }}>
                        <button onClick={() => setDropOpen(o => !o)} style={{
                            display:'flex', alignItems:'center', gap:8,
                            background:C.amberSoft, border:`1.5px solid ${C.amber}40`,
                            borderRadius:100, padding:'6px 14px 6px 8px',
                            cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
                        }}>
                            <div style={{
                                width:28, height:28, borderRadius:'50%', background:C.amber,
                                display:'flex', alignItems:'center', justifyContent:'center',
                                color:'#fff', fontSize:13, fontWeight:700,
                            }}>
                                {user.name?.charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontSize:13, fontWeight:600, color:C.text, maxWidth:100, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>
                {user.name?.split(' ')[0]}
              </span>
                            <span style={{ fontSize:10, color:C.textMuted }}>▼</span>
                        </button>

                        {dropOpen && (
                            <>
                                <div onClick={() => setDropOpen(false)} style={{ position:'fixed', inset:0, zIndex:198 }} />
                                <div style={{
                                    position:'absolute', top:'calc(100% + 8px)', right:0, zIndex:199,
                                    background:'#fff', border:`1.5px solid ${C.border}`,
                                    borderRadius:14, boxShadow:'0 8px 32px rgba(0,0,0,0.12)',
                                    minWidth:200, overflow:'hidden',
                                }}>
                                    <div style={{ padding:'14px 18px', borderBottom:`1px solid ${C.border}`, background:'#FDFAF6' }}>
                                        <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{user.name}</div>
                                        <div style={{ fontSize:11, color:C.textMuted, marginTop:2 }}>{user.email}</div>
                                        <div style={{ fontSize:10, color:C.amber, fontWeight:700, marginTop:4, textTransform:'uppercase', letterSpacing:0.5 }}>
                                            {user.role}
                                        </div>
                                    </div>
                                    {[
                                        { label:'👤  My Profile',       path:'/profile' },
                                        ...(user?.role === 'customer' ? [{ label:'🎫  My Reservations', path:'/my-reservations' }] : []),
                                        ...(user?.role === 'owner' ? [{ label:'🍽️  My Restaurant', path: user?.assignedRestaurant ? `/admin/restaurant/${user.assignedRestaurant}` : '/admin/restaurant/new' }] : []),
                                        ...(user?.role === 'admin' ? [{ label:'⚙️  Admin Dashboard', path:'/admin/dashboard' }] : []),
                                        ...(user?.role === 'captain' ? [{ label:'📋  Captain Dashboard', path:'/captain/dashboard' }] : []),
                                    ].map(item => (
                                        <div key={item.path}
                                             onClick={() => { navigate(item.path); setDropOpen(false); }}
                                             style={{
                                                 padding:'12px 18px', fontSize:14, color:C.textMid, cursor:'pointer',
                                                 transition:'background 0.15s', borderBottom:`1px solid ${C.border}`,
                                                 fontFamily:"'DM Sans',sans-serif",
                                             }}
                                             onMouseEnter={e => e.currentTarget.style.background = '#FDFAF6'}
                                             onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                                        >{item.label}</div>
                                    ))}
                                    <div onClick={handleLogout} style={{
                                        padding:'12px 18px', fontSize:14, color:'#D05A4A', cursor:'pointer',
                                        transition:'background 0.15s', fontFamily:"'DM Sans',sans-serif",
                                    }}
                                         onMouseEnter={e => e.currentTarget.style.background = '#FFF5F5'}
                                         onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                                    >🚪  Sign Out</div>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </nav>
    );
}