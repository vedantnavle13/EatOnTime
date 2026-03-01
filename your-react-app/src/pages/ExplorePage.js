import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Nav from "../components/common/Nav";
import API from "../api/axios";

const C = { bg:"#FDFAF6",bgSoft:"#F5F0E8",bgCard:"#FFFFFF",border:"#E8E0D0",amber:"#D4883A",amberSoft:"#FBF0E0",text:"#2C2416",textMid:"#6B5B45",textMuted:"#A0907A",green:"#4A9B6F",red:"#D05A4A" };

function Card({ r, navigate }) {
    const [hovered, setHovered] = useState(false);
    const img      = r.coverImage || r.images?.[0] || "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800";
    const cuisine  = Array.isArray(r.cuisine) ? r.cuisine.join(" · ") : r.cuisine || "";
    const area     = r.address?.area || r.area || "";
    const city     = r.address?.city || "Pune";
    const rating   = Number(r.avgRating || r.rating || 0).toFixed(1);
    const reviews  = r.totalReviews || 0;
    const seats    = r.totalCapacity || r.seats || 0;
    const lowSeats = seats > 0 && seats <= 6;
    const resId    = r._id || r.id;

    return (
        <div onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
             style={{ background:C.bgCard, border:`1.5px solid ${hovered ? C.amber+"70" : C.border}`, borderRadius:20, overflow:"hidden", cursor:"pointer", transition:"all .3s ease", boxShadow:hovered?"0 12px 40px rgba(180,120,40,.18)":"0 4px 16px rgba(0,0,0,.06)", transform:hovered?"translateY(-6px)":"translateY(0)" }}>
            <div style={{ height:220, position:"relative", overflow:"hidden", background:C.bgSoft }}>
                <div style={{ width:"100%", height:"100%", backgroundImage:`url('${img}')`, backgroundSize:"cover", backgroundPosition:"center", transition:"transform .3s ease", transform:hovered?"scale(1.05)":"scale(1)" }} />
                <div style={{ position:"absolute", bottom:0, left:0, right:0, height:"50%", background:"linear-gradient(to top,rgba(0,0,0,.5),transparent)" }} />
                {r.instantBookingEnabled && <div style={{ position:"absolute", top:14, left:14, background:C.amber, color:"#fff", fontSize:11, fontWeight:700, padding:"5px 12px", borderRadius:20, boxShadow:"0 2px 8px rgba(0,0,0,.2)" }}>⚡ Instant</div>}
                {seats > 0 && <div style={{ position:"absolute", top:14, right:14, background:"rgba(255,255,255,.95)", backdropFilter:"blur(8px)", color:lowSeats?C.red:C.green, fontSize:12, fontWeight:700, padding:"6px 14px", borderRadius:20, border:`1.5px solid ${lowSeats?C.red+"40":C.green+"40"}`, display:"flex", alignItems:"center", gap:5 }}>🪑 {seats}</div>}
                {area && <div style={{ position:"absolute", bottom:12, left:14, background:"rgba(0,0,0,.6)", backdropFilter:"blur(8px)", color:"#fff", fontSize:11, fontWeight:600, padding:"5px 10px", borderRadius:8 }}>📍 {area}</div>}
                {r.priceRange && <div style={{ position:"absolute", bottom:12, right:14, background:"rgba(0,0,0,.6)", backdropFilter:"blur(8px)", color:"#fff", fontSize:11, fontWeight:600, padding:"5px 10px", borderRadius:8 }}>{r.priceRange}</div>}
            </div>
            <div style={{ padding:"18px 20px 20px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8, gap:12 }}>
                    <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:20, fontWeight:700, color:C.text, margin:0, lineHeight:1.2 }}>{r.name}</h3>
                    <div style={{ background:C.amberSoft, color:C.amber, fontSize:13, fontWeight:700, padding:"4px 10px", borderRadius:10, whiteSpace:"nowrap" }}>★ {rating}</div>
                </div>
                <p style={{ color:C.textMid, fontSize:14, margin:"0 0 2px", fontWeight:500 }}>{cuisine}</p>
                <p style={{ color:C.textMuted, fontSize:12, margin:"0 0 10px" }}>{reviews} reviews</p>
                <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:16, paddingBottom:16, borderBottom:`1px solid ${C.border}` }}>
                    <span style={{ fontSize:14, color:C.amber }}>📍</span>
                    <p style={{ color:C.textMuted, fontSize:13, margin:0, lineHeight:1.5 }}>{r.address?.street ? `${r.address.street}, ` : ""}{area}, {city}</p>
                </div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                        <span style={{ color:C.textMuted, fontSize:13 }}>Fee from</span>
                        <span style={{ color:C.amber, fontSize:16, fontWeight:700 }}>₹{r.reservationFee || 0}</span>
                    </div>
                    <button onClick={()=>navigate(`/restaurant/${resId}`)} style={{ background:hovered?C.amber:"transparent", border:`2px solid ${hovered?C.amber:C.border}`, color:hovered?"#fff":C.textMid, fontWeight:700, fontSize:13, padding:"10px 24px", borderRadius:12, cursor:"pointer", transition:"all .25s ease", whiteSpace:"nowrap" }}>
                        Reserve →
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function Explore() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [search,   setSearch]   = useState(searchParams.get('search') || "");
    const [focused,  setFocused]  = useState(false);
    const [filter,   setFilter]   = useState("All");
    const [restaurants, setRestaurants] = useState([]);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState(null);
    const [total,    setTotal]    = useState(0);

    const fetchRestaurants = async (q="", f="All") => {
        setLoading(true); setError(null);
        try {
            const params = { limit:24 };
            if (q) params.search = q;
            if (f === "Instant Book") params.instantBook = true;
            if (f === "Top Rated")    params.sort = "rating";
            const res = await API.get('/restaurants', { params });
            const data = res.data || {};
            const list = data.data?.restaurants || data.restaurants || [];
            setRestaurants(list);
            setTotal(data.total || list.length);
        } catch {
            setError("Could not load restaurants. Is the backend running on port 5000?");
            setRestaurants([]);
        } finally { setLoading(false); }
    };

    useEffect(() => { fetchRestaurants(searchParams.get('search')||"","All"); }, []);

    const handleFilter = (f) => { setFilter(f); fetchRestaurants(search,f); };

    const shown = restaurants.filter(r =>
        !search ||
        r.name?.toLowerCase().includes(search.toLowerCase()) ||
        (Array.isArray(r.cuisine)?r.cuisine.join(" "):r.cuisine||"").toLowerCase().includes(search.toLowerCase()) ||
        (r.address?.area||"").toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div style={{ background:C.bg, minHeight:"100vh", fontFamily:"'DM Sans',sans-serif" }}>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:5px;} ::-webkit-scrollbar-thumb{background:#D4C4B0;border-radius:3px;}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes slideUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
        .hero-overlay{animation:fadeIn .8s ease}.hero-text{animation:slideUp .8s ease .2s both}
      `}</style>

            <Nav />

            {/* HERO */}
            <section style={{ marginTop:60, height:"50vh", minHeight:400, position:"relative", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <div style={{ position:"absolute", inset:0, backgroundImage:"url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2070')", backgroundSize:"cover", backgroundPosition:"center", filter:"brightness(.6)" }} />
                <div className="hero-overlay" style={{ position:"absolute", inset:0, background:"linear-gradient(135deg,rgba(44,36,22,.7),rgba(196,97,74,.5))" }} />
                <div className="hero-text" style={{ position:"relative", zIndex:2, textAlign:"center", color:"#fff", padding:"0 6%", maxWidth:800 }}>
                    <div style={{ display:"inline-flex", alignItems:"center", gap:8, background:"rgba(255,255,255,.15)", backdropFilter:"blur(10px)", border:"1px solid rgba(255,255,255,.3)", borderRadius:100, padding:"6px 18px", marginBottom:20 }}>
                        ✨ <span style={{ fontSize:12, fontWeight:600, letterSpacing:1.5, textTransform:"uppercase" }}>Curated Dining Experiences</span>
                    </div>
                    <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(32px,5vw,56px)", fontWeight:900, lineHeight:1.15, marginBottom:16, letterSpacing:-0.5 }}>
                        Discover Pune's<br />
                        <span style={{ fontStyle:"italic", background:"linear-gradient(135deg,#F2B865,#E8A045)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Finest Tables</span>
                    </h1>
                    <div style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
                        {["🍽️ 120+ Restaurants","⚡ Instant Booking","🌟 Top Rated"].map(t=>(
                            <div key={t} style={{ background:"rgba(255,255,255,.1)", backdropFilter:"blur(8px)", border:"1px solid rgba(255,255,255,.2)", padding:"8px 16px", borderRadius:100, fontSize:14 }}>{t}</div>
                        ))}
                    </div>
                </div>
            </section>

            {/* STICKY SEARCH */}
            <section style={{ paddingTop:30, paddingBottom:20, paddingLeft:"6%", paddingRight:"6%", background:C.bg, position:"sticky", top:60, zIndex:50, borderBottom:`1px solid ${C.border}` }}>
                <div style={{ maxWidth:640, margin:"0 auto" }}>
                    <div style={{ display:"flex", alignItems:"center", background:"#fff", border:`1.5px solid ${focused?C.amber:C.border}`, borderRadius:14, padding:"6px 6px 6px 16px", gap:10, boxShadow:focused?`0 0 0 3px ${C.amber}20,0 6px 24px rgba(0,0,0,.07)`:"0 4px 16px rgba(0,0,0,.06)", transition:"all .25s ease" }}>
                        <span style={{ fontSize:17, opacity:.45 }}>🔍</span>
                        <input value={search} onChange={e=>setSearch(e.target.value)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onKeyPress={e=>e.key==='Enter'&&fetchRestaurants(search,filter)} placeholder="Search restaurant, cuisine, or area..." style={{ flex:1, border:"none", outline:"none", background:"transparent", color:C.text, fontSize:14, fontFamily:"'DM Sans',sans-serif" }} />
                        <button onClick={()=>fetchRestaurants(search,filter)} style={{ background:C.amber, border:"none", color:"#fff", fontWeight:700, fontSize:14, padding:"11px 20px", borderRadius:10, cursor:"pointer" }}>Search</button>
                    </div>
                </div>
            </section>

            {/* GRID */}
            <section style={{ padding:"40px 6% 60px", background:C.bg }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:22, flexWrap:"wrap", gap:12 }}>
                    <div>
                        <p style={{ color:C.amber, fontSize:11, fontWeight:700, letterSpacing:2.5, textTransform:"uppercase", marginBottom:6 }}>📍 Near You · Pune</p>
                        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(22px,3vw,34px)", fontWeight:700, color:C.text }}>
                            {loading ? "Loading…" : `${total} Restaurant${total!==1?'s':''} Available`}
                        </h2>
                    </div>
                </div>
                <div style={{ display:"flex", gap:8, marginBottom:26, flexWrap:"wrap" }}>
                    {["All","Instant Book","Top Rated","Pre-Order"].map(f=>(
                        <button key={f} onClick={()=>handleFilter(f)} style={{ background:filter===f?C.amber:"#fff", border:`1.5px solid ${filter===f?C.amber:C.border}`, color:filter===f?"#fff":C.textMid, fontWeight:filter===f?600:500, fontSize:13, padding:"7px 16px", borderRadius:100, cursor:"pointer", transition:"all .2s" }}>{f}</button>
                    ))}
                </div>
                {error && <div style={{ background:"#FFF5F5", borderRadius:12, padding:"16px 20px", color:C.red, marginBottom:24 }}>⚠️ {error}</div>}
                {loading ? (
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(360px,1fr))", gap:24 }}>
                        {[1,2,3,4,5,6].map(i=><div key={i} style={{ height:380, background:C.bgSoft, borderRadius:20 }} />)}
                    </div>
                ) : (
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(360px,1fr))", gap:24 }}>
                        {shown.map(r=><Card key={r._id||r.id} r={r} navigate={navigate} />)}
                        {shown.length===0 && <div style={{ gridColumn:"1/-1", textAlign:"center", padding:"48px 0", color:C.textMuted, fontSize:15 }}>No restaurants found {search?`for "${search}"`:''} 🍽️</div>}
                    </div>
                )}
            </section>
        </div>
    );
}
