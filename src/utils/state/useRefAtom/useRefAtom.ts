import { RefCallback } from 'react';

import { useAction } from '##/utils/state/reatomReact';
import { useCreateAtom } from '##/utils/state/useCreateAtom';

export const useRefAtom = <T extends HTMLElement>() => {
  const atom = useCreateAtom<T | null>(null);
  const ref: RefCallback<T | null> = useAction((el) => {
    atom.set(el);
  });
  return [atom, ref] as const;
};
