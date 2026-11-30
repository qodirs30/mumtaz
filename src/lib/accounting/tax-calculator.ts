
/**
 * Logika perhitungan Pajak (DPP, PPN)
 * Mendukung perhitungan Exclusive (belum termasuk pajak) dan Inclusive (sudah termasuk pajak).
 */

export interface TaxResult {
  dpp: number;
  tax_amount: number;
  total: number;
}

/**
 * Hitung pajak dari nilai dasar (Exclusive)
 */
export const calculateTaxExclusive = (
  base_amount: number,
  tax_rate_percent: number
): TaxResult => {
  const tax_amount = base_amount * (tax_rate_percent / 100);
  return {
    dpp: base_amount,
    tax_amount,
    total: base_amount + tax_amount
  };
};

/**
 * Hitung pajak dari nilai total (Inclusive)
 */
export const calculateTaxInclusive = (
  total_amount: number,
  tax_rate_percent: number
): TaxResult => {
  const dpp = total_amount / (1 + (tax_rate_percent / 100));
  const tax_amount = total_amount - dpp;
  return {
    dpp,
    tax_amount,
    total: total_amount
  };
};
