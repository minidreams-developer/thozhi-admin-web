import { useEffect, useMemo, useState } from "react";
import { adminApi } from "./services/adminApi.js";
import { ApiError, endpointIsConfigured } from "./services/apiClient.js";
import thozliIcon from "./assets/App icon (6) (1).png";
import "./App.css";

const initialUsers = [
  {
    name: "Ananya Sharma",
    email: "ananya.sharma@gmail.com",
    location: "Mumbai, India",
    role: "Member",
    status: "Active",
    joined: "Nov 24, 2024",
    initials: "AS",
    color: "peach",
  },
  {
    name: "Priya Patel",
    email: "priya.patel@gmail.com",
    location: "Ahmedabad, India",
    role: "Creator",
    status: "Active",
    joined: "Nov 23, 2024",
    initials: "PP",
    color: "lilac",
  },
  {
    name: "Meera Nair",
    email: "meera.nair@gmail.com",
    location: "Kochi, India",
    role: "Member",
    status: "Pending",
    joined: "Nov 22, 2024",
    initials: "MN",
    color: "mint",
  },
  {
    name: "Sneha Reddy",
    email: "sneha.reddy@gmail.com",
    location: "Hyderabad, India",
    role: "Moderator",
    status: "Active",
    joined: "Nov 21, 2024",
    initials: "SR",
    color: "blue",
  },
  {
    name: "Kavya Iyer",
    email: "kavya.iyer@gmail.com",
    location: "Chennai, India",
    role: "Member",
    status: "Suspended",
    joined: "Nov 20, 2024",
    initials: "KI",
    color: "yellow",
  },
];

const nav = [
  { label: "Dashboard", icon: "▦" },
  { label: "Users", icon: "♙", badge: "2.4k" },
  { label: "Verification", icon: "✓", badge: "12" },
  { label: "Content", icon: "▤" },
  { label: "Reports", icon: "⚑", badge: "8" },
  { label: "Notifications", icon: "♧" },
  { label: "Analytics", icon: "▥" },
  { label: "Support", icon: "?" },
];
const manageNav = [
  { label: "Roles & Permissions", icon: "♧" },
  { label: "Audit Logs", icon: "◷" },
  { label: "Coin purchases", icon: "◉" },
  { label: "Subscriptions", icon: "↻" },
  { label: "Settings", icon: "⚙" },
];

const HIDDEN_COIN_PURCHASE_REFERENCES = new Set([
  "70f708c2e80746759fd527afa5d1200b",
]);

function isHiddenCoinPurchase(row) {
  const reference = String(row.payment_reference || row.id || "").trim();
  const currency = String(row.currency || "INR").trim().toUpperCase();
  const amountInr = Number(row.amount || 0) / 100;

  return (
    HIDDEN_COIN_PURCHASE_REFERENCES.has(reference) ||
    (currency === "INR" && amountInr === 1 && Number(row.coins) === 3000)
  );
}

const activities = [
  {
    initials: "PP",
    color: "lilac",
    title: "Priya Patel",
    action: "published a new post",
    time: "2 min ago",
    icon: "✦",
  },
  {
    initials: "AS",
    color: "peach",
    title: "Ananya Sharma",
    action: "joined the community",
    time: "18 min ago",
    icon: "+",
  },
  {
    initials: "MR",
    color: "mint",
    title: "Meera R.",
    action: "submitted a profile for review",
    time: "42 min ago",
    icon: "◷",
  },
  {
    initials: "SR",
    color: "blue",
    title: "Sneha Reddy",
    action: "reported a comment",
    time: "1 hour ago",
    icon: "⚑",
  },
];

function App() {
  const [auth, setAuth] = useState(() => {
    const demoMode = import.meta.env.VITE_ADMIN_DEMO_MODE === "true";
    const hasApi = Boolean(
      import.meta.env.VITE_API_BASE_URL &&
      (endpointIsConfigured("me") || endpointIsConfigured("login")),
    );
    if (demoMode) return { status: "demo", admin: null, error: "" };
    if (!hasApi) return { status: "login", admin: null, error: "" };
    return {
      status: endpointIsConfigured("me") ? "checking" : "login",
      admin: null,
      error: "",
    };
  });
  const [active, setActive] = useState("Dashboard");
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All status");
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [toast, setToast] = useState("");
  const [period, setPeriod] = useState("Last 7 days");
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);
  const [dashboardSubscriptions, setDashboardSubscriptions] = useState([]);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(true);
  const [subscriptionsError, setSubscriptionsError] = useState("");

  useEffect(() => {
    if (auth.status !== "checking") return undefined;
    const controller = new AbortController();
    adminApi
      .currentAdmin({ signal: controller.signal })
      .then((admin) => {
        if (!controller.signal.aborted)
          setAuth({ status: "authenticated", admin, error: "" });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setAuth(
          error.status === 401
            ? { status: "login", admin: null, error: "" }
            : { status: "unavailable", admin: null, error: error.message },
        );
      });
    return () => controller.abort();
  }, [auth.status]);

  useEffect(() => {
    const expire = () =>
      setAuth({
        status: "login",
        admin: null,
        error: "Your session expired. Sign in again.",
      });
    window.addEventListener("thozli:auth-expired", expire);
    return () => window.removeEventListener("thozli:auth-expired", expire);
  }, []);

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const matchesQuery = `${user.name} ${user.email} ${user.location}`
          .toLowerCase()
          .includes(query.toLowerCase());
        return (
          matchesQuery &&
          (statusFilter === "All status" || user.status === statusFilter)
        );
      }),
    [users, query, statusFilter],
  );

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };
  const submitLogin = async (credentials) => {
    if (credentials.action === "forgot-password") {
      try {
        await adminApi.requestPasswordReset({ email: credentials.email });
        setAuth({
          status: "login",
          admin: null,
          error: "If the account exists, a password reset email will be sent.",
        });
      } catch (error) {
        setAuth({ status: "login", admin: null, error: error.message });
      }
      return;
    }
    setAuth((current) => ({ ...current, status: "signing-in", error: "" }));
    try {
      const response = await adminApi.login(credentials);
      const admin =
        response?.admin?.id && response.admin?.role
          ? response.admin
          : await adminApi.currentAdmin();
      setAuth({ status: "authenticated", admin, error: "" });
      notify("Signed in to the admin workspace");
    } catch (error) {
      setAuth({ status: "login", admin: null, error: error.message });
    }
  };
  const logout = async () => {
    try {
      await adminApi.logout();
    } catch (error) {
      if (
        !(error instanceof ApiError && error.code === "ENDPOINT_NOT_CONFIGURED")
      )
        notify(error.message);
    }
    setAuth({ status: "login", admin: null, error: "" });
  };

  useEffect(() => {
    if (auth.status !== "authenticated" && auth.status !== "demo")
      return undefined;
    if (!endpointIsConfigured("dashboard")) return undefined;
    const controller = new AbortController();
    adminApi
      .dashboard(
        { range: period, to: new Date().toISOString().slice(0, 10) },
        { signal: controller.signal },
      )
      .then((data) => {
        setDashboardData(data);
        setDashboardError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) setDashboardError(error.message);
      });
    return () => controller.abort();
  }, [auth.status, period, dashboardRefreshKey]);

  useEffect(() => {
    if (active !== "Dashboard" || auth.status !== "authenticated")
      return undefined;
    const controller = new AbortController();
    adminApi
      .subscriptions({}, { signal: controller.signal })
      .then((result) => {
        if (!Array.isArray(result?.subscriptions))
          throw new Error(
            "The Worker returned an unexpected subscription response.",
          );
        setDashboardSubscriptions(result.subscriptions);
        setSubscriptionsError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) setSubscriptionsError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSubscriptionsLoading(false);
      });
    return () => controller.abort();
  }, [active, auth.status]);

  if (auth.status === "checking" || auth.status === "signing-in")
    return <AuthScreen mode="loading" />;
  if (auth.status === "unavailable")
    return (
      <AuthScreen
        mode="unavailable"
        error={auth.error}
        retry={() => setAuth({ status: "checking", admin: null, error: "" })}
      />
    );
  if (auth.status === "login")
    return (
      <AuthScreen mode="login" error={auth.error} onSubmit={submitLogin} />
    );
  const updateUser = (name, status) => {
    setUsers((current) =>
      current.map((user) => (user.name === name ? { ...user, status } : user)),
    );
    setSelectedUser(null);
    notify(`${name} marked ${status.toLowerCase()}`);
  };

  const adminName =
    auth.admin?.display_name || auth.admin?.name || auth.admin?.email;
  const pageTitle =
    active === "Dashboard"
      ? `Good morning${adminName ? `, ${adminName.split(" ")[0]}` : ", Admin"} 👋`
      : active;
  const canAccess = (label) =>
    auth.status === "demo" ||
    ["Dashboard", "Users", "Payments", "Coin purchases", "Subscriptions"].includes(label);
  const recentActivity =
    dashboardData?.recentActivity?.map((entry, index) => ({
      title: entry.actor,
      action: entry.action,
      time: new Date(entry.createdAt).toLocaleString(),
      initials:
        entry.actor
          ?.split(" ")
          .map((part) => part[0])
          .slice(0, 2)
          .join("") || "AD",
      color: ["lilac", "peach", "mint", "blue"][index % 4],
      icon: "•",
    })) || activities;
  return (
    <div className={`app-shell ${dark ? "dark" : ""}`}>
      {auth.status === "demo" && (
        <div className="demo-banner" role="status">
          Demo mode · configure the documented admin API endpoints to enable
          authentication and live data
        </div>
      )}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <img className="brand-mark-image" src={thozliIcon} alt="" />
          <span>
            thozli<span className="brand-dot">.</span>
          </span>
          <button
            className="sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>
        <div className="workspace">
          <div className="workspace-icon">T</div>
          <div>
            <strong>Thozli workspace</strong>
            <span>Admin console</span>
          </div>
          <span className="chevron">⌄</span>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {nav
            .filter((item) => canAccess(item.label))
            .map((item) => (
              <button
                key={item.label}
                className={`nav-item ${active === item.label ? "selected" : ""}`}
                onClick={() => {
                  setActive(item.label);
                  setMenuOpen(false);
                }}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
                {auth.status === "demo" && item.badge && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </button>
            ))}
        </nav>
        <div className="nav-caption manage-caption">MANAGE</div>
        <nav aria-label="Management navigation">
          {manageNav
            .filter((item) => canAccess(item.label))
            .map((item) => (
              <button
                key={item.label}
                className={`nav-item ${active === item.label ? "selected" : ""}`}
                onClick={() => {
                  setActive(item.label);
                  setMenuOpen(false);
                }}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-spark">✦</div>
            <strong>Need a hand?</strong>
            <p>Visit our help center for tips and guides.</p>
            <button onClick={() => notify("Help center coming soon")}>
              Get help <span>↗</span>
            </button>
          </div>
          <button
            className="profile-button"
            onClick={() =>
              auth.status === "authenticated"
                ? logout()
                : notify("Demo mode has no active admin session")
            }
          >
            <div className="avatar avatar-admin">
              {adminName?.slice(0, 2).toUpperCase() || "AM"}
            </div>
            <span className="profile-copy">
              <strong>{adminName || "Demo admin"}</strong>
              <small>{auth.admin?.role || "Demo mode"}</small>
            </span>
            <span className="more">
              {auth.status === "authenticated" ? "↪" : "•••"}
            </span>
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            ☰
          </button>
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>{active}</strong>
          </div>
          <div className="topbar-actions">
            <label className="global-search">
              <span>⌕</span>
              <input
                aria-label="Search"
                placeholder="Search anything..."
                onChange={(e) => setQuery(e.target.value)}
              />
              <kbd>⌘ K</kbd>
            </label>
            <button
              className="icon-button theme-button"
              aria-label="Toggle theme"
              onClick={() => setDark(!dark)}
            >
              {dark ? "☀" : "◐"}
            </button>
            {auth.status === "demo" && (
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                onClick={() => {
                  setActive("Notifications");
                  notify("You’re all caught up!");
                }}
              >
                ♧<i />
              </button>
            )}
            <div className="top-avatar">AM</div>
          </div>
        </header>
        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow">THOZLI ADMIN</div>
              <h1>{pageTitle}</h1>
              <p>Here’s what’s happening in your community today.</p>
            </div>
            {auth.status === "demo" && (
              <button
                className="primary-button"
                onClick={() => {
                  setActive("Notifications");
                  notify("Announcement composer opened");
                }}
              >
                <span>＋</span> Create announcement
              </button>
            )}
          </div>

          {active === "Dashboard" && dashboardError && !dashboardData ? (
            <section className="panel api-page-error" role="alert">
              <h2>Dashboard data unavailable</h2>
              <p>{dashboardError}</p>
              <button
                className="primary-button"
                onClick={() => setDashboardRefreshKey((key) => key + 1)}
              >
                Retry
              </button>
            </section>
          ) : active === "Dashboard" &&
            endpointIsConfigured("dashboard") &&
            import.meta.env.VITE_API_BASE_URL &&
            !dashboardData ? (
            <section className="panel api-state" role="status">
              Loading dashboard data…
            </section>
          ) : active === "Dashboard" ? (
            <>
              {dashboardData && (
                <>
              <section className="metric-grid" aria-label="Community metrics">
                <Metric
                  icon="♙"
                  tone="lavender"
                  label="Total users"
                  value={
                    dashboardData?.totalUsers?.toLocaleString() ?? "24,582"
                  }
                  change="12.8%"
                  note={dashboardData ? "live API data" : "sample data"}
                  spark="▂▃▂▄▃▅▄▆▅▇"
                />
                <Metric
                  icon="◉"
                  tone="mint-bg"
                  label="Active users"
                  value={
                    dashboardData?.activeUsers?.toLocaleString() ?? "18,429"
                  }
                  change="8.2%"
                  note={dashboardData ? "live API data" : "sample data"}
                  spark="▂▃▄▃▅▄▆▅▆▇"
                />
                <Metric
                  icon="＋"
                  tone="peach-bg"
                  label="New users"
                  value={dashboardData?.newUsers?.toLocaleString() ?? "1,284"}
                  change="24.5%"
                  note={dashboardData ? "live API data" : "sample data"}
                  spark="▁▂▃▂▄▃▆▄▇▆"
                />
                <Metric
                  icon="◷"
                  tone="yellow-bg"
                  label="Pending approvals"
                  value={
                    dashboardData?.pendingApprovals?.toLocaleString() ?? "36"
                  }
                  change={dashboardData?.openReports?.toLocaleString() ?? "12"}
                  note={
                    dashboardData
                      ? `${dashboardData.openReports ?? 0} open reports`
                      : "sample reports"
                  }
                  spark="▅▃▄▅▂▄▃▅▃▄"
                  negative
                />
              </section>

              <section className="dashboard-grid">
                <article className="panel chart-panel">
                  <div className="panel-header">
                    <div>
                      <h2>User growth</h2>
                      <p>A look at how your community is growing</p>
                    </div>
                    <select
                      aria-label="Chart time period"
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                    >
                      <option>Last 7 days</option>
                      <option>Last 30 days</option>
                      <option>Last 90 days</option>
                    </select>
                  </div>
                  <div className="chart-legend">
                    <span>
                      <i className="legend-dot purple-dot" />
                      New users
                    </span>
                    <span>
                      <i className="legend-dot gray-dot" />
                      Active users
                    </span>
                  </div>
                  <div className="chart-area">
                    <div className="y-labels">
                      <span>2,000</span>
                      <span>1,500</span>
                      <span>1,000</span>
                      <span>500</span>
                      <span>0</span>
                    </div>
                    <div className="chart">
                      <div className="grid-lines">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>
                      <svg
                        viewBox="0 0 700 220"
                        preserveAspectRatio="none"
                        role="img"
                        aria-label={`User growth chart for ${period}`}
                      >
                        <defs>
                          <linearGradient
                            id="fillPurple"
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#8064e9"
                              stopOpacity=".17"
                            />
                            <stop
                              offset="100%"
                              stopColor="#8064e9"
                              stopOpacity="0"
                            />
                          </linearGradient>
                        </defs>
                        <path
                          className="chart-fill"
                          d="M0 174 C38 166 48 176 78 150 S122 153 155 137 S205 144 233 111 S278 133 311 105 S360 115 389 86 S435 112 466 74 S510 93 544 59 S589 81 622 46 S665 65 700 22 L700 220 L0 220Z"
                        />
                        <path
                          className="chart-line secondary-line"
                          d="M0 193 C42 189 51 178 78 181 S119 161 155 170 S198 164 233 151 S278 161 311 142 S354 150 389 133 S432 141 466 120 S510 127 544 106 S589 120 622 96 S671 106 700 80"
                        />
                        <path
                          className="chart-line"
                          d="M0 174 C38 166 48 176 78 150 S122 153 155 137 S205 144 233 111 S278 133 311 105 S360 115 389 86 S435 112 466 74 S510 93 544 59 S589 81 622 46 S665 65 700 22"
                        />
                        <circle
                          cx="544"
                          cy="59"
                          r="5"
                          className="chart-point"
                        />
                      </svg>
                      <div className="x-labels">
                        <span>Nov 22</span>
                        <span>Nov 23</span>
                        <span>Nov 24</span>
                        <span>Nov 25</span>
                        <span>Nov 26</span>
                        <span>Nov 27</span>
                        <span>Nov 28</span>
                      </div>
                    </div>
                  </div>
                </article>
                <article className="panel activity-panel">
                  <div className="panel-header">
                    <div>
                      <h2>Recent activity</h2>
                      <p>
                        {dashboardData
                          ? "Live admin activity"
                          : "Sample activity"}
                      </p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setActive("Audit Logs")}
                    >
                      View all <span>→</span>
                    </button>
                  </div>
                  <div className="activity-list">
                    {recentActivity.map((item, i) => (
                      <div className="activity-item" key={i}>
                        <div className={`avatar ${item.color}`}>
                          {item.initials}
                        </div>
                        <div className="activity-copy">
                          <p>
                            <strong>{item.title}</strong> {item.action}
                          </p>
                          <span>{item.time}</span>
                        </div>
                        <span className={`activity-type type-${i}`}>
                          {item.icon}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    className="activity-footer"
                    onClick={() => setActive("Audit Logs")}
                  >
                    See all activity <span>→</span>
                  </button>
                </article>
              </section>

              <section className="panel users-panel">
                <div className="panel-header users-header">
                  <div>
                    <h2>Recent users</h2>
                    <p>Keep up with the latest members in your community</p>
                  </div>
                  <button
                    className="outline-button"
                    onClick={() => setActive("Users")}
                  >
                    View all users <span>→</span>
                  </button>
                </div>
                <div className="table-controls">
                  <label className="table-search">
                    <span>⌕</span>
                    <input
                      placeholder="Search users..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      aria-label="Search users"
                    />
                  </label>
                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option>All status</option>
                    <option>Active</option>
                    <option>Pending</option>
                    <option>Suspended</option>
                  </select>
                  <button
                    className="filter-button"
                    onClick={() => notify("More filters coming soon")}
                  >
                    ☷ <span>Filters</span>
                  </button>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>
                          <input
                            type="checkbox"
                            aria-label="Select all users"
                          />
                        </th>
                        <th>USER</th>
                        <th>ROLE</th>
                        <th>LOCATION</th>
                        <th>STATUS</th>
                        <th>JOINED</th>
                        <th aria-label="Actions" />
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.slice(0, 5).map((user) => (
                        <tr key={user.email}>
                          <td>
                            <input
                              type="checkbox"
                              aria-label={`Select ${user.name}`}
                            />
                          </td>
                          <td>
                            <button
                              className="user-cell"
                              onClick={() => setSelectedUser(user)}
                            >
                              <span className={`avatar ${user.color}`}>
                                {user.initials}
                              </span>
                              <span>
                                <strong>{user.name}</strong>
                                <small>{user.email}</small>
                              </span>
                            </button>
                          </td>
                          <td>
                            <span className="role-label">{user.role}</span>
                          </td>
                          <td>{user.location}</td>
                          <td>
                            <span
                              className={`status-pill ${user.status.toLowerCase()}`}
                            >
                              <i />
                              {user.status}
                            </span>
                          </td>
                          <td>{user.joined}</td>
                          <td>
                            <button
                              className="row-more"
                              onClick={() => setSelectedUser(user)}
                              aria-label={`Actions for ${user.name}`}
                            >
                              •••
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan="7" className="empty-state">
                            No users match your search.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer">
                  <span>
                    Showing{" "}
                    <strong>1–{Math.min(filteredUsers.length, 5)}</strong> of{" "}
                    <strong>{filteredUsers.length}</strong> users
                  </span>
                  <div>
                    <button aria-label="Previous page" disabled>
                      ←
                    </button>
                    <button className="current-page">1</button>
                    <button
                      onClick={() => notify("You’re viewing the latest users")}
                    >
                      2
                    </button>
                    <button
                      onClick={() => notify("You’re viewing the latest users")}
                    >
                      3
                    </button>
                    <span>...</span>
                    <button
                      onClick={() => notify("You’re viewing the latest users")}
                    >
                      12
                    </button>
                    <button
                      aria-label="Next page"
                      onClick={() => notify("You’re viewing the latest users")}
                    >
                      →
                    </button>
                  </div>
                </div>
              </section>

              <div className="bottom-grid">
                <section className="panel needs-panel">
                  <div className="panel-header">
                    <div>
                      <h2>Needs your attention</h2>
                      <p>A few things are waiting on you</p>
                    </div>
                    <span className="attention-count">3</span>
                  </div>
                  <div className="attention-row">
                    <div className="attention-icon pending-icon">◷</div>
                    <div>
                      <strong>Profile approvals</strong>
                      <span>12 profiles waiting for review</span>
                    </div>
                    <button
                      onClick={() => {
                        setActive("Users");
                        setStatusFilter("Pending");
                      }}
                    >
                      Review <b>→</b>
                    </button>
                  </div>
                  <div className="attention-row">
                    <div className="attention-icon report-icon">⚑</div>
                    <div>
                      <strong>Open reports</strong>
                      <span>8 reports need attention</span>
                    </div>
                    <button onClick={() => setActive("Reports")}>
                      Review <b>→</b>
                    </button>
                  </div>
                </section>
                <section className="panel quick-panel">
                  <div className="panel-header">
                    <div>
                      <h2>Quick actions</h2>
                      <p>Shortcuts to common tasks</p>
                    </div>
                  </div>
                  <div className="quick-actions">
                    <button onClick={() => setActive("Users")}>
                      <span className="quick-icon lavender">＋</span>
                      <span>
                        <strong>Add new user</strong>
                        <small>Invite someone to Thozli</small>
                      </span>
                      <b>→</b>
                    </button>
                    <button onClick={() => setActive("Content")}>
                      <span className="quick-icon mint-bg">▤</span>
                      <span>
                        <strong>Review content</strong>
                        <small>12 posts need approval</small>
                      </span>
                      <b>→</b>
                    </button>
                    <button onClick={() => setActive("Notifications")}>
                      <span className="quick-icon peach-bg">♧</span>
                      <span>
                        <strong>Send announcement</strong>
                        <small>Reach your community</small>
                      </span>
                      <b>→</b>
                    </button>
                  </div>
                </section>
              </div>
                </>
              )}
            </>
          ) : (
            <AdminSection active={active} notify={notify} users={users} />
          )}
          {active === "Dashboard" && auth.status === "authenticated" && (
            <SubscriptionOverview
              rows={dashboardSubscriptions}
              loading={subscriptionsLoading}
              error={subscriptionsError}
            />
          )}
          <footer className="page-footer">
            <span>
              © 2024 Thozli. Made with care <span className="heart">♥</span>
            </span>
            <span>
              <button onClick={() => notify("Help center coming soon")}>
                Help center
              </button>
              <button onClick={() => notify("Documentation coming soon")}>
                Documentation
              </button>
              <span className="system-status">
                <i /> All systems operational
              </span>
            </span>
          </footer>
        </div>
      </main>

      {selectedUser && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setSelectedUser(null)}
        >
          <section
            className="user-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedUser(null)}
              aria-label="Close"
            >
              ×
            </button>
            <div className={`avatar modal-avatar ${selectedUser.color}`}>
              {selectedUser.initials}
            </div>
            <h2 id="user-modal-title">{selectedUser.name}</h2>
            <p>{selectedUser.email}</p>
            <div className="modal-details">
              <span>
                Role<strong>{selectedUser.role}</strong>
              </span>
              <span>
                Location<strong>{selectedUser.location}</strong>
              </span>
              <span>
                Joined<strong>{selectedUser.joined}</strong>
              </span>
              <span>
                Status<strong>{selectedUser.status}</strong>
              </span>
            </div>
            <div className="modal-actions">
              <button
                className="outline-button"
                onClick={() => notify("Password reset link queued")}
              >
                Reset password
              </button>
              {selectedUser.status === "Suspended" ? (
                <button
                  className="primary-button"
                  onClick={() => updateUser(selectedUser.name, "Active")}
                >
                  Activate user
                </button>
              ) : (
                <button
                  className="danger-button"
                  onClick={() => updateUser(selectedUser.name, "Suspended")}
                >
                  Suspend user
                </button>
              )}
            </div>
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>✓</span>
          {toast}
        </div>
      )}
    </div>
  );
}

function Metric({ icon, tone, label, value, change, note, spark, negative }) {
  return (
    <article className="panel metric-card">
      <div className="metric-top">
        <span className={`metric-icon ${tone}`}>{icon}</span>
        <button className="metric-more" aria-label={`${label} options`}>
          •••
        </button>
      </div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-bottom">
        <span className={`metric-change ${negative ? "warning-change" : ""}`}>
          {negative ? "↑" : "↗"} {change}
        </span>
        <span>{note}</span>
        <span className={`sparkline ${tone}`}>{spark}</span>
      </div>
    </article>
  );
}

function AdminSection({ active, notify, users }) {
  const [tab, setTab] = useState("All");
  const [liveUsers, setLiveUsers] = useState(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [usersRefreshKey, setUsersRefreshKey] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPageSize, setUsersPageSize] = useState(25);
  const [usersTotal, setUsersTotal] = useState(0);
  const displayedFinanceKind =
    active === "Subscriptions"
      ? "subscriptions"
      : "purchases";
  const [financeRows, setFinanceRows] = useState([]);
  const [financeLoading, setFinanceLoading] = useState(false);
  const [financeError, setFinanceError] = useState("");
  const [financeRefreshKey, setFinanceRefreshKey] = useState(0);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [paymentsPageSize, setPaymentsPageSize] = useState(25);
  const [userHistory, setUserHistory] = useState(null);
  const [userHistoryLoading, setUserHistoryLoading] = useState(false);
  const [userHistoryError, setUserHistoryError] = useState("");
  const [items, setItems] = useState([
    {
      title: "A little reminder to be kind to yourself 💜",
      owner: "Priya Patel",
      type: "Post",
      status: "Pending",
      date: "Today, 10:42 AM",
      featured: false,
    },
    {
      title: "Finding community in a new city",
      owner: "Ananya Sharma",
      type: "Post",
      status: "Published",
      date: "Today, 9:18 AM",
      featured: true,
    },
    {
      title: "Profile: Meera Nair",
      owner: "Meera Nair",
      type: "Profile",
      status: "Pending",
      date: "Yesterday",
      featured: false,
    },
    {
      title: "Wellness & self-care",
      owner: "Admin",
      type: "Category",
      status: "Published",
      date: "Nov 25, 2024",
      featured: false,
    },
    {
      title: "Community guidelines update",
      owner: "Sneha Reddy",
      type: "Post",
      status: "Rejected",
      date: "Nov 24, 2024",
      featured: false,
    },
  ]);
  const [reports, setReports] = useState([
    {
      subject: "Harassment in comments",
      from: "Anonymous member",
      target: "Comment on “My story”",
      status: "Pending",
      date: "Today, 11:24 AM",
    },
    {
      subject: "Impersonation concern",
      from: "Kavya Iyer",
      target: "Profile: user_1842",
      status: "Investigating",
      date: "Today, 9:05 AM",
    },
    {
      subject: "Spam content",
      from: "Priya Patel",
      target: "Post: “Work from home!”",
      status: "Pending",
      date: "Yesterday",
    },
    {
      subject: "Inappropriate profile photo",
      from: "Sneha Reddy",
      target: "Profile: user_2041",
      status: "Resolved",
      date: "Nov 26, 2024",
    },
  ]);
  const [verifications, setVerifications] = useState([
    {
      name: "Meera Nair",
      type: "Identity verification",
      submitted: "Today, 10:12 AM",
      status: "Pending",
      initials: "MN",
      color: "mint",
    },
    {
      name: "Fatima Khan",
      type: "Creator verification",
      submitted: "Today, 9:31 AM",
      status: "Pending",
      initials: "FK",
      color: "peach",
    },
    {
      name: "Riya Das",
      type: "Identity verification",
      submitted: "Yesterday",
      status: "Pending",
      initials: "RD",
      color: "lilac",
    },
    {
      name: "Pooja Menon",
      type: "Creator verification",
      submitted: "Nov 26, 2024",
      status: "Approved",
      initials: "PM",
      color: "blue",
    },
  ]);
  const [tickets, setTickets] = useState([
    {
      subject: "Unable to update my profile",
      user: "Ananya Sharma",
      priority: "Normal",
      status: "Open",
      updated: "12 min ago",
    },
    {
      subject: "Verification document upload issue",
      user: "Meera Nair",
      priority: "High",
      status: "Open",
      updated: "34 min ago",
    },
    {
      subject: "Question about community guidelines",
      user: "Priya Patel",
      priority: "Normal",
      status: "In progress",
      updated: "1 hour ago",
    },
    {
      subject: "Account access help",
      user: "Kavya Iyer",
      priority: "High",
      status: "Resolved",
      updated: "Yesterday",
    },
  ]);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [settings, setSettings] = useState({
    email: true,
    push: true,
    inApp: true,
    twoFactor: false,
    audit: true,
    dark: false,
  });

  useEffect(() => {
    if (active !== "Users" || !endpointIsConfigured("users")) return undefined;
    const controller = new AbortController();
    const debounceId = window.setTimeout(() => {
      setUsersLoading(true);
      setUsersError("");
      adminApi
        .users(
          { page: usersPage, pageSize: usersPageSize, search },
          { signal: controller.signal },
        )
        .then((result) => {
          const records = Array.isArray(result) ? result : result.items;
          setLiveUsers(records.map(normalizeAdminUser));
          setUsersTotal(
            Array.isArray(result)
              ? records.length
              : Number(result.total ?? records.length),
          );
        })
        .catch((error) => {
          if (!controller.signal.aborted) setUsersError(error.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setUsersLoading(false);
        });
    }, 300);
    return () => {
      window.clearTimeout(debounceId);
      controller.abort();
    };
  }, [active, search, usersPage, usersPageSize, usersRefreshKey]);

  useEffect(() => {
    if (!["Payments", "Coin purchases", "Subscriptions"].includes(active))
      return undefined;
    const selectedFinanceKind = displayedFinanceKind;
    const controller = new AbortController();
    const load =
      selectedFinanceKind === "subscriptions"
        ? adminApi.subscriptions
        : adminApi.coinPurchases;
    const timer = window.setTimeout(() => {
      setFinanceLoading(true);
      setFinanceError("");
      load({}, { signal: controller.signal })
        .then((result) => {
          if (selectedFinanceKind === "subscriptions") {
            console.log(
              "[Thozli API] GET /admin/subscriptions response:",
              result,
            );
          }
          const rows =
            selectedFinanceKind === "subscriptions"
              ? result?.subscriptions
              : result?.purchases;
          if (!Array.isArray(rows))
            throw new Error(
              "The Worker returned an unexpected finance response.",
            );
          setFinanceRows(
            selectedFinanceKind === "subscriptions"
              ? rows
              : rows.filter((row) => !isHiddenCoinPurchase(row)),
          );
        })
        .catch((error) => {
          if (!controller.signal.aborted) setFinanceError(error.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setFinanceLoading(false);
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, displayedFinanceKind, financeRefreshKey]);

  useEffect(() => {
    if (!userHistory) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setUserHistory(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [userHistory]);

  const changeContent = (title, status) => {
    setItems((current) =>
      current.map((item) =>
        item.title === title ? { ...item, status } : item,
      ),
    );
    notify(`Content ${status.toLowerCase()}`);
  };
  const loadUserHistory = async (user) => {
    setUserHistory({ userId: user.user_id, subscriptions: [], purchases: [] });
    setUserHistoryLoading(true);
    setUserHistoryError("");
    try {
      const [subscriptionResult, purchaseResult] = await Promise.all([
        adminApi.userSubscription(user.user_id),
        adminApi.userCoinPurchases(user.user_id),
      ]);
      setUserHistory({
        userId: user.user_id,
        subscriptions: subscriptionResult.subscriptions || [],
        purchases: (purchaseResult.purchases || []).filter(
          (row) => !isHiddenCoinPurchase(row),
        ),
      });
    } catch (error) {
      setUserHistoryError(error.message);
    } finally {
      setUserHistoryLoading(false);
    }
  };
  const changeReport = (subject, status) => {
    setReports((current) =>
      current.map((report) =>
        report.subject === subject ? { ...report, status } : report,
      ),
    );
    notify(`Report marked ${status.toLowerCase()}`);
  };
  const changeVerification = (name, status) => {
    setVerifications((current) =>
      current.map((item) => (item.name === name ? { ...item, status } : item)),
    );
    notify(`${name} verification ${status.toLowerCase()}`);
  };
  const changeTicket = (subject, status) => {
    setTickets((current) =>
      current.map((ticket) =>
        ticket.subject === subject ? { ...ticket, status } : ticket,
      ),
    );
    notify(`Ticket marked ${status.toLowerCase()}`);
  };
  const exportCsv = () => {
    const exportUsers = liveUsers || users;
    const columns = liveUsers
      ? [
          "Installation ID",
          "Display name",
          "Date of birth",
          "Wallet balance",
          "Subscription status",
          "Last payment",
        ]
      : ["Name", "Email", "Role", "Location", "Status", "Joined"];
    const values = exportUsers.map((user) =>
      liveUsers
        ? [
            user.user_id,
            user.display_name,
            user.date_of_birth,
            user.balance,
            user.subscription_status,
            user.last_payment_at,
          ]
        : [
            user.name,
            user.email,
            user.role,
            user.location,
            user.status,
            user.registeredAt || user.joined,
          ],
    );
    const csv = [
      columns.join(","),
      ...values.map((row) =>
        row
          .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "thozli-users.csv";
    link.click();
    URL.revokeObjectURL(url);
    notify("User list exported");
  };
  const filteredItems = items.filter(
    (item) =>
      (tab === "All" || item.status === tab) &&
      `${item.title} ${item.owner} ${item.type}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const liveUserRows = (liveUsers || []).map((user) => [
    <>
      <strong>{user.name}</strong>
      <small>{user.user_id}</small>
    </>,
    user.date_of_birth || "—",
    user.balance !== null &&
    user.balance !== undefined &&
    Number.isFinite(Number(user.balance))
      ? `${Number(user.balance).toLocaleString()} coins`
      : "—",
    user.subscription_status || "No subscription",
    user.last_payment_at
      ? new Date(user.last_payment_at).toLocaleString()
      : "—",
    <button className="text-button" onClick={() => loadUserHistory(user)}>
      History
    </button>,
  ]);
  const filteredFinanceRows = financeRows.filter((row) =>
    `${row.id || ""} ${row.user_id || ""} ${row.payment_reference || ""} ${row.status || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const filteredDemoUsers = users.filter((user) =>
    `${user.name} ${user.email} ${user.location}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const usersCount = liveUsers ? usersTotal : filteredDemoUsers.length;
  const financeTableRows = (
    displayedFinanceKind === "subscriptions"
      ? filteredFinanceRows.map((row) => [
          row.user_id,
          row.razorpay_subscription_id || row.id,
          row.plan_id,
          row.first_day_inr == null
            ? "—"
            : `₹${Number(row.first_day_inr).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
          row.authorization_payment_id ? "PAID" : "—",
          row.monthly_inr == null
            ? "—"
            : `₹${Number(row.monthly_inr).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
          row.last_payment_status || "—",
          row.status,
          row.premium_access ? "Yes" : "No",
          row.current_period_ends_at || row.current_end || "—",
          row.last_payment_at || "—",
        ])
      : filteredFinanceRows.map((row) => [
          row.user_id,
          row.payment_reference || row.id,
          `${row.currency || "INR"} ${(Number(row.amount || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
          `${Number(row.coins || 0).toLocaleString()} coins`,
          row.status,
          row.paid_at || row.created_at || "—",
        ])
  ).slice(
    (paymentsPage - 1) * paymentsPageSize,
    paymentsPage * paymentsPageSize,
  );

  return (
    <section className="panel workspace-panel">
      <div className="section-toolbar">
        <div>
          <span className="section-eyebrow">THOZLI ADMIN</span>
          <h2>{active}</h2>
          <p>{sectionDescription(active)}</p>
        </div>
        {active === "Users" && (
          <button className="primary-button" onClick={exportCsv}>
            ⇩ Export CSV
          </button>
        )}
      </div>
      {active === "Users" && (
        <>
          <div className="workspace-filters">
            <input
              className="field-input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setUsersPage(1);
              }}
              placeholder="Search display name or installation ID..."
              aria-label="Search users"
            />
            <button
              className="outline-button"
              onClick={() => {
                setSearch("");
                setUsersPage(1);
              }}
            >
              Clear search
            </button>
          </div>
          <div className="sort-row">
            <span>
              {endpointIsConfigured("users") ? usersTotal : users.length} users
            </span>
          </div>
          {usersLoading ? (
            <div className="api-state" role="status">
              Loading users…
            </div>
          ) : usersError ? (
            <div className="api-error" role="alert">
              <span>{usersError}</span>
              <button
                className="outline-button"
                onClick={() => setUsersRefreshKey((key) => key + 1)}
              >
                Retry
              </button>
            </div>
          ) : liveUsers ? (
            <DataTable
              headers={[
                "User / installation ID",
                "Date of birth",
                "Wallet balance",
                "Subscription",
                "Last payment",
                "History",
              ]}
              rows={liveUserRows}
            />
          ) : (
            <DataTable
              headers={["User", "Role", "Location", "Status", "Joined"]}
              rows={users
                .filter((u) =>
                  `${u.name} ${u.email} ${u.location}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                )
                .map((u) => [
                  <>
                    <strong>{u.name}</strong>
                    <small>{u.email}</small>
                  </>,
                  u.role,
                  u.location,
                  <span className={`status-pill ${u.status.toLowerCase()}`}>
                    <i />
                    {u.status}
                  </span>,
                  u.joined,
                ])}
            />
          )}
          <div className="api-pagination">
            <span>
              Page {usersPage} ·{" "}
              {endpointIsConfigured("users") ? usersTotal : users.length} total
            </span>
            <button
              className="outline-button"
              disabled={usersPage <= 1 || usersLoading}
              onClick={() => setUsersPage((page) => Math.max(1, page - 1))}
            >
              Previous
            </button>
            <button
              className="outline-button"
              disabled={usersLoading || usersPage * 25 >= usersTotal}
              onClick={() => setUsersPage((page) => page + 1)}
            >
              Next
            </button>
          </div>
          {userHistory && (
            <section className="settings-group">
              <div>
                <h3>History for {userHistory.userId}</h3>
                <button
                  className="outline-button"
                  onClick={() => setUserHistory(null)}
                >
                  Close
                </button>
              </div>
              {userHistoryLoading ? (
                <p role="status">Loading subscription and purchase history…</p>
              ) : userHistoryError ? (
                <p role="alert">{userHistoryError}</p>
              ) : (
                <>
                  <h4>Subscriptions</h4>
                  <DataTable
                    headers={[
                      "Subscription",
                      "Plan",
                      "Status",
                      "Current period ends",
                    ]}
                    rows={userHistory.subscriptions.map((row) => [
                      row.razorpay_subscription_id || row.id,
                      row.plan_id,
                      row.status,
                      row.current_period_ends_at || row.current_end || "—",
                    ])}
                  />
                  <h4>Coin purchases</h4>
                  <DataTable
                    headers={[
                      "Payment reference",
                      "Amount",
                      "Coins",
                      "Status",
                      "Created",
                    ]}
                    rows={userHistory.purchases.map((row) => [
                      row.payment_reference || row.id,
                      `${row.currency || "INR"} ${(Number(row.amount || 0) / 100).toFixed(2)}`,
                      row.coins,
                      row.status,
                      row.created_at,
                    ])}
                  />
                </>
              )}
            </section>
          )}
          <p className="footnote">
            {liveUsers
              ? "Live Worker data. The Worker exposes installation IDs and payment/subscription summaries, not user account credentials."
              : "Sample records are shown only in demo mode."}
          </p>
        </>
      )}
      {active === "Content" && (
        <>
          <div className="workspace-filters">
            <div className="segmented">
              {["All", "Pending", "Published", "Rejected"].map((value) => (
                <button
                  key={value}
                  className={tab === value ? "active" : ""}
                  onClick={() => setTab(value)}
                >
                  {value}
                </button>
              ))}
            </div>
            <input
              className="field-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search content..."
              aria-label="Search content"
            />
          </div>
          <DataTable
            headers={[
              "Content",
              "Type",
              "Submitted by",
              "Status",
              "Updated",
              "Actions",
            ]}
            rows={filteredItems.map((item) => [
              <>
                <strong>{item.title}</strong>
                {item.featured && (
                  <small className="featured-tag">★ Featured</small>
                )}
              </>,
              item.type,
              item.owner,
              <span className={`status-pill ${item.status.toLowerCase()}`}>
                <i />
                {item.status}
              </span>,
              item.date,
              <div className="action-set">
                {item.status === "Pending" ? (
                  <>
                    <button
                      onClick={() => changeContent(item.title, "Published")}
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => changeContent(item.title, "Rejected")}
                    >
                      Reject
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() =>
                      setItems((current) =>
                        current.map((row) =>
                          row.title === item.title
                            ? { ...row, featured: !row.featured }
                            : row,
                        ),
                      )
                    }
                  >
                    {item.featured ? "Unfeature" : "Feature"}
                  </button>
                )}
              </div>,
            ])}
          />
        </>
      )}
      {active === "Reports" && (
        <>
          <div className="workspace-filters">
            <div className="segmented">
              {["All", "Pending", "Investigating", "Resolved", "Dismissed"].map(
                (value) => (
                  <button
                    key={value}
                    className={tab === value ? "active" : ""}
                    onClick={() => setTab(value)}
                  >
                    {value}
                  </button>
                ),
              )}
            </div>
            <input
              className="field-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reports..."
              aria-label="Search reports"
            />
          </div>
          <DataTable
            headers={[
              "Report",
              "Reported by",
              "Related content",
              "Status",
              "Received",
              "Action",
            ]}
            rows={reports
              .filter(
                (r) =>
                  (tab === "All" || r.status === tab) &&
                  `${r.subject} ${r.from} ${r.target}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
              )
              .map((r) => [
                <strong>{r.subject}</strong>,
                r.from,
                r.target,
                <span className={`status-pill ${r.status.toLowerCase()}`}>
                  <i />
                  {r.status}
                </span>,
                r.date,
                <select
                  className="inline-select"
                  value={r.status}
                  aria-label={`Update ${r.subject}`}
                  onChange={(e) => changeReport(r.subject, e.target.value)}
                >
                  <option>Pending</option>
                  <option>Investigating</option>
                  <option>Resolved</option>
                  <option>Dismissed</option>
                </select>,
              ])}
          />
          <div className="notes-box">
            <label htmlFor="admin-note">Admin note</label>
            <div>
              <input
                id="admin-note"
                className="field-input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add an internal moderation note..."
              />
              <button
                className="outline-button"
                onClick={() => {
                  if (!note.trim()) return notify("Write a note first");
                  notify("Note saved to this demo session");
                  setNote("");
                }}
              >
                Add note
              </button>
            </div>
            <small>
              Notes and action history will be stored with the moderation API
              when connected.
            </small>
          </div>
        </>
      )}
      {active === "Verification" && (
        <>
          <div className="workspace-filters">
            <div className="segmented">
              {[
                "All",
                "Pending",
                "Approved",
                "Rejected",
                "Re-upload requested",
              ].map((value) => (
                <button
                  key={value}
                  className={tab === value ? "active" : ""}
                  onClick={() => setTab(value)}
                >
                  {value}
                </button>
              ))}
            </div>
            <input
              className="field-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applicants..."
              aria-label="Search verification requests"
            />
          </div>
          <DataTable
            headers={[
              "Applicant",
              "Request type",
              "Submitted",
              "Status",
              "Documents",
              "Review",
            ]}
            rows={verifications
              .filter(
                (v) =>
                  (tab === "All" || v.status === tab) &&
                  v.name.toLowerCase().includes(search.toLowerCase()),
              )
              .map((v) => [
                <>
                  <strong>{v.name}</strong>
                  <small>Identity details on file</small>
                </>,
                v.type,
                v.submitted,
                <span
                  className={`status-pill ${v.status.toLowerCase().replaceAll(" ", "-")}`}
                >
                  <i />
                  {v.status}
                </span>,
                <button
                  className="outline-button"
                  onClick={() =>
                    notify(
                      "Secure document preview requires the verification API",
                    )
                  }
                >
                  Review documents
                </button>,
                <div className="action-set">
                  <button
                    onClick={() => changeVerification(v.name, "Approved")}
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => {
                      const reason = window.prompt(
                        "Reason for rejection (shown to applicant):",
                      );
                      if (reason?.trim())
                        changeVerification(v.name, "Rejected");
                      else if (reason !== null)
                        notify("A rejection reason is required");
                    }}
                  >
                    Reject
                  </button>
                  <button
                    onClick={() =>
                      changeVerification(v.name, "Re-upload requested")
                    }
                  >
                    Request re-upload
                  </button>
                </div>,
              ])}
          />
          <p className="footnote">
            Uploaded identity documents are not available in this demo. Connect
            private object storage with authenticated, short-lived document
            access.
          </p>
        </>
      )}
      {active === "Notifications" && (
        <div className="notification-workspace">
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              if (!noticeTitle.trim() || !noticeBody.trim())
                return notify("Add a title and message");
              notify("Announcement queued for delivery");
              setNoticeTitle("");
              setNoticeBody("");
            }}
          >
            <h3>Create announcement</h3>
            <p>Compose an in-app message for your community.</p>
            <label>
              Audience
              <select className="field-input">
                <option>All active users</option>
                <option>Creators</option>
                <option>Members</option>
                <option>Moderators</option>
              </select>
            </label>
            <label>
              Title
              <input
                className="field-input"
                maxLength="80"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="A short, clear title"
              />
            </label>
            <label>
              Message
              <textarea
                className="field-input"
                required
                maxLength="500"
                rows="4"
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                placeholder="Write your announcement..."
              />
            </label>
            <div className="channel-options">
              {[
                ["email", "Email"],
                ["push", "Push"],
                ["inApp", "In-app"],
              ].map(([key, label]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={settings[key]}
                    onChange={() =>
                      setSettings((s) => ({ ...s, [key]: !s[key] }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
            <button className="primary-button">Send announcement</button>
          </form>
          <section className="notification-history">
            <h3>Recent notifications</h3>
            <DataTable
              headers={[
                "Announcement",
                "Audience",
                "Channel",
                "Status",
                "Sent",
              ]}
              rows={[
                [
                  <strong>Welcome to Thozli 💜</strong>,
                  "All users",
                  "In-app",
                  "Sent",
                  "Nov 27, 2024",
                ],
                [
                  <strong>Community guidelines refresh</strong>,
                  "All users",
                  "Email",
                  "Sent",
                  "Nov 25, 2024",
                ],
                [
                  <strong>Creator circle this Friday</strong>,
                  "Creators",
                  "Push",
                  "Scheduled",
                  "Nov 29, 2024",
                ],
              ]}
            />
          </section>
        </div>
      )}
      {active === "Support" && (
        <>
          <div className="workspace-filters">
            <div className="segmented">
              {["All", "Open", "In progress", "Resolved"].map((value) => (
                <button
                  key={value}
                  className={tab === value ? "active" : ""}
                  onClick={() => setTab(value)}
                >
                  {value}
                </button>
              ))}
            </div>
            <input
              className="field-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
              aria-label="Search support tickets"
            />
          </div>
          <DataTable
            headers={[
              "Ticket",
              "User",
              "Priority",
              "Status",
              "Updated",
              "Actions",
            ]}
            rows={tickets
              .filter(
                (ticket) =>
                  (tab === "All" || ticket.status === tab) &&
                  `${ticket.subject} ${ticket.user}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
              )
              .map((ticket) => [
                <strong>{ticket.subject}</strong>,
                ticket.user,
                <span className={`priority ${ticket.priority.toLowerCase()}`}>
                  {ticket.priority}
                </span>,
                <span
                  className={`status-pill ${ticket.status.toLowerCase().replaceAll(" ", "-")}`}
                >
                  <i />
                  {ticket.status}
                </span>,
                ticket.updated,
                <div className="action-set">
                  <button
                    onClick={() => {
                      const reply = window.prompt(`Reply to ${ticket.user}:`);
                      if (reply?.trim()) notify("Reply queued in demo mode");
                    }}
                  >
                    Reply
                  </button>
                  <select
                    className="inline-select"
                    value={ticket.status}
                    aria-label={`Update ${ticket.subject}`}
                    onChange={(e) =>
                      changeTicket(ticket.subject, e.target.value)
                    }
                  >
                    <option>Open</option>
                    <option>In progress</option>
                    <option>Resolved</option>
                  </select>
                </div>,
              ])}
          />
          <div className="notes-box">
            <label htmlFor="ticket-note">Internal note</label>
            <div>
              <input
                id="ticket-note"
                className="field-input"
                placeholder="Add a note to the selected ticket..."
              />
              <button
                className="outline-button"
                onClick={() =>
                  notify(
                    "Select a ticket in connected support service to save a note",
                  )
                }
              >
                Add note
              </button>
            </div>
          </div>
        </>
      )}
      {["Payments", "Coin purchases", "Subscriptions"].includes(active) && (
        <>
          <div className="workspace-filters">
            <input
              className="field-input"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPaymentsPage(1);
              }}
              placeholder="Search user or transaction ID..."
              aria-label="Search transactions"
            />
            <button
              className="outline-button"
              onClick={() => {
                setPaymentsPage(1);
                setFinanceRefreshKey((key) => key + 1);
              }}
            >
              Refresh
            </button>
          </div>
          {financeLoading ? (
            <div className="api-state" role="status">
              Loading {displayedFinanceKind}…
            </div>
          ) : financeError ? (
            <div className="api-error" role="alert">
              {financeError}{" "}
              <button
                className="outline-button"
                onClick={() => setFinanceRefreshKey((key) => key + 1)}
              >
                Retry
              </button>
            </div>
          ) : (
            <DataTable
              headers={
                displayedFinanceKind === "subscriptions"
                  ? [
                      "User ID",
                      "Subscription ID",
                      "Plan",
                      "Initial",
                      "Initial status",
                      "Mandate",
                      "Mandate status",
                      "Status",
                      "Premium access",
                      "Current period ends",
                      "Last payment",
                    ]
                  : [
                      "User ID",
                      "Payment reference",
                      "Amount",
                      "Coins",
                      "Status",
                      "Paid / created",
                    ]
              }
              rows={financeTableRows}
            />
          )}
          <p className="footnote">
            Live D1 records from the Worker. This view is read-only; it does not
            issue refunds or change Razorpay state.
          </p>
        </>
      )}
      {active === "Analytics" && (
        <>
          <div className="analytics-cards">
            <Metric
              icon="♙"
              tone="lavender"
              label="Daily active users"
              value="6,842"
              change="6.4%"
              note="vs. prior period"
              spark="▂▃▄▅▄▆▅▇"
            />
            <Metric
              icon="◉"
              tone="mint-bg"
              label="Weekly active users"
              value="18,429"
              change="8.2%"
              note="vs. prior period"
              spark="▂▃▄▅▅▆▇"
            />
            <Metric
              icon="✦"
              tone="peach-bg"
              label="Engagement rate"
              value="72.8%"
              change="3.1%"
              note="vs. prior period"
              spark="▂▃▅▄▆▅▇"
            />
          </div>
          <div className="analytics-panels">
            <article className="analytics-chart">
              <h3>Registrations over time</h3>
              <p>Demo trend · choose a date range</p>
              <select className="field-input">
                <option>Last 30 days</option>
                <option>Last 7 days</option>
                <option>Last 90 days</option>
                <option>This year</option>
              </select>
              <div className="bar-chart" aria-label="Sample registration trend">
                {[35, 48, 40, 63, 50, 74, 61, 84, 69, 94, 77, 100, 82, 91].map(
                  (height, i) => (
                    <i
                      key={i}
                      style={{ height: `${height}%` }}
                      title={`Sample period ${i + 1}`}
                    />
                  ),
                )}
              </div>
            </article>
            <article className="feature-ranking">
              <h3>Most-used features</h3>
              {[
                ["Community feed", "68%"],
                ["Direct messages", "54%"],
                ["Wellness circles", "39%"],
                ["Saved resources", "27%"],
              ].map(([label, value]) => (
                <div className="feature-row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <i>
                    <b style={{ width: value }} />
                  </i>
                </div>
              ))}
            </article>
          </div>
          <p className="footnote">
            Analytics use illustrative sample values until connected to event
            and user activity data.
          </p>
        </>
      )}
      {active === "Roles & Permissions" && (
        <>
          <div className="roles-intro">
            <span className="security-mark">♧</span>
            <p>
              Review which capabilities each role can access. Enforce these
              permissions in your server API before relying on them.
            </p>
          </div>
          <DataTable
            headers={[
              "Permission",
              "Super admin",
              "Moderator",
              "Creator",
              "Member",
            ]}
            rows={[
              "View dashboard",
              "Manage users",
              "Suspend users",
              "Review reports",
              "Publish content",
              "Manage roles",
              "View audit logs",
            ].map((permission, i) => [
              <strong>{permission}</strong>,
              "✓",
              i < 5 ? "✓" : "—",
              i === 0 || i === 4 ? "✓" : "—",
              i === 0 ? "✓" : "—",
            ])}
          />
          <div className="right-actions">
            <button
              className="primary-button"
              onClick={() =>
                notify("Permission changes are not persisted in demo mode")
              }
            >
              Save permission changes
            </button>
          </div>
        </>
      )}
      {active === "Audit Logs" && (
        <>
          <div className="workspace-filters">
            <input
              className="field-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search admin, action, or target..."
              aria-label="Search audit events"
            />
            <select className="field-input">
              <option>All actions</option>
              <option>Authentication</option>
              <option>User moderation</option>
              <option>Content review</option>
            </select>
            <button
              className="outline-button"
              onClick={() =>
                notify("Date filter ready when audit API is connected")
              }
            >
              ▦ Date range
            </button>
          </div>
          <DataTable
            headers={["Admin", "Action", "Target", "Timestamp", "IP / device"]}
            rows={[
              [
                "Arjun Mehta",
                "Approved content",
                "Post #THZ-2048",
                "Today, 10:42 AM",
                "203.0.113.24 · Safari",
              ],
              [
                "Sneha Reddy",
                "Started investigation",
                "Report #RPT-0832",
                "Today, 9:15 AM",
                "198.51.100.9 · Chrome",
              ],
              [
                "Arjun Mehta",
                "Suspended user",
                "Kavya Iyer",
                "Yesterday, 4:32 PM",
                "203.0.113.24 · Safari",
              ],
              [
                "System",
                "Admin login",
                "Arjun Mehta",
                "Yesterday, 9:02 AM",
                "203.0.113.24 · macOS",
              ],
              [
                "Arjun Mehta",
                "Updated user role",
                "Priya Patel",
                "Nov 26, 2024",
                "203.0.113.24 · Safari",
              ],
            ].filter((row) =>
              row.join(" ").toLowerCase().includes(search.toLowerCase()),
            )}
          />
          <p className="footnote">
            Illustrative audit entries. Capture immutable audit events
            server-side, including verified actor and request metadata.
          </p>
        </>
      )}
      {active === "Settings" && (
        <div className="settings-grid">
          <SettingsGroup
            title="Admin profile"
            description="Your administrator account details"
          >
            <label>
              Name
              <input className="field-input" defaultValue="Arjun Mehta" />
            </label>
            <label>
              Email
              <input
                className="field-input"
                type="email"
                defaultValue="arjun@thozli.app"
              />
            </label>
            <button
              className="outline-button"
              onClick={() => notify("Profile settings saved for this demo")}
            >
              Save profile
            </button>
          </SettingsGroup>
          <SettingsGroup
            title="Privacy & security"
            description="Protect administrator access"
          >
            <Toggle
              label="Require two-factor authentication"
              checked={settings.twoFactor}
              onChange={() =>
                setSettings((s) => ({ ...s, twoFactor: !s.twoFactor }))
              }
            />
            <Toggle
              label="Record admin audit events"
              checked={settings.audit}
              onChange={() => setSettings((s) => ({ ...s, audit: !s.audit }))}
            />
            <button
              className="outline-button"
              onClick={() =>
                notify(
                  "Connect an identity provider to enable secure password changes",
                )
              }
            >
              Change password
            </button>
          </SettingsGroup>
          <SettingsGroup
            title="Notifications"
            description="Choose channels available for announcements"
          >
            {[
              ["email", "Email notifications"],
              ["push", "Push notifications"],
              ["inApp", "In-app notifications"],
            ].map(([key, label]) => (
              <Toggle
                key={key}
                label={label}
                checked={settings[key]}
                onChange={() => setSettings((s) => ({ ...s, [key]: !s[key] }))}
              />
            ))}
          </SettingsGroup>
          <SettingsGroup
            title="Appearance"
            description="Personalize your admin workspace"
          >
            <Toggle
              label="Dark appearance"
              checked={settings.dark}
              onChange={() => {
                setSettings((s) => ({ ...s, dark: !s.dark }));
                notify("Use the top-bar theme button to change appearance");
              }}
            />
            <label>
              Default landing page
              <select className="field-input">
                <option>Dashboard</option>
                <option>Users</option>
                <option>Reports</option>
              </select>
            </label>
          </SettingsGroup>
          <SettingsGroup
            title="Application"
            description="General workspace preferences"
          >
            <label>
              Application name
              <input className="field-input" defaultValue="Thozli" />
            </label>
            <label>
              Default language
              <select className="field-input">
                <option>English</option>
                <option>Tamil</option>
                <option>Hindi</option>
              </select>
            </label>
            <button
              className="outline-button"
              onClick={() => notify("Application settings saved for this demo")}
            >
              Save settings
            </button>
          </SettingsGroup>
        </div>
      )}
      {active === "Users" && (
        <PaginationBar
          page={usersPage}
          pageSize={usersPageSize}
          total={usersCount}
          loading={usersLoading}
          onPageChange={setUsersPage}
          onPageSizeChange={(size) => {
            setUsersPageSize(size);
            setUsersPage(1);
          }}
        />
      )}
      {["Payments", "Coin purchases", "Subscriptions"].includes(active) && (
        <PaginationBar
          page={paymentsPage}
          pageSize={paymentsPageSize}
          total={filteredFinanceRows.length}
          loading={financeLoading}
          onPageChange={setPaymentsPage}
          onPageSizeChange={(size) => {
            setPaymentsPageSize(size);
            setPaymentsPage(1);
          }}
          note="Showing the latest 500 records available from the Worker."
        />
      )}
      {active === "Settings" && (
        <div className="settings-grid">
          <SettingsGroup
            title="Admin profile"
            description="Your administrator account details"
          >
            <label>
              Name
              <input className="field-input" defaultValue="Arjun Mehta" />
            </label>
            <label>
              Email
              <input
                className="field-input"
                type="email"
                defaultValue="arjun@thozli.app"
              />
            </label>
            <button
              className="outline-button"
              onClick={() => notify("Profile settings saved for this demo")}
            >
              Save profile
            </button>
          </SettingsGroup>
          <SettingsGroup
            title="Privacy & security"
            description="Protect administrator access"
          >
            <Toggle
              label="Require two-factor authentication"
              checked={settings.twoFactor}
              onChange={() =>
                setSettings((s) => ({ ...s, twoFactor: !s.twoFactor }))
              }
            />
            <Toggle
              label="Record admin audit events"
              checked={settings.audit}
              onChange={() => setSettings((s) => ({ ...s, audit: !s.audit }))}
            />
            <button
              className="outline-button"
              onClick={() =>
                notify(
                  "Connect an identity provider to enable secure password changes",
                )
              }
            >
              Change password
            </button>
          </SettingsGroup>
          <SettingsGroup
            title="Notifications"
            description="Choose channels available for announcements"
          >
            {[
              ["email", "Email notifications"],
              ["push", "Push notifications"],
              ["inApp", "In-app notifications"],
            ].map(([key, label]) => (
              <Toggle
                key={key}
                label={label}
                checked={settings[key]}
                onChange={() => setSettings((s) => ({ ...s, [key]: !s[key] }))}
              />
            ))}
          </SettingsGroup>
          <SettingsGroup
            title="Appearance"
            description="Personalize your admin workspace"
          >
            <Toggle
              label="Dark appearance"
              checked={settings.dark}
              onChange={() => {
                setSettings((s) => ({ ...s, dark: !s.dark }));
                notify("Use the top-bar theme button to change appearance");
              }}
            />
            <label>
              Default landing page
              <select className="field-input">
                <option>Dashboard</option>
                <option>Users</option>
                <option>Reports</option>
              </select>
            </label>
          </SettingsGroup>
          <SettingsGroup
            title="Application"
            description="General workspace preferences"
          >
            <label>
              Application name
              <input className="field-input" defaultValue="Thozli" />
            </label>
            <label>
              Default language
              <select className="field-input">
                <option>English</option>
                <option>Tamil</option>
                <option>Hindi</option>
              </select>
            </label>
            <button
              className="outline-button"
              onClick={() => notify("Application settings saved for this demo")}
            >
              Save settings
            </button>
          </SettingsGroup>
        </div>
      )}
      {userHistory && (
        <div
          className="modal-backdrop user-history-backdrop"
          role="presentation"
          onClick={() => setUserHistory(null)}
        >
          <section
            className="user-modal user-history-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-history-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setUserHistory(null)}
              aria-label="Close user history"
            >
              ×
            </button>
            <div className="history-modal-heading">
              <div>
                <span className="section-eyebrow">USER PAYMENT HISTORY</span>
                <h2 id="user-history-title">Subscription & coin history</h2>
                <p>{userHistory.userId}</p>
              </div>
            </div>
            {userHistoryLoading ? (
              <div className="api-state" role="status">
                Loading subscription and purchase history…
              </div>
            ) : userHistoryError ? (
              <div className="api-error" role="alert">
                <span>{userHistoryError}</span>
                <button
                  className="outline-button"
                  onClick={() =>
                    loadUserHistory({ user_id: userHistory.userId })
                  }
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                <h3>Subscriptions</h3>
                <DataTable
                  headers={[
                    "Subscription",
                    "Plan",
                    "Status",
                    "Current period ends",
                  ]}
                  rows={userHistory.subscriptions.map((row) => [
                    row.razorpay_subscription_id || row.id,
                    row.plan_id,
                    row.status,
                    row.current_period_ends_at || row.current_end || "—",
                  ])}
                />
                <h3>Coin purchases</h3>
                <DataTable
                  headers={[
                    "Payment reference",
                    "Amount",
                    "Coins",
                    "Status",
                    "Created",
                  ]}
                  rows={userHistory.purchases.map((row) => [
                    row.payment_reference || row.id,
                    `${row.currency || "INR"} ${(Number(row.amount || 0) / 100).toFixed(2)}`,
                    row.coins,
                    row.status,
                    row.created_at,
                  ])}
                />
              </>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

function DataTable({ headers, rows }) {
  return (
    <div className="table-scroll workspace-table">
      <table>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>
                    {headers[cellIndex] === "Current period ends"
                      ? formatSubscriptionEnd(cell)
                      : cell}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={headers.length} className="empty-state">
                No matching records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function PaginationBar({
  page,
  pageSize,
  total,
  loading,
  onPageChange,
  onPageSizeChange,
  note,
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const firstItem = total ? (page - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(page * pageSize, total);
  const firstPage = Math.max(1, Math.min(page - 2, pageCount - 4));
  const pageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) => firstPage + index,
  );

  return (
    <nav className="pagination-bar" aria-label="Table pagination">
      <div className="pagination-summary">
        <span>
          Showing{" "}
          <strong>
            {firstItem}–{lastItem}
          </strong>{" "}
          of <strong>{total.toLocaleString()}</strong>
        </span>
        {note && <small>{note}</small>}
      </div>
      <div className="pagination-controls">
        <label>
          Rows
          <select
            className="field-input"
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            aria-label="Rows per page"
          >
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
          </select>
        </label>
        <button
          className="outline-button"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          Previous
        </button>
        {pageNumbers.map((pageNumber) => (
          <button
            key={pageNumber}
            className={`pagination-number ${pageNumber === page ? "current" : ""}`}
            disabled={loading}
            aria-current={pageNumber === page ? "page" : undefined}
            onClick={() => onPageChange(pageNumber)}
          >
            {pageNumber}
          </button>
        ))}
        <button
          className="outline-button"
          disabled={loading || page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

function formatSubscriptionEnd(value) {
  if (value === null || value === undefined || value === "") return "—";
  const raw = String(value).trim();
  const timestamp = /^\d{9,13}$/.test(raw)
    ? Number(raw) * (raw.length <= 10 ? 1000 : 1)
    : Date.parse(raw);
  if (!Number.isFinite(timestamp)) return raw;
  return new Date(timestamp).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function SettingsGroup({ title, description, children }) {
  return (
    <article className="settings-group">
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="settings-fields">{children}</div>
    </article>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`toggle ${checked ? "on" : ""}`}
        onClick={onChange}
      >
        <i />
      </button>
    </label>
  );
}

function sectionDescription(section) {
  return (
    {
      Users: "Search, review, and manage community members.",
      Verification: "Review identity and creator verification requests.",
      Content: "Review submissions and keep community content healthy.",
      Reports: "Review reports, coordinate responses, and track outcomes.",
      Notifications: "Create announcements and review recent deliveries.",
      Analytics: "Understand registrations, activity, and feature engagement.",
      "Roles & Permissions": "Manage the access model for your admin team.",
      "Audit Logs":
        "Review important actions performed in the admin workspace.",
      Settings: "Configure your profile and workspace preferences.",
      Support: "Triage support tickets and help the Thozli community.",
      Payments: "Review transaction activity and payment health.",
    }[section] || ""
  );
}

function normalizeAdminUser(user) {
  const rawStatus = String(user.status || "");
  return {
    ...user,
    status: rawStatus
      ? rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase()
      : "Unknown",
    joined: user.registeredAt
      ? new Date(user.registeredAt).toLocaleDateString()
      : user.joined || "—",
  };
}

function getSubscriptionSegments(rows) {
  const categories = [
    { key: "premium", label: "Premium subscribed", color: "#7C3AED", value: 0 },
    {
      key: "one-rupee-trial",
      label: "₹1 trial active",
      color: "#DB2777",
      value: 0,
    },
    { key: "trial", label: "Other trial active", color: "#F59E0B", value: 0 },
    {
      key: "mandate",
      label: "Waiting for mandate",
      color: "#67E8F9",
      value: 0,
    },
    { key: "other", label: "Other / inactive", color: "#9CA3AF", value: 0 },
  ];
  const now = Date.now();
  for (const row of rows) {
    const status = String(row.status || "").toUpperCase();
    const paymentType = String(row.last_payment_type || "").toUpperCase();
    const paymentStatus = String(row.last_payment_status || "").toUpperCase();
    const hasPremium =
      Number(row.premium_access) === 1 || row.premium_access === true;
    const trialEnd = Date.parse(row.trial_ends_at || "");
    const trialActive =
      Number.isFinite(trialEnd) && trialEnd > now && hasPremium;
    let bucket = "other";
    if (
      hasPremium &&
      paymentType === "RECURRING" &&
      paymentStatus === "CAPTURED"
    )
      bucket = "premium";
    else if (
      hasPremium &&
      trialActive &&
      paymentType === "INTRODUCTORY" &&
      Number(row.first_day_inr) === 1
    )
      bucket = "one-rupee-trial";
    else if (hasPremium && trialActive) bucket = "trial";
    else if (status === "AUTHENTICATED" && !hasPremium) bucket = "mandate";
    categories.find((item) => item.key === bucket).value += 1;
  }
  return categories;
}

function SubscriptionOverview({ rows, loading, error }) {
  const segments = getSubscriptionSegments(rows);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  let cursor = 0;
  const gradient = total
    ? `conic-gradient(${segments
        .map((segment) => {
          const start = cursor;
          cursor += (segment.value / total) * 100;
          return `${segment.color} ${start}% ${cursor}%`;
        })
        .join(", ")})`
    : "var(--surface-2)";

  return (
    <section
      className="subscription-overview"
      aria-labelledby="subscription-overview-title"
    >
      <div className="subscription-overview-heading">
        <div>
          <h3 id="subscription-overview-title">Subscription users</h3>
          <p>Breakdown by trial and premium plan status</p>
        </div>
        <span>{total} subscriptions</span>
      </div>
      {error ? (
        <div className="api-error" role="alert">
          Subscription breakdown unavailable: {error}
        </div>
      ) : loading ? (
        <div className="api-state" role="status">
          Loading subscription breakdown…
        </div>
      ) : total === 0 ? (
        <div className="subscription-empty">
          No subscription records were returned by the Worker.
        </div>
      ) : (
        <div className="subscription-chart-layout">
          <div
            className="subscription-pie"
            role="img"
            aria-label={`Subscription breakdown: ${segments
              .filter((item) => item.value)
              .map((item) => `${item.label}, ${item.value}`)
              .join("; ")}`}
            style={{ background: gradient }}
          >
            <span>
              {total}
              <small>total</small>
            </span>
          </div>
          <ul className="subscription-legend">
            {segments
              .filter((item) => item.value > 0)
              .map((item) => (
                <li key={item.key}>
                  <i style={{ backgroundColor: item.color }} />
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                  <small>{Math.round((item.value / total) * 100)}%</small>
                </li>
              ))}
          </ul>
        </div>
      )}
      <p className="footnote">
        Based on subscription records returned by the Worker (up to its latest
        500). ₹1 trials, premium access, and mandate-pending states are
        classified from D1 subscription fields.
      </p>
    </section>
  );
}

function AuthScreen({ mode, error = "", onSubmit, retry }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  if (mode === "loading")
    return (
      <main className="auth-screen">
        <div className="auth-card">
          <img className="brand-mark-image" src={thozliIcon} alt="Thozli" />
          <h1>Connecting securely</h1>
          <p>Checking your administrator session…</p>
          <div className="auth-loader" aria-label="Loading" />
        </div>
      </main>
    );
  if (mode === "unavailable")
    return (
      <main className="auth-screen">
        <section className="auth-card">
          <img className="brand-mark-image" src={thozliIcon} alt="Thozli" />
          <h1>Admin service unavailable</h1>
          <p>{error}</p>
          <button className="primary-button" onClick={retry}>
            Retry connection
          </button>
          <small>
            Confirm the API base URL and current-admin endpoint in your local
            environment.
          </small>
        </section>
      </main>
    );
  const loginConfigured =
    endpointIsConfigured("login") && Boolean(import.meta.env.VITE_API_BASE_URL);
  return (
    <main className="auth-screen">
      <section className="auth-card">
        <img className="brand-mark-image" src={thozliIcon} alt="Thozli" />
        <div className="auth-brand">
          thozli<span>.</span>
        </div>
        <h1>Welcome back</h1>
        <p>Sign in to your administrator workspace.</p>
        {!loginConfigured && (
          <div className="auth-config-notice" role="status">
            Admin login endpoint is not configured. See API_INTEGRATION.md.
          </div>
        )}
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit({ email: email.trim(), password });
          }}
        >
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@thozli.app"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
            />
          </label>
          <button
            className="primary-button auth-submit"
            disabled={!loginConfigured}
          >
            Sign in
          </button>
        </form>
        <small className="auth-footnote">
          Admin access is verified by the backend. Keep your password private.
        </small>
      </section>
    </main>
  );
}

export default App;
