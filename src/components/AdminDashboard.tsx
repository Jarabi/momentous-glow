import { useState } from 'react';
import { Plus, LogOut, Trash2, Save, Package, CheckCircle, AlertCircle } from 'lucide-react';
import { colors, serif, formatKes } from './theme';
import { useStore } from './store';
import AdminLogin from './AdminLogin';

export default function AdminDashboard() {
  const {
    adminToken,
    adminUser,
    logoutAdmin,
    products,
    loading,
    updateAdminProduct,
    deleteAdminProduct,
    navigate,
  } = useStore();

  const [edits, setEdits] = useState<Record<number, { price: string; stock: string }>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!adminToken) {
    return <AdminLogin />;
  }

  const inStockCount = products.filter((p) => p.stock_quantity > 0).length;
  const oosCount = products.length - inStockCount;

  const getDraft = (id: number, currentPrice: number, currentStock: number) =>
    edits[id] ?? { price: String(currentPrice), stock: String(currentStock) };

  const handleSaveRow = async (id: number, currentPrice: number, currentStock: number) => {
    const draft = getDraft(id, currentPrice, currentStock);
    setBusyId(id);
    setFeedback(null);
    try {
      await updateAdminProduct(id, {
        price: Number(draft.price),
        stock_quantity: Number(draft.stock),
      });
      setFeedback('Product updated.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Delete "${name}" from the catalog?`)) return;
    setBusyId(id);
    setFeedback(null);
    try {
      await deleteAdminProduct(id);
      setFeedback(`Deleted ${name}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: colors.ivory, color: colors.softBlack }}>
      {/* Top Bar */}
      <header className="px-6 py-4 border-b flex flex-wrap items-center justify-between gap-4" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
        <div>
          <p className="text-xs uppercase tracking-[0.3em]" style={{ color: colors.roseGold }}>Momentous Glow Admin</p>
          <h1 className="text-xl font-light" style={{ fontFamily: serif }}>
            Catalog Dashboard {adminUser ? `· ${adminUser.name}` : ''}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded border text-xs uppercase tracking-wider"
            style={{ borderColor: colors.beige, color: colors.charcoal }}
          >
            View Store
          </button>
          <button
            onClick={() => navigate('/admin/upload')}
            className="px-4 py-2 rounded text-xs uppercase tracking-wider font-medium flex items-center gap-1.5"
            style={{ backgroundColor: colors.roseGold, color: colors.white }}
          >
            <Plus size={14} /> Upload Products
          </button>
          <button
            onClick={logoutAdmin}
            className="px-3 py-2 rounded border text-xs flex items-center gap-1"
            style={{ borderColor: colors.beige, color: colors.charcoal }}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="rounded-xl border p-5" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
            <p className="text-xs uppercase tracking-wider flex items-center gap-1.5" style={{ color: colors.roseGold }}>
              <Package size={14} /> Total Products
            </p>
            <p className="text-3xl font-light mt-2" style={{ fontFamily: serif }}>{products.length}</p>
          </div>
          <div className="rounded-xl border p-5" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
            <p className="text-xs uppercase tracking-wider flex items-center gap-1.5" style={{ color: '#4A7C59' }}>
              <CheckCircle size={14} /> In Stock
            </p>
            <p className="text-3xl font-light mt-2" style={{ fontFamily: serif }}>{inStockCount}</p>
          </div>
          <div className="rounded-xl border p-5" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
            <p className="text-xs uppercase tracking-wider flex items-center gap-1.5" style={{ color: '#A85B5B' }}>
              <AlertCircle size={14} /> Out of Stock
            </p>
            <p className="text-3xl font-light mt-2" style={{ fontFamily: serif }}>{oosCount}</p>
          </div>
        </div>

        {feedback && (
          <div className="mb-4 px-4 py-3 rounded-lg text-xs font-medium" style={{ backgroundColor: colors.beigeLight, color: colors.charcoal }}>
            {feedback}
          </div>
        )}

        {/* Product Table */}
        <div className="rounded-xl border overflow-x-auto" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wider" style={{ backgroundColor: colors.beigeLight, borderColor: colors.beige, color: colors.roseGold }}>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price (KSh)</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs" style={{ color: colors.charcoal }}>
                    Loading products...
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const draft = getDraft(p.id, p.price, p.stock_quantity);
                  return (
                    <tr key={p.id} className="border-b last:border-b-0" style={{ borderColor: colors.beige }}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image || p.image_url}
                            alt={p.name}
                            className="w-10 h-10 rounded object-cover flex-shrink-0"
                            style={{ backgroundColor: colors.beigeLight }}
                          />
                          <div>
                            <p className="font-medium" style={{ color: colors.softBlack }}>{p.name}</p>
                            <p className="text-xs" style={{ color: colors.charcoal }}>{formatKes(p.price)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono" style={{ color: colors.charcoal }}>{p.sku}</td>
                      <td className="py-3 px-4 text-xs" style={{ color: colors.charcoal }}>{p.category}</td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="1"
                          value={draft.price}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, price: e.target.value },
                            }))
                          }
                          className="w-24 border rounded px-2 py-1 text-xs"
                          style={{ borderColor: colors.beige }}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="0"
                          value={draft.stock}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, stock: e.target.value },
                            }))
                          }
                          className="w-20 border rounded px-2 py-1 text-xs"
                          style={{ borderColor: colors.beige }}
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            disabled={busyId === p.id}
                            onClick={() => handleSaveRow(p.id, p.price, p.stock_quantity)}
                            title="Save changes"
                            className="px-2.5 py-1.5 rounded text-xs flex items-center gap-1"
                            style={{ backgroundColor: colors.softBlack, color: colors.ivory }}
                          >
                            <Save size={12} /> Save
                          </button>
                          <button
                            disabled={busyId === p.id}
                            onClick={() => handleDelete(p.id, p.name)}
                            title="Delete product"
                            className="p-1.5 rounded border"
                            style={{ borderColor: colors.beige, color: '#A85B5B' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}