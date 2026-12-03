import { Computed } from '@reatom/core';
import { useAction } from '@reatom/react';
import React, { forwardRef } from 'react';

import { reatomFactoryComponent } from '##/utils/state/reatomFactoryComponent';

import { useSendToAtom } from '../useSendToAtom';

export type FactoryInitProps<R, P> = React.PropsWithoutRef<P> & {
  ref: React.Ref<R>;
};
export type FactoryPropsAtom<R, P> = Computed<
  React.PropsWithoutRef<P> & { ref: React.Ref<R> }
>;

export type FactoryRender<R, P> = (
  props: React.PropsWithoutRef<P> & { ref: React.Ref<R> },
) => React.ReactNode;

export type FactoryCb<R, P> = (
  initProps: FactoryInitProps<R, P>,
  propsAtom: FactoryPropsAtom<R, P>,
) => FactoryRender<R, P>;

export const factoryComponent = <
  R extends HTMLElement | SVGElement,
  P extends {},
>(
  cb: FactoryCb<R, P>,
  name?: string,
) =>
  forwardRef<R, P>((props, ref) => {
    const propsAtom = useSendToAtom(
      {
        ...props,
        ref,
      },
      name,
    );
    const factoryRender = useAction(
      (render: FactoryCb<R, P>) => (initProps: React.PropsWithoutRef<P>) =>
        render({ ...initProps, ref }, propsAtom),
    );

    return reatomFactoryComponent<
      React.PropsWithoutRef<P> & { ref: React.Ref<R> }
    >(
      factoryRender(cb),
      name,
    )({ ...props, ref });
  });
