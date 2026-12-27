/**
 * IN DEMAND — Automatic Pricing & Profit Calculator
 *
 * Exact Formula:
 * Selling Price = Product Cost + Shipping Cost + Payment Fees + Advertising Allowance + Desired Profit
 *
 * Handles both fixed-profit and percentage-margin modes while accurately solving
 * for percentage payment gateway fees (e.g. 3.5% + $0.30).
 */

export interface PricingInput {
  productCost: number;
  shippingCost: number;
  paymentFeePercent: number; // e.g., 3.5 for 3.5%
  paymentFeeFixed: number;   // e.g., 0.30
  adAllowance: number;       // fixed currency amount per unit
  profitMode: 'fixed' | 'margin_percent';
  desiredProfitValue: number; // USD amount if fixed, or % of selling price if margin_percent
}

export interface PricingBreakdown {
  productCost: number;
  shippingCost: number;
  adAllowance: number;
  paymentFee: number;
  estimatedTotalCost: number;
  sellingPrice: number;
  grossMarginAmount: number; // sellingPrice - productCost - shippingCost
  grossMarginPercent: number;
  estimatedNetProfit: number; // sellingPrice - all known expenses
  netMarginPercent: number;
  isProfitable: boolean;
  warning?: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function calculatePricing(input: PricingInput): PricingBreakdown {
  const productCost = Math.max(0, Number(input.productCost) || 0);
  const shippingCost = Math.max(0, Number(input.shippingCost) || 0);
  const paymentFeePercent = Math.max(0, Math.min(50, Number(input.paymentFeePercent) || 0)) / 100;
  const paymentFeeFixed = Math.max(0, Number(input.paymentFeeFixed) || 0);
  const adAllowance = Math.max(0, Number(input.adAllowance) || 0);
  const desired = Math.max(0, Number(input.desiredProfitValue) || 0);

  const baseExpenses = productCost + shippingCost + adAllowance + paymentFeeFixed;

  let sellingPrice = 0;
  let warning: string | undefined;

  if (input.profitMode === 'fixed') {
    // S = baseExpenses + S * feeRate + desiredProfit
    // S * (1 - feeRate) = baseExpenses + desiredProfit
    sellingPrice = (baseExpenses + desired) / (1 - paymentFeePercent);
  } else {
    // margin_percent of selling price:
    // S = baseExpenses + S * feeRate + S * marginRate
    const marginRate = desired / 100;
    const denom = 1 - paymentFeePercent - marginRate;
    if (denom <= 0.01) {
      warning = 'Combined payment fee % and target margin % must be under 99%.';
      sellingPrice = baseExpenses / Math.max(0.05, 1 - paymentFeePercent);
    } else {
      sellingPrice = baseExpenses / denom;
    }
  }

  sellingPrice = r2(sellingPrice);
  const paymentFee = r2(sellingPrice * paymentFeePercent + paymentFeeFixed);
  const estimatedTotalCost = r2(productCost + shippingCost + adAllowance + paymentFee);
  const grossMarginAmount = r2(sellingPrice - productCost - shippingCost);
  const grossMarginPercent = sellingPrice > 0 ? r2((grossMarginAmount / sellingPrice) * 100) : 0;
  const estimatedNetProfit = r2(sellingPrice - estimatedTotalCost);
  const netMarginPercent = sellingPrice > 0 ? r2((estimatedNetProfit / sellingPrice) * 100) : 0;

  return {
    productCost: r2(productCost),
    shippingCost: r2(shippingCost),
    adAllowance: r2(adAllowance),
    paymentFee,
    estimatedTotalCost,
    sellingPrice,
    grossMarginAmount,
    grossMarginPercent,
    estimatedNetProfit,
    netMarginPercent,
    isProfitable: estimatedNetProfit > 0,
    warning,
  };
}

export function calculateOrderProfit(params: {
  totalRevenue: number;
  discountAmount?: number;
  refundedAmount?: number;
  supplierProductCost: number;
  supplierShippingCost: number;
  paymentGatewayFee: number;
  adSpendAllocation: number;
}): {
  netRevenue: number;
  totalExpenses: number;
  netProfit: number;
  isComplete: boolean;
} {
  const netRevenue = r2(
    Math.max(0, params.totalRevenue - (params.refundedAmount || 0))
  );
  const totalExpenses = r2(
    (params.supplierProductCost || 0) +
      (params.supplierShippingCost || 0) +
      (params.paymentGatewayFee || 0) +
      (params.adSpendAllocation || 0)
  );
  const isComplete =
    params.supplierProductCost > 0 && params.paymentGatewayFee >= 0;
  return {
    netRevenue,
    totalExpenses,
    netProfit: r2(netRevenue - totalExpenses),
    isComplete,
  };
}
