import {
  type Fn,
  type ReatomAbortController,
  type Rec,
  _read,
  abortVar,
  action,
  bind,
  withAbort,
} from '@reatom/core';
import { reatomComponent } from '@reatom/react';
import React, { useEffect } from 'react';

export const reatomFactoryComponent = <Props extends Rec = {}>(
  init: (
    initProps: Props,
    options: { name: string },
  ) => (props: Props) => React.ReactNode,
  options?: string | { deps?: Array<string>; name?: string },
): ((props: Props) => React.ReactNode) => {
  const deps = typeof options === 'object' ? (options.deps ?? []) : [];
  const name = typeof options === 'object' ? options.name : options;

  type Instance = {
    controller: ReatomAbortController;
    abort: Fn;
    render: (props: Props) => React.ReactNode;
  };

  const Component: Fn = reatomComponent(
    (props: Props) => {
      const [, rerender] = React.useState(0);
      const box = React.useMemo(
        () => ({ instance: null as null | Instance }),
        deps.map((dep) => props[dep]),
      );

      if (!box.instance) {
        const initAction = action(init, `${Component.name}._init`).extend(
          withAbort(),
        );
        const render = initAction(props, { name: Component.name });

        box.instance = {
          render,
          controller: abortVar.require(_read(initAction)!),
          abort: bind(initAction.abort),
        };
      }

      const { instance } = box;

      // Only a remount (StrictMode, Activity) may discard an aborted instance:
      // a hidden Activity rerender must keep it, or init would restart its
      // effects with no committed cleanup to abort them.
      useEffect(() => {
        if (instance.controller.signal.aborted) {
          box.instance = null;
          rerender((s) => s + 1);
          return;
        }
        return () => instance.abort();
      }, [box, instance]);

      return instance.render(props);
    },
    { deps, name, abortOnUnmount: false },
  );

  return Component;
};
