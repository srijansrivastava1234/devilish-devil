import { useState, useEffect } from "react";

export interface UserStats {
  deaths: number;
  gamesPlayed: number;
  levelsCleared: number;
  highScore: number; // time in ms, or 0
  unlockedSkins: string[];
  equippedSkin: string;
}

export interface User {
  _id: string;
  name: string;
  email?: string;
  anonymous: boolean;
  stats: UserStats;
}

// Local storage keys
const AUTH_USER_KEY = "devilish_devil_user";
const ALL_USERS_KEY = "devilish_devil_all_users";

export function useAuth() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Sync state from localStorage on load
  useEffect(() => {
    const timer = setTimeout(() => {
      const storedUser = localStorage.getItem(AUTH_USER_KEY);
      if (storedUser) {
        const parsed = JSON.parse(storedUser) as User;
        // Inject fallback skin settings if missing
        if (!parsed.stats.unlockedSkins) {
          parsed.stats.unlockedSkins = ["devil"];
        }
        if (!parsed.stats.equippedSkin) {
          parsed.stats.equippedSkin = "devil";
        }
        setUser(parsed);
        setIsAuthenticated(true);
      }
      setIsLoading(false);
    }, 600); // Simulate network latency for game feel

    return () => clearTimeout(timer);
  }, []);

  const signIn = async (
    type: "anonymous" | "email",
    details?: { email: string; otp?: string }
  ) => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 800)); // Simulate API call

    let loggedInUser: User;

    if (type === "anonymous") {
      const guestId = "guest_" + Math.random().toString(36).substr(2, 9);
      loggedInUser = {
        _id: guestId,
        name: "Devilish Guest",
        anonymous: true,
        stats: {
          deaths: 0,
          gamesPlayed: 0,
          levelsCleared: 0,
          highScore: 0,
          unlockedSkins: ["devil"],
          equippedSkin: "devil",
        },
      };
    } else {
      if (!details || !details.email) {
        setIsLoading(false);
        throw new Error("Email is required for email login");
      }
      
      const email = details.email.toLowerCase();
      // Check if user already exists in simulated db
      const allUsersRaw = localStorage.getItem(ALL_USERS_KEY);
      const allUsers: Record<string, User> = allUsersRaw ? JSON.parse(allUsersRaw) : {};
      
      if (allUsers[email]) {
        loggedInUser = allUsers[email];
        if (!loggedInUser.stats.unlockedSkins) {
          loggedInUser.stats.unlockedSkins = ["devil"];
        }
        if (!loggedInUser.stats.equippedSkin) {
          loggedInUser.stats.equippedSkin = "devil";
        }
      } else {
        const userId = "user_" + Math.random().toString(36).substr(2, 9);
        loggedInUser = {
          _id: userId,
          name: email.split("@")[0],
          email: email,
          anonymous: false,
          stats: {
            deaths: 0,
            gamesPlayed: 0,
            levelsCleared: 0,
            highScore: 0,
            unlockedSkins: ["devil"],
            equippedSkin: "devil",
          },
        };
        allUsers[email] = loggedInUser;
        localStorage.setItem(ALL_USERS_KEY, JSON.stringify(allUsers));
      }
    }

    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    setIsAuthenticated(true);
    setIsLoading(false);
  };

  const signOut = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    localStorage.removeItem(AUTH_USER_KEY);
    setUser(null);
    setIsAuthenticated(false);
    setIsLoading(false);
  };

  // Helper function to update user stats from gameplay
  const updateStats = (updates: Partial<UserStats>) => {
    if (!user) return;

    const updatedUser = {
      ...user,
      stats: {
        ...user.stats,
        ...updates,
      },
    };

    // Save to active session
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);

    // Save to all users database if email-based
    if (updatedUser.email) {
      const email = updatedUser.email.toLowerCase();
      const allUsersRaw = localStorage.getItem(ALL_USERS_KEY);
      const allUsers: Record<string, User> = allUsersRaw ? JSON.parse(allUsersRaw) : {};
      allUsers[email] = updatedUser;
      localStorage.setItem(ALL_USERS_KEY, JSON.stringify(allUsers));
    }
  };

  return {
    isLoading,
    isAuthenticated,
    user,
    signIn,
    signOut,
    updateStats,
  };
}
