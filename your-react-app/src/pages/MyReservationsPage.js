import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Nav from "../components/common/Nav";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";

const C = {
  bg:"#FDFAF6", bgSoft:"#F5F0E8", bgCard:"#FFFFFF", border:"#E8E0D0",
  amber:"#D4883A", amberSoft:"#FBF0E0",
  text:"#2C2416", textMid:"#6B5B45", textMuted:"#A0907A",
  green:"#4A9B6F", red:"#D05A4A",
};

const STATUS = {
  pending:   { color:"#F59E0B", bg:"#FFFBEB", label:"⏳ Pending" },
  confirmed: { color:"#10B981", bg:"#ECFDF5", label:"✅ Confirmed" },
  seated:    { color:"#3B82F6", bg:"#EFF6FF", label:"🪑 Seated" },
  completed: { color:"#6B7280", bg:"#F9FAFB", label:"✔ Completed" },
  cancelled: { color:"#EF4444", bg:"#FEF2F2", label:"✗ Cancelled" },
  no_show:   { color:"#EF4444", bg:"#FEF2F2", label:"👻 No Show" },
};

export default function MyReservationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [filter,   setFilter]   = useState("all");
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get('/reservations/my');
        const list = res.data?.data?.reservations || res.data?.reservations || [];
        setReservations(list);
      } catch {
        setError("Could not load reservations. Please try again.");
      } finally { setLoading(false); }
    };
    load();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this reservation?")) return;
    setCancelling(id);
    try {
      await API.patch(`/reservations/${id}/cancel`, { reason:"Cancelled by customer" });
      setReservations(prev => prev.map(r => r._id === id ? { ...r, status:"cancelled" } : r));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel.");
    } finally { setCancelling(null); }
  };

  const shown = filter === "all" ? reservations : reservations.filter(r => r.status === filter);

  return (
      <div style={{ background:C.bg, minHeight:"100vh", fontFamily:"'DM Sans',sans-serif" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,700&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}`}</style>
        <Nav />

        <div style={{ maxWidth:800, margin:"0 auto", padding:"100px 20px 60px" }}>
          <div style={{ marginBottom:32 }}>
            <p style={{ color:C.amber, fontSize:11, fontWeight:700, letterSpacing:2.5, textTransform:"uppercase", marginBottom:8 }}>Your Dining History</p>
            <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:36, fontWeight:900, color:C.text, margin:0 }}>My Reservations</h1>
            {user && <p style={{ color:C.textMuted, fontSize:14, marginTop:8 }}>Hello, {user.name?.split(' ')[0]}! Here are all your bookings.</p>}
          </div>

          {/* Filter tabs */}
          <div style={{ display:"flex", gap:8, marginBottom:28, flexWrap:"wrap" }}>
            {[["all","All"],["pending","Pending"],["confirmed","Confirmed"],["completed","Completed"],["cancelled","Cancelled"]].map(([val,label]) => (
                <button key={val} onClick={() => setFilter(val)} style={{
                  padding:"7px 16px", borderRadius:100, border:`1.5px solid ${filter===val ? C.amber : C.border}`,
                  background: filter===val ? C.amber : "#fff", color: filter===val ? "#fff" : C.textMid,
                  fontWeight: filter===val ? 700 : 500, fontSize:13, cursor:"pointer", transition:"all .2s",
                }}>{label}</button>
            ))}
          </div>

          {loading && (
              <div style={{ textAlign:"center", padding:80, color:C.textMuted }}>
                <div style={{ fontSize:40, marginBottom:12 }}>⏳</div>Loading your reservations…
              </div>
          )}

          {error && <div style={{ background:"#FFF5F5", borderRadius:12, padding:"16px 20px", color:C.red, marginBottom:20 }}>⚠️ {error}</div>}

          {!loading && shown.length === 0 && (
              <div style={{ textAlign:"center", padding:"80px 20px" }}>
                <div style={{ fontSize:64, marginBottom:20 }}>🍽️</div>
                <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:24, color:C.text, marginBottom:12 }}>No reservations yet</h2>
                <p style={{ color:C.textMuted, fontSize:14, marginBottom:28 }}>Ready to discover your next favourite table?</p>
                <button onClick={() => navigate('/explore')} style={{ padding:"13px 32px", background:C.amber, border:"none", borderRadius:12, color:"#fff", fontWeight:700, fontSize:15, cursor:"pointer", boxShadow:`0 4px 16px ${C.amber}40` }}>
                  Explore Restaurants
                </button>
              </div>
          )}

          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            {shown.map(r => {
              const s = STATUS[r.status] || { color:C.textMuted, bg:C.bgSoft, label:r.status };
              const rest = r.restaurant || {};
              const area = rest.address?.area || "";
              const city = rest.address?.city || "Pune";
              const date = r.scheduledAt ? new Date(r.scheduledAt) : null;
              const canCancel = ["pending","confirmed"].includes(r.status);

              return (
                  <div key={r._id} style={{ background:"#fff", border:`1.5px solid ${C.border}`, borderRadius:20, overflow:"hidden", boxShadow:"0 2px 12px rgba(0,0,0,.05)" }}>
                    {/* Colored top strip */}
                    <div style={{ height:4, background:s.color }} />
                    <div style={{ padding:"24px 28px" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16, flexWrap:"wrap", gap:12 }}>
                        <div>
                          <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:20, fontWeight:700, color:C.text, margin:0 }}>{rest.name || "Restaurant"}</h3>
                          {area && <p style={{ color:C.textMuted, fontSize:13, marginTop:4 }}>📍 {area}, {city}</p>}
                        </div>
                        <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
                      <span style={{ background:s.bg, color:s.color, fontSize:12, fontWeight:700, padding:"5px 14px", borderRadius:100, border:`1px solid ${s.color}30` }}>
                        {s.label}
                      </span>
                          <span style={{ fontSize:11, color:C.textMuted }}>#{r._id?.slice(-8).toUpperCase()}</span>
                        </div>
                      </div>

                      <div style={{ display:"flex", gap:20, flexWrap:"wrap", padding:"14px 0", borderTop:`1px solid ${C.border}`, borderBottom:`1px solid ${C.border}`, marginBottom:16 }}>
                        {[
                          { icon:"📅", label:"Date", value: date ? date.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'}) : "—" },
                          { icon:"🕐", label:"Time", value: date ? date.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}) : "—" },
                          { icon:"👥", label:"Guests", value:`${r.numberOfGuests} guests` },
                          { icon:"💰", label:"Fee Paid", value:`₹${rest.reservationFee || r.reservationFee || 0}` },
                        ].map(({ icon, label, value }) => (
                            <div key={label}>
                              <div style={{ fontSize:11, color:C.textMuted, marginBottom:3 }}>{icon} {label}</div>
                              <div style={{ fontSize:14, fontWeight:700, color:C.text }}>{value}</div>
                            </div>
                        ))}
                        {r.type && (
                            <div>
                              <div style={{ fontSize:11, color:C.textMuted, marginBottom:3 }}>⚡ Type</div>
                              <div style={{ fontSize:14, fontWeight:700, color:C.amber }}>{r.type === "instant" ? "Instant" : "Scheduled"}</div>
                            </div>
                        )}
                      </div>

                      {r.specialRequests && (
                          <div style={{ background:C.bgSoft, borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:13, color:C.textMid }}>
                            💬 <em>{r.specialRequests}</em>
                          </div>
                      )}

                      <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                        <button onClick={() => navigate(`/restaurant/${rest._id}`)} style={{ padding:"9px 20px", background:"transparent", border:`1.5px solid ${C.border}`, borderRadius:10, color:C.textMid, fontWeight:600, fontSize:13, cursor:"pointer" }}>
                          View Restaurant
                        </button>
                        {canCancel && (
                            <button onClick={() => handleCancel(r._id)} disabled={cancelling === r._id} style={{ padding:"9px 20px", background:"transparent", border:`1.5px solid ${C.red}`, borderRadius:10, color:C.red, fontWeight:600, fontSize:13, cursor: cancelling===r._id ? "not-allowed" : "pointer", opacity: cancelling===r._id ? .6 : 1 }}>
                              {cancelling === r._id ? "Cancelling…" : "Cancel Reservation"}
                            </button>
                        )}
                      </div>
                    </div>
                  </div>
              );
            })}
          </div>
        </div>
      </div>
  );
}
