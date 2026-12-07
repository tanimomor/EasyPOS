import { NamedSetup } from '@/shared/ui/named-setup';
import { useRoads } from '../roads-store';

export function RoadSetupPage() {
  const { roads, add, rename, remove, status, error } = useRoads();
  return (
    <NamedSetup
      title="Road Setup"
      description="Manage roads here"
      label="Road"
      boxLabel="Road"
      rightTitle="Recently added roads"
      primary="Submit"
      hint="* Rename করার আগে ডান পাশের লিস্ট থেকে Road সিলেক্ট করুন। Rename করলে এই Road যুক্ত সব ক্লায়েন্টে (ClientRegistrationTbl) Road নাম পরিবর্তন হবে।"
      list={roads}
      onAdd={add}
      onRename={rename}
      onRemove={remove}
      listState={{ loading: status === 'loading', error }}
    />
  );
}
