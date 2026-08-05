import { useState, useEffect } from 'react';
import { CommonHeader } from '../../components/CommonHeader';
import { managerTodoApi, ManagerTodoItem, ConsolidatedTodoItem } from '../utils/managerTodoApi';
import { MoveStockDialog } from '../../components/MoveStockDialog';
import { ClipboardCheck, Calendar, ArrowRightLeft, Package, CheckCircle2, Trash2, RotateCcw, Eye, List, Pencil, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { toDateInputValue } from '../../utils/date';

export default function ManagerTodo() {
  const [date, setDate] = useState(toDateInputValue());
  const [items, setItems] = useState<ManagerTodoItem[]>([]);
  const [consolidated, setConsolidated] = useState<ConsolidatedTodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'consolidated' | 'dishwise'>('consolidated');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed' | 'moved'>('all');
  const [movingId, setMovingId] = useState<number | null>(null);
  const [bulkMoving, setBulkMoving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [editingReducedId, setEditingReducedId] = useState<number | null>(null);
  const [editReducedValue, setEditReducedValue] = useState('');
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState<ManagerTodoItem | null>(null);
  const [confirmMoveOpen, setConfirmMoveOpen] = useState(false);
  const [confirmBulkMoveOpen, setConfirmBulkMoveOpen] = useState(false);
  const [confirmBulkFromInvOpen, setConfirmBulkFromInvOpen] = useState(false);
  const [bulkFromMoving, setBulkFromMoving] = useState(false);
  const [pendingMoveItem, setPendingMoveItem] = useState<ManagerTodoItem | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [itemsRes, consolidatedRes] = await Promise.all([
        managerTodoApi.getByDate(date),
        managerTodoApi.getConsolidatedByDate(date),
      ]);
      const itemsData = (itemsRes.data as any)?.data || itemsRes.data;
      const consData = (consolidatedRes.data as any)?.data || consolidatedRes.data;
      setItems(Array.isArray(itemsData) ? itemsData : []);
      setConsolidated(Array.isArray(consData) ? consData : []);
      setSelectedIds(new Set());
    } catch {
      toast.error('Failed to load data');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [date]);

  const handleMoveToInventory = async (item: ManagerTodoItem) => {
    setPendingMoveItem(item);
    setConfirmMoveOpen(true);
  };

  const handleConfirmMove = () => {
    if (!pendingMoveItem) return;
    setConfirmMoveOpen(false);
    setMoveTarget(pendingMoveItem);
    setMoveDialogOpen(true);
    setPendingMoveItem(null);
  };

  // For consolidated view - find the first matching active item to move
  const handleConsolidatedMove = (item: ConsolidatedTodoItem) => {
    const matchingItem = activeItems.find(i => i.ingredient_name === item.ingredient_name && parseFloat(String(i.remaining_quantity)) > 0);
    if (matchingItem) {
      handleMoveToInventory(matchingItem);
    }
  };

  const confirmMoveToInventory = async (toAvailable: number, toPrepared: number, selectedUnit: string) => {
    if (!moveTarget) return;
    setMovingId(moveTarget.id);
    try {
      const res = await managerTodoApi.moveToInventory(moveTarget.id, toAvailable, toPrepared, selectedUnit);
      if (res.success) {
        toast.success((res.data as any)?.message || 'Moved to inventory');
        fetchData();
      } else {
        toast.error((res as any).error || 'Failed to move');
      }
    } catch {
      toast.error('Error moving to inventory');
    }
    setMovingId(null);
    setMoveDialogOpen(false);
    setMoveTarget(null);
  };

  const handleBulkMove = async () => {
    setConfirmBulkMoveOpen(true);
  };

  const handleBulkMoveFromInventory = () => {
    setConfirmBulkFromInvOpen(true);
  };

  const confirmBulkMoveFromInventory = async () => {
    setConfirmBulkFromInvOpen(false);
    setBulkFromMoving(true);
    try {
      const ids = selectedIds.size > 0 ? Array.from(selectedIds) : undefined;
      const res = await managerTodoApi.bulkMoveFromInventory(date, ids);
      if (res.success) {
        toast.success((res.data as any)?.message || 'Deducted from inventory');
        fetchData();
      } else {
        toast.error((res as any).error || 'Failed to deduct');
      }
    } catch {
      toast.error('Error deducting from inventory');
    }
    setBulkFromMoving(false);
  };

  const confirmBulkMove = async () => {
    setConfirmBulkMoveOpen(false);
    if (selectedIds.size > 0) {
      setBulkMoving(true);
      try {
        const res = await managerTodoApi.bulkMoveSelectedToInventory(Array.from(selectedIds));
        if (res.success) {
          toast.success((res.data as any)?.message || `${selectedIds.size} item(s) moved`);
          fetchData();
        } else {
          toast.error('Failed to move items');
        }
      } catch {
        toast.error('Error moving items');
      }
      setBulkMoving(false);
    } else {
      setBulkMoving(true);
      try {
        const res = await managerTodoApi.bulkMoveToInventory(date);
        if (res.success) {
          toast.success((res.data as any)?.message || 'All items moved');
          fetchData();
        } else {
          toast.error('Failed to move items');
        }
      } catch {
        toast.error('Error moving items');
      }
      setBulkMoving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await managerTodoApi.delete(id);
      toast.success('Item removed');
      fetchData();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleUpdateReduced = async (id: number) => {
    const newReduced = parseFloat(editReducedValue);
    if (isNaN(newReduced) || newReduced < 0) {
      toast.error('Please enter a valid number');
      return;
    }
    try {
      const res = await managerTodoApi.updateReducedFromInventory(id, newReduced);
      if (res.success) {
        toast.success((res.data as any)?.message || 'Inventory reduction updated');
        setEditingReducedId(null);
        setEditReducedValue('');
        fetchData();
      } else {
        toast.error((res as any).error || 'Failed to update');
      }
    } catch {
      toast.error('Error updating');
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const movableIds = activeItems.filter(i => parseFloat(String(i.remaining_quantity)) > 0).map(i => i.id);
    const allSelected = movableIds.length > 0 && movableIds.every(id => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(movableIds));
    }
  };

  const allDisplayItems = items.filter(i => i.status === 'active' || i.status === 'moved' || i.status === 'completed');
  const activeItems = statusFilter === 'all' ? allDisplayItems : allDisplayItems.filter(i => i.status === statusFilter);
  const hasRemaining = allDisplayItems.some(i => i.status === 'active' && parseFloat(String(i.remaining_quantity)) > 0);

  // Filter consolidated based on statusFilter
  const filteredConsolidated = statusFilter === 'all' ? consolidated : consolidated.filter(cItem => {
    return items.some(i => i.ingredient_name === cItem.ingredient_name && i.status === statusFilter);
  });

  // Group by dish for dish-wise view
  const dishGroups = activeItems.reduce((acc, item) => {
    const dish = item.dish_name || 'Unassigned';
    if (!acc[dish]) acc[dish] = [];
    acc[dish].push(item);
    return acc;
  }, {} as Record<string, ManagerTodoItem[]>);

  const getProgressColor = (used: number, total: number) => {
    const pct = total > 0 ? (used / total) * 100 : 0;
    if (pct >= 100) return 'bg-green-500';
    if (pct >= 50) return 'bg-amber-500';
    return 'bg-blue-500';
  };

  const Checkbox = ({ checked, onClick }: { checked: boolean; onClick: () => void }) => (
    <div onClick={onClick} className="cursor-pointer flex items-center justify-center">
      <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${checked ? 'border-teal-500 bg-teal-500' : 'border-gray-300 bg-white hover:border-teal-400'}`}>
        {checked && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader showStats={false} />
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg">
              <ClipboardCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Manager ToDo</h1>
              <p className="text-sm text-gray-500">Daily ingredient prep tracking & management</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {hasRemaining && (
              <button
                onClick={handleBulkMove}
                disabled={bulkMoving}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 text-white font-bold rounded-xl shadow-md text-sm transition-all"
              >
                {bulkMoving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <ArrowRightLeft className="w-4 h-4" />}
                {selectedIds.size > 0 ? `Move Selected (${selectedIds.size}) to Inventory` : 'Move All to Inventory'}
              </button>
            )}
            <button
              onClick={handleBulkMoveFromInventory}
              disabled={bulkFromMoving}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold rounded-xl shadow-md text-sm transition-all"
            >
              {bulkFromMoving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Package className="w-4 h-4" />}
              {selectedIds.size > 0 ? `Move Selected (${selectedIds.size}) from Inventory` : 'Move All from Inventory'}
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setView('consolidated')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${view === 'consolidated' ? 'bg-white shadow-sm text-teal-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Eye className="w-3.5 h-3.5 inline mr-1" />
              Consolidated
            </button>
            <button
              onClick={() => setView('dishwise')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${view === 'dishwise' ? 'bg-white shadow-sm text-teal-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <List className="w-3.5 h-3.5 inline mr-1" />
              Dish-wise
            </button>
          </div>
          {activeItems.filter(i => parseFloat(String(i.remaining_quantity)) > 0).length > 0 && (
            <button onClick={toggleSelectAll} className="text-xs font-bold text-teal-700 hover:text-teal-900 transition-colors">
              {activeItems.filter(i => parseFloat(String(i.remaining_quantity)) > 0).every(i => selectedIds.has(i.id)) ? 'Deselect All' : 'Select All'}
            </button>
          )}
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
            >
              <option value="all">All ({allDisplayItems.length})</option>
              <option value="active">Active ({items.filter(i => i.status === 'active').length})</option>
              <option value="completed">Completed ({items.filter(i => i.status === 'completed').length})</option>
              <option value="moved">Moved ({items.filter(i => i.status === 'moved').length})</option>
            </select>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">
            <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading...
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border-2 border-gray-200 shadow-sm">
            <ClipboardCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-gray-600 mb-1">No items for this date</h3>
            <p className="text-sm text-gray-400">Items will appear here when dishes are confirmed in the Calculator</p>
          </div>
        ) : view === 'consolidated' ? (
          /* Consolidated View */
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-teal-500 to-cyan-600 px-6 py-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Package className="w-5 h-5" />
                Consolidated Ingredients
              </h2>
              <p className="text-teal-100 text-xs mt-1">All ingredients combined across dishes</p>
            </div>
            <div className="divide-y divide-gray-100">
              {filteredConsolidated.map((item, idx) => {
                const total = parseFloat(String(item.total_quantity));
                const used = parseFloat(String(item.used_quantity));
                const remaining = parseFloat(String(item.remaining_quantity));
                const originalTotal = parseFloat(String(item.original_total || total));
                const reducedFromInv = parseFloat(String(item.reduced_from_inventory || 0));
                const pct = total > 0 ? (used / total) * 100 : 0;
                // Find matching active item IDs for this ingredient
                const matchingIds = activeItems.filter(i => i.ingredient_name === item.ingredient_name && parseFloat(String(i.remaining_quantity)) > 0).map(i => i.id);
                const isSelected = matchingIds.length > 0 && matchingIds.every(id => selectedIds.has(id));
                const isMoved = item.status === 'moved' || item.status === 'completed';
                const canSelect = remaining > 0 && matchingIds.length > 0 && !isMoved;

                return (
                  <div key={idx} className={`px-6 py-4 hover:bg-gray-50 transition-colors ${isSelected ? 'bg-teal-50/50' : ''} ${item.status === 'moved' ? 'opacity-60' : ''}`}>
                    <div className="flex items-center gap-4">
                      {canSelect && (
                        <Checkbox
                          checked={isSelected}
                          onClick={() => {
                            setSelectedIds(prev => {
                              const next = new Set(prev);
                              if (isSelected) {
                                matchingIds.forEach(id => next.delete(id));
                              } else {
                                matchingIds.forEach(id => next.add(id));
                              }
                              return next;
                            });
                          }}
                        />
                      )}
                      {!canSelect && <div className="w-5" />}
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className={`font-bold text-gray-800 ${item.status === 'moved' ? 'line-through text-gray-400' : ''}`}>{item.ingredient_name}</p>
                            <p className="text-xs text-gray-500">Used in: {item.dishes || '-'}</p>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1.5 justify-end mb-1">
                              <span className="text-xs font-bold text-blue-600" title="After Bill Reduced Qty">{used.toFixed(1)}</span>
                              <span className="text-gray-300">/</span>
                              <span className="text-xs font-bold text-teal-600" title="Calculator Suggestion">{originalTotal.toFixed(1)}</span>
                              <span className="text-gray-300">/</span>
                              {editingReducedId === matchingIds[0] && matchingIds.length > 0 ? (
                                <span className="inline-flex items-center gap-1">
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={editReducedValue}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      if (val === '' || /^\d*\.?\d*$/.test(val)) setEditReducedValue(val);
                                    }}
                                    onKeyDown={(e) => e.key === 'Enter' && handleUpdateReduced(matchingIds[0])}
                                    className="w-16 px-1.5 py-0.5 text-xs border border-orange-400 rounded focus:outline-none focus:ring-1 focus:ring-orange-500 text-center font-bold"
                                    autoFocus
                                  />
                                  <button onClick={() => handleUpdateReduced(matchingIds[0])} className="p-0.5 text-green-600 hover:bg-green-50 rounded">
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={() => { setEditingReducedId(null); setEditReducedValue(''); }} className="p-0.5 text-gray-400 hover:bg-gray-100 rounded">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5">
                                  <span className="text-xs font-bold text-orange-600" title="Reduced from Inventory">{reducedFromInv.toFixed(1)}</span>
                                  {canSelect && matchingIds.length === 1 && (
                                    <button onClick={() => { setEditingReducedId(matchingIds[0]); setEditReducedValue(String(reducedFromInv)); }} className="p-0.5 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded transition-colors">
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}
                                </span>
                              )}
                              <span className="text-[10px] text-gray-400">{item.unit}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-gray-400 justify-end">
                              <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>Bill Used</span>
                              <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span>Suggested</span>
                              <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>Inv. Reduced</span>
                            </div>
                            <p className={`text-xs font-bold ${(reducedFromInv - used) > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                              {(reducedFromInv - used) > 0 ? `${(reducedFromInv - used).toFixed(2)} ${item.unit} remaining` : 'Fully used'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          {canSelect && (
                            <button
                              onClick={() => handleConsolidatedMove(item)}
                              disabled={movingId === matchingIds[0]}
                              className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                            >
                              {movingId === matchingIds[0] ? <div className="w-3 h-3 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /> : <ArrowRightLeft className="w-3 h-3" />}
                              Move
                            </button>
                          )}
                          {isMoved && (
                            <button
                              disabled
                              className="px-3 py-1.5 bg-gray-100 text-gray-400 border border-gray-200 rounded-lg text-xs font-bold cursor-not-allowed flex items-center gap-1"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              Moved
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Dish-wise View */
          <div className="space-y-6">
            {Object.entries(dishGroups).map(([dish, dishItems]) => (
              <div key={dish} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3 flex items-center justify-between">
                  <h3 className="font-bold text-white">{dish}</h3>
                  <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">{dishItems.length} ingredients</span>
                </div>
                <div className="divide-y divide-gray-100">
                  {dishItems.map(item => {
                    const total = parseFloat(String(item.total_quantity));
                    const used = parseFloat(String(item.used_quantity));
                    const remaining = parseFloat(String(item.remaining_quantity));
                    const originalTotal = parseFloat(String(item.original_total || total));
                    const reducedFromInv = parseFloat(String(item.reduced_from_inventory || 0));
                    const canSelect = remaining > 0 && item.status === 'active';

                    return (
                      <div key={item.id} className={`px-6 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors ${selectedIds.has(item.id) ? 'bg-teal-50/50' : ''} ${item.status === 'moved' || item.status === 'completed' ? 'opacity-60' : ''}`}>
                        {canSelect && (
                          <Checkbox checked={selectedIds.has(item.id)} onClick={() => toggleSelect(item.id)} />
                        )}
                        {!canSelect && <div className="w-5" />}
                        <div className="flex-1">
                          <p className={`font-medium text-gray-800 text-sm ${item.status === 'moved' || item.status === 'completed' ? 'line-through text-gray-400' : ''}`}>{item.ingredient_name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs font-bold text-blue-600" title="After Bill Reduced">{used.toFixed(1)}</span>
                            <span className="text-gray-300">/</span>
                            <span className="text-xs font-bold text-teal-600" title="Calculator Suggestion">{originalTotal.toFixed(1)}</span>
                            <span className="text-gray-300">/</span>
                            {editingReducedId === item.id ? (
                              <span className="inline-flex items-center gap-1">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={editReducedValue}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === '' || /^\d*\.?\d*$/.test(val)) setEditReducedValue(val);
                                  }}
                                  onKeyDown={(e) => e.key === 'Enter' && handleUpdateReduced(item.id)}
                                  className="w-16 px-1.5 py-0.5 text-xs border border-orange-400 rounded focus:outline-none focus:ring-1 focus:ring-orange-500 text-center font-bold"
                                  autoFocus
                                />
                                <button onClick={() => handleUpdateReduced(item.id)} className="p-0.5 text-green-600 hover:bg-green-50 rounded">
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => { setEditingReducedId(null); setEditReducedValue(''); }} className="p-0.5 text-gray-400 hover:bg-gray-100 rounded">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5">
                                <span className="text-xs font-bold text-orange-600" title="Reduced from Inventory">{reducedFromInv.toFixed(1)}</span>
                                {item.status === 'active' && (
                                  <button onClick={() => { setEditingReducedId(item.id); setEditReducedValue(String(reducedFromInv)); }} className="p-0.5 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded transition-colors">
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                )}
                              </span>
                            )}
                            <span className="text-[10px] text-gray-400">{item.unit}</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Remaining: {(reducedFromInv - used).toFixed(2)} {item.unit}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {remaining > 0 && item.status === 'active' && (
                            <button
                              onClick={() => handleMoveToInventory(item)}
                              disabled={movingId === item.id}
                              className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                            >
                              {movingId === item.id ? <div className="w-3 h-3 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /> : <ArrowRightLeft className="w-3 h-3" />}
                              Move
                            </button>
                          )}
                          {item.status === 'moved' && (
                            <button
                              disabled
                              className="px-3 py-1.5 bg-gray-100 text-gray-400 border border-gray-200 rounded-lg text-xs font-bold cursor-not-allowed flex items-center gap-1"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              Moved
                            </button>
                          )}
                          {item.status === 'completed' && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-[10px] font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Done
                            </span>
                          )}
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-red-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Confirm Bulk Move From Inventory Modal */}
      {confirmBulkFromInvOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                <Package className="w-5 h-5 text-orange-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-800">Move from Inventory</h3>
            </div>
            <p className="text-sm text-gray-600 mb-2">
              {selectedIds.size > 0
                ? `Deduct suggested quantities for ${selectedIds.size} selected item(s) from inventory?`
                : 'Deduct suggested quantities for all items from inventory?'}
            </p>
            <p className="text-xs text-gray-500 mb-5">
              This will deduct the calculator-suggested quantity from inventory and update the Inv. Reduced field.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmBulkFromInvOpen(false)}
                className="flex-1 px-4 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold text-sm transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmBulkMoveFromInventory}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 font-bold text-sm shadow-md transition-all"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Bulk Move Modal */}
      {confirmBulkMoveOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center">
                <ArrowRightLeft className="w-5 h-5 text-teal-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-800">Move to Inventory</h3>
            </div>
            <p className="text-sm text-gray-600 mb-5">
              {selectedIds.size > 0
                ? `Are you sure you want to move ${selectedIds.size} selected item(s) back to inventory?`
                : 'Are you sure you want to move all remaining items back to inventory?'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmBulkMoveOpen(false)}
                className="flex-1 px-4 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold text-sm transition-all"
              >
                Cancel
              </button>
              <button
                onClick={confirmBulkMove}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-cyan-600 text-white rounded-xl hover:from-teal-600 hover:to-cyan-700 font-bold text-sm shadow-md transition-all"
              >
                Confirm Move
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Move Modal */}
      {confirmMoveOpen && pendingMoveItem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center">
                <ArrowRightLeft className="w-5 h-5 text-teal-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-800">Move to Inventory</h3>
            </div>
            <p className="text-sm text-gray-600 mb-1">
              Are you sure you want to move <span className="font-bold text-gray-800">{pendingMoveItem.ingredient_name}</span> back to inventory?
            </p>
            <p className="text-xs text-gray-500 mb-5">
              Remaining: <span className="font-bold">{(parseFloat(String(pendingMoveItem.reduced_from_inventory || 0)) - parseFloat(String(pendingMoveItem.used_quantity || 0))).toFixed(2)} {pendingMoveItem.unit}</span>
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setConfirmMoveOpen(false); setPendingMoveItem(null); }}
                className="flex-1 px-4 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold text-sm transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmMove}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-cyan-600 text-white rounded-xl hover:from-teal-600 hover:to-cyan-700 font-bold text-sm shadow-md transition-all"
              >
                Confirm Move
              </button>
            </div>
          </div>
        </div>
      )}

      <MoveStockDialog
        isOpen={moveDialogOpen}
        onClose={() => { setMoveDialogOpen(false); setMoveTarget(null); }}
        onConfirm={confirmMoveToInventory}
        itemName={moveTarget?.ingredient_name || ''}
        remainingQuantity={parseFloat(String(moveTarget?.reduced_from_inventory || 0)) - parseFloat(String(moveTarget?.used_quantity || 0))}
        unit={moveTarget?.unit || ''}
      />
    </div>
  );
}
