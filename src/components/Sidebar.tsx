import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { LayoutDashboard, Gamepad2, LogOut, User, Skull, Trophy, Menu, X, Hammer } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function Sidebar() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Play Game", path: "/play", icon: Gamepad2 },
    { name: "Leaderboard", path: "/leaderboard", icon: Trophy },
    { name: "Level Editor", path: "/editor", icon: Hammer },
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-devil-card border-r border-devil-border text-devil-light p-4">
      {/* Logo */}
      <div className="flex items-center gap-2 px-2 py-4 border-b border-devil-border/50">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="text-xl font-bold font-press-start text-devil-red group-hover:scale-105 transition-transform">
            👹 DEVIL
          </span>
        </Link>
      </div>

      {/* User Stats Card */}
      {user && (
        <div className="mt-6 p-4 rounded-lg bg-devil-dark border border-devil-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-devil-red/20 flex items-center justify-center text-devil-red border border-devil-red/30">
              <User size={20} />
            </div>
            <div className="overflow-hidden">
              <p className="font-bold text-white truncate text-sm">{user.name}</p>
              <p className="text-xs text-devil-muted truncate">
                {user.anonymous ? "Guest Account" : user.email}
              </p>
              {user.stats.equippedSkin && (
                <span className="inline-block mt-1.5 text-[8px] uppercase tracking-wider bg-devil-red/10 text-devil-red px-1.5 py-0.5 rounded font-press-start">
                  🎭 {user.stats.equippedSkin}
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-devil-border/30 grid grid-cols-2 gap-2 text-center text-xs">
            <div className="p-2 rounded bg-devil-card/50">
              <div className="flex items-center justify-center gap-1 text-devil-red font-semibold mb-0.5">
                <Skull size={12} />
                <span>Deaths</span>
              </div>
              <p className="font-press-start text-white text-[10px]">{user.stats.deaths}</p>
            </div>
            <div className="p-2 rounded bg-devil-card/50">
              <div className="flex items-center justify-center gap-1 text-devil-green font-semibold mb-0.5">
                <Trophy size={12} />
                <span>Cleared</span>
              </div>
              <p className="font-press-start text-white text-[10px]">{user.stats.levelsCleared}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="mt-8 flex-1 space-y-1.5">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-semibold tracking-wide transition-all ${
                isActive
                  ? "bg-devil-red/10 text-devil-red border-l-4 border-devil-red pl-2"
                  : "hover:bg-devil-slate text-devil-muted hover:text-devil-light"
              }`}
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sign Out */}
      <div className="mt-auto pt-4 border-t border-devil-border/50">
        <Button
          variant="secondary"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between bg-devil-card border-b border-devil-border px-4 py-3 sticky top-0 z-40">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-base font-bold font-press-start text-devil-red">👹 DEVIL</span>
        </Link>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-1 rounded text-devil-light hover:bg-devil-slate focus:outline-none cursor-pointer"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-30 transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 transform transition-transform duration-300 md:translate-x-0 md:static ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
