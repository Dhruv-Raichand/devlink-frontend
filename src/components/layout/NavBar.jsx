import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import api from "../../utils/api";
import { removeUser } from "../../store/userSlice";
import { clearByType } from "../../store/notificationSlice";
import { notifyError, notifySuccess } from "../../utils/toast";
import { useState, useEffect, useRef } from "react";
import { useMemo } from "react";

const NavBar = () => {
  const user = useSelector((state) => state.user);
  const notifications = useSelector((state) => state.notifications || []);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { messageCount, requestCount } = useMemo(() => {
    let message = 0;
    let request = 0;

    notifications.forEach((n) => {
      if (n.type === "message") message++;
      if (n.type === "request") request++;
    });

    return { messageCount: message, requestCount: request };
  }, [notifications]);

  // Visiting a section marks its notifications as read.
  useEffect(() => {
    const types = {
      "/app/messages": ["message"],
      "/app/requests": ["request"],
      "/app/connections": ["request_accepted"],
    }[location.pathname.startsWith("/app/messages") ? "/app/messages" : location.pathname];
    types
      ?.filter((type) => notifications.some((n) => n.type === type))
      .forEach((type) => dispatch(clearByType(type)));
  }, [location.pathname, notifications]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const dropdownRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  const isAuthPage = location.pathname === "/login";

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      notifySuccess("Logged out successfully!");
      dispatch(removeUser());
      setProfileMenuOpen(false);
      setMobileMenuOpen(false);
      navigate("/");
    } catch (err) {
      console.log(err);
      notifyError("Logout failed. Please try again.");
    }
  };

  const getAvatar = () => {
    if (imageError || !user.photoUrl) {
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(
        `${user.firstName} ${user.lastName}`,
      )}&background=6d28d9&color=fff&size=400`;
    }
    return user.photoUrl;
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const NAV_LINKS = [
    { to: "/app", label: "Home" },
    { to: "/app/connections", label: "Connections" },
    { to: "/app/requests", label: "Requests", count: requestCount },
    { to: "/app/messages", label: "Messages", count: messageCount },
    { to: "/app/premium", label: "Premium" },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full bg-[#0d0c16]/60 backdrop-blur-xl border-b border-white/[0.06] shadow-[0_1px_0_0_rgba(255,255,255,0.03)]">
      <div className="flex items-center justify-between px-6 md:px-10 py-3">
        {/* ── Logo ── */}
        <Link
          to={user ? "/app" : "/"}
          className="flex items-center gap-2.5 no-underline"
          onClick={() => setMobileMenuOpen(false)}>
          <div className="w-7 h-7 rounded-[7px] overflow-hidden flex-shrink-0">
            <img src="/devlink.png" className="w-full h-full object-contain" />
          </div>
          <span className="font-['Outfit'] font-extrabold text-xl text-white tracking-tight">
            DevLink
          </span>
        </Link>

        {/* ── Unauthenticated: right side buttons ── */}
        {!user && !isAuthPage && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate("/login", { state: { mode: "login" } })}
              className="px-4 py-2 text-sm text-[#9b8ec4] border border-[#2d2b40] rounded-lg hover:border-violet-800 hover:text-violet-300 transition-all cursor-pointer bg-transparent">
              Sign in
            </button>
            <button
              onClick={() => navigate("/login", { state: { mode: "signup" } })}
              className="px-4 py-2 text-sm font-medium text-white bg-violet-700 rounded-lg hover:bg-violet-600 transition-all cursor-pointer border-none">
              Get started
            </button>
          </div>
        )}

        {!user && isAuthPage && (
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 text-[13px] text-[#6b6880] hover:text-[#e8e6f0] transition-colors cursor-pointer bg-transparent border-none">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back to home
          </button>
        )}

        {/* ── Authenticated: desktop nav ── */}
        {user && (
          <div className="flex items-center">
            {/* Desktop links */}
            <ul className="hidden md:flex items-center gap-1 list-none m-0 p-0">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-all no-underline ${
                      isActive(link.to) ?
                        "text-white bg-[#1a1928]"
                      : "text-[#6b6880] hover:text-[#e8e6f0] hover:bg-[#13121c]"
                    }`}>
                    {link.label}

                    {/* active-tab underline */}
                    {isActive(link.to) && (
                      <span className="absolute left-3.5 right-3.5 -bottom-[1px] h-[2px] bg-violet-500 rounded-full" />
                    )}

                    {/* notification badge, hidden on the page you're already viewing */}
                    {!isActive(link.to) && link.count > 0 && (
                      <span className="absolute -top-1 -right-1.5 flex items-center justify-center min-w-[16px] h-[16px] px-1 bg-red-500 text-white text-[10px] font-semibold rounded-full leading-none">
                        {link.count > 99 ? "99+" : link.count}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            {/* single divider between nav links and profile cluster */}
            <div className="hidden md:block w-px h-6 bg-[#1e1d28] mx-3" />

            {/* Desktop profile dropdown */}
            <div
              className="hidden md:flex items-center gap-3"
              ref={dropdownRef}>
              <span className="text-sm text-[#6b6880]">{user.firstName}</span>
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="w-8 h-8 rounded-full overflow-hidden border-2 border-[#2d2b40] hover:border-violet-600 transition-colors cursor-pointer flex-shrink-0"
                  aria-label="Profile menu">
                  <img
                    src={getAvatar()}
                    alt={user.firstName}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                </button>

                {/* Dropdown */}
                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#13121c] border border-[#2d2b40] rounded-xl shadow-xl overflow-hidden z-50">
                    {/* User info */}
                    <div className="px-4 py-3 border-b border-[#1e1d28]">
                      <p className="text-[13px] font-medium text-[#e8e6f0] truncate">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-[11px] text-[#4a4760] truncate mt-0.5">
                        {user.emailId}
                      </p>
                    </div>

                    {/* Links */}
                    <div className="py-1">
                      <Link
                        to="/app/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-[#9b8ec4] hover:text-[#e8e6f0] hover:bg-[#1a1928] transition-colors no-underline">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        Profile
                      </Link>
                    </div>

                    {/* Logout */}
                    <div className="py-1 border-t border-[#1e1d28]">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors cursor-pointer bg-transparent border-none text-left">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                          <polyline points="16 17 21 12 16 7" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-[#6b6880] hover:text-[#e8e6f0] rounded-lg hover:bg-[#13121c] transition-colors cursor-pointer bg-transparent border-none"
              aria-label="Toggle menu">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round">
                {mobileMenuOpen ?
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                : <>
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="15" y2="18" />
                  </>
                }
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* ── Mobile menu (auth only) ── */}
      {user && mobileMenuOpen && (
        <div className="absolute top-full left-0 right-0 md:hidden bg-[#0d0c16]/95 backdrop-blur-xl border-b border-white/[0.08] shadow-2xl shadow-black/50 z-50">
          <div className="px-6 py-4">
            {/* User info */}
            <div className="flex items-center gap-3 px-2 py-3 mb-2 border-b border-[#1e1d28]">
              <img
                src={user.photoUrl}
                alt={user.firstName}
                className="w-9 h-9 rounded-full object-cover border border-[#2d2b40]"
                onError={(e) => {
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    user.firstName + " " + user.lastName,
                  )}&background=6d28d9&color=fff`;
                }}
              />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[#e8e6f0] truncate">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-[11px] text-[#4a4760] truncate">
                  {user.emailId}
                </p>
              </div>
            </div>

            {/* Nav links */}
            <nav className="flex flex-col gap-0.5 mb-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`relative px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors no-underline ${
                    isActive(link.to) ?
                      "text-white bg-[#1a1928]"
                    : "text-[#6b6880] hover:text-[#e8e6f0] hover:bg-[#13121c]"
                  }`}>
                  {link.label}
                  {link.to === location.pathname ? null : (
                    link.count > 0 && (
                      <span className="absolute right-3 top-2  bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                        {link.count > 99 ? "99+" : link.count}
                      </span>
                    )
                  )}
                </Link>
              ))}
              <Link
                to="/app/profile"
                className="px-3 py-2.5 rounded-lg text-[13px] font-medium text-[#6b6880] hover:text-[#e8e6f0] hover:bg-[#13121c] transition-colors no-underline">
                Profile
              </Link>
            </nav>

            {/* Logout */}
            <div className="border-t border-[#1e1d28] pt-2">
              <button
                onClick={handleLogout}
                className="w-full px-3 py-2.5 rounded-lg text-[13px] text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors cursor-pointer bg-transparent border-none text-left">
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default NavBar;
