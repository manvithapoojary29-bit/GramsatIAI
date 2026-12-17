import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { isMissingTableError } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [schemaWarning, setSchemaWarning] = useState('');

  async function loadProfile(activeUser) {
    if (!activeUser) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', activeUser.id)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        setSchemaWarning(
          'Supabase tables are not initialized yet. Run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor.'
        );
      }
      setProfile(null);
      return;
    }

    setSchemaWarning('');
    if (!data) {
      // Attempt creating initial profile row if trigger was not active
      const { data: created } = await supabase
        .from('profiles')
        .upsert({
          id: activeUser.id,
          full_name:
            activeUser.user_metadata?.full_name ||
            activeUser.email?.split('@')[0] ||
            'Citizen',
          phone: activeUser.user_metadata?.phone || '',
          district: activeUser.user_metadata?.district || 'MYSORE',
          preferred_language: activeUser.user_metadata?.preferred_language || 'en',
        })
        .select('*')
        .maybeSingle();
      setProfile(created || null);
      return;
    }
    setProfile(data);
  }

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      loadProfile(data.session?.user ?? null).finally(() => {
        if (mounted) setLoading(false);
      });
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      loadProfile(nextSession?.user ?? null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email, password) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) throw error;
    if (data?.session) {
      setSession(data.session);
      setUser(data.session.user ?? null);
    }
    return data;
  }

  async function signUp({ email, password, fullName, phone, district, preferredLanguage }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || '',
          district: district || 'MYSORE',
          preferred_language: preferredLanguage,
        },
      },
    });
    if (error) throw error;
    return data;
  }

  async function resetPassword(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
    if (error) throw error;
  }

  async function signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error && !String(error.message || '').toLowerCase().includes('session')) {
        throw error;
      }
    } finally {
      setSession(null);
      setUser(null);
      setProfile(null);
    }
  }

  async function updateProfile(updates) {
    if (!user) throw new Error('Must be signed in.');
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select('*')
      .single();
    if (error) throw error;
    setProfile(data);
    return data;
  }

  const value = {
    session,
    user,
    profile,
    loading,
    schemaWarning,
    isAdmin: profile?.role === 'admin',
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateProfile,
    refreshProfile: () => loadProfile(user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
