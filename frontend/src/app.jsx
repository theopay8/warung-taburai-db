import React, { useState, createContext, useContext } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import StockManagement from "./pages/StockManagement";
import Logistics from "./pages/Logistics";
import Reports from "./pages/Reports";
import DailyUsage from "./pages/DailyUsage";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

function App() {
  const [user, setUser] = useState(null);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem("taburai_user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("taburai_user");
  };

  React.useEffect(() => {
    const saved = localStorage.getItem("taburai_user");
    if (saved) setUser(JSON.parse(saved));
  }, []);

  // Role-based menu access
  const getAccessibleRoutes = () => {
    if (!user) return [];
    const routes = [{ path: "/", element: <Dashboard /> }];

    // Semua role bisa lihat dashboard stok
    routes.push({ path: "/stok", element: <StockManagement /> });

    // Manajer & Admin bisa akses logistik penuh, Staff hanya scan & request
    routes.push({ path: "/logistik", element: <Logistics /> });

    // Semua role bisa akses pelaporan
    routes.push({ path: "/laporan", element: <Reports /> });

    // Staff Inventaris & Manajer bisa input harian
    if (user.role === "staf_inventaris" || user.role === "manajer_cabang") {
      routes.push({ path: "/input-harian", element: <DailyUsage /> });
    }

    return routes;
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <BrowserRouter>
        {user ? (
          <div className="flex h-screen bg-gray-50">
            <Sidebar />
            <div className="flex-1 flex flex-col overflow-hidden">
              <Header />
              <main className="flex-1 overflow-y-auto p-4 md:p-6">
                <Routes>
                  {getAccessibleRoutes().map((route, idx) => (
                    <Route
                      key={idx}
                      path={route.path}
                      element={route.element}
                    />
                  ))}
                  <Route path="*" element={<Navigate to="/" />} />
                </Routes>
              </main>
            </div>
          </div>
        ) : (
          <Routes>
            <Route path="*" element={<Login />} />
          </Routes>
        )}
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export default App;
