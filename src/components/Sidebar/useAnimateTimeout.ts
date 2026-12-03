import { AtomLike } from '@reatom/core';

import { getElementSize } from '##/hooks/useResizeObserved';
import { useAtom } from '##/utils/state/reatomReact';
import { useCreateAtom } from '##/utils/state/useCreateAtom';
import { useResizeObservedAtom } from '##/utils/state/useResizeObservedAtom';

const coefficient = 60;

export const useAnimateTimeout = (
  windowElAtom: AtomLike<HTMLDivElement | null>,
  position: 'right' | 'bottom' | 'left' | 'top',
) => {
  const dimensionsAtom = useResizeObservedAtom(
    useCreateAtom(() => [windowElAtom()]),
    getElementSize,
  );

  return useAtom(() => {
    const dimensions = dimensionsAtom()[0] || { width: 0, height: 0 };

    const size =
      position === 'right' || position === 'left'
        ? dimensions.width
        : dimensions.height;

    const timeout = Math.ceil((size / 100) * coefficient);

    return timeout < 150 ? 150 : Math.min(timeout, 400);
  }, [position])[0];
};
