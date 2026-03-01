import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import API from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser]       = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token     = localStorage.getItem('tm_token');
        const savedUser = localStorage.getItem('tm_user');
        if (token && savedUser) {
            setUser(JSON.parse(savedUser));
            API.get('/auth/me')
                .then(r => { setUser(r.data.data.user); localStorage.setItem('tm_user', JSON.stringify(r.data.data.user)); })
                .catch(() => { localStorage.removeItem('tm_token'); localStorage.removeItem('tm_user'); setUser(null); })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = useCallback(async (email, password) => {
        const r = await API.post('/auth/login', { email, password });
        localStorage.setItem('tm_token', r.data.token);
        localStorage.setItem('tm_user', JSON.stringify(r.data.data.user));
        setUser(r.data.data.user);
        return r.data.data.user;
    }, []);

    const register = useCallback(async (data) => {
        const r = await API.post('/auth/register', data);
        localStorage.setItem('tm_token', r.data.token);
        localStorage.setItem('tm_user', JSON.stringify(r.data.data.user));
        setUser(r.data.data.user);
        return r.data.data.user;
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('tm_token');
        localStorage.removeItem('tm_user');
        setUser(null);
    }, []);

    const updateUser = useCallback((u) => {
        setUser(u);
        localStorage.setItem('tm_user', JSON.stringify(u));
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, isLoggedIn: !!user, login, register, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be inside AuthProvider');
    return ctx;
};