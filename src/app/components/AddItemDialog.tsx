import { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { InventoryItem } from '../types';
import { inventoryApi } from '../modules/utils/inventoryApi';
import { inventoryCategoryApi, InventoryCategory } from '../modules/utils/inventoryCategoryApi';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

interface AddItemDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Omit<InventoryItem, 'id'> & { id?: string }) => void;
  editItem?: InventoryItem | null;
}

const UNITS = ['kg', 'g', 'L', 'ml', 'pieces', 'packs', 'bottles', 'cans'];

export function AddItemDialog({
  isOpen,
  onClose,
  onSave,
  editItem,
}: AddItemDialogProps) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<InventoryCategory[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [isLoadingCode, setIsLoadingCode] = useState(false);
  const [formData, setFormData] = useState({
    product_code: '',
    name: '',
    category: 'Vegetables',
    quantity_available: '',
    prepared_stock: '',
    unit: 'kg',
    price: '',
    minimum_stock: '',
  });

  // Fetch categories from DB
  useEffect(() => {
    if (isOpen) {
      inventoryCategoryApi.getAll().then(res => {
        const data = (res.data as any)?.data || res.data;
        if (Array.isArray(data)) setCategories(data);
      }).catch(() => {});
    }
  }, [isOpen]);

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      const res = await inventoryCategoryApi.create(newCategoryName.trim());
      if (res.success) {
        const newCat = (res.data as any)?.data || res.data;
        if (newCat) setCategories(prev => [...prev, newCat].sort((a, b) => a.name.localeCompare(b.name)));
        setFormData(prev => ({ ...prev, category: newCategoryName.trim() }));
        setNewCategoryName('');
        setShowAddCategory(false);
        toast.success(`Category "${newCategoryName.trim()}" added`);
      } else {
        toast.error((res as any).error || 'Failed to add category');
      }
    } catch {
      toast.error('Error adding category');
    }
  };

  const getFallbackCode = () => {
    let storedUser: any = null;
    if (typeof window !== 'undefined') {
      try {
        storedUser = JSON.parse(localStorage.getItem('user') || 'null');
      } catch { /* ignore malformed stored user */ }
    }
    const tenantName = (user as any)?.tenant_name || storedUser?.tenant_name || user?.name || user?.username || 'tenant';
    const prefixBase = String(tenantName)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, 3) || 'TEN';

    return `${prefixBase}001`;
  };

  useEffect(() => {
    if (!isOpen) return;

    if (editItem) {
      setIsLoadingCode(false);
      setFormData({
        product_code: editItem?.product_code || '',
        name: editItem?.name || '',
        category: editItem?.category || 'Vegetables',
        quantity_available: editItem?.quantity_available?.toString() || '',
        prepared_stock: editItem?.prepared_stock?.toString() || '0',
        unit: editItem?.unit || 'kg',
        price: editItem?.price?.toString() || '',
        minimum_stock: editItem?.minimum_stock?.toString() || '',
      });
      return;
    }

    setIsLoadingCode(true);
    setFormData(prev => ({
      ...prev,
      product_code: '',
      name: '',
      category: 'Vegetables',
      quantity_available: '',
      prepared_stock: '',
      unit: 'kg',
      price: '',
      minimum_stock: '',
    }));

    inventoryApi.getNextCode().then(response => {
      const payload = response.data as any;
      const nextCode = payload?.next_code || payload?.data?.next_code || '';
      setFormData(prev => ({
        ...prev,
        product_code: nextCode || getFallbackCode(),
      }));
    }).catch(() => {
      setFormData(prev => ({
        ...prev,
        product_code: getFallbackCode(),
      }));
    }).finally(() => {
      setIsLoadingCode(false);
    });
  }, [editItem, isOpen, user?.username, user?.name, (user as any)?.tenant_name]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...(editItem && { id: editItem.id }),
      product_code: formData.product_code,
      name: formData.name,
      category: formData.category,
      quantity_available: parseFloat(formData.quantity_available),
      prepared_stock: parseFloat(formData.prepared_stock) || 0,
      unit: formData.unit,
      price: parseFloat(formData.price),
      minimum_stock: parseFloat(formData.minimum_stock),
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold">
            {editItem ? 'Edit Item' : 'Add New Item'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Code *
              </label>
              <input
                type="text"
                required
                readOnly={!editItem}
                value={formData.product_code || getFallbackCode()}
                onChange={(e) =>
                  setFormData({ ...formData, product_code: e.target.value })
                }
                className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!editItem ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                placeholder={isLoadingCode ? 'Generating code...' : (formData.product_code || getFallbackCode())}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Item Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Tomatoes"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category *
              </label>
              <div className="flex gap-2">
                <select
                  required
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowAddCategory(!showAddCategory)}
                  className="px-2.5 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-300 rounded-md transition-colors"
                  title="Add new category"
                >
                  <Plus className="w-4 h-4 text-blue-600" />
                </button>
              </div>
              {showAddCategory && (
                <div className="flex gap-2 mt-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCategory())}
                    placeholder="New category name"
                    className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    className="px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowAddCategory(false); setNewCategoryName(''); }}
                    className="px-3 py-1.5 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.1"
                  value={formData.quantity_available}
                  onChange={(e) =>
                    setFormData({ ...formData, quantity_available: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prepared Stock
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={formData.prepared_stock}
                  onChange={(e) =>
                    setFormData({ ...formData, prepared_stock: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit *
                </label>
                <select
                  required
                  value={formData.unit}
                  onChange={(e) =>
                    setFormData({ ...formData, unit: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price per Unit (₹)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Minimum Stock Level *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.1"
                value={formData.minimum_stock}
                onChange={(e) =>
                  setFormData({ ...formData, minimum_stock: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
              />
              <p className="mt-1 text-xs text-gray-500">
                Alert when stock falls below this level
              </p>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-5 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-all duration-300 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-300 shadow-lg hover:shadow-blue-500/50 font-medium"
            >
              {editItem ? 'Update' : 'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}