import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';
import OwnerNav from '../../components/owner/OwnerNav';

// ─── Color palette (matches TablemInt) ────────────────────────────────────────
const C = {
    bg: '#FDFAF6', bgSoft: '#F5F0E8', bgCard: '#FFFFFF',
    border: '#E8E0D0', amber: '#D4883A', amberSoft: '#FBF0E0',
    text: '#2C2416', textMid: '#6B5B45', textMuted: '#A0907A',
    green: '#4A9B6F', red: '#D05A4A', greenSoft: '#EBF5EF',
};

const TABS = ['Details', 'Menu', 'Tables', 'Reservations'];
const CATEGORIES = ['starter', 'main', 'dessert', 'beverage', 'special'];
const TABLE_LOCATIONS = ['indoor', 'outdoor', 'rooftop', 'private'];
const CUISINES = ['Indian', 'Chinese', 'Italian', 'Continental', 'Mexican', 'Japanese', 'Thai', 'Mediterranean'];
const FEATURES = ['Live Music', 'Outdoor Seating', 'Private Dining Room', 'Bar Available', 'Valet Parking', 'WiFi', 'Rooftop', 'Pet Friendly', 'Wheelchair Accessible'];
const DIETARY = ['Vegetarian', 'Vegan Options', 'Gluten-Free Available', 'Halal', 'Jain'];
const PRICE_RANGES = ['budget', 'moderate', 'expensive', 'luxury'];
const STATUS_COLORS = { pending: '#E8A045', confirmed: '#4A9B6F', seated: '#3B82F6', completed: '#6B5B45', cancelled: '#D05A4A', no_show: '#A0907A' };
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// ─── Reusable UI components ───────────────────────────────────────────────────
const Input = ({ label, ...props }) => (
    <div style={{ marginBottom: 14 }}>
        {label && <label style={{ fontSize: 12, fontWeight: 700, color: C.textMid, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</label>}
        <input {...props} style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: `2px solid ${C.border}`, fontSize: 14, color: C.text, fontFamily: 'DM Sans, sans-serif', background: '#fff', outline: 'none', boxSizing: 'border-box', ...props.style }} />
    </div>
);

const Select = ({ label, children, ...props }) => (
    <div style={{ marginBottom: 14 }}>
        {label && <label style={{ fontSize: 12, fontWeight: 700, color: C.textMid, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</label>}
        <select {...props} style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: `2px solid ${C.border}`, fontSize: 14, color: C.text, fontFamily: 'DM Sans, sans-serif', background: '#fff', outline: 'none', boxSizing: 'border-box', ...props.style }}>
            {children}
        </select>
    </div>
);

const Btn = ({ children, variant = 'primary', size = 'md', loading, ...props }) => {
    const bg = variant === 'primary' ? C.amber : variant === 'danger' ? C.red : variant === 'success' ? C.green : '#fff';
    const color = ['primary', 'danger', 'success'].includes(variant) ? '#fff' : C.textMid;
    const border = variant === 'ghost' ? `2px solid ${C.border}` : 'none';
    const pad = size === 'sm' ? '7px 14px' : size === 'lg' ? '14px 28px' : '10px 20px';
    return (
        <button {...props} disabled={loading || props.disabled} style={{ padding: pad, background: bg, color, border, borderRadius: 10, fontSize: size === 'sm' ? 12 : 14, fontWeight: 700, cursor: (loading || props.disabled) ? 'not-allowed' : 'pointer', opacity: (loading || props.disabled) ? 0.6 : 1, fontFamily: 'DM Sans, sans-serif', ...props.style }}>
            {loading ? '...' : children}
        </button>
    );
};

const Badge = ({ status }) => (
    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: STATUS_COLORS[status] + '22', color: STATUS_COLORS[status], textTransform: 'uppercase', letterSpacing: 0.5 }}>
    {status?.replace('_', ' ')}
  </span>
);

const Card = ({ children, style }) => (
    <div style={{ background: C.bgCard, borderRadius: 16, border: `1.5px solid ${C.border}`, padding: 24, ...style }}>
        {children}
    </div>
);

const Toast = ({ msg, type }) => msg ? (
    <div style={{ position: 'fixed', bottom: 28, right: 28, zIndex: 9999, background: type === 'error' ? C.red : C.green, color: '#fff', padding: '12px 22px', borderRadius: 12, fontSize: 14, fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,.18)' }}>
        {type === 'error' ? '✕ ' : '✓ '}{msg}
    </div>
) : null;

// ─── DETAILS TAB ──────────────────────────────────────────────────────────────
function DetailsTab({ restaurant, restaurantId, onSaved, showToast }) {
    const isNew = !restaurantId;
    const [form, setForm] = useState({
        name: '', description: '', phone: '', email: '', website: '',
        priceRange: 'moderate', reservationFee: 0, instantBookingEnabled: true,
        cuisine: [], features: [], dietaryOptions: [], specialties: '',
        address: { street: '', area: '', city: 'Pune', state: 'Maharashtra', pincode: '', country: 'India' },
        operatingHours: DAYS.map(day => ({ day, open: '11:00', close: '23:00', isClosed: false })),
    });
    const [saving, setSaving] = useState(false);
    const [otpModal, setOtpModal] = useState(null); // stores OTP after creation

    useEffect(() => {
        if (restaurant) {
            setForm({
                name: restaurant.name || '',
                description: restaurant.description || '',
                phone: restaurant.phone || '',
                email: restaurant.email || '',
                website: restaurant.website || '',
                priceRange: restaurant.priceRange || 'moderate',
                reservationFee: restaurant.reservationFee || 0,
                instantBookingEnabled: restaurant.instantBookingEnabled !== false,
                cuisine: restaurant.cuisine || [],
                features: restaurant.features || [],
                dietaryOptions: restaurant.dietaryOptions || [],
                specialties: (restaurant.specialties || []).join(', '),
                address: restaurant.address || { street: '', area: '', city: 'Pune', state: 'Maharashtra', pincode: '', country: 'India' },
                operatingHours: restaurant.operatingHours?.length
                    ? restaurant.operatingHours
                    : DAYS.map(day => ({ day, open: '11:00', close: '23:00', isClosed: false })),
            });
        }
    }, [restaurant]);

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
    const setAddr = (k, v) => setForm(f => ({ ...f, address: { ...f.address, [k]: v } }));
    const toggleArr = (k, v) => set(k, form[k].includes(v) ? form[k].filter(x => x !== v) : [...form[k], v]);
    const setHours = (i, k, v) => set('operatingHours', form.operatingHours.map((h, idx) => idx === i ? { ...h, [k]: v } : h));

    const save = async () => {
        setSaving(true);
        try {
            const payload = {
                ...form,
                specialties: form.specialties.split(',').map(s => s.trim()).filter(Boolean),
            };
            if (isNew) {
                const res = await API.post('/restaurants', payload);
                const otp = res.data.verificationOtp;
                setOtpModal(otp); // Show OTP modal before navigating
                onSaved(res.data.data.restaurant);
            } else {
                await API.patch(`/restaurants/${restaurantId}`, payload);
                showToast('Details saved!', 'success');
                onSaved();
            }
        } catch (e) {
            showToast(e.response?.data?.message || 'Save failed', 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            {/* OTP Modal — shown once after creation */}
            {otpModal && (
                <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <div style={{ background:'#fff', borderRadius:24, padding:'40px 36px', maxWidth:440, width:'90%', textAlign:'center', boxShadow:'0 24px 64px rgba(0,0,0,0.3)' }}>
                        <div style={{ fontSize:48, marginBottom:16 }}>🎉</div>
                        <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:24, fontWeight:700, color:C.text, marginBottom:8 }}>Restaurant Created!</h2>
                        <p style={{ color:C.textMuted, fontSize:14, marginBottom:24, lineHeight:1.6 }}>
                            Your restaurant is pending verification. Save this OTP — a <strong>TableMint team member</strong> will visit your restaurant to verify it.
                        </p>
                        <div style={{ background:C.bgSoft, border:`2px dashed ${C.amber}`, borderRadius:16, padding:'24px', marginBottom:24 }}>
                            <div style={{ fontSize:11, fontWeight:700, color:C.textMuted, textTransform:'uppercase', letterSpacing:1, marginBottom:8 }}>Your Verification OTP</div>
                            <div style={{ fontFamily:"'Playfair Display',serif", fontSize:40, fontWeight:900, color:C.amber, letterSpacing:8 }}>{otpModal}</div>
                            <div style={{ fontSize:12, color:C.textMuted, marginTop:8 }}>Valid for 7 days · Do not share publicly</div>
                        </div>
                        <div style={{ background:'#FBF0E0', borderRadius:12, padding:'12px 16px', marginBottom:24, fontSize:13, color:C.amber, textAlign:'left' }}>
                            📋 <strong>How it works:</strong> When our staff visits, they'll ask for this code to activate your listing on TableMint.
                        </div>
                        <button onClick={() => setOtpModal(null)} style={{ width:'100%', padding:'13px', background:C.amber, border:'none', borderRadius:12, color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer' }}>
                            I've saved my OTP ✓
                        </button>
                    </div>
                </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {/* Left column */}
                <div>
                    <Card style={{ marginBottom: 20 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 16 }}>Basic Information</h3>
                        <Input label="Restaurant Name *" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Ember & Oak" />
                        <div style={{ marginBottom: 14 }}>
                            <label style={{ fontSize: 12, fontWeight: 700, color: C.textMid, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>Description</label>
                            <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={4} placeholder="Describe your restaurant..." style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: `2px solid ${C.border}`, fontSize: 14, resize: 'vertical', fontFamily: 'DM Sans, sans-serif', boxSizing: 'border-box', outline: 'none' }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <Input label="Phone" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98765 43210" />
                            <Input label="Email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="info@restaurant.com" />
                        </div>
                        <Input label="Website" value={form.website} onChange={e => set('website', e.target.value)} placeholder="https://..." />
                        <Input label="Specialties (comma-separated)" value={form.specialties} onChange={e => set('specialties', e.target.value)} placeholder="Dal Makhani, Butter Chicken, ..." />
                    </Card>

                    <Card style={{ marginBottom: 20 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 16 }}>Address</h3>
                        <Input label="Street" value={form.address.street} onChange={e => setAddr('street', e.target.value)} />
                        <Input label="Area / Locality" value={form.address.area} onChange={e => setAddr('area', e.target.value)} />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <Input label="City" value={form.address.city} onChange={e => setAddr('city', e.target.value)} />
                            <Input label="Pincode" value={form.address.pincode} onChange={e => setAddr('pincode', e.target.value)} />
                        </div>
                        <Input label="State" value={form.address.state} onChange={e => setAddr('state', e.target.value)} />
                    </Card>

                    <Card>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 16 }}>Operating Hours</h3>
                        {form.operatingHours.map((h, i) => (
                            <div key={h.day} style={{ display: 'grid', gridTemplateColumns: '90px 1fr 1fr 80px', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                                <span style={{ fontSize: 13, fontWeight: 600, color: C.textMid, textTransform: 'capitalize' }}>{h.day.slice(0, 3)}</span>
                                <input type="time" value={h.open} onChange={e => setHours(i, 'open', e.target.value)} disabled={h.isClosed} style={{ padding: '7px 10px', borderRadius: 8, border: `1.5px solid ${C.border}`, fontSize: 13, outline: 'none' }} />
                                <input type="time" value={h.close} onChange={e => setHours(i, 'close', e.target.value)} disabled={h.isClosed} style={{ padding: '7px 10px', borderRadius: 8, border: `1.5px solid ${C.border}`, fontSize: 13, outline: 'none' }} />
                                <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: C.textMid, cursor: 'pointer' }}>
                                    <input type="checkbox" checked={h.isClosed} onChange={e => setHours(i, 'isClosed', e.target.checked)} />
                                    Closed
                                </label>
                            </div>
                        ))}
                    </Card>
                </div>

                {/* Right column */}
                <div>
                    <Card style={{ marginBottom: 20 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 16 }}>Booking Settings</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <Select label="Price Range" value={form.priceRange} onChange={e => set('priceRange', e.target.value)}>
                                {PRICE_RANGES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                            </Select>
                            <Input label="Reservation Fee (₹)" type="number" min="0" value={form.reservationFee} onChange={e => set('reservationFee', Number(e.target.value))} />
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '12px 14px', background: C.bgSoft, borderRadius: 10, border: `1.5px solid ${C.border}` }}>
                            <input type="checkbox" checked={form.instantBookingEnabled} onChange={e => set('instantBookingEnabled', e.target.checked)} style={{ width: 16, height: 16 }} />
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>⚡ Enable Instant Booking</div>
                                <div style={{ fontSize: 12, color: C.textMuted }}>Customers can book and arrive within 60 minutes</div>
                            </div>
                        </label>
                    </Card>

                    <Card style={{ marginBottom: 20 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 14 }}>Cuisine Types</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {CUISINES.map(c => (
                                <button key={c} onClick={() => toggleArr('cuisine', c)} style={{ padding: '6px 14px', borderRadius: 20, border: `1.5px solid ${form.cuisine.includes(c) ? C.amber : C.border}`, background: form.cuisine.includes(c) ? C.amberSoft : '#fff', color: form.cuisine.includes(c) ? C.amber : C.textMid, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                                    {c}
                                </button>
                            ))}
                        </div>
                        <div style={{ marginTop: 10 }}>
                            <input placeholder="Add custom cuisine..." onKeyDown={e => { if (e.key === 'Enter' && e.target.value.trim()) { toggleArr('cuisine', e.target.value.trim()); e.target.value = ''; } }} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1.5px solid ${C.border}`, fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                        </div>
                    </Card>

                    <Card style={{ marginBottom: 20 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 14 }}>Features</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {FEATURES.map(f => (
                                <button key={f} onClick={() => toggleArr('features', f)} style={{ padding: '6px 14px', borderRadius: 20, border: `1.5px solid ${form.features.includes(f) ? C.amber : C.border}`, background: form.features.includes(f) ? C.amberSoft : '#fff', color: form.features.includes(f) ? C.amber : C.textMid, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                                    {f}
                                </button>
                            ))}
                        </div>
                    </Card>

                    <Card style={{ marginBottom: 20 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 14 }}>Dietary Options</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {DIETARY.map(d => (
                                <button key={d} onClick={() => toggleArr('dietaryOptions', d)} style={{ padding: '6px 14px', borderRadius: 20, border: `1.5px solid ${form.dietaryOptions.includes(d) ? C.green : C.border}`, background: form.dietaryOptions.includes(d) ? C.greenSoft : '#fff', color: form.dietaryOptions.includes(d) ? C.green : C.textMid, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                                    {d}
                                </button>
                            ))}
                        </div>
                    </Card>

                    <Btn variant="primary" size="lg" loading={saving} onClick={save} style={{ width: '100%' }}>
                        {isNew ? '🚀 Create Restaurant' : '💾 Save Changes'}
                    </Btn>
                </div>
            </div>
        </>
    );
}

// ─── MENU TAB ─────────────────────────────────────────────────────────────────
function MenuTab({ restaurantId, showToast }) {
    const [menu, setMenu] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(null); // null | 'new' | item object
    const [form, setForm] = useState({ name: '', description: '', price: '', category: 'main', isVeg: false, isAvailable: true });
    const [saving, setSaving] = useState(false);
    const [filterCat, setFilterCat] = useState('all');

    const fetchMenu = useCallback(async () => {
        try {
            const res = await API.get(`/restaurants/${restaurantId}/menu`);
            setMenu(res.data.data.menu || []);
        } catch { showToast('Failed to load menu', 'error'); }
        finally { setLoading(false); }
    }, [restaurantId]);

    useEffect(() => { if (restaurantId) fetchMenu(); }, [fetchMenu]);

    const openNew = () => {
        setForm({ name: '', description: '', price: '', category: 'main', isVeg: false, isAvailable: true });
        setEditing('new');
    };

    const openEdit = (item) => {
        setForm({ name: item.name, description: item.description || '', price: item.price, category: item.category, isVeg: item.isVeg, isAvailable: item.isAvailable });
        setEditing(item);
    };

    const save = async () => {
        if (!form.name || !form.price) return showToast('Name and price required', 'error');
        setSaving(true);
        try {
            if (editing === 'new') {
                await API.post(`/restaurants/${restaurantId}/menu`, { ...form, price: Number(form.price) });
                showToast('Item added!', 'success');
            } else {
                await API.patch(`/restaurants/${restaurantId}/menu/${editing._id}`, { ...form, price: Number(form.price) });
                showToast('Item updated!', 'success');
            }
            setEditing(null);
            fetchMenu();
        } catch (e) {
            showToast(e.response?.data?.message || 'Save failed', 'error');
        } finally { setSaving(false); }
    };

    const del = async (itemId) => {
        if (!window.confirm('Delete this menu item?')) return;
        try {
            await API.delete(`/restaurants/${restaurantId}/menu/${itemId}`);
            showToast('Item deleted', 'success');
            fetchMenu();
        } catch { showToast('Delete failed', 'error'); }
    };

    const toggleAvail = async (item) => {
        try {
            await API.patch(`/restaurants/${restaurantId}/menu/${item._id}`, { isAvailable: !item.isAvailable });
            fetchMenu();
        } catch { showToast('Update failed', 'error'); }
    };

    const filtered = filterCat === 'all' ? menu : menu.filter(i => i.category === filterCat);
    const grouped = CATEGORIES.reduce((acc, cat) => {
        const items = filtered.filter(i => i.category === cat);
        if (items.length) acc[cat] = items;
        return acc;
    }, {});

    if (loading) return <div style={{ textAlign: 'center', padding: 60, color: C.textMuted }}>Loading menu...</div>;

    return (
        <div>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                    {['all', ...CATEGORIES].map(c => (
                        <button key={c} onClick={() => setFilterCat(c)} style={{ padding: '7px 14px', borderRadius: 20, border: `1.5px solid ${filterCat === c ? C.amber : C.border}`, background: filterCat === c ? C.amberSoft : '#fff', color: filterCat === c ? C.amber : C.textMid, fontSize: 12, fontWeight: 700, cursor: 'pointer', textTransform: 'capitalize' }}>
                            {c}
                        </button>
                    ))}
                </div>
                <Btn variant="primary" onClick={openNew}>+ Add Item</Btn>
            </div>

            {/* Menu list */}
            {Object.keys(grouped).length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 0', color: C.textMuted }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>🍽️</div>
                    <p>No menu items yet. Add your first item!</p>
                </div>
            )}
            {Object.entries(grouped).map(([cat, items]) => (
                <div key={cat} style={{ marginBottom: 28 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: C.amber, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, paddingBottom: 8, borderBottom: `2px solid ${C.border}` }}>{cat}</h3>
                    <div style={{ display: 'grid', gap: 10 }}>
                        {items.map(item => (
                            <Card key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px' }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{item.name}</span>
                                        {item.isVeg && <span style={{ fontSize: 10, padding: '2px 6px', background: '#EBF5EF', color: C.green, borderRadius: 4, fontWeight: 700, border: `1px solid ${C.green}` }}>VEG</span>}
                                        <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 700, background: item.isAvailable ? '#EBF5EF' : '#FEE2E2', color: item.isAvailable ? C.green : C.red }}>{item.isAvailable ? 'Available' : 'Unavailable'}</span>
                                    </div>
                                    {item.description && <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 2 }}>{item.description}</div>}
                                    <div style={{ fontSize: 15, fontWeight: 700, color: C.amber }}>Rs.{item.price}</div>
                                </div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <Btn variant="ghost" size="sm" onClick={() => toggleAvail(item)}>{item.isAvailable ? '🚫 Hide' : '✓ Show'}</Btn>
                                    <Btn variant="ghost" size="sm" onClick={() => openEdit(item)}>✏️ Edit</Btn>
                                    <Btn variant="danger" size="sm" onClick={() => del(item._id)}>🗑️</Btn>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            ))}

            {/* Modal */}
            {editing !== null && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                    <div style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 480, padding: 28 }}>
                        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 20 }}>{editing === 'new' ? 'Add Menu Item' : 'Edit Menu Item'}</h3>
                        <Input label="Item Name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Paneer Tikka" />
                        <div style={{ marginBottom: 14 }}>
                            <label style={{ fontSize: 12, fontWeight: 700, color: C.textMid, display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>Description</label>
                            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: `2px solid ${C.border}`, fontSize: 14, resize: 'none', fontFamily: 'DM Sans, sans-serif', boxSizing: 'border-box', outline: 'none' }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <Input label="Price (₹) *" type="number" min="0" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
                            <Select label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                            </Select>
                        </div>
                        <div style={{ display: 'flex', gap: 20, marginBottom: 20 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: C.text }}>
                                <input type="checkbox" checked={form.isVeg} onChange={e => setForm(f => ({ ...f, isVeg: e.target.checked }))} /> Vegetarian
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: C.text }}>
                                <input type="checkbox" checked={form.isAvailable} onChange={e => setForm(f => ({ ...f, isAvailable: e.target.checked }))} /> Available
                            </label>
                        </div>
                        <div style={{ display: 'flex', gap: 10 }}>
                            <Btn variant="primary" loading={saving} onClick={save} style={{ flex: 1 }}>{editing === 'new' ? 'Add Item' : 'Save Changes'}</Btn>
                            <Btn variant="ghost" onClick={() => setEditing(null)} style={{ flex: 1 }}>Cancel</Btn>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── TABLES TAB ───────────────────────────────────────────────────────────────
function TablesTab({ restaurantId, showToast }) {
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ tableNumber: '', capacity: 2, location: 'indoor', isAvailable: true });
    const [saving, setSaving] = useState(false);

    const fetchTables = useCallback(async () => {
        try {
            const res = await API.get(`/restaurants/${restaurantId}/tables`);
            setTables(res.data.data.tables || []);
        } catch { showToast('Failed to load tables', 'error'); }
        finally { setLoading(false); }
    }, [restaurantId]);

    useEffect(() => { if (restaurantId) fetchTables(); }, [fetchTables]);

    const save = async () => {
        if (!form.tableNumber) return showToast('Table number required', 'error');
        setSaving(true);
        try {
            await API.post(`/restaurants/${restaurantId}/tables`, { ...form, capacity: Number(form.capacity) });
            showToast('Table added!', 'success');
            setShowForm(false);
            setForm({ tableNumber: '', capacity: 2, location: 'indoor', isAvailable: true });
            fetchTables();
        } catch (e) {
            showToast(e.response?.data?.message || 'Save failed', 'error');
        } finally { setSaving(false); }
    };

    const toggleAvail = async (table) => {
        try {
            await API.patch(`/restaurants/${restaurantId}/tables/${table._id}`, { isAvailable: !table.isAvailable });
            fetchTables();
        } catch { showToast('Update failed', 'error'); }
    };

    const totalSeats = tables.filter(t => t.isAvailable).reduce((s, t) => s + t.capacity, 0);
    const locGroups = TABLE_LOCATIONS.reduce((acc, loc) => {
        const t = tables.filter(t => t.location === loc);
        if (t.length) acc[loc] = t;
        return acc;
    }, {});

    if (loading) return <div style={{ textAlign: 'center', padding: 60, color: C.textMuted }}>Loading tables...</div>;

    return (
        <div>
            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
                {[
                    { label: 'Total Tables', value: tables.length, icon: '🪑' },
                    { label: 'Available Tables', value: tables.filter(t => t.isAvailable).length, icon: '✅' },
                    { label: 'Total Seats', value: totalSeats, icon: '👥' },
                ].map(stat => (
                    <Card key={stat.label} style={{ textAlign: 'center', padding: 18 }}>
                        <div style={{ fontSize: 28, marginBottom: 6 }}>{stat.icon}</div>
                        <div style={{ fontSize: 26, fontWeight: 900, color: C.amber, fontFamily: "'Playfair Display', serif" }}>{stat.value}</div>
                        <div style={{ fontSize: 12, color: C.textMuted }}>{stat.label}</div>
                    </Card>
                ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                <Btn variant="primary" onClick={() => setShowForm(true)}>+ Add Table</Btn>
            </div>

            {tables.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 0', color: C.textMuted }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>🪑</div>
                    <p>No tables yet. Add tables so guests know your capacity!</p>
                </div>
            )}

            {Object.entries(locGroups).map(([loc, items]) => (
                <div key={loc} style={{ marginBottom: 24 }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: C.amber, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>{loc} Seating</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                        {items.map(table => (
                            <Card key={table._id} style={{ textAlign: 'center', padding: 18, border: `2px solid ${table.isAvailable ? C.green : C.border}`, opacity: table.isAvailable ? 1 : 0.6 }}>
                                <div style={{ fontSize: 28, marginBottom: 6 }}>🪑</div>
                                <div style={{ fontSize: 18, fontWeight: 900, color: C.text, fontFamily: "'Playfair Display', serif" }}>Table {table.tableNumber}</div>
                                <div style={{ fontSize: 13, color: C.textMuted, marginBottom: 10 }}>Seats {table.capacity} guests</div>
                                <Btn variant={table.isAvailable ? 'ghost' : 'success'} size="sm" onClick={() => toggleAvail(table)} style={{ width: '100%' }}>
                                    {table.isAvailable ? '🚫 Mark Unavailable' : '✓ Mark Available'}
                                </Btn>
                            </Card>
                        ))}
                    </div>
                </div>
            ))}

            {/* Add Table Modal */}
            {showForm && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                    <div style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 420, padding: 28 }}>
                        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 20 }}>Add Table</h3>
                        <Input label="Table Number *" value={form.tableNumber} onChange={e => setForm(f => ({ ...f, tableNumber: e.target.value }))} placeholder="e.g. T1, A5, 12" />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <Input label="Capacity (guests)" type="number" min="1" max="20" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: e.target.value }))} />
                            <Select label="Location" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}>
                                {TABLE_LOCATIONS.map(l => <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>)}
                            </Select>
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: C.text, marginBottom: 20 }}>
                            <input type="checkbox" checked={form.isAvailable} onChange={e => setForm(f => ({ ...f, isAvailable: e.target.checked }))} /> Available immediately
                        </label>
                        <div style={{ display: 'flex', gap: 10 }}>
                            <Btn variant="primary" loading={saving} onClick={save} style={{ flex: 1 }}>Add Table</Btn>
                            <Btn variant="ghost" onClick={() => setShowForm(false)} style={{ flex: 1 }}>Cancel</Btn>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── RESERVATIONS TAB ─────────────────────────────────────────────────────────
function ReservationsTab({ restaurantId, showToast }) {
    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [date, setDate] = useState('');
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const LIMIT = 15;

    const fetchRes = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page, limit: LIMIT };
            if (filter !== 'all') params.status = filter;
            if (date) params.date = date;
            const res = await API.get(`/reservations/restaurant/${restaurantId}`, { params });
            setReservations(res.data.data.reservations || []);
            setTotal(res.data.total || 0);
        } catch { showToast('Failed to load reservations', 'error'); }
        finally { setLoading(false); }
    }, [restaurantId, filter, date, page]);

    useEffect(() => { if (restaurantId) fetchRes(); }, [fetchRes]);

    const updateStatus = async (id, status) => {
        try {
            await API.patch(`/reservations/${id}/status`, { status });
            showToast(`Status updated to ${status}`, 'success');
            fetchRes();
        } catch (e) { showToast(e.response?.data?.message || 'Update failed', 'error'); }
    };

    const STATUSES = ['all', 'pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show'];

    return (
        <div>
            {/* Filters */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {STATUSES.map(s => (
                        <button key={s} onClick={() => { setFilter(s); setPage(1); }} style={{ padding: '6px 12px', borderRadius: 20, border: `1.5px solid ${filter === s ? C.amber : C.border}`, background: filter === s ? C.amberSoft : '#fff', color: filter === s ? C.amber : C.textMid, fontSize: 12, fontWeight: 700, cursor: 'pointer', textTransform: 'capitalize' }}>
                            {s.replace('_', ' ')}
                        </button>
                    ))}
                </div>
                <input type="date" value={date} onChange={e => { setDate(e.target.value); setPage(1); }} style={{ padding: '7px 12px', borderRadius: 9, border: `1.5px solid ${C.border}`, fontSize: 13, color: C.text, outline: 'none' }} />
                {date && <Btn variant="ghost" size="sm" onClick={() => setDate('')}>Clear Date</Btn>}
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: 60, color: C.textMuted }}>Loading...</div>
            ) : reservations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: C.textMuted }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
                    <p>No reservations found for these filters.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                    {reservations.map(r => (
                        <Card key={r._id} style={{ padding: '16px 20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 5 }}>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{r.customer?.name || 'Guest'}</span>
                                        <Badge status={r.status} />
                                        <span style={{ fontSize: 12, color: C.textMuted }}>#{r._id?.slice(-6).toUpperCase()}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: 16, fontSize: 12, color: C.textMuted, flexWrap: 'wrap' }}>
                                        <span>📅 {r.scheduledAt ? new Date(r.scheduledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-'}</span>
                                        <span>👥 {r.numberOfGuests} guests</span>
                                        <span>💰 Rs.{r.reservationFee || 0}</span>
                                        {r.type === 'instant' && <span>⚡ Instant</span>}
                                        {r.customer?.email && <span>✉️ {r.customer.email}</span>}
                                    </div>
                                    {r.specialRequests && <div style={{ fontSize: 12, color: C.textMid, marginTop: 5, fontStyle: 'italic' }}>"{r.specialRequests}"</div>}
                                    {r.preOrderItems?.length > 0 && (
                                        <div style={{ fontSize: 12, color: C.textMid, marginTop: 5 }}>
                                            🍽️ Pre-order: {r.preOrderItems.map(i => `${i.name} x${i.quantity}`).join(', ')}
                                        </div>
                                    )}
                                </div>
                                {/* Action buttons based on status */}
                                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                                    {r.status === 'pending' && <>
                                        <Btn variant="success" size="sm" onClick={() => updateStatus(r._id, 'confirmed')}>✓ Confirm</Btn>
                                        <Btn variant="danger" size="sm" onClick={() => updateStatus(r._id, 'cancelled')}>✕ Cancel</Btn>
                                    </>}
                                    {r.status === 'confirmed' && <>
                                        <Btn variant="primary" size="sm" onClick={() => updateStatus(r._id, 'seated')}>🪑 Seat</Btn>
                                        <Btn variant="ghost" size="sm" onClick={() => updateStatus(r._id, 'no_show')}>No Show</Btn>
                                        <Btn variant="danger" size="sm" onClick={() => updateStatus(r._id, 'cancelled')}>✕ Cancel</Btn>
                                    </>}
                                    {r.status === 'seated' && (
                                        <Btn variant="success" size="sm" onClick={() => updateStatus(r._id, 'completed')}>✓ Complete</Btn>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {total > LIMIT && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 24 }}>
                    <Btn variant="ghost" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</Btn>
                    <span style={{ fontSize: 13, color: C.textMuted }}>Page {page} of {Math.ceil(total / LIMIT)}</span>
                    <Btn variant="ghost" size="sm" disabled={page >= Math.ceil(total / LIMIT)} onClick={() => setPage(p => p + 1)}>Next →</Btn>
                </div>
            )}
        </div>
    );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function RestaurantAdminPage() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const { user, isLoggedIn, updateUser } = useAuth();

    const [tab, setTab] = useState(0);
    const [restaurant, setRestaurant] = useState(null);
    const [restaurantId, setRestaurantId] = useState(id || null);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ msg: '', type: '' });

    const showToast = useCallback((msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast({ msg: '', type: '' }), 3500);
    }, []);

    useEffect(() => {
        if (!isLoggedIn) { navigate('/for-restaurants'); return; }
        if (user && !['admin', 'owner'].includes(user.role)) { navigate('/'); return; }
    }, [isLoggedIn, user, navigate]);

    useEffect(() => {
        const t = Number(searchParams.get('tab'));
        if (!isNaN(t) && t >= 0 && t <= 3) setTab(t);
    }, [searchParams]);

    useEffect(() => {
        if (!user) return;
        const loadRestaurant = async () => {
            try {
                if (id) {
                    const res = await API.get(`/restaurants/${id}`);
                    setRestaurant(res.data.data.restaurant);
                    setRestaurantId(id);
                    setLoading(false);
                    return;
                }
                // No ID — check if owner already has a restaurant via their profile
                if (user?.assignedRestaurant) {
                    const rid = typeof user.assignedRestaurant === 'object'
                        ? (user.assignedRestaurant._id || user.assignedRestaurant)
                        : user.assignedRestaurant;
                    const res = await API.get(`/restaurants/${rid}`);
                    setRestaurant(res.data.data.restaurant);
                    setRestaurantId(String(rid));
                    navigate(`/admin/restaurant/${rid}`, { replace: true });
                }
            } catch {
                showToast('Could not load restaurant', 'error');
            } finally {
                setLoading(false);
            }
        };
        loadRestaurant();
    }, [id, user, navigate, showToast]);

    const onDetailsSaved = async (newRestaurant) => {
        if (newRestaurant) {
            setRestaurant(newRestaurant);
            setRestaurantId(newRestaurant._id);
            try {
                const meRes = await API.get('/auth/me');
                updateUser(meRes.data.data.user);
            } catch {}
            navigate(`/admin/restaurant/${newRestaurant._id}`, { replace: true });
        } else {
            try {
                const res = await API.get(`/restaurants/${restaurantId}`);
                setRestaurant(res.data.data.restaurant);
            } catch {}
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'DM Sans, sans-serif', color: '#A0907A', background: '#F5F0E8' }}>
            Loading your restaurant...
        </div>
    );

    const isNew = !restaurantId;

    return (
        <div style={{ background: '#F5F0E8', minHeight: '100vh', fontFamily: 'DM Sans, sans-serif' }}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}"}</style>
            <Toast msg={toast.msg} type={toast.type} />
            <OwnerNav restaurantId={restaurantId} activeTab={tab} onTabChange={(t) => { if (!isNew) setTab(t); }} />

            <div style={{ paddingTop: 60 }}>
                <div style={{ background: '#2C2416', padding: '28px 6% 24px' }}>
                    <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 900, color: '#fff', margin: 0 }}>
                        {isNew ? '🚀 Create Your Restaurant' : (restaurant?.name || 'Restaurant Dashboard')}
                    </h1>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 12 }}>
                        {!isNew && (
                            <>
                <span style={{ color: restaurant?.isActive ? '#4A9B6F' : '#D05A4A' }}>
                  {restaurant?.isActive ? '● Live' : '● Inactive'}
                </span>
                                {restaurant?.address?.city && <span>· {[restaurant.address.area, restaurant.address.city].filter(Boolean).join(', ')}</span>}
                                <a href={`/restaurant/${restaurantId}`} target="_blank" rel="noreferrer" style={{ color: '#D4883A', textDecoration: 'none', fontSize: 12 }}>
                                    👁 View Public Page ↗
                                </a>
                            </>
                        )}
                        {isNew && <span>Fill in details below — Menu & Tables unlock after creation</span>}
                    </div>
                </div>

                <div style={{ padding: '28px 6%', maxWidth: 1300, margin: '0 auto' }}>
                    {isNew && (
                        <div style={{ background: '#FBF0E0', border: '1.5px solid rgba(212,136,58,0.4)', borderRadius: 12, padding: '12px 18px', marginBottom: 20, fontSize: 13, color: '#D4883A', fontWeight: 600 }}>
                            ℹ️ Create your restaurant first — Menu, Tables and Reservations will unlock automatically.
                        </div>
                    )}
                    {tab === 0 && <DetailsTab restaurant={restaurant} restaurantId={restaurantId} onSaved={onDetailsSaved} showToast={showToast} />}
                    {tab === 1 && restaurantId && <MenuTab restaurantId={restaurantId} showToast={showToast} />}
                    {tab === 2 && restaurantId && <TablesTab restaurantId={restaurantId} showToast={showToast} />}
                    {tab === 3 && restaurantId && <ReservationsTab restaurantId={restaurantId} showToast={showToast} />}
                    {(tab > 0) && !restaurantId && (
                        <div style={{ textAlign: 'center', padding: '80px 0', color: '#A0907A' }}>
                            <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
                            <p>Create your restaurant first to unlock this section.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}