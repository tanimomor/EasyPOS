import { Navigate, Route, Routes } from 'react-router-dom';
import { ClientsRoutes } from './features/clients/clients-routes';
import { PurchaseRoutes } from './features/purchase/purchase-routes';
import { SalesRoutes } from './features/sales/sales-routes';
import { ItemsRoutes } from './features/items/items-routes';
import { AppLayout } from './shell/app-layout';
import { ALL_LEAVES } from './shell/menu-data';
import { NotBuiltPage } from './shell/not-built-page';

const built = new Set(ALL_LEAVES.filter((l) => l.status === 'built').map((l) => l.path));

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/inventory/item/view-items" replace />} />
        {ItemsRoutes()}
        {ClientsRoutes()}
        {PurchaseRoutes()}
        {SalesRoutes()}
        {ALL_LEAVES.filter((l) => !built.has(l.path)).map((l) => (
          <Route key={l.path} path={l.path} element={<NotBuiltPage />} />
        ))}
        <Route path="*" element={<NotBuiltPage />} />
      </Route>
    </Routes>
  );
}
