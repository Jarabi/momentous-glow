import { useState } from 'react';
import { ArrowLeft, Upload, Download, CheckCircle, AlertCircle } from 'lucide-react';
import { colors, serif, formatKes } from './theme';
import { useStore, type ProductPayload } from './store';
import AdminLogin from './AdminLogin';

const CATEGORY_OPTIONS = [
  'Serums & Ampoules',
  'Cleansers',
  'Toners',
  'Moisturizers',
  'Sunscreens',
  'Masks',
  'Eye Care',
];

const CONCERN_OPTIONS = ['Hydration', 'Hyperpigmentation', 'Acne Care', 'Anti-Aging', 'Sensitivity'];

// RFC-4180 compliant CSV line parser (handles quoted commas in descriptions/ingredients)
function parseCsvText(text: string): ProductPayload[] {
  const rows: string[][] = [];
  let current = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"' && inQuotes && next === '"') {
      current += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if ((ch === '\n' || (ch === '\r' && next === '\n')) && !inQuotes) {
      if (ch === '\r') i++;
      row.push(current.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }
  if (current !== '' || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.toLowerCase());
  const idx = (key: string) => headers.indexOf(key);

  return rows.slice(1).map((cols) => ({
    sku: cols[idx('sku')] || '',
    name: cols[idx('name')] || '',
    brand: cols[idx('brand')] || 'Momentous Glow K-Beauty',
    category: cols[idx('category')] || '',
    skin_concerns: (cols[idx('skin_concerns')] || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean),
    price: Number(cols[idx('price')] || 0),
    stock_quantity: Number(cols[idx('stock_quantity')] || 0),
    image_url: cols[idx('image_url')] || '/images/products/placeholder.jpg',
    description: cols[idx('description')] || '',
    ingredients: cols[idx('ingredients')] || '',
  }));
}

export default function AdminUpload() {
  const { adminToken, saveAdminProduct, bulkUploadProducts, navigate } = useStore();
  const [mode, setMode] = useState<'single' | 'bulk'>('single');

  // Single form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Momentous Glow K-Beauty');
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [concerns, setConcerns] = useState<string[]>(['Hydration']);
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [ingredients, setIngredients] = useState('');

  // Bulk state
  const [parsedRows, setParsedRows] = useState<ProductPayload[]>([]);
  const [fileName, setFileName] = useState('');

  // Shared status
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!adminToken) {
    return <AdminLogin />;
  }

  const toggleConcern = (c: string) => {
    setConcerns((prev) => (prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]));
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const msg = await saveAdminProduct({
        sku,
        name,
        brand,
        category,
        skin_concerns: concerns,
        price: Number(price),
        stock_quantity: Number(stock),
        image_url: imageUrl.trim() || '/images/products/mg-default.png',
        description,
        ingredients,
      });
      setSuccessMsg(msg);
      setSku('');
      setName('');
      setPrice('');
      setStock('10');
      setDescription('');
      setIngredients('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleCsv = [
      'sku,name,brand,category,skin_concerns,price,stock_quantity,image_url,description,ingredients',
      'MG-SRM-02,"Heartleaf Soothing Ampoule","Momentous Glow K-Beauty","Serums & Ampoules","Acne Care|Hydration",2950,25,/images/products/heartleaf-ampoule.jpg,"Calming daily ampoule formulated with 80% Heartleaf extract.","Houttuynia Cordata Extract, Water, Butylene Glycol, Glycerin, Panthenol"',
    ].join('\n');

    const blob = new Blob([sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'momentous-glow-products-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        const items = file.name.endsWith('.json') ? JSON.parse(text) : parseCsvText(text);
        if (!Array.isArray(items) || items.length === 0) {
          setErrorMsg('No valid product rows found in file.');
          setParsedRows([]);
          return;
        }
        setParsedRows(items);
      } catch {
        setErrorMsg('Could not parse file. Please use the CSV template.');
        setParsedRows([]);
      }
    };
    reader.readAsText(file);
  };

  const handleBulkSubmit = async () => {
    if (parsedRows.length === 0) return;
    setSuccessMsg(null);
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const msg = await bulkUploadProducts(parsedRows);
      setSuccessMsg(msg);
      setParsedRows([]);
      setFileName('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bulk upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: colors.ivory, color: colors.softBlack }}>
      <header className="px-6 py-4 border-b flex items-center justify-between" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
        <button
          onClick={() => navigate('/admin')}
          className="flex items-center gap-1.5 text-xs uppercase tracking-wider hover:opacity-75"
          style={{ color: colors.roseGold }}
        >
          <ArrowLeft size={14} /> Back to Dashboard
        </button>
        <h1 className="text-lg font-light" style={{ fontFamily: serif }}>Upload Products</h1>
        <div className="w-24" />
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Mode Switcher */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => { setMode('single'); setSuccessMsg(null); setErrorMsg(null); }}
            className="px-5 py-2.5 rounded-full text-xs uppercase tracking-widest font-medium"
            style={
              mode === 'single'
                ? { backgroundColor: colors.softBlack, color: colors.ivory }
                : { backgroundColor: colors.white, color: colors.charcoal, border: `1px solid ${colors.beige}` }
            }
          >
            Single Product
          </button>
          <button
            onClick={() => { setMode('bulk'); setSuccessMsg(null); setErrorMsg(null); }}
            className="px-5 py-2.5 rounded-full text-xs uppercase tracking-widest font-medium"
            style={
              mode === 'bulk'
                ? { backgroundColor: colors.softBlack, color: colors.ivory }
                : { backgroundColor: colors.white, color: colors.charcoal, border: `1px solid ${colors.beige}` }
            }
          >
            Bulk CSV Upload
          </button>
        </div>

        {successMsg && (
          <div className="mb-6 p-4 rounded-lg flex items-center gap-2 text-sm" style={{ backgroundColor: '#F0F7F2', color: '#4A7C59' }}>
            <CheckCircle size={16} /> {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 rounded-lg flex items-center gap-2 text-sm" style={{ backgroundColor: '#FDF2F2', color: '#A85B5B' }}>
            <AlertCircle size={16} /> {errorMsg}
          </div>
        )}

        {mode === 'single' ? (
          <form onSubmit={handleSingleSubmit} className="rounded-xl border p-6 space-y-5" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Product Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Heartleaf Soothing Ampoule"
                  className="w-full border rounded px-3 py-2 text-sm"
                  style={{ borderColor: colors.beige }}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>SKU * (Existing SKU updates product)</label>
                <input
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. MG-SRM-02"
                  className="w-full border rounded px-3 py-2 text-sm"
                  style={{ borderColor: colors.beige }}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Brand</label>
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                  style={{ borderColor: colors.beige }}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                  style={{ borderColor: colors.beige, backgroundColor: colors.white }}
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Price (KSh) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="2800"
                  className="w-full border rounded px-3 py-2 text-sm"
                  style={{ borderColor: colors.beige }}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Stock Quantity *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                  style={{ borderColor: colors.beige }}
                />
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider block mb-2" style={{ color: colors.roseGold }}>Skin Concerns</label>
              <div className="flex flex-wrap gap-2">
                {CONCERN_OPTIONS.map((c) => {
                  const selected = concerns.includes(c);
                  return (
                    <button
                      type="button"
                      key={c}
                      onClick={() => toggleConcern(c)}
                      className="px-3 py-1.5 rounded-full text-xs border"
                      style={
                        selected
                          ? { backgroundColor: colors.roseGold, borderColor: colors.roseGold, color: colors.white }
                          : { backgroundColor: colors.beigeLight, borderColor: colors.beige, color: colors.charcoal }
                      }
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Image Path or URL</label>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/products/heartleaf-ampoule.jpg or https://..."
                className="w-full border rounded px-3 py-2 text-sm"
                style={{ borderColor: colors.beige }}
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Description *</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm"
                style={{ borderColor: colors.beige }}
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider block mb-1" style={{ color: colors.roseGold }}>Full Ingredients *</label>
              <textarea
                required
                rows={3}
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                placeholder="Water, Niacinamide, Glycerin..."
                className="w-full border rounded px-3 py-2 text-sm"
                style={{ borderColor: colors.beige }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3 rounded text-xs uppercase tracking-widest font-medium hover:opacity-90"
              style={{ backgroundColor: colors.softBlack, color: colors.ivory }}
            >
              {submitting ? 'Saving Product...' : 'Save Product'}
            </button>
          </form>
        ) : (
          <div className="rounded-xl border p-6 space-y-6" style={{ backgroundColor: colors.white, borderColor: colors.beige }}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-medium">Upload CSV Spreadsheet</h2>
                <p className="text-xs mt-1" style={{ color: colors.charcoal }}>
                  Separate multiple skin concerns with a pipe <code className="px-1 rounded" style={{ backgroundColor: colors.beigeLight }}>|</code> (e.g. <code className="px-1 rounded" style={{ backgroundColor: colors.beigeLight }}>Hydration|Anti-Aging</code>).
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-4 py-2 rounded border text-xs uppercase tracking-wider flex items-center gap-1.5"
                style={{ borderColor: colors.roseGold, color: colors.roseGold }}
              >
                <Download size={14} /> Download Sample CSV
              </button>
            </div>

            <label
              className="border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer text-center"
              style={{ borderColor: colors.beige, backgroundColor: colors.beigeLight }}
            >
              <Upload size={24} style={{ color: colors.roseGold }} className="mb-2" />
              <span className="text-sm font-medium">{fileName || 'Choose a .csv file to preview'}</span>
              <span className="text-xs mt-1" style={{ color: colors.charcoal }}>Up to 250 products per batch</span>
              <input type="file" accept=".csv,.json" onChange={handleFileChange} className="hidden" />
            </label>

            {parsedRows.length > 0 && (
              <div className="space-y-4">
                <p className="text-xs font-medium uppercase tracking-wider" style={{ color: colors.roseGold }}>
                  Preview ({parsedRows.length} product{parsedRows.length !== 1 ? 's' : ''})
                </p>
                <div className="border rounded-lg overflow-x-auto" style={{ borderColor: colors.beige }}>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b" style={{ backgroundColor: colors.beigeLight, borderColor: colors.beige }}>
                        <th className="py-2 px-3">SKU</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">Category</th>
                        <th className="py-2 px-3">Price</th>
                        <th className="py-2 px-3">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedRows.map((r, i) => (
                        <tr key={`${r.sku}-${i}`} className="border-b last:border-b-0" style={{ borderColor: colors.beige }}>
                          <td className="py-2 px-3 font-mono">{r.sku}</td>
                          <td className="py-2 px-3">{r.name}</td>
                          <td className="py-2 px-3">{r.category}</td>
                          <td className="py-2 px-3">{formatKes(r.price)}</td>
                          <td className="py-2 px-3">{r.stock_quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBulkSubmit}
                  className="px-8 py-3 rounded text-xs uppercase tracking-widest font-medium hover:opacity-90"
                  style={{ backgroundColor: colors.softBlack, color: colors.ivory }}
                >
                  {submitting ? 'Uploading...' : `Import ${parsedRows.length} Product(s)`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}