import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Sidebar } from './components/Sidebar';
import { Chat } from './components/Chat';
import './App.css';

function App() {
  const [session, setSession] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('user');
  const [selectedRole, setSelectedRole] = useState<string>('finance');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserRole(session.user.id);
      setIsLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchUserRole(session.user.id);
      else setUserRole('user');
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();
    
    if (data && !error) {
      setUserRole(data.role);
    }
  };

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google', 
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (isLoading) {
    return <div className="h-screen w-screen flex items-center justify-center bg-slate-900 text-white">Loading...</div>;
  }

  if (!session) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-900 text-white p-4">
        <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Enterprise RAG
        </h1>
        <p className="text-slate-400 mb-8 max-w-md text-center">
          Secure role-based intelligence for your organization.
        </p>
        <button 
          onClick={handleLogin}
          className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold transition-all shadow-lg hover:shadow-indigo-500/20"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#0F1115] overflow-hidden">
      <Sidebar 
        currentRole={selectedRole} 
        onRoleChange={setSelectedRole} 
        userRole={userRole}
        userEmail={session.user.email}
        onLogout={handleLogout}
      />
      <div className="flex-1 relative flex flex-col min-w-0 h-screen overflow-hidden">
        <Chat role={selectedRole} onRoleChange={setSelectedRole} />
      </div>
    </div>
  );
}

export default App;
