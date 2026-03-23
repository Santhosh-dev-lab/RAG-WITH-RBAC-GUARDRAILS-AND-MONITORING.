import { Plus, LogOut, Wallet, Users, Megaphone } from 'lucide-react';
import { useAuth0 } from '@auth0/auth0-react';

interface SidebarProps {
  currentRole: string;
  onRoleChange: (role: string) => void;
  userRole: string;
}

export const Sidebar = ({ currentRole, onRoleChange, userRole }: SidebarProps) => {
  const { logout, user } = useAuth0();

  const roles = [
    { id: 'finance', label: 'Finance', icon: Wallet },
    { id: 'hr', label: 'HR', icon: Users },
    { id: 'marketing', label: 'Marketing', icon: Megaphone },
  ];

  return (
    <aside className="w-72 atliq-sidebar flex flex-col h-screen">
      <div className="p-6">
        <div className="flex items-center space-x-3 mb-8">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-600/20">
             <div className="w-5 h-5 bg-white/20 rounded-sm italic font-black text-white flex items-center justify-center text-[10px]">AI</div>
          </div>
          <span className="text-lg font-bold text-white tracking-tight truncate">AtliQ Assistant</span>
        </div>

        <button className="w-full flex items-center justify-center space-x-2 py-3 border border-slate-700 rounded-xl text-white hover:bg-slate-800 transition-colors mb-8">
          <Plus className="w-5 h-5" />
          <span className="font-semibold text-sm">New conversation</span>
        </button>

        <div className="space-y-8">
          <div>
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-4">Departments</h3>
            <div className="space-y-1">
               {roles.map((role) => {
                  const isAllowed = userRole === 'admin' || userRole === role.id;
                  return (
                    <div 
                      key={role.id}
                      onClick={() => isAllowed && onRoleChange(role.id)}
                      className={`px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-all ${
                        currentRole === role.id 
                          ? 'bg-slate-800 text-white shadow-sm' 
                          : isAllowed ? 'text-slate-400 hover:text-white hover:bg-slate-800/30' : 'text-slate-700 cursor-not-allowed opacity-50'
                      }`}
                    >
                      {role.label}
                    </div>
                  );
               })}
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-4">History</h3>
            <div className="space-y-1 px-4">
              <div className="text-slate-500 hover:text-white text-sm font-medium py-1 cursor-pointer transition-colors">
                UAE leave policy
              </div>
              <div className="text-slate-500 hover:text-white text-sm font-medium py-1 cursor-pointer transition-colors">
                Headcount by dept
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto p-4 border-t border-[#3d3d3d] flex items-center space-x-3 bg-black/20">
        <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-black text-white border border-indigo-400/30">
          {(user?.name || 'SR').split(' ').map(n => n[0]).join('').toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white truncate">{user?.name || 'Santhosh Reddy'}</p>
          <div className="flex items-center space-x-2">
            <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-md text-[9px] font-black uppercase tracking-tight border border-indigo-500/20">{currentRole}</span>
          </div>
        </div>
        <button onClick={() => logout()} className="text-neutral-500 hover:text-rose-400 p-1.5 transition-colors">
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
