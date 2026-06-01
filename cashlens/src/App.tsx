import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { LayoutDashboard, BarChart2, Bell, Landmark, History, CreditCard } from "lucide-react";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import Dashboard from "./pages/Dashboard";
import Breakdown from "./pages/Breakdown";
import AlertDetail from "./pages/AlertDetail";
import Facilities from "./pages/Facilities";
import Activity from "./pages/Activity";
import Billing from "./pages/Billing";
import SignInPage from "./pages/SignInPage";
import LanguageSwitcher from "./components/LanguageSwitcher";
import { useQuery } from "convex/react";
import { useT } from "./i18n";
import { api } from "../convex/_generated/api";

function NavBar() {
  const t = useT();
  const alert = useQuery(api.queries.getActiveAlert);
  const hasAlert = alert != null && !alert.isDismissed;

  const navItems = [
    { to: "/", icon: LayoutDashboard, label: t("nav.dashboard") },
    { to: "/breakdown", icon: BarChart2, label: t("nav.cashflow") },
    { to: "/alert", icon: Bell, label: t("nav.alert"), badge: hasAlert },
    { to: "/facilities", icon: Landmark, label: t("nav.facilities") },
    { to: "/activity", icon: History, label: t("nav.activity") },
    { to: "/billing", icon: CreditCard, label: t("nav.billing") },
  ];

  return (
    <>
      {/* Desktop top nav */}
      <header className="hidden md:flex items-center justify-between px-8 py-4 bg-[#1e293b] shadow-md sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-300 flex items-center justify-center">
            <span className="text-[#1e293b] font-bold text-sm">CL</span>
          </div>
          <span className="text-white font-semibold text-lg tracking-tight">CashLens</span>
        </div>
        <div className="flex items-center gap-2">
          <nav className="flex items-center gap-1">
            {navItems.map(({ to, icon: Icon, label, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors relative ${
                    isActive
                      ? "bg-white/15 text-white"
                      : "text-white/60 hover:text-white hover:bg-white/10"
                  }`
                }
              >
                <Icon size={16} />
                {label}
                {badge && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400" />
                )}
              </NavLink>
            ))}
          </nav>
          <LanguageSwitcher variant="nav" />
          <UserButton
            appearance={{
              elements: {
                avatarBox: "w-8 h-8",
              },
            }}
          />
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 flex safe-area-bottom">
        {navItems.map(({ to, icon: Icon, label, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-3 gap-0.5 relative transition-colors ${
                isActive ? "text-[#1e293b]" : "text-slate-400"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} />
                  {badge && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white" />
                  )}
                </div>
                <span className={`text-[11px] font-medium mt-0.5 ${isActive ? "text-[#1e293b]" : "text-slate-400"}`}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-dvh">
      <NavBar />
      <main className="flex-1 pb-24 md:pb-0">
        {children}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SignedOut>
        <SignInPage />
      </SignedOut>
      <SignedIn>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/breakdown" element={<Breakdown />} />
          <Route path="/alert" element={<AlertDetail />} />
          <Route path="/facilities" element={<Facilities />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/billing" element={<Billing />} />
        </Routes>
      </Layout>
      </SignedIn>
    </BrowserRouter>
  );
}
