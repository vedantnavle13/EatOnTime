// src/pages/RestaurantPage.js
// ─────────────────────────────────────────────────────────────────────────────
// Restaurant detail + reservation booking form — fully wired to backend.
// This matches the second screenshot: Ember & Oak page with "Reserve Your Table"
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { restaurantService, reservationService, reviewService } from '../api/services';
import { useAuth } from '../context/AuthContext';

const RestaurantPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  const [restaurant, setRestaurant] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ── Booking form state ────────────────────────────────────────────────────
  const [bookingType, setBookingType] = useState('instant'); // 'instant' | 'scheduled'
  const [arrivalMinutes, setArrivalMinutes] = useState(30);  // for instant
  const [scheduledAt, setScheduledAt] = useState('');        // for scheduled
  const [guests, setGuests] = useState(2);
  const [specialRequests, setSpecialRequests] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);

  // ── Fetch restaurant data ─────────────────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [restRes, reviewRes] = await Promise.all([
          restaurantService.getById(id),
          reviewService.getByRestaurant(id),
        ]);
        setRestaurant(restRes.data.data.restaurant);
        setReviews(reviewRes.data.data.reviews);
      } catch (err) {
        setError('Restaurant not found.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  // ── Handle Complete Reservation button ───────────────────────────────────
  const handleReserve = async () => {
    if (!isLoggedIn) {
      navigate('/login', { state: { from: { pathname: `/restaurant/${id}` } } });
      return;
    }

    setBookingLoading(true);
    setBookingError('');

    try {
      const payload = {
        restaurantId: restaurant._id,
        type: bookingType,
        numberOfGuests: guests,
        specialRequests,
      };

      if (bookingType === 'instant') {
        payload.arrivalInMinutes = arrivalMinutes;
      } else {
        if (!scheduledAt) {
          setBookingError('Please select a date and time.');
          setBookingLoading(false);
          return;
        }
        payload.scheduledAt = new Date(scheduledAt).toISOString();
      }

      const res = await reservationService.create(payload);
      setBookingSuccess(res.data.data.reservation);
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (!restaurant) return null;

  // ── Show success screen after booking ─────────────────────────────────────
  if (bookingSuccess) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <h2>🎉 Reservation Confirmed!</h2>
        <p>Booking ID: <strong>#{bookingSuccess._id.slice(-8).toUpperCase()}</strong></p>
        <p>Guests: {bookingSuccess.numberOfGuests}</p>
        <p>
          {bookingSuccess.type === 'instant'
            ? `Arriving in ${bookingSuccess.arrivalInMinutes} minutes`
            : `Scheduled for ${new Date(bookingSuccess.scheduledAt).toLocaleString('en-IN')}`}
        </p>
        <button onClick={() => navigate('/my-reservations')}>View My Reservations</button>
        <button onClick={() => navigate('/explore')} style={{ marginLeft: '10px' }}>Back to Explore</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: '40px', padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>

      {/* ── LEFT: Restaurant details ── */}
      <div style={{ flex: 1 }}>
        <button onClick={() => navigate('/explore')}>← Back to Explore</button>

        <img
          src={restaurant.coverImage || '/placeholder.jpg'}
          alt={restaurant.name}
          style={{ width: '100%', height: '300px', objectFit: 'cover', borderRadius: '12px' }}
        />

        <h1>{restaurant.name}</h1>
        <p>⭐ {restaurant.avgRating} · {restaurant.totalReviews} reviews · {restaurant.priceRange}</p>
        <p>📍 {restaurant.address?.street}, {restaurant.address?.area}, {restaurant.address?.city}</p>
        <p>🕐 {restaurant.operatingHours?.[0]?.open} – {restaurant.operatingHours?.[0]?.close}</p>
        <p>📞 {restaurant.phone}</p>

        {/* About */}
        <section>
          <h2>About</h2>
          <p>{restaurant.description}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginTop: '16px' }}>
            <div>
              <p style={{ color: '#C8793A', fontWeight: 'bold', fontSize: '12px' }}>SPECIALTIES</p>
              <p>{restaurant.specialties?.join(', ')}</p>
            </div>
            <div>
              <p style={{ color: '#C8793A', fontWeight: 'bold', fontSize: '12px' }}>DIETARY OPTIONS</p>
              <p>{restaurant.dietaryOptions?.join(', ')}</p>
            </div>
            <div>
              <p style={{ color: '#C8793A', fontWeight: 'bold', fontSize: '12px' }}>FEATURES</p>
              <p>{restaurant.features?.join(', ')}</p>
            </div>
          </div>
        </section>

        {/* Reviews */}
        <section style={{ marginTop: '40px' }}>
          <h2>Customer Reviews ({restaurant.totalReviews})</h2>
          {reviews.map((review) => (
            <div key={review._id} style={{ borderBottom: '1px solid #eee', padding: '16px 0' }}>
              <strong>{review.customer?.name}</strong>
              <span style={{ marginLeft: '10px' }}>{'⭐'.repeat(review.rating)}</span>
              {review.title && <p><strong>{review.title}</strong></p>}
              <p>{review.comment}</p>
              {review.restaurantResponse && (
                <div style={{ background: '#f9f9f9', padding: '10px', marginTop: '8px', borderRadius: '6px' }}>
                  <p><strong>Restaurant replied:</strong> {review.restaurantResponse.text}</p>
                </div>
              )}
            </div>
          ))}
        </section>
      </div>

      {/* ── RIGHT: Reservation panel ── */}
      <div style={{ width: '360px', position: 'sticky', top: '20px', alignSelf: 'flex-start' }}>
        <div style={{ border: '1px solid #e0d5c8', borderRadius: '16px', padding: '24px', background: '#fff' }}>
          <h2>Reserve Your Table</h2>

          {/* Instant / Schedule toggle */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <button
              onClick={() => setBookingType('instant')}
              style={{
                flex: 1, padding: '10px',
                background: bookingType === 'instant' ? '#C8793A' : '#f5f5f5',
                color: bookingType === 'instant' ? '#fff' : '#333',
                border: 'none', borderRadius: '8px', cursor: 'pointer'
              }}
            >
              ⚡ Instant
            </button>
            <button
              onClick={() => setBookingType('scheduled')}
              style={{
                flex: 1, padding: '10px',
                background: bookingType === 'scheduled' ? '#C8793A' : '#f5f5f5',
                color: bookingType === 'scheduled' ? '#fff' : '#333',
                border: 'none', borderRadius: '8px', cursor: 'pointer'
              }}
            >
              📅 Schedule
            </button>
          </div>

          {/* Instant: arrival slider */}
          {bookingType === 'instant' && (
            <div>
              <p>When will you arrive?</p>
              <input
                type="range"
                min="15"
                max="120"
                step="15"
                value={arrivalMinutes}
                onChange={(e) => setArrivalMinutes(Number(e.target.value))}
                style={{ width: '100%' }}
              />
              <p style={{ color: '#C8793A', textAlign: 'center', fontWeight: 'bold' }}>{arrivalMinutes} minutes</p>
            </div>
          )}

          {/* Scheduled: date/time picker */}
          {bookingType === 'scheduled' && (
            <div>
              <p>Select date & time</p>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
              />
            </div>
          )}

          {/* Number of guests */}
          <div style={{ marginTop: '20px' }}>
            <p>Number of Guests</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', justifyContent: 'center' }}>
              <button
                onClick={() => setGuests(Math.max(1, guests - 1))}
                style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid #ccc', cursor: 'pointer' }}
              >–</button>
              <span style={{ fontSize: '20px', fontWeight: 'bold' }}>{guests}</span>
              <button
                onClick={() => setGuests(Math.min(20, guests + 1))}
                style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid #ccc', cursor: 'pointer' }}
              >+</button>
            </div>
          </div>

          {/* Special requests */}
          <div style={{ marginTop: '16px' }}>
            <p>Special Requests (optional)</p>
            <textarea
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Allergies, anniversary, window seat..."
              rows={3}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', resize: 'none' }}
            />
          </div>

          {/* Fee */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px', fontWeight: 'bold' }}>
            <span>Reservation Fee</span>
            <span>₹{restaurant.reservationFee}</span>
          </div>

          {bookingError && <p style={{ color: 'red', marginTop: '10px' }}>{bookingError}</p>}

          <button
            onClick={handleReserve}
            disabled={bookingLoading}
            style={{
              width: '100%', marginTop: '20px', padding: '14px',
              background: '#C8793A', color: '#fff',
              border: 'none', borderRadius: '10px',
              fontSize: '16px', fontWeight: 'bold', cursor: 'pointer'
            }}
          >
            {bookingLoading ? 'Processing...' : 'Complete Reservation'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestaurantPage;
