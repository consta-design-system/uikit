/* eslint-disable */
// @ts-nocheck
import 'react/jsx-runtime';

import {
  _read,
  abortVar,
  action,
  assert,
  atom,
  bind,
  computed,
  isAction,
  isAtom,
  memoKey,
  named,
  notify,
  reatomAbstractRender,
  ReatomError,
  STACK,
  withAbort,
  wrap,
} from '@reatom/core';
import React, { useEffect, useSyncExternalStore } from 'react';
// #region src/reatomComponent.ts
const {
  __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: oldInternals,
  __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: newInternals,
} = React;
/** @private */
const _getComponentDebugName = (fallback) => {
  const Component =
    oldInternals?.ReactCurrentOwner?.current?.type ??
    newInternals?.A?.getOwner?.()?.type;
  return (
    (Component?.displayName ?? Component?.name) ||
    fallback ||
    named('Component')
  );
};
const reatomContext = React.createContext(null);
const useFrame = () => {
  const frame = React.useContext(reatomContext) ?? STACK[0];
  assert(
    frame,
    'the root is not set, you probably forgot to specify the  provider',
    ReatomError,
  );
  return frame;
};
const useWrap = (callback, name) => {
  const frame = useFrame();
  const ref = React.useMemo(
    () => ({
      callback,
      stableFn: wrap(
        action((...params) => {
          try {
            return ref.callback(...params);
          } finally {
            notify();
          }
        }, _getComponentDebugName(name)),
        frame,
      ),
    }),
    [],
  );
  (
    React.useInsertionEffect ??
    (typeof document !== 'undefined' ? React.useLayoutEffect : React.useEffect)
  )(() => {
    ref.callback = callback;
  });
  return ref.stableFn;
};
const isSuspense = (thing) =>
  thing instanceof Promise ||
  (thing instanceof Error && thing.message.startsWith('Suspense Exception'));
const reatomComponent = (Component, options) => {
  let deps = [];
  let name;
  let abortOnUnmount = false;
  if (typeof options === 'object') {
    deps = options.deps ?? [];
    name = options.name;
    abortOnUnmount = options.abortOnUnmount ?? false;
  } else name = options;
  name ||= named('Component', Component.name);
  function render(props) {
    const frame = useFrame();
    const [, rerender] = React.useState({ result: null });
    const { render, mount } = React.useMemo(
      () =>
        reatomAbstractRender({
          frame,
          render(props) {
            try {
              return Component(props);
            } catch (error) {
              if (isSuspense(error)) return error;
              throw error;
            }
          },
          rerender,
          name,
          abortOnUnmount,
        }),
      [frame, ...deps.map((dep) => props[dep])],
    );
    React.useLayoutEffect(mount, [mount, ...deps.map((dep) => props[dep])]);
    const { result } = render(props);
    if (isSuspense(result)) {
      if (React.use && result instanceof Promise) React.use(result);
      throw result;
    }
    return result;
  }
  Object.defineProperty(render, 'name', { value: name });
  return render;
};
const reatomFactoryComponent = (init, options) => {
  const deps = typeof options === 'object' ? (options.deps ?? []) : [];
  const Component = reatomComponent(
    (props) => {
      const [, recreate] = React.useState(0);
      const box = React.useMemo(
        () => ({ instance: null }),
        deps.map((dep) => props[dep]),
      );
      if (!box.instance || box.instance.controller.signal.aborted) {
        const initAction = action(init, `${Component.name}._init`).extend(
          withAbort(),
        );
        box.instance = {
          render: initAction(props, { name: Component.name }),
          controller: abortVar.require(_read(initAction)),
          abort: bind(initAction.abort),
        };
      }
      const { instance } = box;
      useEffect(() => {
        if (instance.controller.signal.aborted) {
          recreate((s) => s + 1);
          return;
        }
        return () => instance.abort();
      }, [instance]);
      return instance.render(props);
    },
    {
      deps,
      name: typeof options === 'object' ? options.name : options,
      abortOnUnmount: false,
    },
  );
  return Component;
};
// #endregion
// #region src/bindField.ts
function bindField(field) {
  const create = () => {
    return {
      onChange: wrap((event) => {
        const value = event?.currentTarget?.addEventListener
          ? event.currentTarget.type === 'checkbox'
            ? event.currentTarget.checked
            : event.currentTarget.value
          : event;
        field.change(value);
        notify();
      }),
      onBlur: wrap(() => {
        field.focus.out();
        notify();
      }),
      onFocus: wrap(() => {
        field.focus.in();
        notify();
      }),
      field,
      controller: abortVar.get(),
    };
  };
  const value = field.value();
  const ref = memoKey(field.name, () => ({ current: create() }));
  if (ref.current.controller?.signal.aborted || ref.current.field !== field)
    ref.current = create();
  const { onChange, onBlur, onFocus } = ref.current;
  const { error } = field.validation();
  const result = {
    onChange,
    onBlur,
    onFocus,
    error,
  };
  if (typeof value === 'boolean') result.checked = value;
  else result.value = value;
  return result;
}
// #endregion
// #region src/hooks.ts
const useAtom = (anAtom, userDeps = [], options = '') => {
  const { name, subscribe = true } =
    typeof options === 'string' ? { name: options } : (options ?? {});
  const frame = useFrame();
  const deps = [frame];
  if (isAtom(anAtom)) deps.push(anAtom);
  const ref = React.useMemo(() => {
    const atomName = name ?? _getComponentDebugName(`useAtom#${typeof anAtom}`);
    const depsAtom = atom([], `${atomName}._depsAtom`);
    let theAtom = anAtom;
    if (!isAtom(theAtom))
      if (typeof anAtom === 'function')
        theAtom = computed(() => {
          depsAtom();
          return ref.anAtom();
        }, atomName);
      else theAtom = atom(anAtom, atomName);
    const update =
      'set' in theAtom
        ? bind((...a) => {
            theAtom.set(...a);
            notify();
          }, frame)
        : void 0;
    return {
      anAtom,
      depsAtom,
      theAtom,
      update,
      sub: bind(theAtom.subscribe, frame),
      get: bind(theAtom, frame),
    };
  }, deps);
  ref.anAtom = anAtom;
  const { theAtom, depsAtom, update, sub, get } = ref;
  if (typeof anAtom === 'function' && !isAtom(anAtom)) {
    const prevDeps = frame.run(depsAtom);
    if (
      userDeps.length !== prevDeps.length ||
      userDeps.some((dep, i) => !Object.is(dep, prevDeps[i]))
    )
      frame.run(depsAtom.set, userDeps);
  }
  return [
    subscribe ? useSyncExternalStore(sub, get, get) : get(),
    update,
    theAtom,
    frame,
  ];
};
const useAction = (target, deps = [], name) => {
  const frame = useFrame();
  deps.push(frame);
  if (isAction(target)) deps.push(target);
  else if (isAtom(target))
    throw new ReatomError('useAction expects an action, got an atom');
  const ref = React.useMemo(() => {
    let theAction = target;
    if (!isAction(target))
      theAction = action(
        (...a) => ref.target(...a),
        name ?? _getComponentDebugName(`useAction`),
      );
    return {
      target,
      cb: bind(theAction, frame),
    };
  }, deps);
  if (!isAction(target))
    (
      React.useInsertionEffect ??
      (typeof document !== 'undefined'
        ? React.useLayoutEffect
        : React.useEffect)
    )(() => {
      ref.target = target;
    });
  return ref.cb;
};
// #endregion
export {
  _getComponentDebugName,
  bindField,
  isSuspense,
  reatomComponent,
  reatomContext,
  reatomFactoryComponent,
  useAction,
  useAtom,
  useFrame,
  useWrap,
};

// # sourceMappingURL=index.js.map
