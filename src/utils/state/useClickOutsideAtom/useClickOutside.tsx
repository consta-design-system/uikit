import { AtomLike } from '@reatom/core';
import { useEffect } from 'react';

import { useAction } from '##/utils/state/reatomReact';

export type UseClickOutsideHandler = (event: MouseEvent) => void;

type UseClickOutsideProps = {
  isActiveAtom?: AtomLike<boolean>;
  ignoreClicksElementsAtom?: AtomLike<(HTMLElement | null)[]>;
  handler?: UseClickOutsideHandler;
};

export const useClickOutsideAtom = ({
  isActiveAtom,
  ignoreClicksElementsAtom,
  handler,
}: UseClickOutsideProps) => {
  const fn = useAction((e: MouseEvent) => {
    const isActive = isActiveAtom && isActiveAtom();
    const ignoreClicksElements =
      ignoreClicksElementsAtom && ignoreClicksElementsAtom();

    isActive &&
      handler &&
      ignoreClicksElements?.length &&
      ignoreClicksElements.every((el) => !el?.contains(e.target as Node)) &&
      handler(e);
  });

  useEffect(() => {
    document.addEventListener('mousedown', fn);

    return () => {
      document.removeEventListener('mousedown', fn);
    };
  }, []);
};
