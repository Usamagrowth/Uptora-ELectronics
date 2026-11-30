import { useState, useEffect } from "react";
import {
  Users,
  Eye,
  ShoppingCart,
  TrendingUp,
  MessageCircle,
  Wallet,
  BarChart3,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

function formatNaira(amount) {
  return `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toString();
}

function StatCard({ title, value, subtitle, trend, icon: Icon, color = "brand" }) {
  const colorClasses = {
    brand: "bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-300",
    green: "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-300",
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300",
    purple: "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
          {subtitle && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
          )}
        </div>
        <div className={`rounded-lg p-3 ${colorClasses[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend !== undefined && (
        <div className="mt-4 flex items-center gap-2 text-xs">
          {trend >= 0 ? (
            <ArrowUpRight className="h-4 w-4 text-green-600" />
          ) : (
            <ArrowDownRight className="h-4 w-4 text-red-600" />
          )}
          <span className={trend >= 0 ? "text-green-600" : "text-red-600"}>
            {Math.abs(trend).toFixed(1)}%
          </span>
          <span className="text-gray-500">vs previous period</span>
        </div>
      )}
    </div>
  );
}

function Table({ columns, data, emptyMessage = "No data available" }) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <p className="text-sm text-gray-500 dark:text-gray-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-3 text-left font-semibold text-gray-900 dark:text-gray-100">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
          {data.map((row, index) => (
            <tr key={index} className="bg-white dark:bg-gray-900">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AnalyticsDashboard() {
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("30d"); // 1d, 7d, 30d, custom
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [metrics, setMetrics] = useState(null);
  const [traffic, setTraffic] = useState(null);
  const [utm, setUtm] = useState(null);
  const [products, setProducts] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [error, setError] = useState("");

  const getDateRange = () => {
    const now = new Date();
    const end = now.toISOString().split("T")[0];
    
    let start;
    switch (dateRange) {
      case "1d":
        start = new Date(now - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        break;
      case "7d":
        start = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        break;
      case "30d":
        start = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        break;
      case "custom":
        start = customStart;
        break;
      default:
        start = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    }
    
    return { start, end };
  };

  const fetchAnalytics = async () => {
    setLoading(true);
    setError("");
    
    try {
      const { start, end } = getDateRange();
      
      // Fetch all metrics in parallel
      const [overviewRes, trafficRes, utmRes, productsRes, revenueRes] = await Promise.all([
        fetch(`/api/admin/analytics?metric=overview&startDate=${start}&endDate=${end}`),
        fetch(`/api/admin/analytics?metric=traffic&startDate=${start}&endDate=${end}`),
        fetch(`/api/admin/analytics?metric=utm&startDate=${start}&endDate=${end}`),
        fetch(`/api/admin/analytics?metric=products&startDate=${start}&endDate=${end}&limit=10`),
        fetch(`/api/admin/analytics?metric=revenue&startDate=${start}&endDate=${end}`),
      ]);

      const [overview, trafficData, utmData, productsData, revenueData] = await Promise.all([
        overviewRes.json(),
        trafficRes.json(),
        utmRes.json(),
        productsRes.json(),
        revenueRes.json(),
      ]);

      if (overview.success) setMetrics(overview.data);
      if (trafficData.success) setTraffic(trafficData.data);
      if (utmData.success) setUtm(utmData.data);
      if (productsData.success) setProducts(productsData.data);
      if (revenueData.success) setRevenue(revenueData.data);
    } catch (err) {
      setError(err.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, customStart, customEnd]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-brand-500 border-r-transparent"></div>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/40">
        <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        <button
          onClick={fetchAnalytics}
          className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Analytics Dashboard</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Track your website performance and sales metrics
          </p>
        </div>
        
        {/* Date Filter */}
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            <option value="1d">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="custom">Custom range</option>
          </select>
          
          {dateRange === "custom" && (
            <>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
            </>
          )}
          
          <button
            onClick={fetchAnalytics}
            className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
          >
            <Filter className="inline h-4 w-4 mr-1" />
            Apply
          </button>
        </div>
      </div>

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Unique Visitors"
          value={formatNumber(metrics?.uniqueVisitors || 0)}
          subtitle={`${formatNumber(metrics?.uniqueSessions || 0)} sessions`}
          icon={Users}
          color="brand"
        />
        <StatCard
          title="Page Views"
          value={formatNumber(metrics?.pageViews || 0)}
          subtitle={`${formatNumber(metrics?.productViews || 0)} product views`}
          icon={Eye}
          color="blue"
        />
        <StatCard
          title="Add to Cart"
          value={formatNumber(metrics?.addToCarts || 0)}
          subtitle={`${formatNumber(metrics?.checkouts || 0)} checkouts`}
          icon={ShoppingCart}
          color="green"
        />
        <StatCard
          title="Purchases"
          value={formatNumber(metrics?.purchases || 0)}
          subtitle={formatNaira(metrics?.totalRevenue || 0)}
          icon={Wallet}
          color="purple"
        />
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="WhatsApp Clicks"
          value={formatNumber(metrics?.whatsappClicks || 0)}
          subtitle="Product enquiries"
          icon={MessageCircle}
          color="brand"
        />
        <StatCard
          title="Average Order Value"
          value={formatNaira(revenue?.averageOrderValue || metrics?.averageOrderValue || 0)}
          subtitle={`${metrics?.purchases || 0} orders`}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Conversion Rate"
          value={`${((metrics?.purchases || 0) / (metrics?.uniqueVisitors || 1) * 100).toFixed(2)}%`}
          subtitle="Purchase rate"
          icon={BarChart3}
          color="blue"
        />
      </div>

      {/* Traffic Sources */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">Traffic Sources</h3>
        <Table
          columns={[
            { key: "source", label: "Source" },
            { key: "count", label: "Events", render: (val) => formatNumber(val) },
            { key: "uniqueVisitors", label: "Unique Visitors", render: (val) => formatNumber(val) },
          ]}
          data={traffic}
          emptyMessage="No traffic data available"
        />
      </div>

      {/* UTM Campaigns */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">UTM Campaigns</h3>
        <Table
          columns={[
            { key: "campaign", label: "Campaign" },
            { key: "count", label: "Events", render: (val) => formatNumber(val) },
            { key: "uniqueVisitors", label: "Unique Visitors", render: (val) => formatNumber(val) },
            { key: "purchases", label: "Purchases", render: (val) => formatNumber(val) },
            { key: "revenue", label: "Revenue", render: (val) => formatNaira(val) },
          ]}
          data={utm}
          emptyMessage="No campaign data available"
        />
      </div>

      {/* Product Performance */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">Top Products</h3>
        <Table
          columns={[
            { key: "productName", label: "Product" },
            { key: "productCategory", label: "Category" },
            { key: "views", label: "Views", render: (val) => formatNumber(val) },
            { key: "addToCarts", label: "Add to Cart", render: (val) => formatNumber(val) },
            { key: "whatsappClicks", label: "WhatsApp", render: (val) => formatNumber(val) },
            { key: "purchases", label: "Purchases", render: (val) => formatNumber(val) },
            { key: "revenue", label: "Revenue", render: (val) => formatNaira(val) },
            { key: "conversionRate", label: "Conversion", render: (val) => `${val.toFixed(2)}%` },
          ]}
          data={products}
          emptyMessage="No product data available"
        />
      </div>

      {/* Data Availability Notice */}
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/40">
        <p className="text-sm text-blue-800 dark:text-blue-300">
          <strong>Note:</strong> Analytics data is collected from{" "}
          {new Date(metrics?.timestamp || Date.now()).toLocaleDateString()}. Historical data before tracking implementation is not available.
        </p>
      </div>
    </div>
  );
}
