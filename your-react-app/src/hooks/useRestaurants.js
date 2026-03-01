import { useState, useEffect, useCallback } from 'react';
import { restaurantService } from '../api/services';

const useRestaurants = (initialFilters = {}) => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState(initialFilters);

  const fetchRestaurants = useCallback(async (currentPage = 1, currentFilters = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await restaurantService.getAll({ ...currentFilters, page: currentPage, limit: 12 });

      // Defensive: works regardless of exact response shape
      const data = res.data || {};
      const list = data.data?.restaurants || data.restaurants || [];

      setRestaurants(list);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || list.length);
      setPage(currentPage);
    } catch (err) {
      console.error('Failed to fetch restaurants:', err);
      setError(err.response?.data?.message || 'Failed to load restaurants. Is the backend running?');
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchRestaurants(1, filters);
  }, [filters]);

  const applyFilters = (newFilters) => setFilters(newFilters);
  const goToPage = (p) => fetchRestaurants(p, filters);

  return { restaurants, loading, error, page, totalPages, total, applyFilters, goToPage, refetch: fetchRestaurants };
};

export default useRestaurants;
