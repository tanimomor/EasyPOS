import { Route } from 'react-router-dom';
import { AddItemPage } from './pages/add-item.page';
import { BarcodeChangePage } from './pages/barcode-change.page';
import { BarcodeGeneratorPage } from './pages/barcode-generator.page';
import { ImeiCheckPage } from './pages/imei-check.page';
import { NamedSetupPage } from './pages/named-setup.page';
import { OfferDiscountPage } from './pages/offer-discount.page';
import { TransferItemPage } from './pages/transfer-item.page';
import { ViewItemsPage } from './pages/view-items.page';

/** Every screen of Inventory > Item. */
export const ItemsRoutes = () => (
  <>
    <Route path="/inventory/item/add-item" element={<AddItemPage />} />
    <Route path="/inventory/item/view-items" element={<ViewItemsPage />} />
    <Route path="/inventory/item/barcode-generator" element={<BarcodeGeneratorPage />} />
    <Route path="/inventory/item/transfer-item" element={<TransferItemPage />} />
    <Route path="/inventory/item/imei-check" element={<ImeiCheckPage />} />
    <Route path="/inventory/item/barcode-change" element={<BarcodeChangePage />} />
    <Route path="/inventory/item/offer-discount" element={<OfferDiscountPage />} />
    <Route path="/inventory/item/category" element={<NamedSetupPage kind="category" />} />
    <Route path="/inventory/item/sub-category" element={<NamedSetupPage kind="subcategory" />} />
    <Route path="/inventory/item/purchase-from" element={<NamedSetupPage kind="supplier" />} />
    <Route path="/inventory/item/department" element={<NamedSetupPage kind="department" />} />
    <Route path="/inventory/item/company" element={<NamedSetupPage kind="company" />} />
    <Route path="/inventory/item/unit" element={<NamedSetupPage kind="unit" />} />
  </>
);
