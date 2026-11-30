
/**
 * Logika perhitungan HPP (Harga Pokok Penjualan)
 * Menggunakan metode Moving Average sesuai spesifikasi.
 */

interface InventoryState {
  current_qty: number;
  avg_cost: number;
}

/**
 * Menghitung rata-rata biaya baru setelah barang masuk (Purchase/Adjustment In)
 */
export const calculateNewAvgCost = (
  state: InventoryState,
  new_qty: number,
  new_cost: number
): number => {
  const total_qty = state.current_qty + new_qty;
  if (total_qty <= 0) return new_cost;
  
  const total_value = (state.current_qty * state.avg_cost) + (new_qty * new_cost);
  return total_value / total_qty;
};

/**
 * Menghitung total HPP untuk barang keluar (Sale/Adjustment Out)
 * HPP selalu menggunakan avg_cost saat ini.
 */
export const calculateCOGS = (
  state: InventoryState,
  qty_out: number
): number => {
  return qty_out * state.avg_cost;
};
