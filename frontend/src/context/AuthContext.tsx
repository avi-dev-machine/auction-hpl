"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";
import { useRouter, usePathname } from "next/navigation";

interface User {
  id: string;
  role: string;
  sub: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: () => {},
  logout: () => {},
  isLoading: true,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    if (storedToken) {
      try {
        const decoded = jwtDecode<User>(storedToken);
        // Simple expiry check if exp exists (usually it does)
        const exp = (decoded as any).exp;
        if (exp && Date.now() >= exp * 1000) {
          throw new Error("Token expired");
        }
        setToken(storedToken);
        setUser(decoded);
      } catch (err) {
        console.error("Invalid or expired token", err);
        localStorage.removeItem("token");
      }
    }
    setIsLoading(false);
  }, []);

  const login = (newToken: string) => {
    try {
      const decoded = jwtDecode<User>(newToken);
      localStorage.setItem("token", newToken);
      setToken(newToken);
      setUser(decoded);
      
      // Redirect based on role
      if (decoded.role === "admin") router.push("/dashboard/admin");
      else if (decoded.role === "auctioneer") router.push("/dashboard/auctioneer");
      else if (decoded.role === "captain" || decoded.role === "manager") router.push("/dashboard/captain");
      else router.push("/dashboard/player");

    } catch (err) {
      console.error("Failed to decode token on login", err);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    router.push("/auth/login");
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
