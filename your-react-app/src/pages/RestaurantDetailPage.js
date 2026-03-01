import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Nav from "../components/common/Nav";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";

const C={bg:"#FDFAF6",bgSoft:"#F5F0E8",bgCard:"#FFFFFF",border:"#E8E0D0",amber:"#D4883A",amberSoft:"#FBF0E0",text:"#2C2416",textMid:"#6B5B45",textMuted:"#A0907A",green:"#4A9B6F",red:"#D05A4A"};
const toDay=()=>new Date().toISOString().split("T")[0];

function ConfirmedModal({booking,restaurant,items,onClose,navigate}){
  const safeItems=Array.isArray(items)?items:[];
  const total=safeItems.reduce((s,i)=>s+(i.price||0)*(i.quantity||1),0);
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:"#fff",borderRadius:24,maxWidth:460,width:"100%",overflow:"hidden",boxShadow:"0 24px 80px rgba(0,0,0,.25)"}}>
        <div style={{background:"linear-gradient(135deg,#D4883A,#E8A045)",padding:"36px 28px 28px",textAlign:"center"}}>
          <div style={{fontSize:60,marginBottom:10}}>🎉</div>
          <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:900,color:"#fff",margin:0}}>Reservation Confirmed!</h2>
          <p style={{color:"rgba(255,255,255,.85)",marginTop:6,fontSize:14}}>Your table at {restaurant&&restaurant.name} is booked.</p>
        </div>
        <div style={{padding:"22px 28px"}}>
          <div style={{background:"#F5F0E8",borderRadius:12,padding:"16px 18px",marginBottom:16}}>
            {[
              {l:"Booking ID",v:"#"+((booking&&booking._id)||"").slice(-8).toUpperCase()},
              {l:"Type",v:booking&&booking.type==="instant"?"⚡ Instant":"📅 Scheduled"},
              {l:"Guests",v:(booking&&booking.numberOfGuests)+" guests"},
              booking&&booking.type==="instant"
                ?{l:"ETA",v:(booking&&booking.arrivalInMinutes)+" min"}
                :{l:"When",v:booking&&booking.scheduledAt?new Date(booking.scheduledAt).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):""},
            ].filter(r=>r.v).map(row=>(
              <div key={row.l} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #E8E0D0"}}>
                <span style={{fontSize:13,color:"#A0907A"}}>{row.l}</span>
                <span style={{fontSize:13,fontWeight:700,color:"#2C2416"}}>{row.v}</span>
              </div>
            ))}
          </div>
          {safeItems.length>0&&(
            <div style={{marginBottom:16}}>
              <p style={{fontSize:11,fontWeight:700,color:"#D4883A",letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>Pre-Order (pay at restaurant)</p>
              {safeItems.map(i=>(
                <div key={i.id||i._id} style={{display:"flex",justifyContent:"space-between",fontSize:13,color:"#6B5B45",marginBottom:5}}>
                  <span>{i.name} x {i.quantity}</span><span style={{fontWeight:600}}>Rs.{(i.price||0)*i.quantity}</span>
                </div>
              ))}
              <div style={{display:"flex",justifyContent:"space-between",fontSize:14,fontWeight:700,borderTop:"1px solid #E8E0D0",paddingTop:7,marginTop:5}}>
                <span>Total (pay later)</span><span style={{color:"#4A9B6F"}}>Rs.{total}</span>
              </div>
            </div>
          )}
          <div style={{background:"#FBF0E0",borderRadius:10,padding:"12px 16px",marginBottom:16,border:"1px solid rgba(212,136,58,.3)"}}>
            <p style={{fontSize:11,color:"#D4883A",fontWeight:700,marginBottom:3}}>Reservation Fee Paid</p>
            <p style={{fontSize:20,fontWeight:700,color:"#D4883A",fontFamily:"'Playfair Display',serif"}}>Rs.{restaurant&&restaurant.reservationFee}</p>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button onClick={()=>navigate("/my-reservations")} style={{flex:1,padding:"12px",background:"#D4883A",border:"none",borderRadius:11,color:"#fff",fontWeight:700,fontSize:14,cursor:"pointer"}}>View Reservations</button>
            <button onClick={onClose} style={{flex:1,padding:"12px",background:"transparent",border:"1.5px solid #E8E0D0",borderRadius:11,color:"#6B5B45",fontWeight:600,fontSize:14,cursor:"pointer"}}>Back</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RestaurantDetailPage(){
  const navigate=useNavigate();
  const {id}=useParams();
  const {isLoggedIn}=useAuth();
  const [restaurant,setRestaurant]=useState(null);
  const [reviews,setReviews]=useState([]);
  const [loading,setLoading]=useState(true);
  const [loadErr,setLoadErr]=useState(null);
  const [mode,setMode]=useState("instant");
  const [date,setDate]=useState(toDay());
  const [time,setTime]=useState("");
  const [guests,setGuests]=useState(2);
  const [eta,setEta]=useState(30);
  const [note,setNote]=useState("");
  const [confirmed,setConfirmed]=useState(null);
  const [bookErr,setBookErr]=useState("");
  const [bookLoading,setBookLoading]=useState(false);
  const [cart,setCart]=useState([]);
  const [menuOpen,setMenuOpen]=useState(false);
  const [imgIdx,setImgIdx]=useState(0);

  // SAFE — useMemo with Array.isArray guard, can NEVER throw
  const cartTotal=useMemo(()=>{
    const safe=Array.isArray(cart)?cart:[];
    return safe.reduce((s,i)=>s+(i.price||0)*(i.quantity||1),0);
  },[cart]);

  const safeCart=Array.isArray(cart)?cart:[];

  useEffect(()=>{
    Promise.all([
      API.get("/restaurants/"+id),
      API.get("/restaurants/"+id+"/reviews").catch(()=>({data:{data:{reviews:[]}}})),
    ]).then(([r,rev])=>{
      const rest=r.data?.data?.restaurant||r.data?.data||r.data;
      setRestaurant(rest);
      const revList=rev.data?.data?.reviews||rev.data?.reviews||[];
      setReviews(Array.isArray(revList)?revList:[]);
    }).catch(()=>setLoadErr("Restaurant not found."))
      .finally(()=>setLoading(false));
  },[id]);

  if(loading)return<div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",fontFamily:"DM Sans,sans-serif",color:"#A0907A"}}>Loading...</div>;
  if(loadErr||!restaurant)return<div style={{padding:"100px 20px",textAlign:"center"}}><h2>Restaurant not found</h2><button onClick={()=>navigate("/explore")} style={{marginTop:20,padding:"12px 24px",background:"#D4883A",border:"none",borderRadius:10,color:"#fff",fontSize:14,fontWeight:600,cursor:"pointer"}}>Back to Explore</button></div>;

  const imgs=(restaurant.images&&restaurant.images.length)?restaurant.images:[restaurant.coverImage].filter(Boolean);
  if(!imgs.length)imgs.push("https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800");
  const cuisine=Array.isArray(restaurant.cuisine)?restaurant.cuisine.join(" · "):(restaurant.cuisine||"");
  const menu=Array.isArray(restaurant.menu)?restaurant.menu:[];
  const hrs=restaurant.operatingHours?(restaurant.operatingHours.open+" - "+restaurant.operatingHours.close):(restaurant.hours||"");
  const addr=[restaurant.address?.street,restaurant.address?.area,restaurant.address?.city].filter(Boolean).join(", ");
  const cats=[...new Set(menu.map(i=>i.category||"Menu"))];
  const valid=mode==="instant"||(date&&time);

  const toggle=(item)=>{
    const key=item._id||item.id;
    setCart(prev=>{
      const p=Array.isArray(prev)?prev:[];
      return p.find(i=>(i._id||i.id)===key)
        ?p.filter(i=>(i._id||i.id)!==key)
        :[...p,{...item,id:key,quantity:1}];
    });
  };

  const qtyChange=(key,d)=>{
    setCart(prev=>{
      const p=Array.isArray(prev)?prev:[];
      return p.map(i=>(i._id||i.id)===key?{...i,quantity:Math.max(1,i.quantity+d)}:i);
    });
  };

  const book=async()=>{
    if(!isLoggedIn){navigate("/login",{state:{from:{pathname:"/restaurant/"+id}}});return;}
    if(!valid){setBookErr("Please select date and time.");return;}
    setBookLoading(true);setBookErr("");
    try{
      const sc=Array.isArray(cart)?cart:[];
      const payload={
        restaurantId:restaurant._id,
        type:mode==="instant"?"instant":"scheduled",
        numberOfGuests:guests,
        specialRequests:note,
        ...(mode==="instant"?{arrivalInMinutes:Number(eta)}:{scheduledAt:new Date(date+"T"+time).toISOString()}),
        ...(sc.length>0?{preOrder:{items:sc.map(i=>({menuItem:i._id||i.id,quantity:i.quantity}))}}:{}),
      };
      const res=await API.post("/reservations",payload);
      const b=res.data?.data?.reservation||res.data?.data;
      setConfirmed(b);
    }catch(e){
      setBookErr(e.response?.data?.message||"Booking failed. Please try again.");
    }finally{setBookLoading(false);}
  };

  return(
    <div style={{background:"#FDFAF6",minHeight:"100vh",fontFamily:"DM Sans,sans-serif"}}>
      <style>{"@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:wght@400;500;600;700&display=swap');*{box-sizing:border-box;margin:0;padding:0;}"}</style>
      <Nav/>
      {confirmed&&<ConfirmedModal booking={confirmed} restaurant={restaurant} items={safeCart} onClose={()=>setConfirmed(null)} navigate={navigate}/>}

      <section style={{marginTop:60,height:"60vh",minHeight:400,position:"relative"}}>
        <div style={{width:"100%",height:"100%",backgroundImage:"url('"+imgs[imgIdx]+"')",backgroundSize:"cover",backgroundPosition:"center"}}/>
        {imgs.length>1&&<div style={{position:"absolute",bottom:20,left:"50%",transform:"translateX(-50%)",display:"flex",gap:10}}>
          {imgs.map((_,i)=><div key={i} onClick={()=>setImgIdx(i)} style={{width:imgIdx===i?32:8,height:8,borderRadius:4,background:imgIdx===i?"#D4883A":"rgba(255,255,255,.5)",cursor:"pointer",transition:"all .3s"}}/>)}
        </div>}
      </section>

      <div style={{padding:"36px 6% 60px",maxWidth:1400,margin:"0 auto"}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 420px",gap:40}}>
          <div>
            <button onClick={()=>navigate("/explore")} style={{background:"transparent",border:"1.5px solid #E8E0D0",color:"#6B5B45",fontSize:13,fontWeight:600,padding:"7px 16px",borderRadius:8,cursor:"pointer",marginBottom:20}}>← Back to Explore</button>
            <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:40,fontWeight:900,color:"#2C2416",marginBottom:10}}>{restaurant.name}</h1>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12,flexWrap:"wrap"}}>
              <span style={{fontSize:16,fontWeight:700,color:"#2C2416"}}>★ {Number(restaurant.avgRating||0).toFixed(1)}</span>
              <span style={{fontSize:13,color:"#A0907A"}}>({restaurant.totalReviews||0} reviews)</span>
              {cuisine&&<span style={{fontSize:14,color:"#6B5B45"}}>· {cuisine}</span>}
              {restaurant.priceRange&&<span style={{fontSize:14,color:"#6B5B45"}}>· {restaurant.priceRange}</span>}
            </div>
            {hrs&&<div style={{fontSize:13,color:"#A0907A",marginBottom:6}}>🕐 {hrs}</div>}
            {addr&&<p style={{fontSize:13,color:"#A0907A",marginBottom:24}}>📍 {addr}</p>}

            <div style={{background:"#fff",padding:22,borderRadius:16,border:"1px solid #E8E0D0",marginBottom:24}}>
              <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:700,color:"#2C2416",marginBottom:10}}>About</h3>
              <p style={{fontSize:14,color:"#6B5B45",lineHeight:1.7,marginBottom:14}}>{restaurant.description}</p>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14}}>
                {restaurant.specialties&&<div><div style={{fontSize:11,color:"#D4883A",fontWeight:700,marginBottom:4,letterSpacing:1}}>SPECIALTIES</div><div style={{fontSize:13,color:"#6B5B45"}}>{Array.isArray(restaurant.specialties)?restaurant.specialties.join(", "):restaurant.specialties}</div></div>}
                {restaurant.dietaryOptions&&<div><div style={{fontSize:11,color:"#D4883A",fontWeight:700,marginBottom:4,letterSpacing:1}}>DIETARY</div><div style={{fontSize:13,color:"#6B5B45"}}>{Array.isArray(restaurant.dietaryOptions)?restaurant.dietaryOptions.join(", "):restaurant.dietaryOptions}</div></div>}
                {restaurant.features&&<div><div style={{fontSize:11,color:"#D4883A",fontWeight:700,marginBottom:4,letterSpacing:1}}>FEATURES</div><div style={{fontSize:13,color:"#6B5B45"}}>{Array.isArray(restaurant.features)?restaurant.features.join(", "):restaurant.features}</div></div>}
              </div>
            </div>

            {menu.length>0&&(
              <div style={{background:"linear-gradient(135deg,#FFF9F0,#FFF5E6)",padding:24,borderRadius:18,border:"2px solid rgba(212,136,58,.4)",marginBottom:24}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
                  <div style={{width:48,height:48,borderRadius:"50%",background:"rgba(212,136,58,.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24}}>🍽️</div>
                  <div>
                    <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:700,color:"#2C2416",margin:0}}>Pre-Order Your Food</h3>
                    <p style={{fontSize:13,color:"#6B5B45",margin:0}}>Save time — food ready when you arrive!</p>
                  </div>
                </div>
                {safeCart.length>0&&(
                  <div style={{background:"#fff",padding:14,borderRadius:12,marginBottom:14,border:"1px solid #E8E0D0"}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                      <span style={{fontSize:14,fontWeight:700,color:"#2C2416"}}>{safeCart.length} item{safeCart.length!==1?"s":""} added</span>
                      <button onClick={()=>setMenuOpen(true)} style={{background:"transparent",border:"none",color:"#D4883A",fontSize:13,fontWeight:600,cursor:"pointer",textDecoration:"underline"}}>Edit</button>
                    </div>
                    {safeCart.slice(0,3).map(i=>(
                      <div key={i.id||i._id} style={{display:"flex",justifyContent:"space-between",fontSize:13,color:"#6B5B45",marginBottom:5}}>
                        <span>{i.name} x {i.quantity}</span><span style={{fontWeight:600}}>Rs.{(i.price||0)*i.quantity}</span>
                      </div>
                    ))}
                    <div style={{borderTop:"1px solid #E8E0D0",paddingTop:8,marginTop:6,display:"flex",justifyContent:"space-between"}}>
                      <span style={{fontSize:14,fontWeight:700,color:"#2C2416"}}>Pre-Order Total</span>
                      <span style={{fontSize:17,fontWeight:700,color:"#D4883A"}}>{cartTotal}</span>
                    </div>
                    <div style={{marginTop:10,padding:"9px 12px",background:"rgba(74,155,111,.15)",borderRadius:8,display:"flex",alignItems:"center",gap:7}}>
                      <span>💳</span><span style={{fontSize:12,color:"#4A9B6F",fontWeight:600}}>Pay at restaurant — Not charged now</span>
                    </div>
                  </div>
                )}
                <button onClick={()=>setMenuOpen(true)} style={{width:"100%",padding:"15px",background:"#D4883A",border:"none",borderRadius:12,color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                  📋 {safeCart.length>0?"View & Edit Menu":"Browse Menu & Add Items"}
                </button>
              </div>
            )}

            <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:700,color:"#2C2416",marginBottom:16}}>Customer Reviews ({restaurant.totalReviews||reviews.length})</h3>
            {reviews.length===0&&<p style={{color:"#A0907A",fontSize:14}}>No reviews yet — be the first!</p>}
            {reviews.map((r,i)=>(
              <div key={r._id||i} style={{background:"#fff",padding:18,borderRadius:12,border:"1px solid #E8E0D0",marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:7}}>
                  <div>
                    <div style={{fontSize:14,fontWeight:700,color:"#2C2416"}}>{r.customer?.name||r.name||"Diner"}</div>
                    <div style={{fontSize:12,color:"#A0907A",marginTop:2}}>{r.createdAt?new Date(r.createdAt).toLocaleDateString("en-IN"):(r.date||"")}</div>
                  </div>
                  <div style={{display:"flex",gap:2}}>{[0,1,2,3,4].map(j=><span key={j} style={{color:j<(r.rating||0)?"#D4883A":"#E8E0D0",fontSize:14}}>★</span>)}</div>
                </div>
                <p style={{fontSize:13,color:"#6B5B45",lineHeight:1.6}}>{r.comment||r.review||""}</p>
              </div>
            ))}
          </div>

          <div style={{position:"sticky",top:80,height:"fit-content"}}>
            <div style={{background:"#fff",padding:28,borderRadius:20,border:"2px solid #E8E0D0",boxShadow:"0 8px 32px rgba(0,0,0,.08)"}}>
              <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:700,color:"#2C2416",marginBottom:20}}>Reserve Your Table</h3>
              <div style={{display:"flex",gap:8,marginBottom:20,background:"#F5F0E8",padding:5,borderRadius:11}}>
                {[{m:"instant",i:"⚡",l:"Instant"},{m:"schedule",i:"📅",l:"Schedule"}].map(({m,i,l})=>(
                  <button key={m} onClick={()=>setMode(m)} style={{flex:1,padding:"10px",background:mode===m?"#D4883A":"transparent",border:"none",borderRadius:8,color:mode===m?"#fff":"#6B5B45",fontSize:14,fontWeight:700,cursor:"pointer"}}>
                    {i} {l}
                  </button>
                ))}
              </div>
              {mode==="instant"?(
                <div style={{marginBottom:16}}>
                  <div style={{background:"#FBF0E0",padding:11,borderRadius:9,marginBottom:14,border:"1px solid rgba(212,136,58,.3)"}}>
                    <div style={{fontSize:13,color:"#2C2416",fontWeight:600,marginBottom:2}}>⚡ Instant Booking</div>
                    <div style={{fontSize:12,color:"#6B5B45"}}>Coming in the next 60 minutes</div>
                  </div>
                  <label style={{fontSize:13,fontWeight:700,color:"#2C2416",marginBottom:9,display:"block"}}>When will you arrive?</label>
                  <div style={{background:"#F5F0E8",padding:"13px 16px",borderRadius:11,border:"1.5px solid #E8E0D0"}}>
                    <input type="range" min="10" max="60" value={eta} onChange={e=>setEta(e.target.value)} style={{width:"100%",marginBottom:7,accentColor:"#D4883A"}}/>
                    <div style={{textAlign:"center",fontSize:19,color:"#D4883A",fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{eta} minutes</div>
                  </div>
                </div>
              ):(
                <div>
                  <div style={{marginBottom:14}}>
                    <label style={{fontSize:13,fontWeight:700,color:"#2C2416",marginBottom:7,display:"block"}}>Date</label>
                    <input type="date" value={date} min={toDay()} onChange={e=>setDate(e.target.value)} style={{width:"100%",padding:"11px 13px",borderRadius:11,border:"2px solid #E8E0D0",fontSize:14,fontWeight:600,color:"#2C2416",outline:"none"}}/>
                  </div>
                  <div style={{marginBottom:16}}>
                    <label style={{fontSize:13,fontWeight:700,color:"#2C2416",marginBottom:7,display:"block"}}>Time</label>
                    <select value={time} onChange={e=>setTime(e.target.value)} style={{width:"100%",padding:"11px 13px",borderRadius:11,border:"2px solid #E8E0D0",fontSize:14,color:time?"#2C2416":"#A0907A",outline:"none"}}>
                      <option value="">Select time</option>
                      {["11:00","12:00","13:00","14:00","19:00","20:00","21:00","22:00"].map(t=><option key={t} value={t}>{new Date("2000-01-01T"+t).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div style={{marginBottom:16}}>
                <label style={{fontSize:13,fontWeight:700,color:"#2C2416",marginBottom:9,display:"block"}}>Number of Guests</label>
                <div style={{display:"flex",alignItems:"center",gap:14,justifyContent:"center"}}>
                  <button onClick={()=>setGuests(g=>Math.max(1,g-1))} style={{width:40,height:40,borderRadius:"50%",border:"2px solid #E8E0D0",background:"#fff",cursor:"pointer",fontWeight:700,fontSize:20,color:"#2C2416"}}>−</button>
                  <span style={{fontSize:22,fontWeight:700,minWidth:34,textAlign:"center",fontFamily:"'Playfair Display',serif",color:"#D4883A"}}>{guests}</span>
                  <button onClick={()=>setGuests(g=>g+1)} style={{width:40,height:40,borderRadius:"50%",border:"2px solid #E8E0D0",background:"#fff",cursor:"pointer",fontWeight:700,fontSize:20,color:"#2C2416"}}>+</button>
                </div>
              </div>
              <div style={{marginBottom:16}}>
                <label style={{fontSize:13,fontWeight:700,color:"#2C2416",marginBottom:7,display:"block"}}>Special Requests (optional)</label>
                <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Allergies, occasion, seating preference..." rows={3} style={{width:"100%",padding:"11px 13px",borderRadius:11,border:"2px solid #E8E0D0",fontSize:13,resize:"none",fontFamily:"DM Sans,sans-serif",color:"#2C2416",outline:"none"}}/>
              </div>
              <div style={{background:"#F5F0E8",padding:14,borderRadius:13,marginBottom:16}}>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:14,color:"#2C2416",fontWeight:600,marginBottom:safeCart.length>0?7:0}}>
                  <span>Reservation Fee</span><span>Rs.{restaurant.reservationFee||0}</span>
                </div>
                {safeCart.length>0&&(
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:13,color:"#6B5B45",marginBottom:7}}>
                    <span>Pre-Order (pay later)</span><span>Rs.{cartTotal}</span>
                  </div>
                )}
                <div style={{borderTop:"2px solid #E8E0D0",marginTop:11,paddingTop:11,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div>
                    <div style={{fontSize:12,color:"#A0907A",marginBottom:2}}>Pay Now</div>
                    <div style={{fontSize:20,fontWeight:700,color:"#D4883A",fontFamily:"'Playfair Display',serif"}}>Rs.{restaurant.reservationFee||0}</div>
                  </div>
                  {safeCart.length>0&&(
                    <div style={{textAlign:"right"}}>
                      <div style={{fontSize:11,color:"#A0907A",marginBottom:2}}>Pay Later</div>
                      <div style={{fontSize:14,fontWeight:700,color:"#4A9B6F"}}>Rs.{cartTotal}</div>
                    </div>
                  )}
                </div>
              </div>
              {bookErr&&<p style={{color:"#D05A4A",fontSize:13,marginBottom:10,textAlign:"center"}}>{bookErr}</p>}
              <button onClick={book} disabled={!valid||bookLoading} style={{width:"100%",padding:"15px",background:(!valid||bookLoading)?"#E8E0D0":"#D4883A",border:"none",borderRadius:13,color:"#fff",fontSize:15,fontWeight:700,cursor:(!valid||bookLoading)?"not-allowed":"pointer"}}>
                {bookLoading?"Processing...":(isLoggedIn?"Complete Reservation":"Sign In to Reserve")}
              </button>
              <p style={{fontSize:11,color:"#A0907A",textAlign:"center",marginTop:10,lineHeight:1.5}}>Cancel within 30% of arrival for full refund</p>
            </div>
          </div>
        </div>
      </div>

      {menuOpen&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}} onClick={()=>setMenuOpen(false)}>
          <div onClick={e=>e.stopPropagation()} style={{background:"#FDFAF6",borderRadius:20,maxWidth:1000,width:"100%",maxHeight:"90vh",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px rgba(0,0,0,.3)"}}>
            <div style={{padding:"20px 26px",borderBottom:"2px solid #E8E0D0",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:900,color:"#2C2416",margin:0}}>Full Menu</h2>
                <p style={{fontSize:13,color:"#A0907A",marginTop:3}}>Select items to pre-order</p>
              </div>
              <button onClick={()=>setMenuOpen(false)} style={{width:36,height:36,borderRadius:"50%",border:"1.5px solid #E8E0D0",background:"#fff",cursor:"pointer",fontSize:20,color:"#A0907A",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 280px",flex:1,overflow:"hidden"}}>
              <div style={{padding:24,overflowY:"auto",borderRight:"1px solid #E8E0D0"}}>
                {menu.length===0&&<p style={{color:"#A0907A",textAlign:"center",padding:"40px 0"}}>Menu not available yet.</p>}
                {cats.map(cat=>{
                  const items=menu.filter(i=>(i.category||"Menu")===cat);
                  if(!items.length)return null;
                  return(
                    <div key={cat} style={{marginBottom:32}}>
                      <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:700,color:"#2C2416",marginBottom:14,paddingBottom:8,borderBottom:"2px solid #E8E0D0"}}>{cat}</h3>
                      <div style={{display:"grid",gap:12}}>
                        {items.map(item=>{
                          const key=item._id||item.id;
                          const sel=safeCart.find(i=>(i._id||i.id)===key);
                          return(
                            <div key={key} style={{background:"#fff",border:"1.5px solid "+(sel?"#D4883A":"#E8E0D0"),borderRadius:11,padding:13,display:"flex",gap:12}}>
                              {item.image&&<img src={item.image} alt={item.name} style={{width:80,height:80,objectFit:"cover",borderRadius:9,flexShrink:0}}/>}
                              <div style={{flex:1}}>
                                <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}>
                                  <h5 style={{fontSize:14,fontWeight:700,color:"#2C2416",margin:0}}>{item.name}</h5>
                                  {item.isVeg&&<span style={{fontSize:9,padding:"2px 5px",background:"rgba(74,155,111,.2)",color:"#4A9B6F",borderRadius:4,fontWeight:700,border:"1px solid #4A9B6F"}}>VEG</span>}
                                </div>
                                {item.description&&<p style={{fontSize:12,color:"#A0907A",margin:"0 0 7px",lineHeight:1.4}}>{item.description}</p>}
                                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                                  <span style={{fontSize:15,fontWeight:700,color:"#D4883A"}}>Rs.{item.price}</span>
                                  {!sel?(
                                    <button onClick={()=>toggle(item)} style={{padding:"6px 16px",background:"#D4883A",border:"none",borderRadius:7,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>+ ADD</button>
                                  ):(
                                    <div style={{display:"flex",alignItems:"center",gap:9,background:"#FBF0E0",borderRadius:7,padding:"4px 9px"}}>
                                      <button onClick={()=>qtyChange(key,-1)} style={{width:24,height:24,borderRadius:"50%",border:"none",background:"#D4883A",color:"#fff",cursor:"pointer",fontSize:14,fontWeight:700}}>−</button>
                                      <span style={{fontSize:13,fontWeight:700,color:"#2C2416",minWidth:20,textAlign:"center"}}>{sel.quantity}</span>
                                      <button onClick={()=>qtyChange(key,1)} style={{width:24,height:24,borderRadius:"50%",border:"none",background:"#D4883A",color:"#fff",cursor:"pointer",fontSize:14,fontWeight:700}}>+</button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{padding:20,background:"#F5F0E8",display:"flex",flexDirection:"column"}}>
                <h3 style={{fontSize:16,fontWeight:700,color:"#2C2416",marginBottom:12}}>Cart ({safeCart.length})</h3>
                <div style={{flex:1,overflowY:"auto",marginBottom:14}}>
                  {safeCart.length===0?(
                    <div style={{textAlign:"center",padding:"36px 14px",color:"#A0907A",fontSize:13}}><div style={{fontSize:40,marginBottom:8}}>🛒</div>Cart is empty</div>
                  ):safeCart.map(item=>(
                    <div key={item.id||item._id} style={{background:"#fff",padding:10,borderRadius:9,marginBottom:7,border:"1px solid #E8E0D0"}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                        <div style={{fontSize:12,fontWeight:700,color:"#2C2416",flex:1,lineHeight:1.3}}>{item.name}</div>
                        <button onClick={()=>toggle(item)} style={{background:"transparent",border:"none",color:"#D05A4A",cursor:"pointer",fontSize:15,marginLeft:5}}>×</button>
                      </div>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          <button onClick={()=>qtyChange(item.id||item._id,-1)} style={{width:20,height:20,borderRadius:"50%",border:"1px solid #E8E0D0",background:"#fff",cursor:"pointer",fontSize:12,fontWeight:700}}>−</button>
                          <span style={{fontSize:12,fontWeight:600,minWidth:16,textAlign:"center"}}>{item.quantity}</span>
                          <button onClick={()=>qtyChange(item.id||item._id,1)} style={{width:20,height:20,borderRadius:"50%",border:"1px solid #E8E0D0",background:"#fff",cursor:"pointer",fontSize:12,fontWeight:700}}>+</button>
                        </div>
                        <span style={{fontSize:12,fontWeight:700,color:"#D4883A"}}>Rs.{(item.price||0)*item.quantity}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{borderTop:"2px solid #E8E0D0",paddingTop:12}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:15,fontWeight:700,color:"#2C2416",marginBottom:12}}>
                    <span>Total</span><span style={{color:"#D4883A"}}>Rs.{cartTotal}</span>
                  </div>
                  <button onClick={()=>setMenuOpen(false)} style={{width:"100%",padding:"12px",background:"#D4883A",border:"none",borderRadius:9,color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer"}}>Done</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
