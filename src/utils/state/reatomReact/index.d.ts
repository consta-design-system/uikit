/* eslint-disable */
// @ts-nocheck
import {
  Atom,
  AtomLike,
  AtomState,
  Computed,
  FieldAtom,
  Frame,
  Rec,
} from '@reatom/core';
import React, { ChangeEvent } from 'react';
import { JSX } from 'react/jsx-runtime';

// #region src/reatomComponent.d.ts
/** @private */
declare let _getComponentDebugName: (fallback?: string) => string;
declare let reatomContext: React.Context<Frame<any, any[], any> | null>;
declare let useFrame: () => Frame;
declare const useWrap: <Params extends any[], Payload>(
  callback: (...params: Params) => Payload,
  name?: string,
) => (...params: Params) => Payload;
declare let isSuspense: (thing: unknown) => boolean;
declare let reatomComponent: <Props extends Rec = {}>(
  Component: (props: Props) => React.ReactNode,
  options?:
    | string
    | {
        deps?: Array<string>;
        name?: string;
        abortOnUnmount?: boolean;
      },
) => (props: Props) => React.ReactNode;
declare let reatomFactoryComponent: <Props extends Rec = {}>(
  init: (
    initProps: Props,
    options: {
      name: string;
    },
  ) => (props: Props) => React.ReactNode,
  options?:
    | string
    | {
        deps?: Array<string>;
        name?: string;
      },
) => (props: Props) => React.ReactNode;
// #endregion
// #region src/bindField.d.ts
declare function bindField<T = any>(
  field: FieldAtom<any, T>,
): {
  value: T extends boolean ? undefined : T;
  checked: T extends boolean ? boolean : undefined;
  onChange: (
    value:
      | T
      | {
          currentTarget: T extends boolean
            ? {
                checked: T;
              }
            : {
                value: T;
              };
        }
      | ChangeEvent<{
          value: T;
        }>,
  ) => void;
  onBlur: () => void;
  onFocus: () => void;
  error: undefined | string;
};
// #endregion
// #region src/hooks.d.ts
declare const useAtom: {
  <Target extends AtomLike>(
    target: Target,
    deps?: Array<any>,
    options?: {
      subscribe?: boolean;
    },
  ): [
    AtomState<Target>,
    Target extends Atom<any, infer Params>
      ? (...args: Params) => AtomState<Target>
      : undefined,
    Target,
    Frame,
  ];
  <State>(
    computed: () => State,
    deps?: Array<any>,
    options?:
      | string
      | {
          name?: string;
          subscribe?: boolean;
        },
  ): [State, undefined, Computed<State>, Frame];
  <State>(
    initState: State,
    deps?: Array<any>,
    options?:
      | string
      | {
          name?: string;
          subscribe?: boolean;
        },
  ): [
    State,
    (value: State | ((prev: State) => State)) => State,
    Atom<State>,
    Frame,
  ];
};
declare const useAction: <Params extends any[] = any[], Payload = any>(
  target: (...params: Params) => Payload,
  deps?: Array<any>,
  name?: string,
) => (...params: Params) => Payload;
// #endregion
// #region src/index.d.ts
declare module '@reatom/core' {
  interface RouteChild extends JSX.Element {}
} // # sourceMappingURL=index.d.ts.map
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
// # sourceMappingURL=index.d.ts.map
