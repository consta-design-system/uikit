import { useAtom } from '##/utils/state/reatomReact';

export const useSendToAtom = <T>(value: T, name?: string) =>
  useAtom<T>(() => value, [value], { subscribe: false, name })[2];
