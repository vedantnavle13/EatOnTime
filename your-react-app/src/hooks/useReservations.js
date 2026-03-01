// src/hooks/useReservations.js
// ─────────────────────────────────────────────────────────────────────────────
// Hook for managing reservations (customer + captain views).
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useCallback } from 'react';
import { reservationService } from '../api/services';

// ── For customers: my reservations ───────────────────────────────────────────
export const useMyReservations = (statusFilter = '') => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const res = await reservationService.getMy(params);
      setReservations(res.data.data.reservations);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  const cancel = async (id, reason) => {
    await reservationService.cancel(id, reason);
    await fetch(); // refresh list
  };

  return { reservations, loading, error, refetch: fetch, cancel };
};

// ── For captains: restaurant's incoming reservations ─────────────────────────
export const useRestaurantReservations = (restaurantId, params = {}) => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    if (!restaurantId) return;
    setLoading(true);
    try {
      const res = await reservationService.getByRestaurant(restaurantId, params);
      setReservations(res.data.data.reservations);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  }, [restaurantId, JSON.stringify(params)]);

  useEffect(() => { fetch(); }, [fetch]);

  const updateStatus = async (id, status, extras = {}) => {
    await reservationService.updateStatus(id, status, extras);
    await fetch(); // refresh list
  };

  return { reservations, loading, error, refetch: fetch, updateStatus };
};
