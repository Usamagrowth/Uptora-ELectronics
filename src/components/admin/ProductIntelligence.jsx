import { useState, useEffect } from "react";

export default function ProductIntelligence() {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverviewStats();
  }, []);

  const fetchOverviewStats = async () => {
    try {
      const res = await fetch("/api/admin/product-intelligence/overview");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "suppliers", label: "Supplier Sources" },
    { id: "discover", label: "Discover Products" },
    { id: "drafts", label: "Import Review" },
    { id: "compare", label: "Compare & Update" },
    { id: "pricing", label: "Pricing Rules" },
    { id: "history", label: "Import History" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Product Intelligence</h1>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`${
                activeTab === tab.id
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && <OverviewTab stats={stats} loading={loading} />}
      {activeTab === "suppliers" && <SuppliersTab />}
      {activeTab === "discover" && <DiscoverTab />}
      {activeTab === "drafts" && <DraftsTab />}
      {activeTab === "compare" && <CompareAndUpdateTab />}
      {activeTab === "pricing" && <PricingRulesTab />}
      {activeTab === "history" && <ImportHistoryTab />}
    </div>
  );
}

// ============================================
// OVERVIEW TAB
// ============================================

function OverviewTab({ stats, loading }) {
  const [seeding, setSeeding] = useState(false);
  const [seedingProducts, setSeedingProducts] = useState(false);

  const handleSeedData = async () => {
    if (!confirm("This will seed initial suppliers and pricing rules. Continue?")) return;
    
    setSeeding(true);
    try {
      const res = await fetch("/api/admin/product-intelligence/seed-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_all" }),
      });
      
      if (res.ok) {
        const data = await res.json();
        alert(`Seeded ${data.suppliers?.length || 0} suppliers and ${data.rules?.length || 0} pricing rules`);
        // Refresh stats
        window.location.reload();
      } else {
        alert("Failed to seed data");
      }
    } catch (error) {
      console.error("Error seeding data:", error);
      alert("Error seeding data");
    } finally {
      setSeeding(false);
    }
  };

  const handleSeedSampleProducts = async () => {
    if (!confirm("This will add 5-10 sample products to each category. Continue?")) return;
    
    setSeedingProducts(true);
    try {
      const res = await fetch("/api/admin/seed-sample-products", {
        method: "POST",
      });
      
      if (res.ok) {
        const data = await res.json();
        alert(`Successfully created ${data.created} products. ${data.failed} failed.`);
        // Refresh stats
        window.location.reload();
      } else {
        alert("Failed to seed sample products");
      }
    } catch (error) {
      console.error("Error seeding sample products:", error);
      alert("Error seeding sample products");
    } finally {
      setSeedingProducts(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading overview...</div>;
  }

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12 text-gray-500">No data available</div>
        <div className="text-center space-x-2">
          <button
            onClick={handleSeedData}
            disabled={seeding}
            className="bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 disabled:opacity-50"
          >
            {seeding ? "Seeding..." : "Seed Initial Data"}
          </button>
          <button
            onClick={handleSeedSampleProducts}
            disabled={seedingProducts}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            {seedingProducts ? "Seeding Products..." : "Seed Sample Products"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Seed Data Buttons */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-blue-800">Quick Setup Options</p>
            <p className="text-xs text-blue-600">Seed initial data or add sample products to populate your catalogue</p>
          </div>
          <div className="space-x-2">
            <button
              onClick={handleSeedData}
              disabled={seeding}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {seeding ? "Seeding..." : "Seed Initial Data"}
            </button>
            <button
              onClick={handleSeedSampleProducts}
              disabled={seedingProducts}
              className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50"
            >
              {seedingProducts ? "Seeding Products..." : "Seed Sample Products"}
            </button>
          </div>
        </div>
      </div>

      {/* Supplier Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Configured Suppliers"
          value={stats.suppliers.total}
          subtitle={`${stats.suppliers.active} active`}
        />
        <StatCard
          title="Authorized Suppliers"
          value={stats.suppliers.authorized}
          subtitle="With permission"
        />
        <StatCard
          title="Import Jobs"
          value={stats.imports.total}
          subtitle={`${stats.imports.completed} completed`}
        />
      </div>

      {/* Product Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Products Discovered"
          value={stats.imports.totalDiscovered}
          subtitle="All time"
        />
        <StatCard
          title="Drafts Awaiting Review"
          value={stats.drafts.pendingReview}
          subtitle="Need attention"
        />
        <StatCard
          title="Approved Products"
          value={stats.drafts.approved}
          subtitle="Ready to publish"
        />
        <StatCard
          title="Published Products"
          value={stats.drafts.published}
          subtitle="Live on store"
        />
      </div>

      {/* Issues */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Duplicates Detected"
          value={stats.drafts.duplicates}
          subtitle="Already in catalogue"
          color="yellow"
        />
        <StatCard
          title="Price Required"
          value={stats.drafts.priceRequired}
          subtitle="Missing supplier price"
          color="red"
        />
        <StatCard
          title="Missing Information"
          value={stats.drafts.missingInfo}
          subtitle="Incomplete data"
          color="yellow"
        />
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {stats.imports.latestSuccessfulImport && (
            <div className="flex items-center text-sm">
              <span className="text-green-500 mr-2">✓</span>
              <span className="text-gray-600">
                Latest successful import: {new Date(stats.imports.latestSuccessfulImport).toLocaleString()}
              </span>
            </div>
          )}
          {stats.imports.latestFailedImport && (
            <div className="flex items-center text-sm">
              <span className="text-red-500 mr-2">✗</span>
              <span className="text-gray-600">
                Latest failed import: {new Date(stats.imports.latestFailedImport).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, color = "blue" }) {
  const colorClasses = {
    blue: "bg-blue-500",
    green: "bg-green-500",
    yellow: "bg-yellow-500",
    red: "bg-red-500",
  };

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className={`mt-2 text-3xl font-bold text-${color === "blue" ? "orange" : color}-600`}>
        {value || 0}
      </p>
      {subtitle && <p className="mt-1 text-sm text-gray-400">{subtitle}</p>}
    </div>
  );
}

// ============================================
// SUPPLIERS TAB
// ============================================

function SuppliersTab() {
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSuppliers, setSelectedSuppliers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const res = await fetch("/api/admin/product-intelligence/suppliers");
      if (res.ok) {
        const data = await res.json();
        setSuppliers(data);
      }
    } catch (error) {
      console.error("Error fetching suppliers:", error);
    }
  };

  const handleSave = async (supplierData) => {
    try {
      const url = editingSupplier
        ? `/api/admin/product-intelligence/suppliers/${editingSupplier._id}`
        : "/api/admin/product-intelligence/suppliers";
      const method = editingSupplier ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(supplierData),
      });

      if (res.ok) {
        setShowModal(false);
        setEditingSupplier(null);
        fetchSuppliers();
      }
    } catch (error) {
      console.error("Error saving supplier:", error);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this supplier?")) return;

    try {
      const res = await fetch(`/api/admin/product-intelligence/suppliers/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchSuppliers();
      }
    } catch (error) {
      console.error("Error deleting supplier:", error);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedSuppliers.length === 0) {
      alert("Please select at least one supplier");
      return;
    }
    if (!confirm(`Are you sure you want to delete ${selectedSuppliers.length} supplier(s)? This will not delete previously imported products.`)) return;

    try {
      const res = await fetch("/api/admin/product-intelligence/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_delete",
          supplierIds: selectedSuppliers,
        }),
      });

      if (res.ok) {
        fetchSuppliers();
        setSelectedSuppliers([]);
      }
    } catch (error) {
      console.error("Error deleting suppliers:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900">Supplier Sources</h2>
        <div className="space-x-2">
          {selectedSuppliers.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              Delete Selected ({selectedSuppliers.length})
            </button>
          )}
          <button
            onClick={() => {
              setEditingSupplier(null);
              setShowModal(true);
            }}
            className="bg-orange-600 text-white px-4 py-2 rounded-md hover:bg-orange-700"
          >
            Add Supplier
          </button>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3">
                <input
                  type="checkbox"
                  checked={selectedSuppliers.length === suppliers.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedSuppliers(suppliers.map(s => s._id));
                    } else {
                      setSelectedSuppliers([]);
                    }
                  }}
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Website</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Methods</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {suppliers.map((supplier) => (
              <tr key={supplier._id}>
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedSuppliers.includes(supplier._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedSuppliers([...selectedSuppliers, supplier._id]);
                      } else {
                        setSelectedSuppliers(selectedSuppliers.filter(id => id !== supplier._id));
                      }
                    }}
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{supplier.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{supplier.websiteUrl}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    supplier.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                  }`}>
                    {supplier.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {supplier.enabledImportMethods?.join(", ") || "None"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                  <button
                    onClick={() => {
                      setEditingSupplier(supplier);
                      setShowModal(true);
                    }}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(supplier._id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <SupplierModal
          supplier={editingSupplier}
          onSave={handleSave}
          onClose={() => {
            setShowModal(false);
            setEditingSupplier(null);
          }}
        />
      )}
    </div>
  );
}

function SupplierModal({ supplier, onSave, onClose }) {
  const [formData, setFormData] = useState(
    supplier || {
      name: "",
      websiteUrl: "",
      approvedDomains: [],
      supportedCategories: [],
      permissionStatus: "unknown",
      isActive: true,
      enabledImportMethods: [],
      notes: "",
    }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {supplier ? "Edit Supplier" : "Add Supplier"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Website URL</label>
            <input
              type="url"
              value={formData.websiteUrl}
              onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Approved Domains (comma-separated)</label>
            <input
              type="text"
              value={formData.approvedDomains.join(", ")}
              onChange={(e) => setFormData({ ...formData, approvedDomains: e.target.value.split(",").map(s => s.trim()) })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Permission Status</label>
            <select
              value={formData.permissionStatus}
              onChange={(e) => setFormData({ ...formData, permissionStatus: e.target.value })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
            >
              <option value="unknown">Unknown</option>
              <option value="authorized">Authorized</option>
              <option value="pending">Pending</option>
              <option value="denied">Denied</option>
            </select>
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="mr-2"
            />
            <label className="text-sm font-medium text-gray-700">Active</label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              rows={3}
            />
          </div>
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================
// DISCOVER TAB
// ============================================

function DiscoverTab() {
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [importMethod, setImportMethod] = useState("product_page");
  const [sourceReference, setSourceReference] = useState("");
  const [fileContent, setFileContent] = useState("");
  const [category, setCategory] = useState("");
  const [productLimit, setProductLimit] = useState(15);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const res = await fetch("/api/admin/product-intelligence/suppliers");
      if (res.ok) {
        const data = await res.json();
        setSuppliers(data.filter(s => s.isActive));
      }
    } catch (error) {
      console.error("Error fetching suppliers:", error);
    }
  };

  const handleImport = async () => {
    if (!selectedSupplier) {
      alert("Please select a supplier");
      return;
    }

    // For URL-based methods, require sourceReference
    if (!["csv", "excel"].includes(importMethod) && !sourceReference) {
      alert("Please provide a source URL");
      return;
    }

    // For file-based methods, require file content
    if (["csv", "excel"].includes(importMethod) && !fileContent) {
      alert("Please upload a file");
      return;
    }

    setImporting(true);
    setImportResult(null);

    try {
      const requestBody = {
        supplierSourceId: selectedSupplier,
        importMethod,
        category,
        productLimit,
      };

      // Add source reference for URL-based methods
      if (!["csv", "excel"].includes(importMethod)) {
        requestBody.sourceReference = sourceReference;
      }

      // Add file content for file-based methods
      if (["csv", "excel"].includes(importMethod)) {
        requestBody.sourceReference = fileContent; // CSV content as string
        requestBody.fileContent = fileContent;
      }

      const res = await fetch("/api/admin/product-intelligence/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const data = await res.json();
      setImportResult(data);
    } catch (error) {
      console.error("Error running import:", error);
      setImportResult({ success: false, error: error.message });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-gray-900">Discover Products</h2>

      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Supplier</label>
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 cursor-pointer"
            >
              <option value="">Select a supplier...</option>
                <option value="product_page">Top Success</option>
              <option value="csv">Novel Solar</option>
              <option value="excel">Fouani</option>
              {suppliers.map((supplier) => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Import Method</label>
            <select
              value={importMethod}
              onChange={(e) => setImportMethod(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 cursor-pointer"
            >
              <option value="category_page">Category Page URL</option>
              <option value="product_page">Individual Product URL</option>
              <option value="csv">CSV Upload</option>
              <option value="excel">Excel Upload</option>
              <option value="json_feed">JSON Feed</option>
              <option value="xml_feed">XML Feed</option>
              <option value="api">Supplier API</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">
              {importMethod === "csv" || importMethod === "excel" ? "Upload File" : "Source URL"}
            </label>
            {importMethod === "csv" || importMethod === "excel" ? (
              <input
                type="file"
                accept={importMethod === "csv" ? ".csv" : ".xlsx,.xls"}
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      setFileContent(event.target.result);
                    };
                    reader.readAsText(file);
                  }
                }}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              />
            ) : (
              <input
                type="url"
                value={sourceReference}
                onChange={(e) => setSourceReference(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="https://..."
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              placeholder="e.g., Smartphones"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Product Limit</label>
            <input
              type="number"
              value={productLimit}
              onChange={(e) => setProductLimit(parseInt(e.target.value))}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              min="1"
              max="100"
            />
          </div>
        </div>

        <div className="mt-6">
          <button
            onClick={handleImport}
            disabled={importing}
            className="bg-orange-600 text-white px-6 py-2 rounded-md hover:bg-orange-700 disabled:opacity-50"
          >
            {importing ? "Importing..." : "Start Import"}
          </button>
        </div>
      </div>

      {importResult && (
        <div className={`bg-white shadow rounded-lg p-6 ${
          importResult.success ? "border-l-4 border-green-500" : "border-l-4 border-red-500"
        }`}>
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {importResult.success ? "Import Completed" : "Import Failed"}
          </h3>
          {importResult.success ? (
            <div className="space-y-2">
              <p>Products discovered: {importResult.discovered}</p>
              <p>Drafts created: {importResult.drafts}</p>
              <p>Duplicates detected: {importResult.duplicates}</p>
              <p>Needs verification: {importResult.needsVerification || 0}</p>
              <p>Failed: {importResult.failed}</p>
            </div>
          ) : (
            <p className="text-red-600">{importResult.error}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================
// DRAFTS TAB
// ============================================

function DraftsTab() {
  const [drafts, setDrafts] = useState([]);
  const [selectedDrafts, setSelectedDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewingDraft, setViewingDraft] = useState(null);
  const [editingDraft, setEditingDraft] = useState(null);

  useEffect(() => {
    fetchDrafts();
  }, []);

  const fetchDrafts = async () => {
    try {
      const res = await fetch("/api/admin/product-intelligence/drafts");
      if (res.ok) {
        const data = await res.json();
        setDrafts(data.drafts);
      }
    } catch (error) {
      console.error("Error fetching drafts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedDrafts.length === 0) {
      alert("Please select at least one draft");
      return;
    }

    if (action === "bulk_delete") {
      if (!confirm(`Are you sure you want to delete ${selectedDrafts.length} draft(s)?`)) return;
    }

    if (action === "approve") {
      if (!confirm(`Are you sure you want to approve ${selectedDrafts.length} draft(s) and publish them as products?`)) return;
    }

    if (action === "reject") {
      if (!confirm(`Are you sure you want to reject ${selectedDrafts.length} draft(s)?`)) return;
    }

    try {
      const res = await fetch("/api/admin/product-intelligence/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          draftIds: selectedDrafts,
        }),
      });

      if (res.ok) {
        fetchDrafts();
        setSelectedDrafts([]);
      }
    } catch (error) {
      console.error("Error performing bulk action:", error);
    }
  };

  const handleViewDraft = async (draftId) => {
    try {
      const res = await fetch(`/api/admin/product-intelligence/drafts?id=${draftId}`);
      if (res.ok) {
        const draft = await res.json();
        setViewingDraft(draft);
      }
    } catch (error) {
      console.error("Error fetching draft:", error);
    }
  };

  const handleSaveDraft = async () => {
    if (!editingDraft) return;

    try {
      const res = await fetch(`/api/admin/product-intelligence/drafts/${editingDraft._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingDraft),
      });

      if (res.ok) {
        setEditingDraft(null);
        fetchDrafts();
      }
    } catch (error) {
      console.error("Error saving draft:", error);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading drafts...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900">Import Review ({drafts.length})</h2>
        <div className="space-x-2">
          <button
            onClick={() => handleBulkAction("calculate_prices")}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Calculate Prices
          </button>
          <button
            onClick={() => handleBulkAction("approve")}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
          >
            Approve Selected
          </button>
          <button
            onClick={() => handleBulkAction("reject")}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            Reject Selected
          </button>
          <button
            onClick={() => handleBulkAction("bulk_delete")}
            className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
          >
            Delete Selected
          </button>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3">
                <input
                  type="checkbox"
                  checked={selectedDrafts.length === drafts.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedDrafts(drafts.map(d => d._id));
                    } else {
                      setSelectedDrafts([]);
                    }
                  }}
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Verification</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {drafts.map((draft) => (
              <tr key={draft._id} className={draft.needsVerification ? "bg-yellow-50" : ""}>
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedDrafts.includes(draft._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedDrafts([...selectedDrafts, draft._id]);
                      } else {
                        setSelectedDrafts(selectedDrafts.filter(id => id !== draft._id));
                      }
                    }}
                  />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    {draft.mainImageRef && (
                      <img
                        src={draft.mainImageRef}
                        alt=""
                        className="h-10 w-10 rounded object-cover mr-3"
                      />
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-900">{draft.normalizedName}</p>
                      <p className="text-sm text-gray-500">{draft.normalizedBrand}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {draft.normalizedCategory}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {draft.suggestedSellingPrice
                    ? `₦${draft.suggestedSellingPrice.toLocaleString()}`
                    : "Price required"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {draft.needsVerification ? (
                    <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                      Required
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                      Ready
                    </span>
                  )}
                  {draft.missingInformation && draft.missingInformation.length > 0 && (
                    <div className="text-xs text-gray-500 mt-1">
                      Missing: {draft.missingInformation.slice(0, 2).join(", ")}
                      {draft.missingInformation.length > 2 && "..."}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    draft.reviewStatus === "pending_review" ? "bg-yellow-100 text-yellow-800" :
                    draft.reviewStatus === "approved" ? "bg-green-100 text-green-800" :
                    draft.reviewStatus === "rejected" ? "bg-red-100 text-red-800" :
                    draft.reviewStatus === "published" ? "bg-blue-100 text-blue-800" :
                    "bg-gray-100 text-gray-800"
                  }`}>
                    {draft.reviewStatus}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                  <button
                    onClick={() => handleViewDraft(draft._id)}
                    className="text-orange-600 hover:text-orange-900"
                  >
                    View
                  </button>
                  <button
                    onClick={() => {
                      setEditingDraft(draft);
                      setViewingDraft(draft);
                    }}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Draft Detail Modal */}
      {viewingDraft && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900">Product Details</h3>
              <button
                onClick={() => {
                  setViewingDraft(null);
                  setEditingDraft(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {editingDraft ? (
              // Edit Mode
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Product Name</label>
                    <input
                      type="text"
                      value={editingDraft.normalizedName || ""}
                      onChange={(e) => setEditingDraft({ ...editingDraft, normalizedName: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Brand</label>
                    <input
                      type="text"
                      value={editingDraft.normalizedBrand || ""}
                      onChange={(e) => setEditingDraft({ ...editingDraft, normalizedBrand: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Model</label>
                    <input
                      type="text"
                      value={editingDraft.normalizedModel || ""}
                      onChange={(e) => setEditingDraft({ ...editingDraft, normalizedModel: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Category</label>
                    <input
                      type="text"
                      value={editingDraft.normalizedCategory || ""}
                      onChange={(e) => setEditingDraft({ ...editingDraft, normalizedCategory: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Supplier Price</label>
                    <input
                      type="number"
                      value={editingDraft.supplierPrice || ""}
                      onChange={(e) => setEditingDraft({ ...editingDraft, supplierPrice: parseFloat(e.target.value) })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Suggested Selling Price</label>
                    <input
                      type="number"
                      value={editingDraft.suggestedSellingPrice || ""}
                      onChange={(e) => setEditingDraft({ ...editingDraft, suggestedSellingPrice: parseFloat(e.target.value) })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Short Description</label>
                  <textarea
                    value={editingDraft.aiGeneratedShortDescription || ""}
                    onChange={(e) => setEditingDraft({ ...editingDraft, aiGeneratedShortDescription: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows="2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Full Description</label>
                  <textarea
                    value={editingDraft.aiGeneratedFullDescription || ""}
                    onChange={(e) => setEditingDraft({ ...editingDraft, aiGeneratedFullDescription: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    rows="5"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Main Image URL</label>
                  <input
                    type="text"
                    value={editingDraft.mainImageRef || ""}
                    onChange={(e) => setEditingDraft({ ...editingDraft, mainImageRef: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setEditingDraft(null)}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveDraft}
                    className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              // View Mode
              <div className="space-y-6">
                <div className="flex space-x-6">
                  {viewingDraft.mainImageRef && (
                    <img
                      src={viewingDraft.mainImageRef}
                      alt={viewingDraft.normalizedName}
                      className="w-48 h-48 object-cover rounded-lg"
                    />
                  )}
                  <div className="flex-1">
                    <h4 className="text-2xl font-bold text-gray-900">{viewingDraft.normalizedName}</h4>
                    <p className="text-lg text-gray-600">{viewingDraft.normalizedBrand} {viewingDraft.normalizedModel}</p>
                    <p className="text-sm text-gray-500 mt-2">{viewingDraft.normalizedCategory}</p>
                    <div className="mt-4 flex space-x-4">
                      <div>
                        <p className="text-sm text-gray-500">Supplier Price</p>
                        <p className="text-lg font-semibold">
                          {viewingDraft.supplierPrice ? `₦${viewingDraft.supplierPrice.toLocaleString()}` : "Not available"}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Selling Price</p>
                        <p className="text-lg font-semibold text-green-600">
                          {viewingDraft.suggestedSellingPrice ? `₦${viewingDraft.suggestedSellingPrice.toLocaleString()}` : "Not calculated"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {viewingDraft.aiGeneratedShortDescription && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Short Description</h5>
                    <p className="text-gray-700">{viewingDraft.aiGeneratedShortDescription}</p>
                  </div>
                )}

                {viewingDraft.aiGeneratedFullDescription && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Full Description</h5>
                    <p className="text-gray-700 whitespace-pre-wrap">{viewingDraft.aiGeneratedFullDescription}</p>
                  </div>
                )}

                {viewingDraft.specifications && Object.keys(viewingDraft.specifications).length > 0 && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Specifications</h5>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(viewingDraft.specifications).map(([key, value]) => (
                        <div key={key} className="bg-gray-50 p-2 rounded">
                          <span className="font-medium text-gray-700">{key}:</span>
                          <span className="text-gray-600 ml-2">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {viewingDraft.warranty && (
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Warranty</h5>
                    <p className="text-gray-700">{viewingDraft.warranty}</p>
                  </div>
                )}

                {viewingDraft.missingInformation && viewingDraft.missingInformation.length > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h5 className="font-medium text-yellow-800 mb-2">Missing Information</h5>
                    <ul className="list-disc list-inside text-yellow-700">
                      {viewingDraft.missingInformation.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {viewingDraft.extractionWarnings && viewingDraft.extractionWarnings.length > 0 && (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <h5 className="font-medium text-orange-800 mb-2">Extraction Warnings</h5>
                    <ul className="list-disc list-inside text-orange-700">
                      {viewingDraft.extractionWarnings.map((warning, idx) => (
                        <li key={idx}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    onClick={() => setEditingDraft(viewingDraft)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setViewingDraft(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// PRICING RULES TAB
// ============================================

function PricingRulesTab() {
  const [rules, setRules] = useState([]);
  const [selectedRules, setSelectedRules] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      const res = await fetch("/api/admin/product-intelligence/pricing-rules");
      if (res.ok) {
        const data = await res.json();
        setRules(data);
      }
    } catch (error) {
      console.error("Error fetching pricing rules:", error);
    }
  };

  const handleSave = async (ruleData) => {
    try {
      const url = editingRule
        ? `/api/admin/product-intelligence/pricing-rules/${editingRule._id}`
        : "/api/admin/product-intelligence/pricing-rules";
      const method = editingRule ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ruleData),
      });

      if (res.ok) {
        setShowModal(false);
        setEditingRule(null);
        fetchRules();
      }
    } catch (error) {
      console.error("Error saving pricing rule:", error);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this pricing rule? This will not affect existing approved product prices.")) return;

    try {
      const res = await fetch(`/api/admin/product-intelligence/pricing-rules/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchRules();
      }
    } catch (error) {
      console.error("Error deleting pricing rule:", error);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedRules.length === 0) {
      alert("Please select at least one pricing rule");
      return;
    }
    if (!confirm(`Are you sure you want to delete ${selectedRules.length} pricing rule(s)? This will not affect existing approved product prices.`)) return;

    try {
      await Promise.all(
        selectedRules.map(id => fetch(`/api/admin/product-intelligence/pricing-rules/${id}`, { method: "DELETE" }))
      );
      fetchRules();
      setSelectedRules([]);
    } catch (error) {
      console.error("Error deleting pricing rules:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900">Pricing Rules</h2>
        <div className="space-x-2">
          {selectedRules.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              Delete Selected ({selectedRules.length})
            </button>
          )}
          <button
            onClick={() => {
              setEditingRule(null);
              setShowModal(true);
            }}
            className="bg-orange-600 text-white px-4 py-2 rounded-md hover:bg-orange-700"
          >
            Add Rule
          </button>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3">
                <input
                  type="checkbox"
                  checked={selectedRules.length === rules.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedRules(rules.map(r => r._id));
                    } else {
                      setSelectedRules([]);
                    }
                  }}
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Markup Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Markup Value</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Min Profit</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rules.map((rule) => (
              <tr key={rule._id}>
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedRules.includes(rule._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedRules([...selectedRules, rule._id]);
                      } else {
                        setSelectedRules(selectedRules.filter(id => id !== rule._id));
                      }
                    }}
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {rule.category}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {rule.markupType}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {rule.markupType === "percentage" ? `${rule.markupValue}%` : `₦${rule.markupValue}`}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {rule.minimumProfitAmount ? `₦${rule.minimumProfitAmount}` : "N/A"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    rule.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                  }`}>
                    {rule.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                  <button
                    onClick={() => {
                      setEditingRule(rule);
                      setShowModal(true);
                    }}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(rule._id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <PricingRuleModal
          rule={editingRule}
          onSave={handleSave}
          onClose={() => {
            setShowModal(false);
            setEditingRule(null);
          }}
        />
      )}
    </div>
  );
}

function PricingRuleModal({ rule, onSave, onClose }) {
  const [formData, setFormData] = useState(
    rule || {
      category: "",
      markupType: "percentage",
      markupValue: 10,
      minimumProfitAmount: 0,
      minimumProfitMargin: 0,
      isActive: true,
    }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {rule ? "Edit Pricing Rule" : "Add Pricing Rule"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Category</label>
            <input
              type="text"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Markup Type</label>
            <select
              value={formData.markupType}
              onChange={(e) => setFormData({ ...formData, markupType: e.target.value })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
            >
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed Amount</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Markup Value</label>
            <input
              type="number"
              value={formData.markupValue}
              onChange={(e) => setFormData({ ...formData, markupValue: parseFloat(e.target.value) })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Minimum Profit Amount</label>
            <input
              type="number"
              value={formData.minimumProfitAmount}
              onChange={(e) => setFormData({ ...formData, minimumProfitAmount: parseFloat(e.target.value) })}
              className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
            />
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="mr-2"
            />
            <label className="text-sm font-medium text-gray-700">Active</label>
          </div>
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================
// COMPARE & UPDATE TAB
// ============================================

function CompareAndUpdateTab() {
  const [drafts, setDrafts] = useState([]);
  const [selectedDrafts, setSelectedDrafts] = useState([]);
  const [selectedDraft, setSelectedDraft] = useState(null);
  const [showComparison, setShowComparison] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDrafts();
  }, []);

  const fetchDrafts = async () => {
    try {
      const res = await fetch("/api/admin/product-intelligence/drafts?filters=" + encodeURIComponent(JSON.stringify({ reviewStatus: "approved" })));
      if (res.ok) {
        const data = await res.json();
        setDrafts(data.drafts.filter(d => d.existingProductId)); // Only show drafts with existing product matches
      }
    } catch (error) {
      console.error("Error fetching drafts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewComparison = async (draft) => {
    setSelectedDraft(draft);
    setShowComparison(true);
  };

  const handleFieldUpdate = async (draftId, field, value) => {
    try {
      const res = await fetch(`/api/admin/product-intelligence/drafts/${draftId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (res.ok) {
        fetchDrafts();
      }
    } catch (error) {
      console.error("Error updating draft:", error);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading drafts...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900">Compare & Update Existing Products</h2>
        <p className="text-sm text-gray-500">
          {drafts.length} drafts with potential updates
        </p>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Draft Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Existing Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {drafts.map((draft) => (
              <tr key={draft._id}>
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    {draft.mainImageRef && (
                      <img
                        src={draft.mainImageRef}
                        alt=""
                        className="h-10 w-10 rounded object-cover mr-3"
                      />
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-900">{draft.normalizedName}</p>
                      <p className="text-sm text-gray-500">{draft.normalizedBrand}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  ID: {draft.existingProductId}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {draft.normalizedCategory}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    draft.priceDiscrepancy?.hasDiscrepancy ? "bg-yellow-100 text-yellow-800" :
                    "bg-blue-100 text-blue-800"
                  }`}>
                    {draft.priceDiscrepancy?.hasDiscrepancy ? "Price Difference" : "Ready"}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => handleViewComparison(draft)}
                    className="text-orange-600 hover:text-orange-900"
                  >
                    Compare
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showComparison && selectedDraft && (
        <ComparisonModal
          draft={selectedDraft}
          onClose={() => {
            setShowComparison(false);
            setSelectedDraft(null);
          }}
          onUpdate={handleFieldUpdate}
        />
      )}
    </div>
  );
}

function ComparisonModal({ draft, onClose, onUpdate }) {
  const [existingProduct, setExistingProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExistingProduct();
  }, [draft]);

  const fetchExistingProduct = async () => {
    if (!draft.existingProductId) return;
    
    try {
      const res = await fetch(`/api/products?id=${draft.existingProductId}`);
      if (res.ok) {
        const data = await res.json();
        setExistingProduct(data);
      }
    } catch (error) {
      console.error("Error fetching existing product:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6">Loading...</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Compare Products</h3>
        
        <div className="grid grid-cols-2 gap-6">
          {/* Draft Product */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900 border-b pb-2">Imported Draft</h4>
            <div className="space-y-2 text-sm">
              <p><strong>Name:</strong> {draft.normalizedName}</p>
              <p><strong>Brand:</strong> {draft.normalizedBrand}</p>
              <p><strong>Category:</strong> {draft.normalizedCategory}</p>
              <p><strong>Supplier Price:</strong> ₦{draft.supplierPrice?.toLocaleString()}</p>
              <p><strong>Suggested Price:</strong> ₦{draft.suggestedSellingPrice?.toLocaleString()}</p>
              <p><strong>Availability:</strong> {draft.availability}</p>
            </div>
          </div>

          {/* Existing Product */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900 border-b pb-2">Existing Product</h4>
            {existingProduct ? (
              <div className="space-y-2 text-sm">
                <p><strong>Name:</strong> {existingProduct.name}</p>
                <p><strong>Brand:</strong> {existingProduct.brand}</p>
                <p><strong>Category:</strong> {existingProduct.category}</p>
                <p><strong>Current Price:</strong> ₦{existingProduct.price?.toLocaleString()}</p>
                <p><strong>Stock:</strong> {existingProduct.stock}</p>
                <p><strong>Published:</strong> {existingProduct.isPublished ? "Yes" : "No"}</p>
              </div>
            ) : (
              <p className="text-gray-500">Product not found</p>
            )}
          </div>
        </div>

        {draft.priceDiscrepancy?.hasDiscrepancy && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800 font-medium">
              ⚠️ Price Discrepancy: {draft.priceDiscrepancy.warning}
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Close
          </button>
          <button
            onClick={() => {
              onUpdate(draft._id, "reviewStatus", "published");
              onClose();
            }}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            Update Existing Product
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// IMPORT HISTORY TAB
// ============================================

function ImportHistoryTab() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobs, setSelectedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await fetch("/api/admin/product-intelligence/import");
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs);
      }
    } catch (error) {
      console.error("Error fetching import jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedJobs.length === 0) {
      alert("Please select at least one import job");
      return;
    }
    if (!confirm(`Are you sure you want to delete ${selectedJobs.length} import job(s)? This will not delete the products or drafts created by these imports.`)) return;

    try {
      const res = await fetch("/api/admin/product-intelligence/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_delete",
          jobIds: selectedJobs,
        }),
      });

      if (res.ok) {
        fetchJobs();
        setSelectedJobs([]);
      }
    } catch (error) {
      console.error("Error deleting import jobs:", error);
    }
  };

  const handleDelete = async (jobId) => {
    if (!confirm("Are you sure you want to delete this import job? This will not delete the products or drafts created by this import.")) return;

    try {
      const res = await fetch(`/api/admin/product-intelligence/import?id=${jobId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchJobs();
      }
    } catch (error) {
      console.error("Error deleting import job:", error);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading import history...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900">Import History</h2>
        {selectedJobs.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            Delete Selected ({selectedJobs.length})
          </button>
        )}
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3">
                <input
                  type="checkbox"
                  checked={selectedJobs.length === jobs.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedJobs(jobs.map(j => j._id));
                    } else {
                      setSelectedJobs([]);
                    }
                  }}
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Discovered</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Drafts</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Needs Verification</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {jobs.map((job) => (
              <tr key={job._id}>
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedJobs.includes(job._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedJobs([...selectedJobs, job._id]);
                      } else {
                        setSelectedJobs(selectedJobs.filter(id => id !== job._id));
                      }
                    }}
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {job.importMethod.replace("_", " ")}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 max-w-xs truncate">
                  {job.sourceReference}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {job.category || "-"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {job.discoveredCount}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {job.draftCount}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {job.needsVerificationCount || 0}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    job.status === "completed" ? "bg-green-100 text-green-800" :
                    job.status === "failed" ? "bg-red-100 text-red-800" :
                    job.status === "in_progress" ? "bg-blue-100 text-blue-800" :
                    "bg-gray-100 text-gray-800"
                  }`}>
                    {job.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(job.createdAt).toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => handleDelete(job._id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
