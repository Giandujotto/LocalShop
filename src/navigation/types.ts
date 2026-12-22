import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Transaction } from '../domain/types';

export type TabParams = {
  Home: undefined;
  Inventario: undefined;
  Transazioni: { tab: Transaction['type'] } | undefined;
  Storico: undefined;
};

export type RootParams = {
  Tabs: NavigatorScreenParams<TabParams>;
  Impostazioni: undefined;
  Clienti: undefined;
  ModificaTransazione: { id: string };
};

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootParams {}
  }
}
